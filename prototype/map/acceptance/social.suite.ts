import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { after, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { gridDisk, latLngToCell } from "h3-js";
import { claimOwn } from "./pushClaim.ts";
import { runWorker, type ClaimedGroup, type ExpoMessage, type ExpoTicket, type Receipt, type Store } from "../src/social/pushDelivery.ts";

// Database-layer tests for M6 (friends, sharing, inbox, push outbox) against the real local Supabase.
// Expected values come from docs/m6-social.md and D25, never from the functions under test.

const root = fileURLToPath(new URL("../../..", import.meta.url));
function backendStatus() {
  try {
    return JSON.parse(
      execFileSync("npx", ["--yes", "supabase@2.122.1", "status", "-o", "json"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }),
    );
  } catch {
    throw new Error("The local Supabase backend is not running. Start it with: npx supabase start (see README).");
  }
}
const status = backendStatus();
const url: string = status.API_URL;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, status.SERVICE_ROLE_KEY, options);

// Synthetic cells in the Southern Ocean, away from the other suites (territory is shared between players).
const pool = gridDisk(latLngToCell(-45, 100, 11), 60).sort();
let next = 0;
const take = (count: number) => {
  assert.ok(next + count <= pool.length, "cell pool exhausted");
  return pool.slice(next, (next += count));
};

type Result = Record<string, any>;
type Player = { id: string; name: string; email: string; password: string; client: SupabaseClient };
const created: string[] = [];
// `sharing`: "private" sets the historic Private default explicitly, so the older cases keep their meaning;
// "new" is a player who has never chosen (no row), which is what a new account is.
async function player(named = true, sharing: "private" | "new" = "private"): Promise<Player> {
  const email = `${randomUUID()}@example.test`;
  const password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  assert.ifError(error);
  created.push(data.user!.id);
  const client = createClient(url, status.PUBLISHABLE_KEY, options);
  assert.ifError((await client.auth.signInWithPassword({ email, password })).error);
  const name = `S${randomUUID().replace(/-/g, "").slice(0, 10)}`;
  if (named) assert.equal((await client.rpc("set_display_name", { p_name: name })).data.status, "ok");
  if (sharing === "private") assert.equal((await client.rpc("sharing_prefs_set", { p_audience: "private" })).data.status, "ok");
  return { id: data.user!.id, name, email, password, client };
}
after(async () => {
  for (const id of created) await admin.auth.admin.deleteUser(id);
});
async function rpc(client: SupabaseClient, name: string, args?: Record<string, unknown>): Promise<Result> {
  const { data, error } = await client.rpc(name, args);
  assert.ifError(error);
  return data as Result;
}
const befriend = async (a: Player, b: Player) => {
  const sent = await rpc(a.client, "friend_request", { p_name: b.name });
  assert.equal((await rpc(b.client, "friend_respond", { p_friendship: sent.friendshipId, p_accept: true })).status, "friends");
  return sent.friendshipId as string;
};
// A finished adventure that captured `cells` (the server's own capture path), optionally later than another's.
async function capture(p: Player, cells: string[], ago = 5000): Promise<string> {
  const id = randomUUID();
  const at = Date.now() - ago;
  await rpc(admin, "finalize_expedition", {
    p_user: p.id, p_id: id, p_content_hash: "b".repeat(64), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
    p_started_at: at - 1_800_000, p_finished_at: at, p_distance_m: 900, p_accepted_samples: 12, p_rejected_samples: {},
    p_cells: [], p_received_at: null,
    p_capture: { rules: "capture-rules-v1", claimedAt: at, cells, loops: 1, rejected: {} },
  });
  return id;
}
const silhouette = ("1".repeat(40) + "0".repeat(24)).repeat(6);
const share = (p: Player, id: string, audience = "friends") =>
  rpc(p.client, "capture_audience_set", { p_expedition: id, p_audience: audience, p_silhouette: silhouette });
const feed = (p: Player, args: Record<string, unknown> = {}) => rpc(p.client, "friends_feed", args);
const inbox = (p: Player, kind?: string) => rpc(p.client, "inbox_view", kind ? { p_kind: kind } : {});

