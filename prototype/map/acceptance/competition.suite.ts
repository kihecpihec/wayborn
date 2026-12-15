import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { after, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { gridDisk, latLngToCell } from "h3-js";

// Database-layer tests for M8 (competitions, seasons, resets) against the real local Supabase. Expected values come from
// D27 and docs/m8-competitions.md, written out by hand, never from the functions under test. A handful of players, a bounded
// cell pool; the 16-member guild is built in parallel batches. Rehearsals that wipe ownership run inside a rolled-back
// transaction, so the shared local database is never reset.

const root = fileURLToPath(new URL("../../..", import.meta.url));
function backendStatus() {
  try {
    return JSON.parse(execFileSync("npx", ["--yes", "supabase@2.122.1", "status", "-o", "json"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
  } catch {
    throw new Error("The local Supabase backend is not running. Start it with: npx supabase start (see README).");
  }
}
const status = backendStatus();
const url: string = status.API_URL;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, status.SERVICE_ROLE_KEY, options);
// Test controls (simulated clocks, beta rounds) run only where the database opts in; the API cannot switch them on.
execFileSync("psql", ["-X", "-q", "-v", "ON_ERROR_STOP=1", status.DB_URL, "-c", "insert into competition_settings values ('test_controls', 'on') on conflict do nothing"]);

const pool = gridDisk(latLngToCell(-35, -110, 11), 45).sort();
let next = 0;
const take = (count: number) => {
  assert.ok(next + count <= pool.length, "cell pool exhausted");
  return pool.slice(next, (next += count));
};

type Result = Record<string, any>;
type Player = { id: string; name: string; client: SupabaseClient };
const created: string[] = [];
const rounds: string[] = [];
async function player(): Promise<Player> {
  const email = `${randomUUID()}@example.test`;
  const password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  assert.ifError(error);
  created.push(data.user!.id);
  const client = createClient(url, status.PUBLISHABLE_KEY, options);
  assert.ifError((await client.auth.signInWithPassword({ email, password })).error);
  const name = `C${randomUUID().replace(/-/g, "").slice(0, 10)}`;
  assert.equal((await client.rpc("set_display_name", { p_name: name })).data.status, "ok");
  return { id: data.user!.id, name, client };
}
after(async () => {
  for (const id of rounds) await admin.from("competitions").delete().eq("id", id);
  for (const id of created) await admin.auth.admin.deleteUser(id);
  assert.ok(process.memoryUsage().heapUsed < 400 * 1024 * 1024, "the competition suite stayed within its memory budget");
});
async function rpc(client: SupabaseClient, name: string, args?: Record<string, unknown>): Promise<Result> {
  const { data, error } = await client.rpc(name, args);
  assert.ifError(error);
  return data as Result;
}
const guildName = () => `Cg${randomUUID().replace(/-/g, "").slice(0, 8)}`;
async function makeGuild(members: Player[]) {
  const res = await rpc(members[0].client, "guild_create", { p_name: guildName(), p_description: "", p_emblem: "heron", p_policy: "open" });
  assert.equal(res.status, "ok", JSON.stringify(res));
  for (const m of members.slice(1)) assert.equal((await rpc(m.client, "guild_request", { p_guild: res.guildId })).status, "joined");
  return res.guildId as string;
}
async function many(count: number): Promise<Player[]> {
  const out: Player[] = [];
  for (let i = 0; i < count; i += 8) out.push(...(await Promise.all(Array.from({ length: Math.min(8, count - i) }, player))));
  return out;
}
// Capture clock: every call is later than the one before, so "the later activity wins" never hides a take.
let clock = Date.now() - 3_000_000;
async function capture(p: Player, cells: string[], mode: "walk" | "run" | "cycle" = "walk", when?: number): Promise<Result> {
  const at = when ?? (clock += 5_000);
  return rpc(admin, "finalize_expedition", {
    p_user: p.id, p_id: randomUUID(), p_content_hash: "c".repeat(64), p_mode: mode, p_rules_version: `h3-${mode}-segments-v1`,
    p_started_at: at - 1_800_000, p_finished_at: at, p_distance_m: 900, p_accepted_samples: 12, p_rejected_samples: {},
    p_cells: [], p_received_at: null,
    p_capture: { rules: "capture-rules-v1", claimedAt: at, cells, loops: 1, rejected: {} },
  });
}
let roundNumber = 1000 + Math.floor(Math.random() * 8000);
async function round(window: { from: number; to: number } = { from: 0, to: 3_600_000 }) {
  const startsAt = new Date(Date.now() + window.from).toISOString();
  const endsAt = new Date(Date.now() + window.to).toISOString();
  // The scheduler publishes preseason rounds too (max + 1), so take the next free number from the database.
  const last = (await admin.from("competitions").select("round").eq("season_id", 1).order("round", { ascending: false }).limit(1).maybeSingle()).data?.round ?? 0;
  roundNumber = Math.max(roundNumber, last + 1);
  const { data, error } = await admin.from("competitions").insert({ season_id: 1, round: roundNumber++, starts_at: startsAt, ends_at: endsAt }).select("id").single();
  assert.ifError(error);
  rounds.push(data!.id);
  await new Promise((resolve) => setTimeout(resolve, 30));
  return { id: data!.id as string, endsAt: new Date(endsAt).getTime() };
}
const tick = (id: string, at: number = Date.now()) => rpc(admin, "competition_tick", { p_now: new Date(at).toISOString(), p_competition: id });
const freezeAt = (c: { endsAt: number }) => c.endsAt + 1_000;
const releaseAt = (c: { endsAt: number }) => c.endsAt + 1_000 + 24 * 3_600_000 + 1_000;
const guildRow = async (c: { id: string }, viewer: Player, board = "guild") => (await rpc(viewer.client, "competition_board", { p_competition: c.id, p_board: board })).rows as Result[];
const mine = (viewer: Player, c: { id: string }) => rpc(viewer.client, "competition_mine", { p_competition: c.id });
const balance = async (p: Player) => Number((await admin.from("wallets").select("balance").eq("user_id", p.id).maybeSingle()).data?.balance ?? 0);
const ledger = async (p: Player) => (await admin.from("coin_ledger").select("delta, key").eq("user_id", p.id).in("reason", ["competition_reward", "competition_beta_reward"])).data ?? [];
const claimRows = (owner: Player, cells: string[]) => cells.map((cell) => ({ cell, owner_id: owner.id, captured_at: (clock += 1_000), expedition_id: randomUUID() }));
const owned = async (p: Player) => ((await admin.from("territory").select("cell").eq("owner_id", p.id)).data ?? []).map((r) => r.cell as string);

describe("claimed-ground scoring", () => {
  test("a cell scores once per guild and round, rival ground counts, an own-guild take changes nothing", async () => {
    const [a1, a2, b1, b2, solo] = await many(5);
    const g1 = await makeGuild([a1, a2]);
    const g2 = await makeGuild([b1, b2]);
    const c = await round();
    assert.equal((await tick(c.id)).started, 1);
    const [mineCells, rivalCells, extra] = [take(30), take(12), take(5)];
    await capture(a1, mineCells);
    await capture(solo, rivalCells);
    await capture(b1, [...rivalCells.slice(0, 4), ...extra]);           // b1 takes 4 of the solo player's cells
    // b1 takes 12 of a1's cells, then a1 takes them back: a1's guild already claimed them this round.
    const contested = mineCells.slice(0, 12);
    await capture(b1, contested);
    await capture(a1, contested);
    const gr = await guildRow(c, a1);
    const row = (guild: string) => gr.find((r) => r.guildId === guild)!;
    assert.equal(row(g1).points, 30, "first claims only: 30 cells, the retake scores nothing more");
    assert.equal(row(g2).points, 4 + 5 + 12, "b1's guild: 4 + 5 unowned/rival cells and the 12 it took from a1");
    assert.equal(row(g1).rank > 0 && row(g1).rank < row(g2).rank, true, "30 points rank above 21");
    const m = await mine(a1, c);
    assert.equal(m.mine.cells, 30);
    assert.equal(m.guild.rank, row(g1).rank);
    assert.equal(m.guild.contributions.length, 2, "a member sees the contributions of their roster");
    assert.equal((await mine(solo, c)).guild, null, "a player outside a guild has no guild block");
    assert.equal((await rpc(solo.client, "competition_mine", { p_competition: c.id })).mine.cells, 12);
    // Cells before the round or after it are outside the window (D09: the server's clock, half-open interval).
    const before = take(3);
    const rows = claimRows(a2, before);
    assert.ifError((await admin.from("territory").upsert(rows)).error);
    const stamp = new Date(c.endsAt).toISOString();
    assert.ifError((await admin.from("capture_transfers").update({ at: stamp }).in("cell", before)).error);
    assert.equal((await mine(a2, c)).mine.cells, 0, "a claim stamped at the end of the round does not count");
    assert.ifError((await admin.from("capture_transfers").update({ at: new Date(c.endsAt - 1000).toISOString() }).in("cell", before)).error);
    assert.equal((await mine(a2, c)).mine.cells, 3, "one second earlier it does");
  });

  test("full points to 200 cells, then one point per four more; a guild counts its 15 best members", async () => {
    const points = execFileSync("psql", ["-X", "-qAt", "-v", "ON_ERROR_STOP=1", status.DB_URL, "-c",
      "select public.competition_points(n) from unnest(array[0,199,200,203,204,250,400]) as n"],
      { encoding: "utf8" });
    assert.deepEqual(points.trim().split("\n").map(Number), [0, 199, 200, 200, 201, 212, 250]);
    const [big] = await many(1);
    const members = await many(15);
    const guild = await makeGuild([big, ...members]);
    const c = await round();
    assert.equal((await tick(c.id)).started, 1);
    // big claims 250 cells: 200 + 50 / 4 = 212 points. Fifteen members claim 1..15 cells.
    assert.ifError((await admin.from("territory").upsert(claimRows(big, take(250)))).error);
    for (const [i, m] of members.entries()) assert.ifError((await admin.from("territory").upsert(claimRows(m, take(i + 1)))).error);
    const view = await mine(big, c);
    assert.equal(view.mine.points, 212);
    const contributions = view.guild.contributions as Result[];
    assert.equal(contributions.length, 16);
    const counted = contributions.filter((x) => x.counted);
    assert.equal(counted.length, 15);
    assert.equal(contributions.find((x) => !x.counted)?.cells, 1, "the weakest member is not counted");
    // 212 + (2 + ... + 15) = 212 + 119; the 1-cell member is left out.
    assert.equal((await guildRow(c, big)).find((r) => r.guildId === guild)!.points, 212 + 119);
    // Points are deterministic in the number of cells only: 199, 200, 203, 204, 400 cells.
    const probe = await player();
    const probeRound = await round();
    await tick(probeRound.id);
    assert.ifError((await admin.from("territory").upsert(claimRows(probe, take(400)))).error);
    assert.equal((await mine(probe, probeRound)).mine.points, 250);
  });

  test("individual boards by recorded mode, shown only to you, friends, guild mates and players who opted in", async () => {
    const [a, f, mate, stranger, pub, blocker] = await many(6);
    await makeGuild([a, mate]);
    const sent = await rpc(a.client, "friend_request", { p_name: f.name });
    assert.equal((await rpc(f.client, "friend_respond", { p_friendship: sent.friendshipId, p_accept: true })).status, "friends");
    const c = await round();
    await tick(c.id);
    await capture(a, take(10), "walk");
    await capture(f, take(14), "walk");
    await capture(mate, take(12), "cycle");
    await capture(stranger, take(20), "walk");
    await capture(pub, take(11), "walk");
    await capture(blocker, take(15), "walk");
    assert.equal((await rpc(pub.client, "competition_visibility_set", { p_public: true })).publicBoards, true);
    assert.equal((await rpc(a.client, "player_block", { p_name: blocker.name })).status !== undefined, true);
    const walk = await rpc(a.client, "competition_board", { p_competition: c.id, p_board: "walk" });
    const names = (walk.rows as Result[]).map((r) => r.name);
    assert.deepEqual(new Set(names), new Set([a.name, f.name, pub.name]), "friend and opted-in player yes; stranger, blocked player and the cyclist no");
    assert.equal((walk.rows as Result[]).find((r) => r.name === f.name)!.via, "friend");
    const ranks = Object.fromEntries((walk.rows as Result[]).map((r) => [r.name, r.rank]));
    assert.ok(ranks[a.name] > ranks[f.name], "14 cells rank above 10 among the visible, with the stranger's 20 above both in the full ranking");
    const cycle = await rpc(a.client, "competition_board", { p_competition: c.id, p_board: "cycle" });
    assert.deepEqual((cycle.rows as Result[]).map((r) => r.name), [mate.name], "the guild mate's ride is on the Cycle board only");
    // A board needs at least ten cells.
    const small = await player();
    await capture(small, take(9), "run");
    assert.equal((await rpc(small.client, "competition_board", { p_competition: c.id, p_board: "run" })).total, 0);
  });
});

describe("finalizing, review and rewards", () => {
  test("freezing and releasing twice, or from two workers, award once; the review hold is 24 hours; ties share a rank", async () => {
    const [a1, a2, b1, b2, c1, c2] = await many(6);
    const ga = await makeGuild([a1, a2]);
    const gb = await makeGuild([b1, b2]);
    const gc = await makeGuild([c1, c2]);
    const c = await round();
    await tick(c.id);
    await capture(a1, take(20));
    await capture(b1, take(20));       // equal points, equal held ground, last claims a moment apart
    await capture(c1, take(11));
    const [x, y] = await Promise.all([tick(c.id, freezeAt(c)), tick(c.id, freezeAt(c))]);
    assert.equal(x.finalized + y.finalized, 1, "two workers freeze the round once");
    assert.equal((await tick(c.id, freezeAt(c))).finalized, 0);
    const state = (await admin.from("competitions").select("status, finalized_at, release_at").eq("id", c.id).single()).data!;
    assert.equal(state.status, "final");
    assert.equal(new Date(state.release_at).getTime() - new Date(state.finalized_at).getTime(), 24 * 3_600_000, "a 24 hour review period");
    assert.equal((await tick(c.id, freezeAt(c) + 23 * 3_600_000)).released, 0, "nothing is paid inside the review hold");
    assert.equal(await balance(a1), 0);
    const during = await guildRow(c, a1);
    assert.equal((await rpc(a1.client, "competition_board", { p_competition: c.id })).inReview, true);
    // A late upload after the freeze changes nothing (strict receipt time, D09).
    await capture(a2, take(30));
    assert.equal((await mine(a2, c)).mine.cells, 0);
    const [r1, r2] = await Promise.all([tick(c.id, releaseAt(c)), tick(c.id, releaseAt(c))]);
    assert.equal(r1.released + r2.released, 1);
    assert.equal((await tick(c.id, releaseAt(c))).released, 0);
    const after = await guildRow(c, a1);
    const byGuild = (g: string) => after.find((r) => r.guildId === g)!;
    // a1 and b1: 20 points each, nothing held beyond the 20 cells, so only the time of the last claim separates them.
    assert.ok(byGuild(ga).rank < byGuild(gb).rank, "equal points and ground: the earlier last claim ranks first");
    assert.ok(byGuild(gb).rank < byGuild(gc).rank);
    assert.deepEqual(after.map((r) => r.guildId).filter((g) => [ga, gb, gc].includes(g)).length, 3);
    assert.deepEqual(during.filter((r) => [ga, gb, gc].includes(r.guildId)).map((r) => r.guildId), after.filter((r) => [ga, gb, gc].includes(r.guildId)).map((r) => r.guildId), "the order did not change at release");
    // Stacking: a1 earns the 100-coin first-place guild reward and the 60-coin first-place Walk board reward, once.
    assert.equal(await balance(a1), 100 + 60);
    assert.equal((await ledger(a1)).length, 2);
    assert.equal(await balance(a2), 0, "a2 claimed nothing inside the round");
    assert.equal(await balance(b1), 60 + 40, "second place: 60 coins for the guild and 40 for the second Walk board place");
    assert.equal(await balance(c1), 40 + 25, "third place: 40 coins for the guild and 25 for the third Walk board place");
    assert.equal((await rpc(a1.client, "inbox_view", { p_kind: "everything" })).events.some((e: Result) => e.kind === "guild_result"), true);
    assert.equal((await rpc(a1.client, "inbox_view", { p_kind: "every" })).events.some((e: Result) => e.kind === "guild_result"), false, "installed apps' filters do not change");
    // Archived results are not recomputed: a later capture and a membership change leave them alone.
    await rpc(a1.client, "guild_leave");
    assert.deepEqual((await guildRow(c, a1)).map((r) => [r.guildId, r.rank, r.points]), after.map((r) => [r.guildId, r.rank, r.points]));
  });

  test("a tie on points, ground and last claim shares the rank and both are paid that place", async () => {
    const [x1, x2, y1, y2] = await many(4);
    const gx = await makeGuild([x1, x2]);
    const gy = await makeGuild([y1, y2]);
    const c = await round();
    await tick(c.id);
    const stamp = new Date(Date.now() - 60_000).toISOString();
    for (const owner of [x1, y1]) assert.ifError((await admin.from("territory").upsert(claimRows(owner, take(10)))).error);
    assert.ifError((await admin.from("capture_transfers").update({ at: stamp }).in("to_owner", [x1.id, y1.id])).error);
    await tick(c.id, freezeAt(c));
    await tick(c.id, releaseAt(c));
    const rows = await guildRow(c, x1);
    const rank = (g: string) => rows.find((r) => r.guildId === g)!.rank;
    assert.equal(rank(gx), rank(gy), "identical on all three tie-break criteria share the rank");
    assert.equal(await balance(x1), await balance(y1));
  });

  test("a member who leaves keeps nothing for another guild: the roster is fixed at the start", async () => {
    const [a, b, other, late] = await many(4);
    const g1 = await makeGuild([a, b]);
    const g2 = await makeGuild([other, (await many(1))[0]]);
    const c = await round();
    await tick(c.id);
    // b leaves and walks for... nobody: the claim stays in the round that b's old roster owns, and a late joiner scores nothing.
    await rpc(b.client, "guild_leave");
    await capture(b, take(12));
    const view = await rpc(a.client, "competition_mine", { p_competition: c.id });
    assert.equal(view.guild.points, 12, "b's cells still count for the roster b was locked into");
    assert.equal(view.guild.contributions.find((x: Result) => x.name === b.name).cells, 12);
    await rpc(late.client, "guild_request", { p_guild: g1 });
    await capture(late, take(15));
    assert.equal((await mine(late, c)).guild, null, "joined after the lock: no roster, no guild points");
    assert.equal((await mine(late, c)).mine.cells, 15, "but the individual score is theirs");
    assert.ok(g2);
  });

  test("a disqualification before release re-ranks and pays nobody for it; after release it only flags", async () => {
    const [a1, a2, b1, b2] = await many(4);
    const ga = await makeGuild([a1, a2]);
    const gb = await makeGuild([b1, b2]);
    const c = await round();
    await tick(c.id);
    await capture(a1, take(40));
    await capture(b1, take(25));
    await tick(c.id, freezeAt(c));
    assert.equal((await rpc(admin, "competition_disqualify", { p_competition: c.id, p_kind: "user", p_user: a1.id, p_guild: null, p_reason: "cheating", p_note: "test" })).status, "recorded");
    const rows = await guildRow(c, b1);
    assert.equal(rows.find((r) => r.guildId === ga)!.points, 0, "the disqualified member's cells are removed from the guild's score");
    assert.equal(rows.find((r) => r.guildId === gb)!.rank, 1);
    assert.equal((await rpc(a1.client, "inbox_view", { p_kind: "everything" })).events.some((e: Result) => e.kind === "guild_disqualified"), true);
    await tick(c.id, releaseAt(c));
    assert.equal(await balance(a1), 0, "no reward for a disqualified player");
    assert.equal(await balance(b1), 100 + 60);
    assert.equal(await balance(a2), 0);
    // After release: flagged, ranks and rewards are not rewritten.
    const before = await guildRow(c, b1);
    assert.equal((await rpc(admin, "competition_disqualify", { p_competition: c.id, p_kind: "user", p_user: b1.id, p_guild: null, p_reason: "other", p_note: null })).status, "flagged");
    assert.deepEqual(await guildRow(c, b1), before);
    assert.equal(await balance(b1), 160, "no clawback");
    const history = await rpc(b1.client, "competition_history");
    assert.equal(history.rounds[0].flagged, true);
    assert.equal(history.rounds[0].coins, 160);
  });

  test("a cancelled round pays nothing", async () => {
    const [a1, a2] = await many(2);
    await makeGuild([a1, a2]);
    const c = await round();
    await tick(c.id);
    await capture(a1, take(15));
    assert.equal((await rpc(admin, "competition_cancel", { p_competition: c.id })).status, "cancelled");
    await tick(c.id, releaseAt(c));
    assert.equal(await balance(a1), 0);
    assert.equal((await rpc(a1.client, "competition_board", { p_competition: c.id })).status, "not_available");
  });
});

describe("seasons and cosmetics", () => {
  test("season cosmetics and the champion's coins go to those who earned them, once", async () => {
    const [a1, a2, b1, b2] = await many(4);
    await makeGuild([a1, a2]);
    await makeGuild([b1, b2]);
    // A scratch season keeps the founding season's rounds out of this: two ended rounds, then the season's rewards.
    const number = 1000 + Math.floor(Math.random() * 8000);
    const season = (await admin.from("seasons").insert({ kind: "official", number, name: `Scratch${randomUUID().slice(0, 6)}`, starts_at: "2020-01-01", claims_from: "2020-01-01",
      first_round_at: "2020-01-06", ends_at: "2020-01-20", rounds: 2, status: "ended", reset_at: "2020-01-20" }).select("id").single()).data!.id as number;
    const item = (suffix: string) => `s${number}_${suffix}`;
    assert.ifError((await admin.from("cosmetic_items").insert([
      { id: item("cap"), slot: "head", name: "Scratch cap", description: "test", source: "season", sort_order: 900 },
      { id: item("pennant"), slot: "pack", name: "Scratch pennant", description: "test", source: "season", sort_order: 901 },
      { id: item("laurel"), slot: "head", name: "Scratch laurel", description: "test", source: "season", sort_order: 902 },
    ])).error);
    try {
      const roundIds: string[] = [];
      for (const n of [1, 2]) {
        const { data } = await admin.from("competitions").insert({ season_id: season, round: n, starts_at: new Date(Date.now() - 7_200_000).toISOString(),
          ends_at: new Date(Date.now() - 3_600_000).toISOString(), status: "active", locked_at: new Date(Date.now() - 7_200_000).toISOString() }).select("id").single();
        roundIds.push(data!.id);
      }
      const { data: guilds } = await admin.from("guild_members").select("guild_id, user_id").in("user_id", [a1.id, a2.id, b1.id, b2.id]);
      for (const id of roundIds) for (const g of new Set(guilds!.map((x) => x.guild_id))) {
        await admin.from("competition_rosters").insert({ competition_id: id, guild_id: g, members: 2 });
        await admin.from("competition_roster_members").insert(guilds!.filter((x) => x.guild_id === g).map((x) => ({ competition_id: id, user_id: x.user_id, guild_id: g })));
      }
      const frozen = (id: string, who: Player, guild: string, cells: number, points: number) =>
        ({ competition_id: id, track: "member", board: "guild", guild_id: guild, user_id: who.id, cells, points, held_cells: cells });
      const gOf = (p: Player) => guilds!.find((x) => x.user_id === p.id)!.guild_id as string;
      for (const id of roundIds) {
        assert.ifError((await admin.from("competition_scores").insert([frozen(id, a1, gOf(a1), 30, 30), frozen(id, a2, gOf(a2), 12, 12), frozen(id, b1, gOf(b1), 20, 20), frozen(id, b2, gOf(b2), 3, 3)])).error);
        assert.ifError((await admin.from("competition_scores").insert([a1, a2, b1, b2].map((p, i) => ({ competition_id: id, track: "individual", board: "walk", user_id: p.id, cells: [30, 12, 20, 3][i], points: [30, 12, 20, 3][i] })))).error);
        await admin.from("competitions").update({ status: "final", finalized_at: new Date(Date.now() - 90_000_000).toISOString(), release_at: new Date(Date.now() - 3_600_000).toISOString() }).eq("id", id);
      }
      for (const id of roundIds) assert.equal((await tick(id)).released, 1);
      // Guild A led both rounds: its members with ten cells in both rounds get the whole set and 300 coins; guild B finished second.
      const items = async (p: Player) => ((await admin.from("inventory").select("item_id").eq("user_id", p.id).eq("source", "season")).data ?? []).map((r) => r.item_id).sort();
      assert.deepEqual(await items(a1), [item("cap"), item("laurel"), item("pennant")].sort());
      assert.deepEqual(await items(a2), [item("cap"), item("laurel"), item("pennant")].sort(), "a2 had twelve cells in both rounds");
      assert.deepEqual(await items(b1), [item("cap"), item("pennant")].sort(), "second place: podium pennant, no laurel");
      assert.deepEqual(await items(b2), [], "b2 never reached ten cells");
      const coins = async (p: Player) => (await ledger(p)).filter((l) => l.key.startsWith("season:")).reduce((s, l) => s + Number(l.delta), 0);
      assert.equal(await coins(a1), 300);
      assert.equal(await coins(b1), 0);
      // Running it again pays and grants nothing.
      const again = execFileSync("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", status.DB_URL, "-c", `select public.competition_season_rewards(${season})->>'grants'`], { encoding: "utf8" });
      assert.equal(again.trim(), "0", "the internal pass is idempotent");
      assert.equal(await coins(a1), 300);
    } finally {
      await admin.from("competitions").delete().eq("season_id", season);
      await admin.from("inventory").delete().like("item_id", `s${number}\\_%`);
      await admin.from("competition_rewards").delete().like("item_id", `s${number}\\_%`);
      await admin.from("appearance").update({ head: "gold_cap", pack: "daypack" }).in("user_id", [a1.id]);
      await admin.from("cosmetic_items").delete().like("id", `s${number}\\_%`);
      await admin.from("seasons").delete().eq("id", season);
    }
  });
});

describe("ownership resets", () => {
  test("a reset archives and clears ownership once and keeps discovery, reveals, XP, wallet and cosmetics", async () => {
    const [a, b] = await many(2);
    const cells = take(8);
    await capture(a, cells.slice(0, 5));
    await capture(b, cells.slice(5));
    const progressBefore = (await a.client.from("progress").select("xp, discovered_cells").single()).data!;
    const revealsBefore = (await admin.from("capture_reveals").select("cell").eq("user_id", a.id)).data!.length;
    const walletBefore = await balance(a);
    const first = await rpc(admin, "season_test_reset", { p_season: 1, p_cells: cells, p_advance: false });
    assert.equal(first.status, "reset");
    assert.equal(first.archived, 8);
    assert.deepEqual(await owned(a), []);
    assert.deepEqual(await owned(b), []);
    const archived = (await admin.from("territory_archive").select("cell, owner_id").eq("season_id", 1).in("cell", cells)).data!;
    assert.equal(archived.length, 8, "the archive keeps who held what");
    assert.equal(archived.filter((r) => r.owner_id === a.id).length, 5);
    // A second run changes nothing and sends no second notice (one reset notice per affected player and season).
    const second = await rpc(admin, "season_test_reset", { p_season: 1, p_cells: cells, p_advance: false });
    assert.equal(second.archived, 0);
    const notices = (await a.client.rpc("inbox_view", { p_kind: "territory" })).data.events.filter((e: Result) => e.kind === "territory_reset");
    assert.equal(notices.length, 1);
    assert.equal((await a.client.rpc("inbox_view", { p_kind: "territory" })).data.events.some((e: Result) => e.kind === "territory_loss"), false, "a reset creates no per-cell takeover events");
    assert.deepEqual((await a.client.from("progress").select("xp, discovered_cells").single()).data, progressBefore, "XP and discovery are untouched");
    assert.equal((await admin.from("capture_reveals").select("cell").eq("user_id", a.id)).data!.length, revealsBefore, "capture reveals are permanent (D15)");
    assert.equal(await balance(a), walletBefore);
    // The projection names its season, so an app can discard a cached territory from an older one.
    const view = await rpc(a.client, "territory_view", { p_after: "" });
    assert.equal(view.season, 1);
    assert.equal(view.cells.filter((c: unknown[]) => cells.includes(c[0] as string)).length, 0);
  });

  test("ground of an ended season cannot be claimed by an adventure recorded before the new season", async () => {
    const [a] = await many(1);
    const future = (await admin.from("seasons").select("claims_from").eq("id", 1).single()).data!.claims_from;
    assert.ok(new Date(future).getTime() < Date.now() - 86_400_000 * 365 * 40, "the founding season reaches back to the beginning");
    // A scratch season that began a minute ago: an activity recorded two minutes ago takes no ground of it, but it still reveals.
    const scratch = (await admin.from("seasons").insert({ kind: "beta", name: `Fresh${randomUUID().slice(0, 6)}`, starts_at: new Date(Date.now() - 60_000).toISOString(),
      claims_from: new Date(Date.now() - 60_000).toISOString(), first_round_at: "2099-01-04", ends_at: "2099-01-11", rounds: 1, status: "scheduled" }).select("id").single()).data!.id as number;
    try {
      assert.ifError((await admin.from("seasons").update({ status: "ended" }).eq("id", 1)).error);
      assert.ifError((await admin.from("seasons").update({ status: "active" }).eq("id", scratch)).error);
      const cells = take(6);
      const old = Date.now() - 120_000;
      const stale = await rpc(admin, "finalize_expedition", {
        p_user: a.id, p_id: randomUUID(), p_content_hash: "d".repeat(64), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
        p_started_at: old - 600_000, p_finished_at: old, p_distance_m: 500, p_accepted_samples: 9, p_rejected_samples: {}, p_cells: [], p_received_at: null,
        p_capture: { rules: "capture-rules-v1", claimedAt: old, cells, loops: 1, rejected: {} },
      });
      assert.equal(stale.capture.seasonEnded, true);
      assert.equal(stale.capture.takenCells, 0);
      assert.equal(stale.xpAwarded, 0);
      assert.deepEqual(await owned(a), []);
      assert.equal((await admin.from("capture_reveals").select("cell").eq("user_id", a.id).in("cell", cells)).data!.length, 6, "the interior is still revealed");
      const fresh = await capture(a, take(4), "walk", Date.now() - 1000);
      assert.equal(fresh.capture.takenCells, 4, "an activity recorded after the season began takes ground as usual");
    } finally {
      await admin.from("seasons").update({ status: "scheduled" }).eq("id", scratch);
      await admin.from("seasons").update({ status: "active" }).eq("id", 1);
      await admin.from("seasons").delete().eq("id", scratch);
    }
  });
});

describe("territory between guild members", () => {
  test("a loop leaves fellow members' ground with them, takes rival and unowned ground, and reveals through it", async () => {
    const [a, b, rival] = await many(3);
    await makeGuild([a, b]);
    const [friendly, hostile, fresh] = [take(6), take(5), take(4)];
    await capture(b, friendly);
    await capture(rival, hostile);
    const xpOf = async (p: Player) => Number((await admin.from("progress").select("xp").eq("user_id", p.id).maybeSingle()).data?.xp ?? 0);
    const xpBefore = await xpOf(a);
    const result = await capture(a, [...friendly, ...hostile, ...fresh]);
    assert.equal(result.capture.guildProtected, 6);
    assert.equal(result.capture.takenCells, 9, "the 5 rival cells and the 4 unowned ones");
    assert.deepEqual((await owned(b)).sort(), [...friendly].sort(), "the guild mate keeps their ground");
    assert.deepEqual((await owned(a)).sort(), [...hostile, ...fresh].sort());
    assert.equal(result.xpAwarded, 90, "10 XP for each of the 9 cells taken and nothing for protected ground");
    assert.equal((await xpOf(a)) - xpBefore, 90);
    assert.equal((await admin.from("capture_reveals").select("cell").eq("user_id", a.id).in("cell", friendly)).data!.length, 6, "the loop still reveals its whole interior");
    // Not in the same guild any more: the ground is takeable again.
    await rpc(b.client, "guild_leave");
    const retaken = await capture(a, friendly);
    assert.equal(retaken.capture.takenCells, 6);
    assert.equal(retaken.capture.guildProtected, 0);
  });
});

describe("capture XP for repeated ground", () => {
  test("new ground pays 10 without a cap; repeats within a season pay 5, then 2, then nothing; returning ground pays 5", async () => {
    const [a, b] = await many(2);
    const cells = take(4);
    // The rolling 24 hour rule is aged so that only the season policy decides what is paid.
    const age = async (p: Player) => {
      const { data } = await admin.from("capture_rewards").select("cell, rewarded_at").eq("user_id", p.id);
      if (data?.length) await admin.from("capture_rewards").upsert(data.map((r) => ({ user_id: p.id, cell: r.cell, rewarded_at: Number(r.rewarded_at) - 86_400_000 * 2 })));
    };
    const xp = (r: Result) => r.capture.xp as number;
    assert.equal(xp(await capture(a, cells)), 40, "first time: 10 each");
    await capture(b, cells);
    await age(a);
    assert.equal(xp(await capture(a, cells)), 20, "second payment in the season: 5 each");
    await capture(b, cells);
    await age(a);
    assert.equal(xp(await capture(a, cells)), 8, "third: 2 each");
    await capture(b, cells);
    await age(a);
    assert.equal(xp(await capture(a, cells)), 0, "fourth and later: nothing");
    // Returning ground: paid in an earlier season, first payment of this one is 5 and the next 2.
    const fresh = take(3);
    await capture(a, fresh);
    await admin.from("capture_season_rewards").update({ season_id: 0 }).eq("user_id", a.id).in("cell", fresh);
    await capture(b, fresh);
    await age(a);
    assert.equal(xp(await capture(a, fresh)), 15, "returning ground: 5 each");
    // No total cap: 400 distinct new cells pay 4,000 XP, more than a 3,000 XP cap would allow.
    const wide = take(400);
    const big = await capture(a, wide);
    assert.equal(big.capture.xp, 4000);
  });
});

describe("deduplication and eligibility", () => {
  test("a cell scores once per player and guild across modes; each cell belongs to the board of the mode that first claimed it", async () => {
    const [a1, a2, r1, r2] = await many(4);
    const gA = await makeGuild([a1, a2]);
    const gR = await makeGuild([r1, r2]);
    const c = await round();
    assert.equal((await tick(c.id)).started, 1);
    const cells = take(12);
    await capture(a1, cells, "walk");     // a1 claims twelve unowned cells walking
    await capture(r1, cells, "cycle");    // a rival cycles over them (rival ground: scores for the rival guild)
    await capture(a1, cells, "run");      // a1 runs them back: already claimed by this player and guild this round
    const walk = await guildRow(c, a1, "walk");
    assert.equal(walk.find((r) => r.mine)?.cells, 12, "a1's twelve cells stay on the walk board");
    assert.equal((await guildRow(c, a1, "run")).length, 0, "running them back adds nothing to the run board");
    assert.equal((await guildRow(c, r1, "cycle")).find((r) => r.mine)?.cells, 12);
    const view = await mine(a1, c);
    assert.equal(view.mine.cells, 12, "twelve cells, not twenty-four");
    assert.deepEqual(view.mine.modes, { walk: 12 });
    const guilds = await guildRow(c, a1);
    assert.equal(guilds.find((g) => g.guildId === gA)!.points, 12);
    assert.equal(guilds.find((g) => g.guildId === gR)!.points, 12, "the rival guild claimed the same cells once from rival ground");
  });

  test("members outside the top 15 earn the guild's place reward; only the score counts 15", async () => {
    const people = await many(17);
    const guild = await makeGuild(people);
    const c = await round();
    assert.equal((await tick(c.id)).started, 1);
    for (const [i, m] of people.entries()) assert.ifError((await admin.from("territory").upsert(claimRows(m, take(10 + i)))).error);
    const contributions = (await mine(people[0], c)).guild.contributions as Result[];
    assert.equal(contributions.filter((x) => x.counted).length, 15);
    assert.deepEqual(contributions.filter((x) => !x.counted).map((x) => x.cells).sort(), [10, 11]);
    assert.equal((await guildRow(c, people[0])).find((r) => r.guildId === guild)!.points, 285, "cells 12 to 26 add up to 285");
    await tick(c.id, freezeAt(c));
    await tick(c.id, releaseAt(c));
    const coins = async (p: Player) => (await ledger(p)).reduce((s, l) => s + Number(l.delta), 0);
    assert.equal(await coins(people[0]), 100, "ten cells, outside the top 15: first place pays the guild's 100, not the participation 15 on top");
    assert.equal(await coins(people[1]), 100);
    assert.equal(await coins(people[16]), 100 + 60, "the top individual also gets the best single board reward");
  });
});

async function scratchSeason(kind: "official" | "beta", rows: { who: Player; guild: string; cells: [number, number] }[], opts: { cancelLast?: boolean } = {}) {
  const number = kind === "official" ? 1000 + Math.floor(Math.random() * 8000) : null;
  const season = (await admin.from("seasons").insert({ kind, number, name: `Scratch${randomUUID().slice(0, 6)}`, starts_at: "2020-01-01", claims_from: "2020-01-01",
    first_round_at: "2020-01-06", ends_at: "2020-01-20", rounds: 2, round_seconds: 604800, status: "ended", reset_at: "2020-01-20" }).select("id").single()).data!.id as number;
  const item = (suffix: string) => `s${number}_${suffix}`;
  if (number) assert.ifError((await admin.from("cosmetic_items").insert(["cap", "pennant", "laurel"].map((s, i) => (
    { id: item(s), slot: s === "pennant" ? "pack" : "head", name: `Scratch ${s}`, description: "test", source: "season", sort_order: 900 + i })))).error);
  const roundIds: string[] = [];
  for (const n of [0, 1]) {
    const { data } = await admin.from("competitions").insert({ season_id: season, round: n + 1, starts_at: new Date(Date.now() - 7_200_000).toISOString(),
      ends_at: new Date(Date.now() - 3_600_000).toISOString(), status: "active", locked_at: new Date(Date.now() - 7_200_000).toISOString() }).select("id").single();
    const id = data!.id as string;
    roundIds.push(id);
    for (const g of new Set(rows.map((r) => r.guild))) {
      const members = rows.filter((r) => r.guild === g);
      await admin.from("competition_rosters").insert({ competition_id: id, guild_id: g, members: members.length });
      await admin.from("competition_roster_members").insert(members.map((r) => ({ competition_id: id, user_id: r.who.id, guild_id: g })));
    }
    const scored = rows.filter((r) => r.cells[n] > 0);
    if (scored.length) {
      assert.ifError((await admin.from("competition_scores").insert(scored.map((r) => ({ competition_id: id, track: "member", board: "guild", guild_id: r.guild, user_id: r.who.id,
        cells: r.cells[n], points: r.cells[n], held_cells: r.cells[n] })))).error);
      assert.ifError((await admin.from("competition_scores").insert(scored.map((r) => ({ competition_id: id, track: "individual", board: "walk", user_id: r.who.id, cells: r.cells[n], points: r.cells[n] })))).error);
    }
    await admin.from("competitions").update({ status: "final", finalized_at: new Date(Date.now() - 90_000_000).toISOString(), release_at: new Date(Date.now() - 3_600_000).toISOString() }).eq("id", id);
  }
  if (opts.cancelLast) {
    assert.equal((await tick(roundIds[0])).released, 1);
    assert.equal((await rpc(admin, "competition_cancel", { p_competition: roundIds[1] })).status, "cancelled");
    await rpc(admin, "competition_tick", {}); // the scheduler's real-time pass settles the season
    // ... and publishes the next weekly beta round, which these tests must not keep.
    await admin.from("competitions").delete().eq("season_id", 1).eq("status", "scheduled").gt("starts_at", new Date().toISOString());
  } else for (const id of roundIds) assert.equal((await tick(id)).released, 1);
  const paidAt = async () => (await admin.from("seasons").select("rewards_paid_at").eq("id", season).single()).data!.rewards_paid_at as string | null;
  const items = async (p: Player) => ((await admin.from("inventory").select("item_id").eq("user_id", p.id).eq("source", "season")).data ?? []).map((r) => (r.item_id as string).replace(/^s\d+_/, "")).sort();
  const seasonCoins = async (p: Player) => (await admin.from("coin_ledger").select("delta").eq("user_id", p.id).like("key", "season:%")).data!.reduce((s, l) => s + Number(l.delta), 0);
  const cleanup = async () => {
    await admin.from("competitions").delete().eq("season_id", season);
    if (number) {
      await admin.from("inventory").delete().like("item_id", `s${number}\\_%`);
      await admin.from("competition_rewards").delete().like("item_id", `s${number}\\_%`);
      await admin.from("appearance").update({ head: "gold_cap", pack: "daypack" }).in("user_id", rows.map((r) => r.who.id));
      await admin.from("cosmetic_items").delete().like("id", `s${number}\\_%`);
    }
    await admin.from("seasons").delete().eq("id", season);
  };
  return { id: season, items, seasonCoins, paidAt, cleanup };
}
const guildOfPlayer = async (p: Player) => (await admin.from("guild_members").select("guild_id").eq("user_id", p.id).single()).data!.guild_id as string;

describe("season champion qualification and beta seasons", () => {
  test("the champion's laurel needs ten cells for the guild in two rounds; one qualifying round is not enough", async () => {
    const [a1, a2, a3, b1, b2] = await many(5);
    await makeGuild([a1, a2, a3]);
    await makeGuild([b1, b2]);
    const season = await scratchSeason("official", [
      { who: a1, guild: await guildOfPlayer(a1), cells: [30, 30] }, { who: a2, guild: await guildOfPlayer(a2), cells: [12, 40] },
      { who: a3, guild: await guildOfPlayer(a3), cells: [11, 4] },
      { who: b1, guild: await guildOfPlayer(b1), cells: [20, 20] }, { who: b2, guild: await guildOfPlayer(b2), cells: [0, 0] }]);
    try {
      assert.deepEqual(await season.items(a1), ["cap", "laurel", "pennant"]);
      assert.deepEqual(await season.items(a2), ["cap", "laurel", "pennant"], "ten cells or more in both rounds");
      assert.deepEqual(await season.items(a3), [], "a3 qualified in one round only: not the champion's laurel, pennant or the participation cap");
      assert.deepEqual(await season.items(b1), ["cap", "pennant"], "runner-up: podium pennant, no laurel");
      assert.equal(await season.seasonCoins(a1), 300);
      assert.equal(await season.seasonCoins(a3), 0);
      // The season view: guild totals over the released rounds, and my grants (attached to the last round).
      const view = await rpc(a1.client, "competition_season", { p_season: season.id });
      assert.equal(view.final, true);
      assert.deepEqual((view.standings as Result[]).map((r) => [r.rank, r.points, r.mine]), [[1, 53 + 74, true], [2, 40, false]]);
      assert.deepEqual(view.myGuild, { rank: 1, points: 127 });
      assert.ok((view.rewards as Result[]).some((r) => r.kind === "season_coins" && r.coins === 300 && r.beta === false));
      assert.ok((view.rewards as Result[]).some((r) => r.kind === "season_item" && /_laurel$/.test(r.item)));
    } finally { await season.cleanup(); }
  });

  test("a season with one scoring guild has no champion or podium; players who took part still get the cap", async () => {
    const [a1, a2, quiet1, quiet2] = await many(4);
    await makeGuild([a1, a2]);
    await makeGuild([quiet1, quiet2]);
    const season = await scratchSeason("official", [
      { who: a1, guild: await guildOfPlayer(a1), cells: [25, 25] }, { who: a2, guild: await guildOfPlayer(a2), cells: [25, 25] },
      { who: quiet1, guild: await guildOfPlayer(quiet1), cells: [0, 0] }, { who: quiet2, guild: await guildOfPlayer(quiet2), cells: [0, 0] }]);
    try {
      assert.deepEqual(await season.items(a1), ["cap"]);
      assert.equal(await season.seasonCoins(a1), 0);
      const kinds = ((await admin.from("competition_rewards").select("kind").eq("user_id", a1.id)).data ?? []).map((r) => r.kind);
      assert.ok(!kinds.includes("guild") && kinds.includes("participation"), "an official round with one scoring guild pays no guild place, only participation");
    } finally { await season.cleanup(); }
  });

  test("beta seasons pay their round coins flagged as beta and never grant season items or the champion's coins", async () => {
    const [a1, a2, b1, b2] = await many(4);
    await makeGuild([a1, a2]);
    await makeGuild([b1, b2]);
    const season = await scratchSeason("beta", [
      { who: a1, guild: await guildOfPlayer(a1), cells: [30, 30] }, { who: a2, guild: await guildOfPlayer(a2), cells: [30, 30] },
      { who: b1, guild: await guildOfPlayer(b1), cells: [20, 20] }, { who: b2, guild: await guildOfPlayer(b2), cells: [20, 20] }]);
    try {
      assert.deepEqual(await season.items(a1), []);
      assert.equal(await season.seasonCoins(a1), 0);
      const paid = (await admin.from("coin_ledger").select("reason, delta").eq("user_id", a1.id)).data!.filter((l) => String(l.reason).startsWith("competition"));
      assert.ok(paid.length > 0 && paid.every((l) => l.reason === "competition_beta_reward"), "round coins are recorded as beta rewards");
      const rewards = (await admin.from("competition_rewards").select("beta").eq("user_id", a1.id)).data!;
      assert.ok(rewards.length > 0 && rewards.every((r) => r.beta));
      const history = await rpc(a1.client, "competition_history");
      assert.ok((history.rounds as Result[]).some((r) => r.seasonKind === "beta" && r.beta === true), "history marks beta rounds");
      const view = await rpc(a1.client, "competition_season", { p_season: season.id });
      assert.equal(view.season.kind, "beta");
      assert.deepEqual((view.standings as Result[]).map((r) => r.points), [120, 80]);
      assert.ok((view.rewards as Result[]).every((r) => r.beta === true && r.item === null));
    } finally { await season.cleanup(); }
  });
});

describe("boundaries and rosters", () => {
  test("a cancelled last round does not leave the season unsettled", async () => {
    const [a1, a2, b1, b2] = await many(4);
    await makeGuild([a1, a2]);
    await makeGuild([b1, b2]);
    const season = await scratchSeason("official", [
      { who: a1, guild: await guildOfPlayer(a1), cells: [30, 30] }, { who: a2, guild: await guildOfPlayer(a2), cells: [30, 30] },
      { who: b1, guild: await guildOfPlayer(b1), cells: [20, 20] }, { who: b2, guild: await guildOfPlayer(b2), cells: [20, 20] }], { cancelLast: true });
    try {
      assert.ok(await season.paidAt(), "the next scheduler pass settled the season");
      assert.deepEqual(await season.items(a1), [], "one released round is not two qualifying rounds");
    } finally { await season.cleanup(); }
  });

  test("the roster is the membership at the published start, whenever a late worker locks it", async () => {
    const [a, b, leaver, joiner] = await many(4);
    const guild = await makeGuild([a, b, leaver]);
    const c = await round();                                        // starts now
    await rpc(joiner.client, "guild_request", { p_guild: guild });  // joins after the start ...
    await rpc(leaver.client, "guild_leave");                        // ... and one leaves after it, both before the late lock
    assert.equal((await tick(c.id)).started, 1);
    const names = ((await mine(a, c)).guild.contributions as Result[]).map((x) => x.name).sort();
    assert.deepEqual(names, [a.name, b.name, leaver.name].sort(), "the leaver still belongs to this round's roster, the joiner does not");
    assert.equal((await mine(joiner, c)).rostered, false);
  });

  test("a late scheduler cannot take a new season's first capture (rolled back)", () => {
    const [oldCell, newCell] = take(2);
    const claimedAt = "(extract(epoch from now()) * 1000)::bigint";
    const sql = `
begin;
set local client_min_messages = warning;
create temp table r(k text, v jsonb);
create function pg_temp.fin(u uuid, id uuid, cell text) returns jsonb language sql as $f$
  select public.finalize_expedition(u, id, repeat('d', 64), 'walk', 'h3-walk-segments-v1', ${claimedAt} - 1800000, ${claimedAt}, 900, 12, '{}'::jsonb, '{}'::text[], null,
    jsonb_build_object('rules', 'capture-rules-v1', 'claimedAt', ${claimedAt}, 'cells', jsonb_build_array(cell), 'loops', 1, 'rejected', '{}'::jsonb)) $f$;
do $$
declare u1 uuid := gen_random_uuid(); u2 uuid := gen_random_uuid(); nxt integer; e uuid := gen_random_uuid(); xp0 bigint; first jsonb; again jsonb;
begin
  insert into auth.users(id, email) values (u1, u1 || '@example.test'), (u2, u2 || '@example.test');
  insert into public.profiles(id, display_name) values (u1, 'Late' || substr(u1::text, 1, 4)), (u2, 'Late' || substr(u2::text, 1, 4))
    on conflict (id) do update set display_name = excluded.display_name;
  update public.competitions set status = 'cancelled' where season_id = 1 and status in ('scheduled', 'active');
  -- u1 holds ground and has discovered it in the old season; a discovery row is permanent progress.
  insert into public.territory(cell, owner_id, captured_at, expedition_id) values ('${oldCell}', u1, 1, gen_random_uuid());
  insert into public.discoveries(user_id, cell, first_expedition_id, cursor) values (u1, '${oldCell}', gen_random_uuid(), 1);
  insert into public.progress(user_id, xp, discovered_cells, cursor) values (u1, 500, 1, 1) on conflict (user_id) do update set xp = 500;
  -- The beta preseason's boundary was five minutes ago and the next season already started; cron has not run.
  nxt := public.season_test_schedule('Late next', now() - interval '10 minutes', 3600, 2);
  update public.seasons set starts_at = now() - interval '2 days', ends_at = now() - interval '5 minutes' where id = 1;
  insert into r values ('before', to_jsonb(public.season_current()));
  first := pg_temp.fin(u2, e, '${newCell}');
  insert into r values ('first_status', first -> 'status');
  insert into r values ('first_taken', first -> 'capture' -> 'takenCells');
  insert into r values ('season_after', to_jsonb(public.season_current() = nxt));
  insert into r values ('old_gone', to_jsonb(not exists (select 1 from public.territory where cell = '${oldCell}')));
  insert into r values ('old_archived', to_jsonb(exists (select 1 from public.territory_archive where season_id = 1 and cell = '${oldCell}' and owner_id = u1)));
  insert into r values ('new_owned', to_jsonb(exists (select 1 from public.territory where cell = '${newCell}' and owner_id = u2)));
  insert into r values ('tick', public.competition_tick(now()));
  insert into r values ('new_survives_tick', to_jsonb(exists (select 1 from public.territory where cell = '${newCell}' and owner_id = u2)));
  insert into r values ('discovery_kept', to_jsonb((select count(*) from public.discoveries where user_id = u1)));
  insert into r values ('xp_kept', to_jsonb((select xp from public.progress where user_id = u1)));
  select xp into xp0 from public.progress where user_id = u2;
  again := pg_temp.fin(u2, e, '${newCell}');
  insert into r values ('retry_same', to_jsonb(again = first));
  insert into r values ('retry_pays_once', to_jsonb((select xp from public.progress where user_id = u2) = xp0));
  insert into r values ('season_rows', to_jsonb((select count(*) from public.capture_season_rewards where user_id = u2 and season_id = nxt)));
  -- An adventure recorded before the new season began still reveals but takes nothing from it.
  insert into r values ('stale_taken', pg_temp.fin(u1, gen_random_uuid(), '${take(1)[0]}') -> 'capture' -> 'takenCells');
end $$;
select k || '=' || v::text from r order by k;
rollback;`;
    const out = execFileSync("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", status.DB_URL], { input: sql, encoding: "utf8", env: { ...process.env, PGOPTIONS: "-c statement_timeout=60000" } });
    const got = Object.fromEntries(out.trim().split("\n").map((l) => [l.slice(0, l.indexOf("=")), JSON.parse(l.slice(l.indexOf("=") + 1))]));
    assert.equal(got.before, 1);
    assert.equal(got.season_after, true, "the capture advanced the late season boundary first");
    assert.equal(got.old_gone, true, "old ground is gone");
    assert.equal(got.old_archived, true, "and archived for the old season");
    assert.equal(got.new_owned, true, "the first capture of the new season is kept");
    assert.equal(got.first_taken, 1);
    assert.equal(got.tick.reset, 0);
    assert.equal(got.new_survives_tick, true, "and survives the scheduler's next pass");
    assert.equal(got.discovery_kept, 1, "discovery is permanent");
    assert.equal(got.xp_kept, 500, "XP is permanent");
    assert.equal(got.retry_same, true, "a retry returns the same result");
    assert.equal(got.retry_pays_once, true, "and pays nothing again");
    assert.equal(got.season_rows, 1);
  });
});

describe("rehearsal", () => {
  test("accelerated beta round, official Season 1 launch, reset at its start, and protections (rolled back)", () => {
    // All inside one transaction that is rolled back: the shared local database keeps its ownership and settings.
    const sql = `
begin;
set local client_min_messages = warning;
create temp table r(k text, v jsonb);
create function pg_temp.attempt(q text) returns text language plpgsql as $f$
begin execute q; return 'ok'; exception when others then return sqlerrm; end $f$;
do $$
declare s1 integer := 1; c uuid; u1 uuid := gen_random_uuid(); u2 uuid := gen_random_uuid(); first_monday timestamptz; official integer;
begin
  insert into auth.users(id, email) values (u1, u1 || '@example.test'), (u2, u2 || '@example.test');
  insert into public.profiles(id, display_name) values (u1, 'Rehearse' || substr(u1::text, 1, 4)), (u2, 'Rehearse' || substr(u2::text, 1, 4))
    on conflict (id) do update set display_name = excluded.display_name;
  update public.competitions set status = 'cancelled' where season_id = s1 and status in ('scheduled', 'active', 'final');
  insert into r values ('preseason', to_jsonb((select kind || ':' || status || ':' || coalesce(ends_at::text, 'open') from public.seasons where id = s1)));
  -- An accelerated beta round: sixty seconds long, already over.
  c := public.competition_test_round(now() - interval '2 minutes', 60, s1);
  insert into public.territory(cell, owner_id, captured_at, expedition_id) values
    ('8b00000000001ff', u1, 1, gen_random_uuid()), ('8b00000000002ff', u2, 1, gen_random_uuid());
  insert into r values ('owned', to_jsonb((select count(*) from public.territory where owner_id in (u1, u2))));
  insert into r values ('tick1', public.competition_tick(now()));
  insert into r values ('preseason_open_after_tick', to_jsonb((select status from public.seasons where id = s1)));
  insert into r values ('owned_after_tick', to_jsonb((select count(*) from public.territory where owner_id in (u1, u2))));
  -- Official Season 1 is explicit: confirmation, notice, a Monday, once.
  first_monday := date_trunc('week', (now() at time zone 'UTC') + interval '8 days') at time zone 'UTC';
  insert into r values ('launch_no_confirm', to_jsonb(pg_temp.attempt(format('select public.season_launch_official(%L, %L)', first_monday, 'yes'))));
  insert into r values ('launch_soon', to_jsonb(pg_temp.attempt(format('select public.season_launch_official(%L, %L)', now() + interval '2 hours', 'LAUNCH OFFICIAL SEASON'))));
  insert into r values ('launch_tuesday', to_jsonb(pg_temp.attempt(format('select public.season_launch_official(%L, %L)', first_monday + interval '1 day', 'LAUNCH OFFICIAL SEASON'))));
  insert into r values ('launch', public.season_launch_official(first_monday, 'LAUNCH OFFICIAL SEASON'));
  insert into r values ('launch_twice', to_jsonb(pg_temp.attempt(format('select public.season_launch_official(%L, %L)', first_monday + interval '7 days', 'LAUNCH OFFICIAL SEASON'))));
  select id into official from public.seasons where kind = 'official';
  insert into r values ('official', to_jsonb((select name || ':' || number || ':' || rounds || ':' || status || ':' || (ends_at = first_round_at + interval '56 days')::text from public.seasons where id = official)));
  insert into r values ('beta_ends_at_launch', to_jsonb((select ends_at = first_monday from public.seasons where id = s1)));
  insert into r values ('official_rounds', to_jsonb((select count(*) from public.competitions where season_id = official)));
  -- Nothing resets before the first official round starts.
  insert into r values ('tick_before_launch', public.competition_tick(now()));
  insert into r values ('owned_before_launch', to_jsonb((select count(*) from public.territory where owner_id in (u1, u2))));
  -- Test controls: a simulated clock past the launch resets the beta season's ground (and activates the official one) ...
  insert into r values ('tick_at_launch', public.competition_tick(first_monday + interval '1 hour'));
  insert into r values ('beta_status', to_jsonb((select status from public.seasons where id = s1)));
  insert into r values ('official_status', to_jsonb((select status from public.seasons where id = official)));
  insert into r values ('owned_after_reset', to_jsonb((select count(*) from public.territory where owner_id in (u1, u2))));
  insert into r values ('archived', to_jsonb((select count(*) from public.territory_archive where season_id = s1 and owner_id in (u1, u2))));
  insert into r values ('discovery_untouched', to_jsonb((select count(*) from public.discoveries where user_id in (u1, u2))));
  insert into r values ('beta_round_released', to_jsonb((select status from public.competitions where id = c)));
  insert into r values ('reset_again', public.competition_tick(now()));
  -- ... and once an official season is active no test control can touch it.
  insert into r values ('sim_tick_official', to_jsonb(pg_temp.attempt(format('select public.competition_tick(%L)', first_monday + interval '30 days'))));
  insert into r values ('single_round_tick_official', to_jsonb(pg_temp.attempt(format('select public.competition_tick(now(), %L)', (select id from public.competitions where season_id = official and round = 1)))));
  insert into r values ('test_round_official', to_jsonb(pg_temp.attempt(format('select public.competition_test_round(now(), 60, %s)', official))));
  insert into r values ('test_reset_official', to_jsonb(pg_temp.attempt(format('select public.season_test_reset(%s)', official))));
  insert into r values ('test_schedule_official_active', to_jsonb(pg_temp.attempt('select public.season_test_schedule(''Rehearsal'', now(), 60, 2)')));
  insert into r values ('real_tick_official', public.competition_tick(now()));
  -- Without the database's opt-in every test control refuses.
  delete from public.competition_settings;
  insert into r values ('no_optin_round', to_jsonb(pg_temp.attempt(format('select public.competition_test_round(now(), 60, %s)', s1))));
  insert into r values ('no_optin_clock', to_jsonb(pg_temp.attempt(format('select public.competition_tick(%L)', now() + interval '3 days'))));
  insert into r values ('no_optin_real', to_jsonb(pg_temp.attempt('select public.competition_tick(now())')));
end $$;
select k || '=' || v::text from r order by k;
rollback;`;
    const out = execFileSync("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", status.DB_URL], { input: sql, encoding: "utf8", env: { ...process.env, PGOPTIONS: "-c statement_timeout=60000" } });
    const got = Object.fromEntries(out.trim().split("\n").map((l) => [l.slice(0, l.indexOf("=")), JSON.parse(l.slice(l.indexOf("=") + 1))]));
    assert.equal(got.preseason, "beta:active:open", "the beta preseason is open-ended");
    assert.equal(got.tick1.finalized, 1, "the accelerated round is frozen");
    assert.equal(got.preseason_open_after_tick, "active", "an open preseason never resets by itself");
    assert.equal(got.owned_after_tick, 2);
    assert.match(got.launch_no_confirm, /confirmation_required/);
    assert.match(got.launch_soon, /invalid_schedule/);
    assert.match(got.launch_tuesday, /Monday/);
    assert.equal(got.launch.status, "scheduled");
    assert.match(got.launch_twice, /official_season_exists/);
    assert.equal(got.official, "Season 1:1:8:scheduled:true", "official Season 1 defaults to eight weeks");
    assert.equal(got.official_rounds, 8);
    assert.equal(got.beta_ends_at_launch, true, "the preseason ends when the first official round starts");
    assert.equal(got.tick_before_launch.reset, 0, "nothing resets before then");
    assert.equal(got.owned_before_launch, 2);
    assert.equal(got.tick_at_launch.reset, 1, "ground resets once, at the start of Season 1");
    assert.equal(got.beta_status, "ended");
    assert.equal(got.official_status, "active");
    assert.equal(got.owned_after_reset, 0, "ownership is cleared");
    assert.equal(got.archived, 2, "and archived for history");
    assert.equal(got.reset_again.reset, 0, "a second pass resets nothing");
    assert.equal(got.beta_round_released, "released");
    for (const key of ["sim_tick_official", "single_round_tick_official", "test_round_official", "test_reset_official", "test_schedule_official_active"]) {
      if (key === "test_schedule_official_active") assert.equal(got[key], "ok", "a beta test season may be scheduled, it simply waits");
      else assert.match(got[key], /official_season_protected/, key);
    }
    assert.equal(got.real_tick_official.reset, 0, "the real-time tick keeps working in official seasons");
    for (const key of ["no_optin_round", "no_optin_clock"]) assert.match(got[key], /test_controls_disabled/, key);
    assert.equal(got.no_optin_real, "ok", "the scheduler's real-time tick never needs the opt-in");
  });
});

