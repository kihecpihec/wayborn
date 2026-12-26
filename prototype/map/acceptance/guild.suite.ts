import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { after, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { gridDisk, latLngToCell } from "h3-js";
import { claimOwn } from "./pushClaim.ts";

// Database-layer tests for M7 (guilds) against the real local Supabase. Expected values come from D26 and
// docs/m7-guilds.md, never from the functions under test. The suite is deliberately small in memory: a handful of
// players, a bounded cell pool and one 30-member guild built in parallel batches of ten.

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

// Synthetic cells in the South Pacific, away from the other suites (territory is shared between players).
const pool = gridDisk(latLngToCell(-50, -130, 11), 40).sort();
let next = 0;
const take = (count: number) => {
  assert.ok(next + count <= pool.length, "cell pool exhausted");
  return pool.slice(next, (next += count));
};

type Result = Record<string, any>;
type Player = { id: string; name: string; client: SupabaseClient };
const created: string[] = [];
async function player(): Promise<Player> {
  const email = `${randomUUID()}@example.test`;
  const password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  assert.ifError(error);
  created.push(data.user!.id);
  const client = createClient(url, status.PUBLISHABLE_KEY, options);
  assert.ifError((await client.auth.signInWithPassword({ email, password })).error);
  const name = `G${randomUUID().replace(/-/g, "").slice(0, 10)}`;
  assert.equal((await client.rpc("set_display_name", { p_name: name })).data.status, "ok");
  return { id: data.user!.id, name, client };
}
after(async () => {
  for (const id of created) await admin.auth.admin.deleteUser(id);
  assert.ok(process.memoryUsage().heapUsed < 400 * 1024 * 1024, "the guild suite stayed within its memory budget");
});
async function rpc(client: SupabaseClient, name: string, args?: Record<string, unknown>): Promise<Result> {
  const { data, error } = await client.rpc(name, args);
  assert.ifError(error);
  return data as Result;
}
const guildName = () => `Gd${randomUUID().replace(/-/g, "").slice(0, 8)}`;
async function makeGuild(leader: Player, policy: "request" | "open" = "request", name = guildName()) {
  const res = await rpc(leader.client, "guild_create", { p_name: name, p_description: "We walk at dusk.", p_emblem: "heron", p_policy: policy });
  assert.equal(res.status, "ok", JSON.stringify(res));
  return { id: res.guildId as string, name };
}
async function join(guildId: string, leader: Player, p: Player, role?: "officer") {
  const g = await rpc(leader.client, "guild_view", { p_guild: guildId });
  if (g.guild.policy === "open") assert.equal((await rpc(p.client, "guild_request", { p_guild: guildId })).status, "joined");
  else {
    const req = await rpc(p.client, "guild_request", { p_guild: guildId });
    assert.equal(req.status, "requested");
    assert.equal((await rpc(leader.client, "guild_request_respond", { p_request: req.requestId, p_accept: true })).status, "accepted");
  }
  if (role) assert.equal((await rpc(leader.client, "guild_role_set", { p_name: p.name, p_role: role })).status, "ok");
}
async function capture(p: Player, cells: string[], ago = 5000): Promise<string> {
  const id = randomUUID();
  const at = Date.now() - ago;
  await rpc(admin, "finalize_expedition", {
    p_user: p.id, p_id: id, p_content_hash: "c".repeat(64), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
    p_started_at: at - 1_800_000, p_finished_at: at, p_distance_m: 900, p_accepted_samples: 12, p_rejected_samples: {},
    p_cells: [], p_received_at: null,
    p_capture: { rules: "capture-rules-v1", claimedAt: at, cells, loops: 1, rejected: {} },
  });
  return id;
}
const befriend = async (a: Player, b: Player) => {
  const sent = await rpc(a.client, "friend_request", { p_name: b.name });
  assert.equal((await rpc(b.client, "friend_respond", { p_friendship: sent.friendshipId, p_accept: true })).status, "friends");
};
const ageExit = (p: Player) => admin.from("guild_exits").update({ left_at: new Date(Date.now() - 25 * 3_600_000).toISOString() }).eq("user_id", p.id);
const state = (p: Player) => rpc(p.client, "guild_state");

describe("creating a guild", () => {
  test("a player with a display name creates one guild and becomes its Leader", async () => {
    const a = await player();
    const { id, name } = await makeGuild(a);
    const s = await state(a);
    assert.equal(s.role, "leader");
    assert.equal(s.guild.id, id);
    assert.equal(s.guild.members, 1);
    assert.equal(s.guild.leader.name, a.name);
    assert.equal(s.guild.areaM2, 0);
    // One guild per player, and the name is unique ignoring case.
    assert.equal((await rpc(a.client, "guild_create", { p_name: guildName(), p_description: "", p_emblem: "ember", p_policy: "open" })).status, "in_guild");
    const b = await player();
    assert.equal((await rpc(b.client, "guild_create", { p_name: name.toUpperCase(), p_description: "", p_emblem: "ember", p_policy: "open" })).status, "taken");
    assert.equal((await rpc(b.client, "guild_name_check", { p_name: name.toLowerCase() })).status, "taken");
    assert.equal((await rpc(b.client, "guild_name_check", { p_name: guildName() })).status, "ok");
  });

  test("invalid names, descriptions, emblems and unnamed players are refused", async () => {
    const a = await player();
    const bad = ["ab", "x".repeat(25), "-Heron", "Heron ", "He  ron", "Her<on>", ""];
    for (const n of bad) {
      assert.equal((await rpc(a.client, "guild_create", { p_name: n, p_description: "", p_emblem: "heron", p_policy: "open" })).status, "invalid", n);
    }
    assert.equal((await rpc(a.client, "guild_create", { p_name: guildName(), p_description: "d".repeat(141), p_emblem: "heron", p_policy: "open" })).status, "invalid");
    assert.equal((await rpc(a.client, "guild_create", { p_name: guildName(), p_description: "", p_emblem: "dragon", p_policy: "open" })).status, "invalid");
    assert.equal((await rpc(a.client, "guild_create", { p_name: guildName(), p_description: "", p_emblem: "heron", p_policy: "anyone" })).status, "invalid");
    const email = `${randomUUID()}@example.test`;
    const password = randomUUID();
    const { data } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    created.push(data.user!.id);
    const nameless = createClient(url, status.PUBLISHABLE_KEY, options);
    await nameless.auth.signInWithPassword({ email, password });
    assert.equal((await rpc(nameless, "guild_create", { p_name: guildName(), p_description: "", p_emblem: "heron", p_policy: "open" })).status, "no_display_name");
    assert.equal((await state(a)).guild, null);
  });

  test("a disbanded guild frees its name", async () => {
    const a = await player();
    const { name } = await makeGuild(a);
    assert.equal((await rpc(a.client, "guild_disband")).status, "ok");
    const b = await player();
    assert.equal((await rpc(b.client, "guild_create", { p_name: name, p_description: "", p_emblem: "heron", p_policy: "open" })).status, "ok");
  });
});

describe("joining", () => {
  test("a request guild holds a request that only staff decide; an open guild admits at once", async () => {
    const lead = await player();
    const officer = await player();
    const member = await player();
    const asker = await player();
    const { id } = await makeGuild(lead);
    await join(id, lead, officer, "officer");
    await join(id, lead, member);
    const req = await rpc(asker.client, "guild_request", { p_guild: id });
    assert.equal(req.status, "requested");
    assert.equal((await rpc(asker.client, "guild_request", { p_guild: id })).requestId, req.requestId, "a repeated request is the same request");
    assert.equal((await state(asker)).guild, null);
    assert.equal((await state(asker)).pending.length, 1);
    // Members cannot see or decide; staff can.
    assert.equal((await rpc(member.client, "guild_requests_view")).status, "forbidden");
    assert.equal((await rpc(member.client, "guild_request_respond", { p_request: req.requestId, p_accept: true })).status, "forbidden");
    assert.equal((await state(asker)).guild, null);
    const seen = await rpc(officer.client, "guild_requests_view");
    assert.deepEqual(seen.requests.map((r: Result) => r.name), [asker.name]);
    assert.equal((await rpc(officer.client, "guild_request_respond", { p_request: req.requestId, p_accept: true })).status, "accepted");
    assert.equal((await state(asker)).role, "member");
    // Staff were told once each.
    const events = await admin.from("inbox_events").select("user_id").eq("kind", "guild_request").eq("actor_id", asker.id);
    assert.deepEqual(events.data!.map((e) => e.user_id).sort(), [lead.id, officer.id].sort());

    const open = await player();
    const { id: openId } = await makeGuild(open, "open");
    const walker = await player();
    assert.equal((await rpc(walker.client, "guild_request", { p_guild: openId })).status, "joined");
    assert.equal((await state(walker)).guild.id, openId);
    assert.equal((await rpc(walker.client, "guild_request", { p_guild: id })).status, "in_guild");
  });

  test("declining keeps the player out and a cancelled or answered request cannot be answered again", async () => {
    const lead = await player();
    const asker = await player();
    const { id } = await makeGuild(lead);
    const req = await rpc(asker.client, "guild_request", { p_guild: id });
    assert.equal((await rpc(lead.client, "guild_request_respond", { p_request: req.requestId, p_accept: false })).status, "declined");
    assert.equal((await rpc(lead.client, "guild_request_respond", { p_request: req.requestId, p_accept: true })).status, "not_found");
    assert.equal((await state(asker)).guild, null);
    const second = await rpc(asker.client, "guild_request", { p_guild: id });
    assert.equal((await rpc(asker.client, "guild_request_cancel", { p_request: second.requestId })).status, "ok");
    assert.equal((await rpc(lead.client, "guild_request_respond", { p_request: second.requestId, p_accept: true })).status, "not_found");
  });

  test("a guild holds at most 30 members, even when two players join at once", async () => {
    const lead = await player();
    const { id } = await makeGuild(lead, "open");
    const members: Player[] = [];
    for (let batch = 0; batch < 3; batch++) {
      const group = await Promise.all(Array.from({ length: batch === 2 ? 9 : 10 }, () => player()));
      members.push(...group);
      for (const p of group.slice(0, batch === 2 ? 9 : 10)) {
        // 29 joins; the leader is the 30th member.
        assert.equal((await rpc(p.client, "guild_request", { p_guild: id })).status, "joined");
      }
    }
    assert.equal((await rpc(lead.client, "guild_view", { p_guild: id })).guild.members, 30);
    const late = await Promise.all([player(), player()]);
    const results = await Promise.all(late.map((p) => rpc(p.client, "guild_request", { p_guild: id })));
    assert.deepEqual(results.map((r) => r.status), ["full", "full"]);
    // Make room, then race two for the single free place.
    assert.equal((await rpc(lead.client, "guild_remove", { p_name: members[0].name })).status, "ok");
    const racers = await Promise.all([player(), player()]);
    const race = await Promise.all(racers.map((p) => rpc(p.client, "guild_request", { p_guild: id })));
    assert.deepEqual(race.map((r) => r.status).sort(), ["full", "joined"]);
    assert.equal((await rpc(lead.client, "guild_view", { p_guild: id })).guild.members, 30);
  });

  test("invitations: only staff invite, only friends can be invited, only the invitee answers", async () => {
    const lead = await player();
    const officer = await player();
    const member = await player();
    const friend = await player();
    const stranger = await player();
    const other = await player();
    const { id } = await makeGuild(lead);
    await join(id, lead, officer, "officer");
    await join(id, lead, member);
    await befriend(officer, friend);
    await befriend(member, other);
    assert.equal((await rpc(member.client, "guild_invite", { p_name: other.name })).status, "forbidden");
    assert.equal((await rpc(officer.client, "guild_invite", { p_name: stranger.name })).status, "not_friend");
    const sent = await rpc(officer.client, "guild_invite", { p_name: friend.name });
    assert.equal(sent.status, "invited");
    assert.equal((await rpc(officer.client, "guild_invite", { p_name: friend.name })).inviteId, sent.inviteId);
    assert.equal((await state(friend)).invites.length, 1);
    assert.equal((await state(friend)).invites[0].by, officer.name);
    assert.equal((await rpc(stranger.client, "guild_invite_respond", { p_invite: sent.inviteId, p_accept: true })).status, "not_found");
    assert.equal((await state(stranger)).guild, null);
    const answers = await Promise.all([1, 2].map(() => rpc(friend.client, "guild_invite_respond", { p_invite: sent.inviteId, p_accept: true })));
    assert.deepEqual(answers.map((a) => a.status).sort(), ["joined", "not_found"]);
    assert.equal((await rpc(lead.client, "guild_view", { p_guild: id })).guild.members, 4);
    // A declined invitation joins nobody; a cancelled one cannot be accepted.
    const other2 = await player();
    await befriend(officer, other2);
    const second = await rpc(officer.client, "guild_invite", { p_name: other2.name });
    assert.equal((await rpc(other2.client, "guild_invite_respond", { p_invite: second.inviteId, p_accept: false })).status, "declined");
    assert.equal((await state(other2)).guild, null);
    const third = await rpc(officer.client, "guild_invite", { p_name: other2.name });
    assert.equal((await rpc(officer.client, "guild_invite_cancel", { p_invite: third.inviteId })).status, "ok");
    assert.equal((await rpc(other2.client, "guild_invite_respond", { p_invite: third.inviteId, p_accept: true })).status, "not_found");
    const events = await admin.from("inbox_events").select("user_id, kind").eq("kind", "guild_invite").eq("user_id", friend.id);
    assert.equal(events.data!.length, 1);
  });

  test("TEAM-18 friends who are in a guild are named to the staff, and only to them", async () => {
    const lead = await player(), mate = await player(), rival = await player(), free = await player(), stranger = await player(), blocked = await player();
    const { id } = await makeGuild(lead);
    await join(id, lead, mate);
    for (const other of [rival, stranger, blocked]) await makeGuild(other);
    for (const friend of [mate, rival, free, blocked]) await befriend(lead, friend);
    await befriend(mate, rival);
    await rpc(blocked.client, "player_block", { p_name: lead.name });
    const names = async () => (await rpc(lead.client, "guild_requests_view")).inGuild;
    assert.deepEqual([...(await names())].sort(), [mate.name, rival.name].sort(), "no strangers, nobody without a guild and nobody blocked");
    assert.deepEqual(await rpc(mate.client, "guild_requests_view"), { status: "forbidden" });
    // The list follows: someone who left can be invited again, and the server refuses anyone who is in a guild.
    assert.equal((await rpc(lead.client, "guild_invite", { p_name: mate.name })).status, "in_guild");
    await rpc(rival.client, "guild_disband");
    assert.deepEqual(await names(), [mate.name]);
    assert.equal((await rpc(lead.client, "guild_invite", { p_name: rival.name })).status, "invited");
  });

  test("joining one guild withdraws the player's other requests and invitations", async () => {
    const l1 = await player();
    const l2 = await player();
    const p = await player();
    const g1 = await makeGuild(l1);
    const g2 = await makeGuild(l2);
    await befriend(l1, p);
    const invite = await rpc(l1.client, "guild_invite", { p_name: p.name });
    const req = await rpc(p.client, "guild_request", { p_guild: g2.id });
    assert.equal((await rpc(p.client, "guild_invite_respond", { p_invite: invite.inviteId, p_accept: true })).status, "joined");
    assert.equal((await rpc(l2.client, "guild_request_respond", { p_request: req.requestId, p_accept: true })).status, "not_found");
    assert.equal((await state(p)).guild.id, g1.id);
  });
});

describe("roles", () => {
  async function squad() {
    const lead = await player();
    const officer = await player();
    const m1 = await player();
    const m2 = await player();
    const g = await makeGuild(lead);
    await join(g.id, lead, officer, "officer");
    await join(g.id, lead, m1);
    await join(g.id, lead, m2);
    return { lead, officer, m1, m2, g };
  }
  const roleOf = async (viewer: Player, g: string, who: Player) =>
    (await rpc(viewer.client, "guild_view", { p_guild: g })).roster.find((r: Result) => r.name === who.name).role;

  test("only the Leader changes roles, transfers, edits and disbands; unauthorized attempts change nothing", async () => {
    const { lead, officer, m1, m2, g } = await squad();
    for (const actor of [officer, m1]) {
      assert.equal((await rpc(actor.client, "guild_role_set", { p_name: m2.name, p_role: "officer" })).status, "forbidden");
      assert.equal((await rpc(actor.client, "guild_transfer", { p_name: m2.name })).status, "forbidden");
      assert.equal((await rpc(actor.client, "guild_edit", { p_description: "x", p_emblem: "ember", p_policy: "open" })).status, "forbidden");
      assert.equal((await rpc(actor.client, "guild_disband")).status, "forbidden");
    }
    const view = await rpc(lead.client, "guild_view", { p_guild: g.id });
    assert.equal(view.guild.description, "We walk at dusk.");
    assert.equal(view.guild.policy, "request");
    assert.equal(await roleOf(lead, g.id, m2), "member");
    assert.equal((await rpc(lead.client, "guild_role_set", { p_name: m2.name, p_role: "officer" })).status, "ok");
    assert.equal(await roleOf(lead, g.id, m2), "officer");
    assert.equal((await rpc(lead.client, "guild_role_set", { p_name: m2.name, p_role: "leader" })).status, "invalid");
    assert.equal((await rpc(lead.client, "guild_edit", { p_description: "New", p_emblem: "ember", p_policy: "open" })).status, "ok");
    const after = await rpc(lead.client, "guild_view", { p_guild: g.id });
    assert.deepEqual([after.guild.description, after.guild.emblem, after.guild.policy], ["New", "ember", "open"]);
    assert.equal((await rpc(lead.client, "guild_transfer", { p_name: m1.name })).status, "ok");
    assert.equal(await roleOf(m1, g.id, m1), "leader");
    assert.equal(await roleOf(m1, g.id, lead), "officer");
    assert.equal((await rpc(lead.client, "guild_disband")).status, "forbidden");
  });

  test("an Officer removes only Members; the Leader removes anyone but themselves; a Member removes nobody", async () => {
    const { lead, officer, m1, m2 } = await squad();
    assert.equal((await rpc(m1.client, "guild_remove", { p_name: m2.name })).status, "forbidden");
    assert.equal((await rpc(officer.client, "guild_remove", { p_name: lead.name })).status, "forbidden");
    assert.equal((await rpc(lead.client, "guild_remove", { p_name: lead.name })).status, "forbidden");
    assert.equal((await rpc(officer.client, "guild_remove", { p_name: m2.name })).status, "ok");
    assert.equal((await state(m2)).guild, null);
    assert.equal((await rpc(lead.client, "guild_remove", { p_name: officer.name })).status, "ok");
    assert.equal((await state(officer)).guild, null);
    assert.equal((await state(m1)).guild.members, 2);
  });

  test("a Leader cannot leave before transferring; a lone Leader leaving disbands the guild", async () => {
    const { lead, m1, g } = await squad();
    assert.equal((await rpc(lead.client, "guild_leave")).status, "transfer_first");
    assert.equal((await state(lead)).role, "leader");
    assert.equal((await rpc(m1.client, "guild_leave")).status, "ok");
    const solo = await player();
    const { id } = await makeGuild(solo);
    assert.equal((await rpc(solo.client, "guild_leave")).status, "ok");
    assert.equal((await rpc(lead.client, "guild_view", { p_guild: id })).status, "not_found");
    assert.equal((await rpc(lead.client, "guild_view", { p_guild: g.id })).status, "ok");
  });

  test("at most five Officers", async () => {
    const lead = await player();
    const g = await makeGuild(lead, "open");
    const six = await Promise.all(Array.from({ length: 6 }, () => player()));
    for (const p of six) await rpc(p.client, "guild_request", { p_guild: g.id });
    for (const p of six.slice(0, 5)) assert.equal((await rpc(lead.client, "guild_role_set", { p_name: p.name, p_role: "officer" })).status, "ok");
    assert.equal((await rpc(lead.client, "guild_role_set", { p_name: six[5].name, p_role: "officer" })).status, "officer_limit");
  });

  test("changing the Walker, Runner or Cyclist badge changes no permission and no contribution", async () => {
    const { lead, m1, g } = await squad();
    const cells = take(3);
    await capture(m1, cells);
    const before = (await rpc(m1.client, "guild_view", { p_guild: g.id })).roster.find((r: Result) => r.you);
    assert.equal(before.specialization, "walker");
    assert.equal((await rpc(m1.client, "guild_specialization_set", { p_value: "cyclist" })).status, "ok");
    assert.equal((await rpc(m1.client, "guild_specialization_set", { p_value: "flyer" })).status, "invalid");
    const after = (await rpc(m1.client, "guild_view", { p_guild: g.id })).roster.find((r: Result) => r.you);
    assert.deepEqual([after.specialization, after.role, after.areaM2], ["cyclist", "member", before.areaM2]);
    assert.equal(after.areaM2, 3 * 2150);
    assert.equal((await rpc(m1.client, "guild_remove", { p_name: lead.name })).status, "forbidden");
    assert.equal((await state(lead)).guild.mix.cyclist, 1);
  });
});

describe("leaving, removal and the wait", () => {
  test("leaving or removal imposes a 24-hour wait, disbanding does not, and a removed member loses private data at once", async () => {
    const lead = await player();
    const leaver = await player();
    const removed = await player();
    const other = await player();
    const g = await makeGuild(lead);
    const other2 = await makeGuild(other);
    await join(g.id, lead, leaver);
    await join(g.id, lead, removed);
    await capture(removed, take(2));
    // The removed member sees the roster and guild ground until removed.
    assert.equal((await rpc(removed.client, "guild_view", { p_guild: g.id })).roster.length, 3);
    assert.equal((await rpc(removed.client, "guild_territory")).cells.length, 2);
    assert.equal((await rpc(lead.client, "guild_remove", { p_name: removed.name })).status, "ok");
    assert.equal((await rpc(leaver.client, "guild_leave")).status, "ok");
    for (const p of [removed, leaver]) {
      assert.ok((await rpc(p.client, "guild_view", { p_guild: g.id })).roster == null);
      assert.equal((await rpc(p.client, "guild_territory")).status, "not_member");
      assert.equal((await rpc(p.client, "guild_requests_view")).status, "forbidden");
      const s = await state(p);
      assert.equal(s.guild, null);
      assert.ok(s.waitMs > 23 * 3_600_000 && s.waitMs <= 24 * 3_600_000);
      assert.equal((await rpc(p.client, "guild_request", { p_guild: other2.id })).status, "wait");
      assert.equal((await rpc(p.client, "guild_create", { p_name: guildName(), p_description: "", p_emblem: "heron", p_policy: "open" })).status, "wait");
    }
    // Their own ground is theirs again, and discovery was never touched.
    assert.equal((await admin.from("territory").select("cell").eq("owner_id", removed.id)).data!.length, 2);
    await ageExit(removed);
    const again = await rpc(removed.client, "guild_request", { p_guild: other2.id });
    assert.equal(again.status, "requested");
    assert.equal((await state(removed)).waitMs, 0);

    // A disbanded guild's members are free at once.
    const m = await player();
    await join(g.id, lead, m);
    assert.equal((await rpc(lead.client, "guild_disband")).status, "ok");
    assert.equal((await state(m)).waitMs, 0);
    assert.equal((await state(m)).guild, null);
    assert.equal((await rpc(m.client, "guild_request", { p_guild: other2.id })).status, "requested");
  });

  test("the removed player is told once, without the remover's name", async () => {
    const lead = await player();
    const m = await player();
    const g = await makeGuild(lead);
    await join(g.id, lead, m);
    await rpc(lead.client, "guild_remove", { p_name: m.name });
    const events = (await rpc(m.client, "inbox_view", { p_kind: "guild" })).events.filter((e: Result) => e.kind === "guild_removed");
    assert.equal(events.length, 1);
    assert.equal(events[0].actor, null);
    assert.equal(events[0].guild, g.name);
  });
});

describe("territory and contribution", () => {
  test("the area counts each cell once, contributions follow ownership and a leaver's ground moves to no one", async () => {
    const lead = await player();
    const b = await player();
    const c = await player();
    const g = await makeGuild(lead);
    await join(g.id, lead, b);
    await join(g.id, lead, c);
    const a = take(4);
    const bOnly = take(3);
    await capture(lead, a, 60_000);
    await capture(b, bOnly, 50_000);
    // b's loop overlaps two of the lead's cells. D27: ground held by a fellow member is protected, so the overlap stays with
    // the lead and every cell is counted once, under its holder.
    await capture(b, a.slice(0, 2), 40_000);
    const view = await rpc(lead.client, "guild_view", { p_guild: g.id });
    const byName = Object.fromEntries(view.roster.map((r: Result) => [r.name, r.areaM2]));
    assert.deepEqual([byName[lead.name], byName[b.name], byName[c.name]], [4 * 2150, 3 * 2150, 0]);
    assert.equal(view.guild.areaM2, 7 * 2150);
    assert.equal(view.roster.reduce((s: number, r: Result) => s + r.areaM2, 0), view.guild.areaM2);
    // Ground does move when someone outside the guild takes it: the contribution follows the owner.
    const outsider = await player();
    await capture(outsider, a.slice(0, 1), 30_000);
    const moved = await rpc(lead.client, "guild_view", { p_guild: g.id });
    assert.equal(moved.guild.areaM2, 6 * 2150);
    assert.equal(moved.roster.find((r: Result) => r.name === lead.name).areaM2, 3 * 2150);
    // b leaves: their ground leaves the guild, stays b's, and nobody else gains it.
    await rpc(b.client, "guild_leave");
    const after = await rpc(lead.client, "guild_view", { p_guild: g.id });
    assert.equal(after.guild.areaM2, 3 * 2150);
    assert.equal(after.roster.find((r: Result) => r.name === lead.name).areaM2, 3 * 2150);
    assert.equal((await admin.from("territory").select("cell").eq("owner_id", b.id)).data!.length, 3);
  });

  test("two guilds each see only their own ground, and only inside their own revealed map", async () => {
    const l1 = await player();
    const m1 = await player();
    const l2 = await player();
    const g1 = await makeGuild(l1);
    const g2 = await makeGuild(l2);
    await join(g1.id, l1, m1);
    const c1 = take(3);
    const c2 = take(2);
    const unrevealed = take(2);
    await capture(l1, c1);
    await capture(l2, c2);
    await capture(m1, unrevealed);
    const territory = await rpc(l1.client, "guild_territory");
    // l1 revealed only l1's captures; m1's ground is the guild's but not yet on l1's map.
    assert.deepEqual(territory.cells.map((c: unknown[]) => c[0]).sort(), [...c1].sort());
    assert.equal(territory.totalM2, 5 * 2150);
    assert.equal((await rpc(m1.client, "guild_territory")).cells.length, 2);
    assert.equal((await rpc(l2.client, "guild_territory")).cells.length, 2);
    assert.equal((await rpc(l2.client, "guild_view", { p_guild: g2.id })).guild.areaM2, 2 * 2150);
  });

  test("TEAM-23 the guild's map holds the ground of every member in their color, drawn without saying where it is", async () => {
    const [lead, mate, blocked, outsider] = [await player(), await player(), await player(), await player()];
    const g = await makeGuild(lead);
    for (const p of [mate, blocked]) await join(g.id, lead, p);
    await capture(lead, take(2));
    await capture(mate, take(4));
    await capture(blocked, take(3));
    await capture(outsider, take(5));
    assert.equal((await rpc(mate.client, "flag_save", { p_flag: "pink" })).status, "ok");
    assert.equal((await rpc(blocked.client, "flag_save", { p_flag: "gold" })).status, "ok");
    assert.equal((await rpc(lead.client, "player_block", { p_name: blocked.name })).status, "ok");
    const map = async (p?: Player) => {
      const token = p ? (await p.client.auth.getSession()).data.session!.access_token : "nobody";
      const response = await fetch(`${url}/functions/v1/guild-map`, { method: "POST", headers: { Authorization: `Bearer ${token}`, apikey: status.PUBLISHABLE_KEY } });
      return { status: response.status, text: await response.text() };
    };
    const answer = await map(lead);
    assert.equal(answer.status, 200, answer.text);
    const { members, wall, table } = JSON.parse(answer.text);
    // Most ground first. The leader never went where the others hold theirs. No color across a block.
    assert.deepEqual(members, [
      { name: mate.name, you: false, areaM2: 4 * 2150, flag: "pink" },
      { name: blocked.name, you: false, areaM2: 3 * 2150, flag: null },
      { name: lead.name, you: true, areaM2: 2 * 2150, flag: null },
    ]);
    assert.deepEqual([wall.length, wall[0].length, table.length, table[0].length], [30, 48, 60, 96]);
    for (const picture of [wall, table]) assert.deepEqual([...new Set(picture.join(""))].sort(), [".", "A", "B", "C"], "ground of all three, and of nobody else");
    // Neither a place nor an account.
    assert.doesNotMatch(answer.text, /8b[0-9a-f]{13}|[0-9a-f]{8}-[0-9a-f]{4}-/);
    assert.ok(!answer.text.includes(outsider.name));
    assert.equal((await map()).status, 401);
    assert.deepEqual(JSON.parse((await map(outsider)).text), { status: "not_member" });
    // The exact places are for the service only.
    assert.ok((await lead.client.rpc("guild_map_ground", { p_user: lead.id })).error);
    // Whoever leaves takes their ground along and sees none of it any more.
    assert.equal((await rpc(mate.client, "guild_leave")).status, "ok");
    assert.deepEqual(JSON.parse((await map(mate)).text), { status: "not_member" });
    assert.deepEqual(JSON.parse((await map(lead)).text).members.map((m: Result) => m.name), [blocked.name, lead.name]);
  });

  test("a non-member sees the public summary only, with no cells, roster or requests", async () => {
    const lead = await player();
    const m = await player();
    const outsider = await player();
    const g = await makeGuild(lead);
    await join(g.id, lead, m);
    await capture(lead, take(2));
    const view = await rpc(outsider.client, "guild_view", { p_guild: g.id });
    assert.equal(view.member, false);
    assert.ok(view.roster == null);
    assert.equal(view.role, null);
    assert.deepEqual(Object.keys(view.guild).sort(), ["areaM2", "description", "emblem", "id", "leader", "members", "mix", "name", "policy"]);
    assert.equal(view.guild.leader.name, lead.name);
    assert.equal((await rpc(outsider.client, "guild_territory")).status, "not_member");
    assert.doesNotMatch(JSON.stringify(view), /8b[0-9a-f]{13}/);
    assert.doesNotMatch(JSON.stringify(view), new RegExp(lead.id));
    const roster = await rpc(m.client, "guild_view", { p_guild: g.id });
    assert.doesNotMatch(JSON.stringify(roster), new RegExp(`${lead.id}|${m.id}|8b[0-9a-f]{13}`));
  });

  test("discover lists guilds, finds by name prefix, orders by new, and hides guilds across a block", async () => {
    const lead = await player();
    const viewer = await player();
    const name = guildName();
    const g = await makeGuild(lead, "request", name);
    const found = await rpc(viewer.client, "guild_discover", { p_query: name.slice(0, 6), p_sort: "new" });
    assert.ok(found.some((x: Result) => x.id === g.id));
    const exact = await rpc(viewer.client, "guild_discover", { p_query: name.toLowerCase(), p_sort: "new" });
    assert.deepEqual(exact.map((x: Result) => x.id), [g.id]);
    assert.equal(exact[0].requested, false);
    assert.deepEqual(await rpc(viewer.client, "guild_discover", { p_query: "100%", p_sort: "new" }), []);
    assert.deepEqual(await rpc(viewer.client, "guild_discover", { p_sort: "popular" }), []);
    await rpc(viewer.client, "guild_request", { p_guild: g.id });
    assert.equal((await rpc(viewer.client, "guild_discover", { p_query: name, p_sort: "new" }))[0].requested, true);
    // A guild near the viewer's revealed ground ranks first and is flagged.
    const cells = take(2);
    await capture(lead, cells);
    await capture(viewer, take(1));
    // Revealing the lead's cells to the viewer is a reveal row; seed it as the server would.
    assert.ifError((await admin.from("capture_reveals").insert(cells.map((cell) => ({ user_id: viewer.id, cell })))).error);
    const near = await rpc(viewer.client, "guild_discover", { p_sort: "near" });
    assert.equal(near[0].id, g.id);
    assert.equal(near[0].nearYou, true);
    await rpc(viewer.client, "player_block", { p_name: lead.name });
    assert.deepEqual(await rpc(viewer.client, "guild_discover", { p_query: name, p_sort: "new" }), []);
    assert.equal((await rpc(viewer.client, "guild_view", { p_guild: g.id })).status, "not_found");
    assert.equal((await rpc(viewer.client, "guild_request", { p_guild: g.id })).status, "not_found");
  });
});

describe("history and snapshots", () => {
  test("snapshots and the membership log are not rewritten by later changes, and players cannot edit them", async () => {
    const lead = await player();
    const m = await player();
    const g1 = await makeGuild(lead);
    const other = await player();
    const g2 = await makeGuild(other, "open");
    await join(g1.id, lead, m);
    await capture(lead, take(2));
    await capture(m, take(3));
    const snap = (await rpc(admin, "guild_snapshot_take", { p_guild: g1.id, p_label: "event-start" })) as unknown as string;
    const read = async () => (await admin.from("guild_snapshots").select("*").eq("id", snap).single()).data!;
    const first = await read();
    assert.equal(first.area_cells, 5);
    assert.equal(first.roster.length, 2);
    // m switches to another guild; the old guild's snapshot is untouched and the cells count for the new guild only now.
    await rpc(m.client, "guild_leave");
    await ageExit(m);
    assert.equal((await rpc(m.client, "guild_request", { p_guild: g2.id })).status, "joined");
    assert.deepEqual(await read(), first);
    assert.equal((await rpc(lead.client, "guild_view", { p_guild: g1.id })).guild.areaM2, 2 * 2150);
    assert.equal((await rpc(other.client, "guild_view", { p_guild: g2.id })).guild.areaM2, 3 * 2150);
    const update = await admin.from("guild_snapshots").update({ label: "x" }).eq("id", snap);
    assert.ok(update.error, "a snapshot cannot be updated");
    const log = await admin.from("guild_membership_log").select("guild_id, left_at, reason").eq("user_id", m.id).order("id");
    assert.equal(log.data!.length, 2);
    assert.equal(log.data![0].reason, "left");
    assert.ok(log.data![0].left_at);
    assert.equal(log.data![1].left_at, null);
    // Clients never read the tables.
    assert.ok((await m.client.from("guild_snapshots").select("*")).error);
    assert.ok((await m.client.from("guild_members").select("*")).error);
    assert.ok((await m.client.from("guild_membership_log").select("*")).error);
  });

  test("deleting the Leader's account passes leadership on, and an emptied guild disbands", async () => {
    const lead = await player();
    const m = await player();
    const g = await makeGuild(lead);
    await join(g.id, lead, m);
    await admin.auth.admin.deleteUser(lead.id);
    assert.equal((await state(m)).role, "leader");
    await admin.auth.admin.deleteUser(m.id);
    assert.ok((await admin.from("guilds").select("disbanded_at").eq("id", g.id).single()).data!.disbanded_at);
  });
});

describe("blocking inside a guild and guild identity", () => {
  const block = (a: Player, b: Player) => rpc(a.client, "player_block", { p_name: b.name });
  test("two members who block each other stay in the guild; direct exposure ends, management stays", async () => {
    const lead = await player();
    const b = await player();
    const c = await player();
    const g = await makeGuild(lead);
    await join(g.id, lead, b);
    await join(g.id, lead, c, "officer");
    assert.equal((await block(b, lead)).status, "ok");
    // Membership, roster and contributions are unchanged for both sides.
    for (const p of [b, lead]) assert.equal((await state(p)).guild.id, g.id);
    const seenByB = await rpc(b.client, "guild_view", { p_guild: g.id });
    assert.equal(seenByB.status, "ok");
    assert.equal(seenByB.roster.length, 3);
    const leadRow = seenByB.roster.find((r: Result) => r.name === lead.name);
    assert.deepEqual([leadRow.blocked, leadRow.look, leadRow.role], [true, null, "leader"]);
    assert.equal(seenByB.guild.leader.name, lead.name);
    assert.equal(seenByB.guild.leader.look, null);
    const seenByLead = await rpc(lead.client, "guild_view", { p_guild: g.id });
    const bRow = seenByLead.roster.find((r: Result) => r.name === b.name);
    assert.deepEqual([bRow.blocked, bRow.look], [true, null]);
    const cRow = seenByLead.roster.find((r: Result) => r.name === c.name);
    assert.equal(cRow.blocked, false);
    // No profile across the block.
    assert.equal((await rpc(lead.client, "player_profile", { p_name: b.name })).status, "not_found");
    assert.equal((await rpc(b.client, "player_profile", { p_name: lead.name })).status, "not_found");
    // Necessary management still works across the block.
    assert.equal((await rpc(lead.client, "guild_role_set", { p_name: b.name, p_role: "officer" })).status, "ok");
    assert.equal((await rpc(lead.client, "guild_role_set", { p_name: b.name, p_role: "member" })).status, "ok");
    assert.equal((await rpc(lead.client, "guild_remove", { p_name: b.name })).status, "ok");
    assert.equal((await state(b)).guild, null);
    // The block still hides the guild from someone outside it.
    assert.equal((await rpc(b.client, "guild_view", { p_guild: g.id })).status, "not_found");
    assert.equal((await rpc(b.client, "guild_request", { p_guild: g.id })).status, "not_found");
  });

  test("a member who blocked the Leader can leave and the Leader can transfer leadership to them", async () => {
    const lead = await player();
    const b = await player();
    const g = await makeGuild(lead);
    await join(g.id, lead, b);
    await block(lead, b);
    assert.equal((await rpc(lead.client, "guild_transfer", { p_name: b.name })).status, "ok");
    assert.equal((await state(b)).role, "leader");
    assert.equal((await rpc(lead.client, "guild_leave")).status, "ok");
  });

  test("a request from a player the Leader blocked is not shown to the Leader; another Officer still decides it", async () => {
    const lead = await player();
    const officer = await player();
    const asker = await player();
    const g = await makeGuild(lead);
    await join(g.id, lead, officer, "officer");
    const req = await rpc(asker.client, "guild_request", { p_guild: g.id });
    await block(lead, asker);
    assert.equal((await rpc(lead.client, "guild_requests_view")).requests.length, 0);
    const seen = await rpc(officer.client, "guild_requests_view");
    assert.equal(seen.requests.length, 1);
    assert.equal((await rpc(officer.client, "guild_request_respond", { p_request: req.requestId, p_accept: true })).status, "accepted");
  });

  test("profiles show the guild to friends and fellow members only", async () => {
    const lead = await player();
    const mate = await player();
    const friend = await player();
    const stranger = await player();
    const g = await makeGuild(lead);
    await join(g.id, lead, mate);
    await befriend(lead, friend);
    // Being in the same guild opens no more adventures than a stranger gets (change 0052).
    const forFriends = await capture(lead, take(2), 20_000);
    const forEveryone = await capture(lead, take(2), 10_000);
    assert.equal((await rpc(lead.client, "capture_audience_set", { p_expedition: forFriends, p_audience: "friends" })).status, "ok");
    assert.equal((await rpc(lead.client, "capture_audience_set", { p_expedition: forEveryone, p_audience: "everyone" })).status, "ok");
    const asFriend = await rpc(friend.client, "player_profile", { p_name: lead.name });
    assert.equal(asFriend.cards.length, 2, "a friend gets both adventures");
    assert.deepEqual([asFriend.guild.name, asFriend.guild.emblem, asFriend.guild.id], [g.name, "heron", g.id]);
    const asMate = await rpc(mate.client, "player_profile", { p_name: lead.name });
    assert.equal(asMate.guild.name, g.name);
    assert.equal(asMate.cards.length, 1, "a fellow member who is not a friend gets only what everyone gets");
    assert.ok(asFriend.cards.some((card: Result) => card.id === asMate.cards[0].id));
    const asStranger = await rpc(stranger.client, "player_profile", { p_name: lead.name });
    assert.equal(asStranger.status, "ok");
    assert.equal(asStranger.guild, undefined);
    assert.deepEqual(asStranger.cards, asMate.cards);
    assert.equal((await rpc(stranger.client, "player_profile", { p_name: mate.name })).guild, undefined);
    // A friend who is in no guild shows none, and leaving removes the chip.
    assert.equal((await rpc(lead.client, "player_profile", { p_name: friend.name })).guild, undefined);
    await rpc(mate.client, "guild_leave");
    assert.equal((await rpc(friend.client, "player_profile", { p_name: mate.name })).guild, undefined);
    await rpc(admin, "guild_admin_disband", { p_guild: g.id });
    assert.equal((await rpc(friend.client, "player_profile", { p_name: lead.name })).guild, undefined);
  });
});

describe("notifications and moderation", () => {
  const register = async (p: Player) => {
    const token = `ExponentPushToken[${randomUUID().replace(/-/g, "")}]`;
    assert.equal((await rpc(p.client, "push_token_register", { p_token: token, p_platform: "ios" })).status, "ok");
    return token;
  };
  const claimFor = async (_p: Player, token: string, retries = 0) =>
    (await claimOwn(admin, (t) => t === token, retries)) as unknown as Result[];

  test("an invitation is one inbox event and one generic push, and the old inbox lists do not change", async () => {
    const lead = await player();
    const friend = await player();
    const g = await makeGuild(lead);
    await befriend(lead, friend);
    const token = await register(friend);
    await rpc(lead.client, "guild_invite", { p_name: friend.name });
    const guild = await rpc(friend.client, "inbox_view", { p_kind: "guild" });
    assert.equal(guild.events.length, 1);
    assert.deepEqual([guild.events[0].kind, guild.events[0].guild, guild.events[0].state, guild.events[0].actor], ["guild_invite", g.name, "pending", lead.name]);
    // Installed apps send no filter or the three old ones; they must not receive the new kinds.
    for (const kind of [undefined, "territory", "friends"]) {
      const old = await rpc(friend.client, "inbox_view", kind ? { p_kind: kind } : {});
      assert.ok(old.events.every((e: Result) => !String(e.kind).startsWith("guild_")), `filter ${kind}`);
    }
    assert.ok((await rpc(friend.client, "inbox_view", { p_kind: "every" })).events.some((e: Result) => e.kind === "guild_invite"));
    // The earlier friendship also left a friends message; only the guild one is checked here.
    // Another file's claim may hold this push for a moment; claim again until it is back.
    let pushes = (await claimFor(friend, token)).filter((x) => x.body.includes("guild"));
    for (let again = 0; again < 8 && pushes.length === 0; again += 1) {
      await new Promise((resolve) => setTimeout(resolve, 150));
      pushes = (await claimFor(friend, token)).filter((x) => x.body.includes("guild"));
    }
    assert.equal(pushes.length, 1);
    assert.equal(pushes[0].body, "You have news from your guild.");
    assert.doesNotMatch(JSON.stringify(pushes[0]), new RegExp(`${g.name}|${lead.name}`));
    assert.match(pushes[0].link, /^\/inbox\/[0-9a-f-]{36}$/);
  });

  test("the guild preference, blocks and quiet hours apply to guild push", async () => {
    const lead = await player();
    const quiet = await player();
    const off = await player();
    const g = await makeGuild(lead);
    await befriend(lead, quiet);
    await befriend(lead, off);
    const qToken = await register(quiet);
    const oToken = await register(off);
    assert.equal((await rpc(off.client, "notification_guild_set", { p_guild: false })).status, "ok");
    assert.equal((await rpc(off.client, "notification_prefs_get")).guild, false);
    assert.equal((await rpc(quiet.client, "notification_prefs_get")).guild, true);
    // Turning guild push off leaves the other preferences as they were.
    assert.equal((await rpc(off.client, "notification_prefs_get")).territory, true);
    await rpc(quiet.client, "notification_prefs_set", { p_push: true, p_territory: true, p_friends: true, p_quiet: true, p_quiet_start: 0, p_quiet_end: 1439, p_utc_offset: 0 });
    assert.equal((await rpc(quiet.client, "notification_prefs_get")).guild, true);
    await rpc(lead.client, "guild_invite", { p_name: quiet.name });
    await rpc(lead.client, "guild_invite", { p_name: off.name });
    assert.equal((await claimFor(off, oToken)).filter((x) => x.body.includes("guild")).length, 0);
    assert.equal((await claimFor(quiet, qToken)).length, 0, "held for quiet hours");
    // The inbox is complete either way.
    assert.equal((await rpc(off.client, "inbox_view", { p_kind: "guild" })).events.length, 1);
    assert.equal((await rpc(quiet.client, "inbox_view", { p_kind: "guild" })).events.length, 1);
    assert.ok(g.id);
  });

  test("reports are stored for review and an operator disband frees members without a wait or data loss", async () => {
    const lead = await player();
    const m = await player();
    const reporter = await player();
    const g = await makeGuild(lead);
    await join(g.id, lead, m);
    const cells = take(2);
    await capture(m, cells);
    assert.equal((await rpc(reporter.client, "guild_report", { p_guild: g.id, p_reason: "inappropriate_name", p_note: "rude" })).status, "ok");
    assert.equal((await rpc(reporter.client, "guild_report", { p_guild: g.id, p_reason: "spam" })).status, "invalid");
    assert.equal((await rpc(lead.client, "guild_report", { p_guild: g.id, p_reason: "other" })).status, "not_found", "no self-report");
    const open = await admin.from("reports").select("reason, status, note").eq("reporter", reporter.id);
    assert.equal(open.data!.length, 1);
    assert.equal(open.data![0].status, "open");
    assert.match(open.data![0].note, new RegExp(g.name));
    await rpc(admin, "guild_admin_disband", { p_guild: g.id });
    assert.equal((await state(m)).guild, null);
    assert.equal((await state(m)).waitMs, 0);
    assert.equal((await rpc(m.client, "guild_view", { p_guild: g.id })).status, "not_found");
    assert.equal((await admin.from("territory").select("cell").eq("owner_id", m.id)).data!.length, 2);
    assert.ok((await m.client.rpc("guild_admin_disband", { p_guild: g.id })).error, "players cannot call operator functions");
  });

  test("unauthenticated callers reach nothing", async () => {
    const anon = createClient(url, status.PUBLISHABLE_KEY, options);
    for (const name of ["guild_state", "guild_discover", "guild_leave", "guild_territory"]) {
      assert.ok((await anon.rpc(name)).error, name);
    }
  });
});