describe("friendship lifecycle", () => {
  test("a pending request cannot read friend-only cards until it is accepted", async () => {
    const author = await player();
    const asker = await player();
    const id = await capture(author, take(3));
    assert.equal((await share(author, id)).status, "ok");
    const sent = await rpc(asker.client, "friend_request", { p_name: author.name });
    assert.equal(sent.status, "requested");
    assert.equal((await feed(asker)).cards.length, 0);
    const profile = await rpc(asker.client, "player_profile", { p_name: author.name });
    assert.equal(profile.relation, "requested");
    assert.deepEqual([profile.cards, profile.sharedCount], [[], 0]);
    assert.equal((await rpc(author.client, "friend_respond", { p_friendship: sent.friendshipId, p_accept: true })).status, "friends");
    assert.equal((await feed(asker)).cards.length, 1);
  });

  test("removing a friend or blocking revokes the feed and profile at once", async () => {
    const author = await player();
    const reader = await player();
    const reader2 = await player();
    const id = await capture(author, take(3));
    const f1 = await befriend(reader, author);
    await befriend(reader2, author);
    await share(author, id);
    assert.equal((await feed(reader)).cards.length, 1);
    assert.equal((await rpc(reader.client, "friend_remove", { p_friendship: f1 })).status, "ok");
    assert.equal((await feed(reader)).cards.length, 0);
    assert.deepEqual((await rpc(reader.client, "player_profile", { p_name: author.name })).cards, []);
    assert.equal((await feed(reader2)).cards.length, 1);
    await rpc(author.client, "player_block", { p_name: reader2.name });
    assert.equal((await feed(reader2)).cards.length, 0);
    assert.equal((await rpc(reader2.client, "player_profile", { p_name: author.name })).status, "not_found");
    // Removal also cleans what the share left in the removed friend's inbox.
    assert.equal((await inbox(reader, "friends")).events.filter((e: Result) => e.kind === "friend_share").length, 0);
  });

  test("a blocked player cannot find, request or see the blocker", async () => {
    const blocker = await player();
    const blocked = await player();
    await rpc(blocker.client, "player_block", { p_name: blocked.name });
    assert.deepEqual(await rpc(blocked.client, "social_search", { p_query: blocker.name.slice(0, 8) }), []);
    // Nothing tells the blocked player; no request exists on the blocker's side.
    assert.equal((await rpc(blocked.client, "friend_request", { p_name: blocker.name })).status, "requested");
    assert.equal((await rpc(blocker.client, "friends_view")).incoming.length, 0);
    assert.equal((await inbox(blocker)).events.length, 0);
    assert.equal((await rpc(blocked.client, "player_profile", { p_name: blocker.name })).status, "not_found");
    assert.deepEqual((await rpc(blocker.client, "blocks_view")).map((b: Result) => b.name), [blocked.name]);
    // The blocker cannot request the blocked player either, and unblocking restores normal behaviour.
    assert.equal((await rpc(blocker.client, "friend_request", { p_name: blocked.name })).status, "blocked");
    await rpc(blocker.client, "player_unblock", { p_name: blocked.name });
    assert.ok((await rpc(blocked.client, "social_search", { p_query: blocker.name.slice(0, 8) })).length === 1);
  });

  test("players who can be added are listed without a search, and nobody else", async () => {
    const me = await player();
    const list = async (p = me): Promise<Result[]> => (await rpc(p.client, "players_to_add")) as Result[];
    const names = async (p = me) => (await list(p)).map((x) => x.name);
    const guild = await rpc(me.client, "guild_create", { p_name: `G${me.name}`, p_description: "", p_emblem: "heron", p_policy: "open" });
    assert.equal(guild.status, "ok");

    // One account after another, so the order of joining is known. The guild member is the oldest of them.
    const mate = await player();
    assert.equal((await rpc(mate.client, "guild_request", { p_guild: guild.guildId })).status, "joined");
    const friend = await player();
    const asked = await player();
    const declined = await player();
    const asking = await player();
    const blocked = await player();
    const blocker = await player();
    const nameless = await player(false);
    const reviewer = await player();
    const strangers: Player[] = [];
    for (let i = 0; i < 3; i++) strangers.push(await player());
    assert.ifError((await admin.from("progress").upsert({ user_id: strangers[2].id, xp: 100 }, { onConflict: "user_id" })).error);

    await befriend(me, friend);
    await rpc(me.client, "friend_request", { p_name: asked.name });
    const no = await rpc(me.client, "friend_request", { p_name: declined.name });
    await rpc(declined.client, "friend_respond", { p_friendship: no.friendshipId, p_accept: false });
    await rpc(asking.client, "friend_request", { p_name: me.name });
    await rpc(me.client, "player_block", { p_name: blocked.name });
    await rpc(blocker.client, "player_block", { p_name: me.name });
    assert.ifError((await admin.from("account_classes").upsert({ user_id: reviewer.id, class: "reviewer" })).error);

    // Other suites may add players of their own meanwhile, so the order is checked among these.
    const shown = await list();
    const known = shown.filter((x) => [mate, ...strangers].some((p) => p.name === x.name));
    assert.equal(shown[0].name, mate.name);
    assert.deepEqual(known.map((x) => x.name), [mate, strangers[2], strangers[1], strangers[0]].map((p) => p.name));
    assert.deepEqual(known.map((x) => x.guild), [true, false, false, false]);
    // Level 2 starts at 100 XP (50 x 2 x 1); a player without progress is level 1.
    assert.deepEqual(known.map((x) => x.level), [1, 2, 1, 1]);
    for (const x of shown) assert.deepEqual(Object.keys(x).sort(), ["guild", "level", "look", "name"]);
    assert.ok(!JSON.stringify(shown).includes(mate.id), "no account id");
    for (const p of [me, friend, asked, declined, asking, blocked, blocker, reviewer]) assert.ok(!shown.some((x) => x.name === p.name));
    assert.ok(shown.every((x) => typeof x.name === "string"), "nobody without a username");
    assert.ok(nameless.id);

    // It says the same to both sides: a decline or a block is never told by the list.
    for (const p of [declined, asked, asking, blocked, blocker]) assert.ok(!(await names(p)).includes(me.name));
    assert.ok(!(await list(strangers[0])).some((x) => x.guild), "a guild is told only to its members");

    // Removing a friend lets both be found again, and friends_view carries the level.
    const view = await rpc(me.client, "friends_view");
    assert.deepEqual(view.friends.map((f: Result) => [f.name, f.level]), [[friend.name, 1]]);
    await rpc(me.client, "friend_remove", { p_friendship: view.friends[0].friendshipId });
    assert.ok((await names()).includes(friend.name));

    // Never more than ten, and never without signing in.
    for (let i = 0; i < 8; i++) await player();
    const full = await list();
    assert.equal(full.length, 10);
    assert.equal(full[0].name, mate.name);
    const anonymous = createClient(url, status.PUBLISHABLE_KEY, options);
    assert.ok((await anonymous.rpc("players_to_add")).error);
  });

  test("request lifecycle: crossed requests, decline, cancel and limits", async () => {
    const a = await player();
    const b = await player();
    const first = await rpc(a.client, "friend_request", { p_name: b.name });
    const crossed = await rpc(b.client, "friend_request", { p_name: a.name });
    assert.equal(crossed.status, "friends");
    assert.equal(crossed.friendshipId, first.friendshipId);
    assert.equal((await rpc(a.client, "friends_view")).friends.length, 1);
    assert.equal((await rpc(a.client, "friend_request", { p_name: a.name })).status, "not_found");

    const c = await player();
    const sent = await rpc(a.client, "friend_request", { p_name: c.name });
    assert.equal((await rpc(a.client, "friend_cancel", { p_friendship: sent.friendshipId })).status, "ok");
    assert.equal((await rpc(c.client, "friends_view")).incoming.length, 0);
    const again = await rpc(a.client, "friend_request", { p_name: c.name });
    assert.equal((await rpc(c.client, "friend_respond", { p_friendship: again.friendshipId, p_accept: false })).status, "declined");
    // The declined player may ask again but nothing reaches the decliner for 7 days.
    assert.equal((await rpc(a.client, "friend_request", { p_name: c.name })).status, "requested");
    assert.equal((await rpc(c.client, "friends_view")).incoming.length, 0);
    // Only the invited player answers.
    const d = await player();
    const toD = await rpc(a.client, "friend_request", { p_name: d.name });
    assert.equal((await rpc(a.client, "friend_respond", { p_friendship: toD.friendshipId, p_accept: true })).status, "not_found");
    assert.equal((await rpc(d.client, "friend_request", { p_name: "nobody_such_name" })).status, "not_found");
  });

  test("outgoing requests are limited to 20", async () => {
    const a = await player();
    for (let i = 0; i < 20; i++) assert.equal((await rpc(a.client, "friend_request", { p_name: (await player()).name })).status, "requested");
    assert.equal((await rpc(a.client, "friend_request", { p_name: (await player()).name })).status, "request_limit");
  });

  test("reports are stored for review, rate limited and unreadable by players", async () => {
    const a = await player();
    const b = await player();
    assert.equal((await rpc(a.client, "player_report", { p_name: b.name, p_reason: "harassment", p_note: "rude" })).status, "ok");
    assert.equal((await rpc(a.client, "player_report", { p_name: b.name, p_reason: "nonsense" })).status, "invalid");
    assert.equal((await rpc(a.client, "player_report", { p_name: b.name, p_reason: "other", p_note: "x".repeat(501) })).status, "invalid");
    const { data } = await admin.from("reports").select("*").eq("reporter", a.id);
    assert.equal(data!.length, 1);
    assert.deepEqual([data![0].subject, data![0].reason, data![0].status], [b.id, "harassment", "open"]);
    assert.equal((await a.client.from("reports").select("*")).data, null);
    for (let i = 0; i < 9; i++) await rpc(a.client, "player_report", { p_name: b.name, p_reason: "other" });
    const { error } = await a.client.rpc("player_report", { p_name: b.name, p_reason: "other" });
    assert.match(error?.message ?? "", /rate_limited/);
  });

  test("social tables cannot be read or written directly by clients", async () => {
    const a = await player();
    for (const table of ["friendships", "blocks", "capture_shares", "inbox_events", "push_tokens", "push_outbox", "notification_prefs"]) {
      const read = await a.client.from(table).select("*");
      assert.ok(read.error || (read.data ?? []).length === 0, table);
    }
    assert.ok((await a.client.from("inbox_events").insert({ user_id: a.id, kind: "friend_request", dedupe_key: "x" })).error);
  });
});