test("hosted weekly beta scheduling needs no rehearsal controls and rejects overlap and clock overrides", () => {
  execFileSync("psql", ["-X","-q","-v","ON_ERROR_STOP=1",status.DB_URL], {input:`
  begin;
  delete from public.competition_settings;
  do $$
  declare t timestamptz := date_trunc('week', now() at time zone 'UTC') at time zone 'UTC' + interval '14 days'; c uuid;
  begin
    c := public.competition_schedule_beta(t);
    if not exists(select from public.competitions where id=c and ends_at=t+interval '7 days') then raise exception 'missing week'; end if;
    begin perform public.competition_schedule_beta(t); raise exception 'duplicate week';
    exception when exclusion_violation then null; end;
    begin perform public.competition_tick(now()+interval '1 minute'); raise exception 'clock accepted';
    exception when others then if sqlerrm not like '%test_controls_disabled%' then raise; end if; end;
  end $$;
  rollback;`});
});

test("a delayed lock excludes guilds created after the published start", async () => {
  const c = await round();
  const players = await many(2);
  await makeGuild(players);
  await tick(c.id);
  assert.equal((await mine(players[0], c)).rostered, false);
});

test("an immediate beta start keeps the weekly grid, renumbers, locks rosters and backdates nothing (rolled back)", () => {
  const sql = `
begin;
set local client_min_messages = warning;
delete from public.competition_settings;  -- hosted-like: no test controls
create temp table r(k text, v jsonb);
create function pg_temp.attempt(q text) returns text language plpgsql as $f$
begin execute q; return 'ok'; exception when others then return sqlerrm; end $f$;
do $$
declare
  u uuid := gen_random_uuid(); nextmon timestamptz := date_trunc('week', now() at time zone 'UTC') at time zone 'UTC' + interval '7 days';
  later uuid; res jsonb; new_id uuid; expected integer;
begin
  insert into auth.users(id, email) values (u, u || '@example.test');
  insert into public.profiles(id, display_name) values (u, 'Starter' || substr(u::text, 1, 4)) on conflict (id) do update set display_name = excluded.display_name;
  delete from public.competitions where season_id = 1;
  later := public.competition_schedule_beta(nextmon);                       -- the ordinary scheduled round (number 1)
  insert into public.territory(cell, owner_id, captured_at, expedition_id) values ('8b00000000003ff', u, 1, gen_random_uuid());  -- before the start
  res := public.competition_start_beta_now();
  new_id := (res ->> 'competition')::uuid;
  insert into r values ('res_round', res -> 'round');
  insert into r values ('res_status', res -> 'status');
  insert into r values ('ends_on_grid', to_jsonb((res ->> 'endsAt')::timestamptz = nextmon));
  insert into r values ('starts_now', to_jsonb(abs(extract(epoch from ((res ->> 'startsAt')::timestamptz - now()))) < 5));
  insert into r values ('later_round', to_jsonb((select round from public.competitions where id = later)));
  insert into r values ('later_window', to_jsonb((select starts_at = nextmon and ends_at = nextmon + interval '7 days' from public.competitions where id = later)));
  insert into r values ('later_status', to_jsonb((select status from public.competitions where id = later)));
  select count(*) into expected from (select guild_id from public.guild_membership_log
    where joined_at <= now() and (left_at is null or left_at > now()) group by guild_id having count(*) >= 2) x;
  insert into r values ('rosters_match', to_jsonb(expected = (select count(*) from public.competition_rosters where competition_id = new_id)));
  insert into r values ('locked', to_jsonb((select locked_at is not null from public.competitions where id = new_id)));
  -- (one transaction has one start time, so stamp the earlier capture a minute before it, as a real earlier request would be)
  update public.capture_transfers set at = now() - interval '1 minute' where cell = '8b00000000003ff';
  insert into r values ('claim_before_start', to_jsonb((select count(*) from public.competition_claims(new_id, 'individual') c where c.user_id = u)));
  insert into public.territory(cell, owner_id, captured_at, expedition_id) values ('8b00000000004ff', u, 1, gen_random_uuid());
  insert into r values ('claim_after_start', to_jsonb((select count(*) from public.competition_claims(new_id, 'individual') c where c.user_id = u)));
  insert into r values ('second_start', to_jsonb(pg_temp.attempt('select public.competition_start_beta_now()')));
  insert into r values ('next_week', to_jsonb(pg_temp.attempt(format('select public.competition_schedule_beta(%L)', nextmon + interval '7 days'))));
  insert into r values ('numbers', to_jsonb((select jsonb_agg(round order by starts_at) from public.competitions where season_id = 1)));
  insert into r values ('overlap', to_jsonb(pg_temp.attempt(format('select public.competition_schedule_beta(%L)', nextmon))));
  insert into r values ('tick_keeps_active', to_jsonb((public.competition_tick(now()) ->> 'started')::int = 0 and (select status from public.competitions where id = new_id) = 'active'));
  insert into r values ('seasons', to_jsonb((select count(*) from public.seasons)));
  insert into r values ('territory_untouched', to_jsonb((select count(*) from public.territory where owner_id = u)));
  insert into r values ('anon_cannot', to_jsonb(has_function_privilege('anon', 'public.competition_start_beta_now()', 'execute') or has_function_privilege('authenticated', 'public.competition_start_beta_now()', 'execute')));
end $$;
select k || '=' || v::text from r order by k;
rollback;`;
  const out = execFileSync("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", status.DB_URL], { input: sql, encoding: "utf8", env: { ...process.env, PGOPTIONS: "-c statement_timeout=60000" } });
  const got = Object.fromEntries(out.trim().split("\n").map((l) => [l.slice(0, l.indexOf("=")), JSON.parse(l.slice(l.indexOf("=") + 1))]));
  assert.equal(got.res_round, 1);
  assert.equal(got.res_status, "active", "the round is running and its roster is locked");
  assert.equal(got.ends_on_grid, true, "it ends at the next Monday 00:00 UTC");
  assert.equal(got.starts_now, true);
  assert.equal(got.later_round, 2, "the scheduled round becomes round 2");
  assert.equal(got.later_window, true, "and keeps its dates");
  assert.equal(got.later_status, "scheduled");
  assert.equal(got.rosters_match, true);
  assert.equal(got.locked, true);
  assert.equal(got.claim_before_start, 0, "nothing is backdated");
  assert.equal(got.claim_after_start, 1, "a capture after the start counts");
  assert.match(got.second_start, /round_running/);
  assert.equal(got.next_week, "ok", "normal weekly scheduling continues");
  assert.deepEqual(got.numbers, [1, 2, 3]);
  assert.match(got.overlap, /overlapping_round/);
  assert.equal(got.tick_keeps_active, true);
  assert.equal(got.seasons, 1, "no season was created or launched");
  assert.equal(got.territory_untouched, 2, "ownership is untouched");
  assert.equal(got.anon_cannot, false);
});