describe("sharing and the feed", () => {
  test("friends sharing reaches friends and not strangers; private is the default", async () => {
    const author = await player();
    const friend = await player();
    const stranger = await player();
    await befriend(friend, author);
    const id = await capture(author, take(4));
    assert.equal((await rpc(author.client, "capture_audience_get", { p_expedition: id })).audience, "private");
    assert.equal((await feed(friend)).cards.length, 0);
    await share(author, id);
    assert.equal((await feed(friend)).cards[0].id, id);
    assert.equal((await feed(stranger)).cards.length, 0);
    const seen = await rpc(stranger.client, "player_profile", { p_name: author.name });
    assert.deepEqual([seen.cards, seen.sharedCount], [[], 0]);
    // The friend is told once, in the inbox only.
    assert.equal((await inbox(friend, "friends")).events.filter((e: Result) => e.kind === "friend_share").length, 1);
  });

  test("unsharing revokes access at once and removes the inbox notice", async () => {
    const author = await player();
    const friend = await player();
    await befriend(friend, author);
    const id = await capture(author, take(3));
    await share(author, id);
    assert.equal((await feed(friend)).cards.length, 1);
    assert.equal((await share(author, id, "private")).audience, "private");
    assert.equal((await feed(friend)).cards.length, 0);
    assert.equal((await inbox(friend, "friends")).events.filter((e: Result) => e.kind === "friend_share").length, 0);
    // Sharing again keeps the stored shape and does not need to send it again.
    assert.equal((await rpc(author.client, "capture_audience_set", { p_expedition: id, p_audience: "friends" })).status, "ok");
    assert.equal((await feed(friend)).cards.length, 1);
  });

  test("feed pagination is stable while new cards arrive", async () => {
    const author = await player();
    const friend = await player();
    await befriend(friend, author);
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) {
      const id = await capture(author, take(2), 10_000 - i);
      await share(author, id);
      ids.push(id);
    }
    const page1 = await feed(friend, { p_limit: 2 });
    assert.equal(page1.cards.length, 2);
    assert.equal(page1.hasMore, true);
    // A new card arrives between pages: nothing is repeated or skipped.
    const late = await capture(author, take(2), 1000);
    await share(author, late);
    const last = page1.cards.at(-1);
    const page2 = await feed(friend, { p_limit: 10, p_before_at: last.sharedAt, p_before_id: last.id });
    const seen = [...page1.cards, ...page2.cards].map((c: Result) => c.id);
    assert.equal(new Set(seen).size, seen.length);
    for (const id of ids) assert.ok(seen.includes(id) || id === late, `missing ${id}`);
  });

  test("a card holds no cells, coordinates or exact time", async () => {
    const author = await player();
    const friend = await player();
    await befriend(friend, author);
    const cells = take(5);
    const id = await capture(author, cells);
    await share(author, id);
    const card = (await feed(friend)).cards[0];
    assert.deepEqual(Object.keys(card).sort(), ["areaM2", "author", "distanceM", "id", "look", "minutes", "mode", "newCells", "sharedAt", "silhouette"]);
    const text = JSON.stringify(await rpc(friend.client, "player_profile", { p_name: author.name })) + JSON.stringify(card);
    for (const cell of cells) assert.ok(!text.includes(cell));
    assert.equal(card.areaM2, 5 * 2150);
    assert.equal(card.sharedAt % 3_600_000, 0);
    assert.equal(card.author, author.name);
  });

  test("only the author can share, and only a confirmed adventure of their own", async () => {
    const author = await player();
    const other = await player();
    const unnamed = await player(false);
    const id = await capture(author, take(2));
    assert.equal((await share(other, id)).status, "not_found");
    assert.equal((await share(author, randomUUID())).status, "not_found");
    assert.equal((await rpc(author.client, "capture_audience_set", { p_expedition: id, p_audience: "public", p_silhouette: silhouette })).status, "invalid");
    // A shape that is not a drawable 32 x 12 silhouette is never stored; the adventure is shared as a summary.
    for (const bad of ["0".repeat(384), "12", "1".repeat(384)]) {
      assert.equal((await rpc(author.client, "capture_audience_set", { p_expedition: id, p_audience: "friends", p_silhouette: bad })).status, "ok");
      assert.equal((await admin.from("capture_shares").select("silhouette").eq("expedition_id", id).single()).data!.silhouette, null);
    }
    assert.equal((await share(unnamed, randomUUID())).status, "not_found");
  });

  test("any confirmed adventure can be shared as a summary, and sharing it can be revoked", async () => {
    const author = await player();
    const friend = await player();
    await befriend(friend, author);
    const walkOnly = await finalizeEmpty(author); // confirmed, but captured nothing
    assert.equal((await share(author, walkOnly)).status, "ok");
    const card = (await feed(friend)).cards[0];
    assert.equal(card.id, walkOnly);
    assert.equal(card.areaM2, null);
    assert.equal(card.silhouette, null);
    assert.equal(card.distanceM % 100, 0);
    assert.equal(card.distanceM, 100);
    assert.equal(card.minutes, 1);
    assert.equal((await rpc(author.client, "capture_audience_set", { p_expedition: walkOnly, p_audience: "private" })).status, "ok");
    assert.equal((await feed(friend)).cards.length, 0);
    // A capture too small to draw still shares, as a summary.
    const tiny = await capture(author, take(1));
    assert.equal((await rpc(author.client, "capture_audience_set", { p_expedition: tiny, p_audience: "friends", p_silhouette: "0".repeat(384) })).status, "ok");
    const shown = (await feed(friend)).cards[0];
    assert.equal(shown.silhouette, null);
    assert.equal(shown.areaM2, 2150);
  });
});
describe("automatic sharing and the default audience", () => {
  const prefs = (p: Player) => rpc(p.client, "sharing_prefs_get");
  const setDefault = (p: Player, audience: string) => rpc(p.client, "sharing_prefs_set", { p_audience: audience });
  const audienceOf = async (p: Player, id: string) => (await rpc(p.client, "capture_audience_get", { p_expedition: id })).audience;

  test("a new player shares confirmed adventures with everyone by default, and the shape follows from the device", async () => {
    const author = await player(true, "new");
    const friend = await player();
    await befriend(friend, author);
    const stranger = await player();
    assert.deepEqual(await prefs(author), { audience: "everyone", chosen: false });
    const id = await capture(author, take(4));
    assert.equal(await audienceOf(author, id), "everyone");
    assert.deepEqual((await rpc(stranger.client, "player_profile", { p_name: author.name })).cards.map((c: Result) => c.id), [id]);
    assert.equal((await inbox(stranger)).events.length, 0);
    const card = (await feed(friend)).cards[0];
    assert.equal(card.id, id);
    assert.equal(card.silhouette, null); // a summary until the author's device draws the shape
    assert.equal(card.areaM2, 4 * 2150);
    assert.equal((await inbox(friend, "friends")).events.filter((e: Result) => e.kind === "friend_share").length, 1);
    // The device attaches the shape; the share, its time and the notice stay as they were.
    assert.deepEqual(await rpc(author.client, "capture_shapes_pending"), [id]);
    assert.equal((await rpc(author.client, "capture_shape_attach", { p_expedition: id, p_silhouette: "1".repeat(384) })).status, "invalid");
    assert.equal((await rpc(author.client, "capture_shape_attach", { p_expedition: id, p_silhouette: silhouette })).status, "ok");
    assert.deepEqual(await rpc(author.client, "capture_shapes_pending"), []);
    assert.equal((await feed(friend)).cards[0].silhouette, silhouette);
    assert.equal((await inbox(friend, "friends")).events.filter((e: Result) => e.kind === "friend_share").length, 1);
    // A late device can never re-share what the author made private in the meantime, nor attach to someone else's adventure.
    const quick = await capture(author, take(4));
    assert.equal((await rpc(author.client, "capture_audience_set", { p_expedition: quick, p_audience: "private" })).status, "ok");
    assert.equal((await rpc(author.client, "capture_shape_attach", { p_expedition: quick, p_silhouette: silhouette })).status, "not_found");
    assert.equal(await audienceOf(author, quick), "private");
    assert.equal((await rpc(friend.client, "capture_shape_attach", { p_expedition: id, p_silhouette: silhouette })).status, "not_found");
    // An adventure that captured nothing is shared too, as a summary, and needs no shape.
    const walk = await finalizeEmpty(author);
    assert.equal(await audienceOf(author, walk), "everyone");
    assert.deepEqual(await rpc(author.client, "capture_shapes_pending"), []);
  });

  test("the Private default keeps confirmed adventures private, and changing it never touches an existing adventure", async () => {
    const author = await player();
    const friend = await player();
    await befriend(friend, author);
    await setDefault(author, "private");
    const before = await capture(author, take(3));
    assert.equal(await audienceOf(author, before), "private");
    assert.equal((await feed(friend)).cards.length, 0);
    assert.deepEqual(await setDefault(author, "friends"), { status: "ok", audience: "friends" });
    // The older private adventure is not exposed by the change.
    assert.equal(await audienceOf(author, before), "private");
    assert.equal((await feed(friend)).cards.length, 0);
    const after = await capture(author, take(3));
    assert.equal(await audienceOf(author, after), "friends");
    assert.deepEqual((await feed(friend)).cards.map((c: Result) => c.id), [after]);
    // Switching back stops sharing new adventures, and the one already shared keeps its audience until the author changes it.
    await setDefault(author, "private");
    const later = await capture(author, take(3));
    assert.equal(await audienceOf(author, later), "private");
    assert.equal(await audienceOf(author, after), "friends");
    assert.equal((await setDefault(author, "public")).status, "invalid");
    assert.equal((await setDefault(author, null as never)).status, "invalid");
    assert.deepEqual(await prefs(author), { audience: "private", chosen: true });
  });

  test("a choice for one adventure always wins over the default, and an older adventure can be shared later", async () => {
    const author = await player(true, "new");
    const friend = await player();
    await befriend(friend, author);
    const first = await capture(author, take(3));
    assert.equal(await audienceOf(author, first), "everyone");
    assert.equal((await rpc(author.client, "capture_audience_set", { p_expedition: first, p_audience: "private" })).status, "ok");
    assert.equal((await feed(friend)).cards.length, 0);
    assert.equal((await inbox(friend, "friends")).events.filter((e: Result) => e.kind === "friend_share").length, 0);
    // Nothing re-shares it later: not another adventure and not a change of the default.
    await capture(author, take(3));
    await setDefault(author, "friends");
    assert.equal(await audienceOf(author, first), "private");
    // An adventure from before the player chose Friends can still be shared by hand.
    await setDefault(author, "private");
    const older = await capture(author, take(3));
    assert.equal(await audienceOf(author, older), "private");
    assert.equal((await share(author, older)).status, "ok");
    assert.equal((await feed(friend)).cards.some((c: Result) => c.id === older), true);
  });

  test("automatic sharing needs a display name, skips blocked friends and exposes no place", async () => {
    const unnamed = await player(false, "new");
    assert.equal(await audienceOf(unnamed, await finalizeEmpty(unnamed)), "private");
    // Choosing a name later exposes nothing that was confirmed before it.
    const earlier = await finalizeEmpty(unnamed);
    assert.equal((await unnamed.client.rpc("set_display_name", { p_name: unnamed.name })).data.status, "ok");
    assert.equal(await audienceOf(unnamed, earlier), "private");
    const author = await player(true, "new");
    const friend = await player();
    const blocked = await player();
    await befriend(friend, author);
    await befriend(blocked, author);
    await rpc(author.client, "player_block", { p_name: blocked.name });
    const id = await capture(author, take(5));
    assert.equal((await feed(blocked)).cards.length, 0);
    assert.equal((await inbox(blocked, "friends")).events.filter((e: Result) => e.kind === "friend_share").length, 0);
    const card = (await feed(friend)).cards[0];
    assert.equal(card.id, id);
    assert.deepEqual(Object.keys(card).sort(), ["areaM2", "author", "distanceM", "id", "look", "minutes", "mode", "newCells", "sharedAt", "silhouette"]);
    assert.equal(card.sharedAt % 3_600_000, 0);
    // A stranger has no feed of it, and on the profile only the day.
    const stranger = await player();
    assert.equal((await feed(stranger)).cards.length, 0);
    const open = (await rpc(stranger.client, "player_profile", { p_name: author.name })).cards[0];
    assert.deepEqual(Object.keys(open).sort(), Object.keys(card).sort());
    assert.equal(open.sharedAt % 86_400_000, 0);
    assert.ok(open.sharedAt <= card.sharedAt);
    assert.equal((await rpc(blocked.client, "player_profile", { p_name: author.name })).status, "not_found");
    // Tables stay closed to clients; the preference is reachable only through its RPCs.
    assert.ok((await author.client.from("sharing_prefs").select("*")).error);
  });
});