test("beta rounds are published weekly by the scheduler pass and stop when Season 1 is scheduled (rolled back)", () => {
  const sql = `
begin;
set local client_min_messages = warning;
delete from public.competition_settings;
create temp table r(k text, v jsonb);
do $$
declare
  mon timestamptz := date_trunc('week', now() at time zone 'UTC') at time zone 'UTC';
  n integer;
begin
  delete from public.competitions where season_id = 1;
  -- A gap: the last round ended a week ago and nothing is scheduled.
  insert into public.competitions(season_id, round, starts_at, ends_at, status) values (1, 7, mon - interval '14 days', mon - interval '7 days', 'released');
  insert into r values ('tick1', public.competition_tick(now()));
  insert into r values ('gap_round', to_jsonb((select round || ':' || (starts_at = mon + interval '7 days')::text || ':' || (ends_at = mon + interval '14 days')::text from public.competitions where status = 'scheduled')));
  select count(*) into n from public.competitions where status = 'scheduled';
  perform public.competition_tick(now());
  insert into r values ('no_duplicate', to_jsonb((select count(*) from public.competitions where status = 'scheduled') = n));
  -- Contiguous: a running round ends next Monday; the next one starts exactly there.
  delete from public.competitions where season_id = 1;
  insert into public.competitions(season_id, round, starts_at, ends_at, status, locked_at) values (1, 1, mon - interval '1 day', mon + interval '7 days', 'active', now());
  perform public.competition_tick(now());
  insert into r values ('contiguous', to_jsonb((select round || ':' || (starts_at = mon + interval '7 days')::text from public.competitions where status = 'scheduled')));
  -- Season 1 scheduled: the preseason has an end, so nothing more is published for it.
  delete from public.competitions where season_id = 1 and status = 'scheduled';
  update public.seasons set ends_at = mon + interval '30 days' where id = 1;
  perform public.competition_tick(now());
  insert into r values ('after_launch', to_jsonb((select count(*) from public.competitions where season_id = 1 and status = 'scheduled')));
  insert into r values ('internal', to_jsonb(has_function_privilege('service_role', 'public.competition_beta_ensure_next(timestamptz)', 'execute')));
end $$;
select k || '=' || v::text from r order by k;
rollback;`;
  const out = execFileSync("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", status.DB_URL], { input: sql, encoding: "utf8", env: { ...process.env, PGOPTIONS: "-c statement_timeout=60000" } });
  const got = Object.fromEntries(out.trim().split("\n").map((l) => [l.slice(0, l.indexOf("=")), JSON.parse(l.slice(l.indexOf("=") + 1))]));
  assert.equal(got.gap_round, "8:true:true", "after a gap the next Monday starts the next numbered round");
  assert.equal(got.no_duplicate, true);
  assert.equal(got.contiguous, "2:true", "rounds follow each other without a gap");
  assert.equal(got.after_launch, 0);
  assert.equal(got.internal, false);
});