describe("open profiles", () => {
  const seenBy = (viewer: Player, p: Player) => rpc(viewer.client, "player_profile", { p_name: p.name });
  const ids = (profile: Result) => profile.cards.map((c: Result) => c.id).sort();

  test("everyone sees level and open adventures, friends also those for friends, and nobody the private ones", async () => {
    const author = await player(), friend = await player(), stranger = await player();
    await befriend(friend, author);
    const [open, close, hidden] = [await capture(author, take(3)), await capture(author, take(3)), await capture(author, take(3))];
    assert.deepEqual(await share(author, open, "everyone"), { status: "ok", audience: "everyone" });
    await share(author, close, "friends");
    assert.equal((await rpc(author.client, "capture_audience_get", { p_expedition: hidden })).audience, "private");
    const [asFriend, asStranger] = [await seenBy(friend, author), await seenBy(stranger, author)];
    assert.deepEqual([ids(asFriend), asFriend.sharedCount], [[open, close].sort(), 2]);
    assert.deepEqual([ids(asStranger), asStranger.sharedCount], [[open], 1]);
    for (const seen of [asFriend, asStranger]) {
      assert.equal(seen.level, 1);
      assert.equal(seen.since, new Date().getUTCFullYear());
    }
    // Opening one from Friends to Everyone tells friends nothing new; closing it hides it at once.
    const notices = async () => (await inbox(friend, "friends")).events.filter((e: Result) => e.kind === "friend_share").length;
    assert.equal(await notices(), 2);
    assert.equal((await share(author, close, "everyone")).audience, "everyone");
    assert.equal(await notices(), 2);
    assert.deepEqual(ids(await seenBy(stranger, author)), [open, close].sort());
    assert.equal((await feed(friend)).cards.length, 2);
    await share(author, close, "private");
    assert.deepEqual(ids(await seenBy(stranger, author)), [open]);
    // A block hides everything, both ways.
    await rpc(author.client, "player_block", { p_name: stranger.name });
    assert.deepEqual(await seenBy(stranger, author), { status: "not_found" });
    assert.deepEqual(await seenBy(author, stranger), { status: "not_found" });
  });

  test("a chosen default is followed exactly: Everyone, Friends or Private", async () => {
    const author = await player(), stranger = await player();
    const confirmed: string[] = [];
    for (const audience of ["everyone", "friends", "private"]) {
      assert.deepEqual(await rpc(author.client, "sharing_prefs_set", { p_audience: audience }), { status: "ok", audience });
      const id = await capture(author, take(2));
      confirmed.push(id);
      assert.equal((await rpc(author.client, "capture_audience_get", { p_expedition: id })).audience, audience);
    }
    assert.deepEqual(ids(await seenBy(stranger, author)), [confirmed[0]]);
  });
});