test("deleted qualifiers and disqualifications cannot stall payouts or collide in the archive", async () => {
  const [gone, banned, a, b] = await many(4);
  const c = await round();
  await tick(c.id);
  for (const [p, count] of [
    [gone, 20],
    [banned, 21],
    [a, 16],
    [b, 15],
  ] as const)
    await capture(p, take(count));
  await tick(c.id, freezeAt(c));
  await rpc(admin, "competition_disqualify", {
    p_competition: c.id,
    p_kind: "user",
    p_user: banned.id,
    p_guild: null,
    p_reason: "other",
    p_note: null,
  });
  const remove = async (p: Player) => assert.ifError((await admin.auth.admin.deleteUser(p.id)).error);
  await remove(gone);
  await remove(banned);
  assert.equal((await tick(c.id, releaseAt(c))).released, 1);
  assert.equal((await tick(c.id, releaseAt(c))).released, 0);
  assert.equal(await balance(a), 75);
  assert.equal(await balance(b), 55);
  await remove(a);
  await remove(b);
  const rows = await admin
    .from("competition_results")
    .select("rank,user_id")
    .eq("competition_id", c.id)
    .eq("board", "walk");
  assert.ifError(rows.error);
  assert.deepEqual(
    rows.data!.sort((a, b) => a.rank - b.rank),
    [
      { rank: 1, user_id: null },
      { rank: 2, user_id: null },
    ],
  );
});

test("a waiting capture never holds the player lock needed by a due payout", async () => {
  const p = await player();
  const c = await round();
  await tick(c.id);
  await capture(p, take(15));
  await tick(c.id, freezeAt(c));
  const { spawn } = await import("node:child_process");
  const { once } = await import("node:events");
  const session = spawn("psql", ["-X", "-qAt", "-v", "ON_ERROR_STOP=1", status.DB_URL]);
  const exit = once(session, "exit");
  const at = Date.now();
  const args = {
    p_user: p.id,
    p_id: randomUUID(),
    p_hashes: [],
    p_commit: {
      contentHash: "e".repeat(64),
      mode: "walk",
      rulesVersion: "h3-walk-segments-v1",
      startedAt: at - 10000,
      finishedAt: at,
    },
    p_distance_m: 0,
    p_accepted_samples: 1,
    p_rejected_samples: {},
    p_cells: [],
    p_received_at: at,
    p_capture: { rules: "capture-rules-v1", cells: [], loops: 0, rejected: {} },
  };
  try {
    session.stdin.write(
      "begin; set local statement_timeout='10s'; select pg_advisory_xact_lock(hashtextextended('wayborn-territory',2)); select 'locked';\n",
    );
    for await (const data of session.stdout.iterator({ destroyOnReturn: false }))
      if (String(data).includes("locked")) break;
    const commit = rpc(admin, "commit_submission", args);
    session.stdin.end(`do $$ begin
      while not exists(select from pg_locks l where l.locktype='advisory' and not l.granted and pg_backend_pid()=any(pg_blocking_pids(l.pid))) loop
        perform pg_sleep(0.01);
      end loop;
      if not pg_try_advisory_xact_lock(hashtextextended('${p.id}',1)) then raise exception 'capture held player before territory'; end if;
      perform public.competition_tick('${new Date(releaseAt(c)).toISOString()}','${c.id}');
    end $$; commit;\n`);
    const [code] = await exit;
    const committed = await commit;
    assert.equal(code, 0);
    assert.deepEqual(await rpc(admin, "commit_submission", args), committed);
    assert.equal(await balance(p), 75);
    assert.equal((await tick(c.id, releaseAt(c))).released, 0);
  } finally {
    session.kill();
  }
});