async function finalizeEmpty(p: Player) {
  const id = randomUUID();
  const at = Date.now() - 1000;
  await rpc(admin, "finalize_expedition", {
    p_user: p.id, p_id: id, p_content_hash: "c".repeat(64), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
    p_started_at: at - 60_000, p_finished_at: at, p_distance_m: 100, p_accepted_samples: 5, p_rejected_samples: {},
    p_cells: [], p_received_at: null, p_capture: { rules: "capture-rules-v1", claimedAt: at, cells: [], loops: 0, rejected: {} },
  });
  return id;
}

describe("territory takeover events and push", () => {
  async function takeover(count = 4) {
    const loser = await player();
    const taker = await player();
    const cells = take(count);
    await capture(loser, cells, 60_000);
    const id = await capture(taker, cells, 1000);
    return { loser, taker, cells, id };
  }

  test("a takeover of several cells makes one grouped event, once even when retried", async () => {
    const { loser, taker, id } = await takeover(5);
    const events = (await inbox(loser, "territory")).events;
    assert.equal(events.length, 1);
    assert.equal(events[0].kind, "territory_loss");
    assert.equal(events[0].count, 5);
    assert.equal(events[0].actor, taker.name);
    assert.equal(events[0].at % 60_000, 0);
    // A retried commit finds the stored result and writes nothing more.
    const { data } = await admin.from("expeditions").select("*").eq("id", id).single();
    await rpc(admin, "finalize_expedition", {
      p_user: taker.id, p_id: id, p_content_hash: data.content_hash, p_mode: "walk", p_rules_version: data.rules_version,
      p_started_at: data.started_at, p_finished_at: data.finished_at, p_distance_m: 0, p_accepted_samples: 0, p_rejected_samples: {}, p_cells: [],
    });
    assert.equal((await inbox(loser, "territory")).events.length, 1);
    assert.equal((await inbox(taker)).events.filter((e: Result) => e.kind === "territory_loss").length, 0);
    // No position, time of walking or route anywhere in the payload.
    assert.deepEqual(Object.keys(events[0]).sort(), ["actor", "areaM2", "at", "count", "id", "kind", "look", "read"]);
    const detail = await rpc(loser.client, "territory_loss_detail", { p_event: events[0].id });
    assert.equal(detail.cells.length, 5);
    assert.ok(detail.cells.every((c: unknown[]) => c[1] === taker.name && c[2] === false));
    assert.equal((await rpc(taker.client, "territory_loss_detail", { p_event: events[0].id })).status, "not_found");
  });

  test("a blocked taker is not named", async () => {
    const { loser, taker } = await takeover(2);
    await rpc(loser.client, "player_block", { p_name: taker.name });
    const event = (await inbox(loser, "territory")).events[0];
    assert.equal(event.actor, null);
    assert.equal(event.count, 2);
  });

  test("reading marks events read and counts unread", async () => {
    const { loser } = await takeover(2);
    assert.equal(await rpc(loser.client, "inbox_unread") as unknown, 1);
    const id = (await inbox(loser)).events[0].id;
    assert.equal(await rpc(loser.client, "inbox_read", { p_ids: [id] }) as unknown, 0);
    assert.equal((await inbox(loser)).events[0].read, true);
  });

  const token = () => `ExponentPushToken[${randomUUID()}]`;
  const claimFor = async (p: Player) => {
    return (await claimOwn(admin, (t) => tokens.get(p.id)?.includes(t) ?? false)) as unknown as Result[];
  };
  const tokens = new Map<string, string[]>();
  async function register(p: Player) {
    const t = token();
    tokens.set(p.id, [...(tokens.get(p.id) ?? []), t]);
    assert.equal((await rpc(p.client, "push_token_register", { p_token: t, p_platform: "ios" })).status, "ok");
    return t;
  }
  const prefs = (p: Player, o: Partial<Record<string, unknown>> = {}) =>
    rpc(p.client, "notification_prefs_set", { p_push: true, p_territory: true, p_friends: true, p_quiet: false, p_quiet_start: 1320, p_quiet_end: 450, p_utc_offset: 0, ...o });

  test("push says only that something changed, with a deep link and no names or places", async () => {
    const { loser } = await takeover(3);
    await register(loser);
    const mine = await claimFor(loser);
    assert.equal(mine.length, 1);
    assert.equal(mine[0].body, "Part of your territory changed hands.");
    assert.match(mine[0].link, /^\/inbox\/[0-9a-f-]{36}$/);
    assert.equal(mine[0].badge, 1);
    // Claimed rows are leased: a second claim does not hand the same message out again.
    assert.equal((await claimFor(loser)).length, 0);
    await rpc(admin, "push_complete", { p_outbox: mine[0].outbox, p_ok: true });
    assert.equal((await inbox(loser)).events.length, 1);
  });

  const store: Store = {
    claim: async (limit) => (await rpc(admin, "push_claim", { p_limit: limit })) as unknown as ClaimedGroup[],
    complete: async (outbox, ok, error) => void (await rpc(admin, "push_complete", { p_outbox: outbox, p_ok: ok, p_error: error ?? null })),
    dropTokens: async (list) => void (await rpc(admin, "push_tokens_drop", { p_tokens: list })),
    saveTickets: async (tickets) => void (await rpc(admin, "push_tickets_save", { p_tickets: tickets })),
    dueReceipts: async (limit) => (await rpc(admin, "push_receipts_due", { p_limit: limit })) as unknown as { ticket: string; token: string }[],
    doneReceipts: async (tickets) => void (await rpc(admin, "push_receipts_done", { p_tickets: tickets })),
  };

  test("the delivery worker sends one generic message once, drops dead devices and never sends twice", async () => {
    const { loser } = await takeover(3);
    const good = await register(loser);
    const dead = await register(loser);
    const sent: ExpoMessage[] = [];
    const send = async (messages: ExpoMessage[]): Promise<ExpoTicket[]> =>
      messages.map((m) => {
        if (m.to === good || m.to === dead) sent.push(m);
        return m.to === dead ? { status: "error", message: "gone", details: { error: "DeviceNotRegistered" } } : { status: "ok", id: `tk-${m.to}` };
      });
    await runWorker(store, send);
    const mine = sent.filter((m) => m.to === good);
    assert.equal(mine.length, 1);
    assert.equal(mine[0].body, "Part of your territory changed hands.");
    assert.equal(mine[0].title, "Wayborn");
    assert.match(mine[0].data.path, /^\/inbox\/[0-9a-f-]{36}$/);
    assert.equal(mine[0].badge, 1);
    assert.doesNotMatch(JSON.stringify(mine[0]), new RegExp(loser.name));
    const { data: rows } = await admin.from("push_outbox").select("status").eq("user_id", loser.id);
    assert.deepEqual(rows!.map((r) => r.status), ["sent"]);
    const { data: toks } = await admin.from("push_tokens").select("token, revoked_at").in("token", [good, dead]);
    assert.ok(toks!.find((t) => t.token === dead)!.revoked_at);
    assert.equal(toks!.find((t) => t.token === good)!.revoked_at, null);
    // A second round finds nothing to send.
    await runWorker(store, send);
    assert.equal(sent.filter((m) => m.to === good).length, 1);
    assert.equal((await inbox(loser)).events.length, 1);
  });

  test("a push service outage keeps the notification for a retry", async () => {
    const { loser } = await takeover(2);
    const t = await register(loser);
    const report = await runWorker(store, async (messages) => {
      if (messages.some((m) => m.to === t)) throw new Error("push service 503");
      return messages.map(() => ({ status: "ok" as const }));
    });
    assert.ok(report.failed >= 1);
    const { data } = await admin.from("push_outbox").select("status, attempts, last_error").eq("user_id", loser.id).single();
    assert.deepEqual([data!.status, data!.attempts], ["pending", 1]);
    assert.match(data!.last_error, /503/);
  });

  test("delivery receipts drop devices the service reports unregistered and keep unanswered tickets", async () => {
    const { loser } = await takeover(2);
    const stale = await register(loser);
    const fine = await register(loser);
    const waiting = await register(loser);
    const send = async (messages: ExpoMessage[]): Promise<ExpoTicket[]> => messages.map((m) => ({ status: "ok" as const, id: `tk-${m.to}` }));
    await runWorker(store, send);
    const ids = [stale, fine, waiting].map((t) => `tk-${t}`);
    const stored = async () => (await admin.from("push_tickets").select("ticket").in("ticket", ids)).data!.map((r) => r.ticket).sort();
    assert.deepEqual(await stored(), [...ids].sort());
    // Too early: nothing is asked for yet.
    let asked: string[] = [];
    const receipts = async (list: string[]): Promise<Record<string, Receipt>> => {
      asked = list;
      return Object.fromEntries(list.flatMap((id) => (id === `tk-${stale}` ? [[id, { status: "error", details: { error: "DeviceNotRegistered" } } as Receipt]] : id === `tk-${fine}` ? [[id, { status: "ok" } as Receipt]] : [])));
    };
    await runWorker(store, send, receipts);
    assert.deepEqual(asked.filter((id) => ids.includes(id)), []);
    // Fifteen minutes on, they are checked.
    await admin.from("push_tickets").update({ created_at: new Date(Date.now() - 20 * 60_000).toISOString() }).in("ticket", ids);
    const report = await runWorker(store, send, receipts);
    assert.ok(report.receipts >= 2);
    assert.deepEqual(await stored(), [`tk-${waiting}`]); // unanswered stays
    const { data: toks } = await admin.from("push_tokens").select("token, revoked_at").in("token", [stale, fine, waiting]);
    assert.ok(toks!.find((t) => t.token === stale)!.revoked_at);
    assert.equal(toks!.find((t) => t.token === fine)!.revoked_at, null);
    // The unanswered ticket is leased for a while, so a second worker does not ask again at once.
    asked = [];
    await runWorker(store, send, receipts);
    assert.ok(!asked.includes(`tk-${waiting}`));
    // After 24 hours the service has forgotten it, so it is forgotten here too.
    await admin.from("push_tickets").update({ created_at: new Date(Date.now() - 25 * 3_600_000).toISOString() }).eq("ticket", `tk-${waiting}`);
    await runWorker(store, send, receipts);
    assert.deepEqual(await stored(), []);
  });

  test("a failed delivery is retried later and never duplicates the inbox event", async () => {
    const { loser } = await takeover(3);
    await register(loser);
    const first = await claimFor(loser);
    await rpc(admin, "push_complete", { p_outbox: first[0].outbox, p_ok: false, p_error: "timeout" });
    const { data } = await admin.from("push_outbox").select("*").eq("user_id", loser.id);
    assert.equal(data!.length, 1);
    assert.equal(data![0].status, "pending");
    assert.equal(data![0].attempts, 1);
    assert.equal((await inbox(loser)).events.length, 1);
  });

  test("a token moved to another account is never used for the old account", async () => {
    const { loser } = await takeover(2);
    const other = await player();
    const t = await register(loser);
    tokens.set(other.id, [t]);
    assert.equal((await rpc(other.client, "push_token_register", { p_token: t, p_platform: "ios" })).status, "ok");
    assert.equal((await claimFor(loser)).length, 0);
    assert.equal((await inbox(loser)).events.length, 1); // the inbox stays the truth
    const { data } = await admin.from("push_outbox").select("status").eq("user_id", loser.id);
    assert.equal(data![0].status, "skipped");
  });

  test("signing out revokes the token for later pushes", async () => {
    const { loser } = await takeover(2);
    const t = await register(loser);
    assert.equal((await rpc(loser.client, "push_token_revoke", { p_token: t })).status, "ok");
    assert.equal((await claimFor(loser)).length, 0);
    const other = await player();
    assert.equal((await rpc(other.client, "push_token_revoke", { p_token: t })).status, "ok"); // someone else's token: no effect
    const { data } = await admin.from("push_tokens").select("revoked_at, user_id").eq("token", t).single();
    assert.equal(data!.user_id, loser.id);
    assert.ok(data!.revoked_at);
  });

  test("quiet hours hold push and category switches skip it, while the inbox keeps the event", async () => {
    const quiet = await takeover(2);
    await register(quiet.loser);
    // A quiet window that contains the present moment, whatever the clock: the whole day except the next minute.
    const minute = Math.floor(Date.now() / 60000) % 1440;
    await prefs(quiet.loser, { p_quiet: true, p_quiet_start: (minute + 2) % 1440, p_quiet_end: (minute + 1) % 1440 });
    assert.equal((await claimFor(quiet.loser)).length, 0);
    const { data } = await admin.from("push_outbox").select("status, next_attempt_at").eq("user_id", quiet.loser.id).single();
    assert.equal(data!.status, "pending");
    assert.ok(new Date(data!.next_attempt_at).getTime() > Date.now());
    assert.equal((await inbox(quiet.loser)).events.length, 1);

    const off = await takeover(2);
    await register(off.loser);
    await prefs(off.loser, { p_territory: false });
    assert.equal((await claimFor(off.loser)).length, 0);
    assert.equal((await admin.from("push_outbox").select("status").eq("user_id", off.loser.id).single()).data!.status, "skipped");
    assert.equal((await inbox(off.loser)).events.length, 1);
    assert.equal((await rpc(off.loser.client, "notification_prefs_set", { p_push: true, p_territory: true, p_friends: true, p_quiet: true, p_quiet_start: 2000, p_quiet_end: 1, p_utc_offset: 0 })).status, "invalid");
  });

  test("a reset makes no per-cell events", async () => {
    const a = await player();
    const b = await player();
    const cellsA = take(6);
    const cellsB = take(6);
    await capture(a, cellsA, 5000);
    await capture(b, cellsB, 5000);
    const season = `s${randomUUID().slice(0, 8)}`;
    const notified = await rpc(admin, "territory_reset", { p_season: season, p_cells: [...cellsA, ...cellsB] });
    assert.equal(notified as unknown, 2);
    for (const p of [a, b]) {
      const events = (await inbox(p, "territory")).events;
      assert.deepEqual(events.map((e: Result) => e.kind), ["territory_reset"]);
      assert.equal(events[0].season, season);
    }
    assert.equal((await admin.from("territory").select("cell").in("cell", cellsA)).data!.length, 0);
  });

  test("friend requests reach the inbox with their state and accept from it", async () => {
    const a = await player();
    const b = await player();
    const sent = await rpc(a.client, "friend_request", { p_name: b.name });
    const event = (await inbox(b, "friends")).events[0];
    assert.deepEqual([event.kind, event.actor, event.state], ["friend_request", a.name, "pending"]);
    await rpc(b.client, "friend_respond", { p_friendship: sent.friendshipId, p_accept: true });
    assert.equal((await inbox(b, "friends")).events[0].state, "accepted");
    assert.equal((await inbox(a, "friends")).events[0].kind, "friend_accepted");
  });
});

test("shared duration excludes pauses and remains correct across chunks", async () => {
  const author = await player(),
    reader = await player();
  await befriend(author, reader);
  const id = randomUUID(),
    start = Date.now() - 600000;
  // Two minutes of activity separated by eight minutes without a track.
  const samples = Array.from({ length: 26 }, (_, i) => [
    i,
    i < 13 ? 0 : 2,
    46,
    14,
    4,
    start + (i < 13 ? i * 5000 : 540000 + (i - 13) * 5000),
  ]);
  for (const [index, part] of [samples.slice(0, 6), samples.slice(6)].entries()) {
    await rpc(admin, "stage_chunk", {
      p_user: author.id,
      p_expedition: id,
      p_index: index,
      p_first_sequence: part[0][0],
      p_sha256: String(index + 1).repeat(64),
      p_samples: part,
      p_cells: [],
      p_state: {},
    });
  }
  await rpc(admin, "finalize_expedition", {
    p_user: author.id,
    p_id: id,
    p_content_hash: "d".repeat(64),
    p_mode: "walk",
    p_rules_version: "h3-walk-segments-v1",
    p_started_at: start,
    p_finished_at: start + 600000,
    p_distance_m: 0,
    p_accepted_samples: 2,
    p_rejected_samples: {},
    p_cells: [],
    p_received_at: null,
  });
  assert.equal((await share(author, id)).status, "ok");
  assert.equal((await feed(reader)).cards[0].minutes, 2);
});
