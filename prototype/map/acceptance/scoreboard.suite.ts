import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { gridDisk, latLngToCell } from "h3-js";

// SCOREBOARD (D31, scoreboard-rules-v1) against the real local Supabase: authenticated RPCs, RLS, the capture path,
// the competition lifecycle and the projection triggers. Expected values are written out from the reviewed scenarios
// in docs/specifications/features.json, never derived from the functions under test.
//
// The boundary release here is a SYNTHETIC fixture (`fixture: true`): cells far from Slovenia are assigned to
// municipality codes by hand. It tests attribution plumbing only. Real Slovenian attribution needs the licensed
// release and Hanan's independent H3 fixtures (delivery.md, SCOREBOARD readiness). Fixture releases are refused
// anywhere database test controls are off, so they can never attach to a live round.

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
const sql = (text: string) =>
  execFileSync("psql", ["-X", "-q", "-t", "-A", "-v", "ON_ERROR_STOP=1", status.DB_URL, "-c", text], { encoding: "utf8" }).trim();
sql("insert into competition_settings values ('test_controls', 'on') on conflict do nothing");

const MARIBOR = "070";
const HOCE = "160";
const OTHER = "001";
const release = `fixture-si-${randomBytes(4).toString("hex")}`;
before(() => {
  sql(`insert into boundary_releases (version, country, digest, source, licence, attribution, algorithm, fixture)
       values ('${release}', 'SI', '${randomBytes(32).toString("hex")}', 'synthetic acceptance fixture', 'test only',
               'Synthetic fixture', 'h3-r11-centre-inclusive-lower-code-v1', true)`);
  sql(`insert into municipalities values ('${release}', '${MARIBOR}', 'Maribor'), ('${release}', '${HOCE}', 'Hoče - Slivnica'),
       ('${release}', '${OTHER}', 'Ajdovščina')`);
  sql(`update boundary_releases set sealed_at = now() where version = '${release}'`);
});

// Cells far from any real municipality, attributed by hand (materialized into the sealed release, insert only).
const pool = gridDisk(latLngToCell(-41, -125, 11), 45).sort();
let next = 0;
const take = (count: number) => {
  assert.ok(next + count <= pool.length, "cell pool exhausted");
  return pool.slice(next, (next += count));
};
function attribute(cells: string[], code: string | null) {
  const values = cells.map((c) => `('${release}', '${c}', ${code ? `'${code}'` : "null"}, ${code ? "false" : "true"})`).join(",");
  sql(`insert into cell_regions (version, cell, code, outside) values ${values}`);
}
const cellsIn = (count: number, code: string | null) => {
  const cells = take(count);
  attribute(cells, code);
  return cells;
};

type Result = Record<string, any>;
type Player = { id: string; name: string; client: SupabaseClient };
const created: string[] = [];
const rounds: string[] = [];
async function rpc(client: SupabaseClient, name: string, args?: Record<string, unknown>): Promise<Result> {
  const { data, error } = await client.rpc(name, args);
  assert.ifError(error);
  return data as Result;
}
async function player(cls: string | null = "player", agree = true): Promise<Player> {
  const email = `${randomUUID()}@example.test`;
  const password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  assert.ifError(error);
  created.push(data.user!.id);
  const client = createClient(url, status.PUBLISHABLE_KEY, options);
  assert.ifError((await client.auth.signInWithPassword({ email, password })).error);
  const name = `S${randomUUID().replace(/-/g, "").slice(0, 10)}`;
  assert.equal((await client.rpc("set_display_name", { p_name: name })).data.status, "ok");
  if (cls) assert.equal((await rpc(admin, "account_class_set", { p_user: data.user!.id, p_class: cls })).status, "ok");
  // Sign-up classifies every account as a player; an unclassified account needs the row removed explicitly.
  else sql(`delete from account_classes where user_id = '${data.user!.id}'`);
  if (agree) assert.equal((await rpc(client, "scoreboard_agree", { p_agreement: "scoreboard-disclosure-v1" })).status, "ok");
  return { id: data.user!.id, name, client };
}
const many = (count: number) => Promise.all(Array.from({ length: count }, () => player()));
after(async () => {
  for (const id of rounds) await admin.from("competitions").delete().eq("id", id);
  for (const id of created) await admin.auth.admin.deleteUser(id);
});

type Adventure = { id: string; at: number; mode: string; cells: string[]; user: string };
let clock = Date.now() - 3_000_000;
function payload(a: Adventure) {
  return {
    p_user: a.user, p_id: a.id, p_content_hash: "d".repeat(64), p_mode: a.mode, p_rules_version: `h3-${a.mode}-segments-v1`,
    p_started_at: a.at - 1_800_000, p_finished_at: a.at, p_distance_m: 900, p_accepted_samples: 12, p_rejected_samples: {},
    p_cells: [], p_received_at: null,
    p_capture: { rules: "capture-rules-v2", claimedAt: a.at, cells: a.cells, loops: 1, rejected: {} },
  };
}
async function capture(p: Player, cells: string[], mode: "walk" | "run" | "cycle" = "walk", at?: number) {
  const a: Adventure = { id: randomUUID(), at: at ?? (clock += 5_000), mode, cells, user: p.id };
  const result = await rpc(admin, "finalize_expedition", payload(a));
  return { ...a, result };
}
// The phone never saw the first response and sends the same expedition again.
const retry = (a: Adventure) => rpc(admin, "finalize_expedition", payload(a));

let roundNumber = 20_000 + Math.floor(Math.random() * 50_000);
async function round(window: { from: number; to: number; at?: number } = { from: 0, to: 3_600_000 }, register = true) {
  const base = window.at ?? Date.now();
  const startsAt = new Date(base + window.from).toISOString();
  const endsAt = new Date(base + window.to).toISOString();
  const last = (await admin.from("competitions").select("round").eq("season_id", 1).order("round", { ascending: false }).limit(1).maybeSingle()).data?.round ?? 0;
  roundNumber = Math.max(roundNumber, last + 1);
  const { data, error } = await admin.from("competitions").insert({ season_id: 1, round: roundNumber++, starts_at: startsAt, ends_at: endsAt }).select("id").single();
  assert.ifError(error);
  rounds.push(data!.id);
  if (register) assert.equal((await rpc(admin, "scoreboard_register_round", { p_competition: data!.id, p_boundary: release })).status, "registered");
  await new Promise((resolve) => setTimeout(resolve, 30));
  return { id: data!.id as string, startsAt: new Date(startsAt).getTime(), endsAt: new Date(endsAt).getTime() };
}
type Round = Awaited<ReturnType<typeof round>>;
const tick = (id: string, at: number = Date.now()) => rpc(admin, "competition_tick", { p_now: new Date(at).toISOString(), p_competition: id });
const start = async (c: Round) => assert.equal((await tick(c.id)).started, 1);
const freeze = (c: Round) => tick(c.id, c.endsAt + 1_000);
const release_ = (c: Round) => tick(c.id, c.endsAt + 1_000 + 24 * 3_600_000 + 1_000);
const view = (p: Player, c: Round, scope: string, extra: Record<string, unknown> = {}) =>
  rpc(p.client, "scoreboard_view", { p_competition: c.id, p_scope: scope, ...extra });
const points = async (p: Player, c: Round, scope: string) => (await view(p, c, scope)).own.points as number;
const settings = (p: Player) => rpc(p.client, "scoreboard_settings");
async function rows(viewer: Player, c: Round, scope: string) {
  const out: Result[] = [];
  let cursor: string | null = null;
  do {
    const page: Result = await view(viewer, c, scope, { p_cursor: cursor, p_limit: 25 });
    assert.equal(page.status, "ok", JSON.stringify(page));
    out.push(...page.rows);
    cursor = page.next;
  } while (cursor);
  return out;
}

describe("first integration slice", () => {
  test("one confirmed adventure with 150 Maribor and 100 Hoče-Slivnica cells scores 150, 100 and 250, and a lost-response retry changes nothing", async () => {
    const p = await player();
    const c = await round();
    await start(c);
    const maribor = cellsIn(150, MARIBOR);
    const hoce = cellsIn(100, HOCE);
    const adventure = await capture(p, [...maribor, ...hoce]);
    assert.equal(adventure.result.capture.takenCells, 250);
    const expected = { [MARIBOR]: 150, [HOCE]: 100, SI: 250 };
    for (const [scope, value] of Object.entries(expected)) assert.equal(await points(p, c, scope), value, scope);
    const xp = (await admin.from("progress").select("xp").eq("user_id", p.id).single()).data!.xp;
    const again = await retry(adventure);
    assert.deepEqual(again, adventure.result, "the retry returns the saved result");
    for (const [scope, value] of Object.entries(expected)) assert.equal(await points(p, c, scope), value, `${scope} after retry`);
    assert.equal((await admin.from("progress").select("xp").eq("user_id", p.id).single()).data!.xp, xp, "no XP from the retry");
    const evidence = (await admin.from("capture_renewals").select("id").eq("owner_id", p.id)).data!.length;
    assert.equal(evidence, 0, "a retry is not a renewal");
  });

  test("SCOREBOARD-01 a running retake and a retry leave 150, 100 and 250 without a new board reward", async () => {
    const [p, rival] = await many(2);
    const c = await round();
    await start(c);
    const maribor = cellsIn(150, MARIBOR);
    const hoce = cellsIn(100, HOCE);
    await capture(p, maribor, "walk");
    await capture(p, hoce, "cycle");
    await capture(rival, [maribor[0]], "walk");
    const retake = await capture(p, [maribor[0]], "run");
    assert.equal(retake.result.capture.takenCells, 1, "the cell really changed owner back");
    await retry(retake);
    assert.equal(await points(p, c, MARIBOR), 150);
    assert.equal(await points(p, c, HOCE), 100);
    assert.equal(await points(p, c, "SI"), 250, "national union, linear");
    const mine = await rpc(p.client, "competition_mine", { p_competition: c.id });
    assert.equal(mine.mine.boards.run?.cells ?? 0, 0, "the Run board gains nothing from an already scored cell");
    assert.equal(await points(rival, c, MARIBOR), 1);
  });
});

describe("scoring evidence", () => {
  test("SCOREBOARD-02 simultaneous commits around another holder give one slot to the first evidence", async () => {
    const [p, other] = await many(2);
    const c = await round();
    await start(c);
    const [cell] = cellsIn(1, MARIBOR);
    await Promise.all([capture(p, [cell], "walk"), capture(other, [cell], "walk"), capture(p, [cell], "run")]);
    assert.equal(await points(p, c, MARIBOR), 1, "one point however the commits interleaved");
    const first = sql(`select mode from (select mode, at, id from capture_transfers where to_owner = '${p.id}' and cell = '${cell}'
                       union all select mode, at, id from capture_renewals where owner_id = '${p.id}' and cell = '${cell}') e
                       order by at, id limit 1`);
    const slot = sql(`select mode from scoreboard_first_claims('${c.id}') where user_id = '${p.id}' and cell = '${cell}'`);
    assert.equal(slot, first, "the slot and mode belong to the earliest recorded evidence");
  });

  test("SCOREBOARD-04 a claim at end minus 1 ms stays in the old round and one at the end enters the next, through late ticks", async () => {
    const p = await player();
    const a = await round({ from: 0, to: 3_600_000 });
    const b = await round({ from: 0, to: 3_600_000, at: a.endsAt });
    await start(a);
    const [early, edge] = cellsIn(2, MARIBOR);
    await capture(p, [early]);
    await capture(p, [edge]);
    sql(`update capture_transfers set at = '${new Date(a.endsAt - 1).toISOString()}' where to_owner = '${p.id}' and cell = '${early}'`);
    sql(`update capture_transfers set at = '${new Date(a.endsAt).toISOString()}' where to_owner = '${p.id}' and cell = '${edge}'`);
    for (let i = 0; i < 2; i++) {
      await tick(a.id, a.endsAt + 600_000);
      await tick(b.id, a.endsAt + 600_000);
    }
    const old = await view(p, a, "SI");
    assert.equal(old.phase, "review");
    assert.equal(old.own.points, 1, "only the end-minus-1-ms claim is frozen in the old round");
    assert.equal(await points(p, b, "SI"), 1, "only the claim at the end enters the new round");
    assert.equal(sql(`select count(*) from scoreboard_scores where competition_id = '${a.id}' and user_id = '${p.id}'`), "4", "combined and activity rows for both scopes");
  });

  test("SCOREBOARD-14 nine cells in each of two municipalities and a foreign claim give no local place and 18 national points", async () => {
    const p = await player();
    const c = await round();
    await start(c);
    const foreign = cellsIn(1, null);
    await capture(p, [...cellsIn(9, MARIBOR), ...cellsIn(9, HOCE), ...foreign]);
    for (const scope of [MARIBOR, HOCE]) {
      const own = (await view(p, c, scope)).own;
      assert.equal(own.points, 9);
      assert.equal(own.qualified, false);
      assert.equal(own.neededCells, 1);
      assert.equal(own.rank, null);
    }
    assert.equal(await points(p, c, "SI"), 18);
    assert.equal((await rpc(p.client, "competition_mine", { p_competition: c.id })).mine.cells, 19, "the foreign claim keeps its normal Frontier treatment");
    await freeze(c);
    assert.equal((await rpc(admin, "scoreboard_project", { p_competition: c.id })).status, "projected");
    assert.equal(await points(p, c, "SI"), 18, "projecting twice gives the same national points");
    assert.equal(await points(p, c, MARIBOR), 9);
  });

  test("SCOREBOARD-11 a missing mapping is unavailable, then one replay after the import projects once without touching ownership or Frontier", async () => {
    const p = await player();
    const c = await round();
    await start(c);
    const mapped = cellsIn(10, MARIBOR);
    const missing = take(2);
    await capture(p, [...mapped, ...missing]);
    assert.equal((await view(p, c, MARIBOR)).status, "unavailable", "no partial board while coverage is missing");
    await freeze(c);
    assert.equal((await view(p, c, "SI")).status, "unavailable");
    const frontier = await rpc(p.client, "competition_mine", { p_competition: c.id });
    const owners = sql(`select string_agg(cell || owner_id, ',' order by cell) from territory where cell in (${[...mapped, ...missing].map((x) => `'${x}'`).join(",")})`);
    attribute(missing, HOCE);
    const first = await rpc(admin, "scoreboard_project", { p_competition: c.id });
    const second = await rpc(admin, "scoreboard_project", { p_competition: c.id });
    assert.equal(first.status, "projected");
    assert.deepEqual(second, first, "a replay of a projected round changes nothing");
    assert.equal(await points(p, c, "SI"), 12);
    assert.equal(await points(p, c, HOCE), 2);
    assert.deepEqual(await rpc(p.client, "competition_mine", { p_competition: c.id }), frontier, "Frontier unchanged");
    assert.equal(sql(`select string_agg(cell || owner_id, ',' order by cell) from territory where cell in (${[...mapped, ...missing].map((x) => `'${x}'`).join(",")})`), owners);
  });

  test("SCOREBOARD-25 an adventure recorded offline in round A and synced during B scores once in B and never in A", async () => {
    const p = await player();
    const a = await round({ from: -60_000, to: 2_000 });
    const recordedAt = Date.now() - 1_000;
    await tick(a.id, Date.now());
    await new Promise((resolve) => setTimeout(resolve, 2_500));
    const b = await round({ from: -1_000, to: 3_600_000 });
    await start(b);
    await tick(a.id, a.endsAt + 1_000);
    const offline = await capture(p, cellsIn(10, MARIBOR), "walk", recordedAt);
    await retry(offline);
    assert.equal((await view(p, a, MARIBOR)).own.points, 0, "receipt decides: nothing is backdated into A");
    assert.equal(await points(p, b, MARIBOR), 10, "scored once in the round current at receipt");
  });
});

describe("renewal", () => {
  test("SCOREBOARD-15 renewing ground held since before the round scores once and changes no owner, XP, discovery or transfer", async () => {
    const p = await player();
    const held = cellsIn(12, MARIBOR);
    await capture(p, held);
    const c = await round();
    await start(c);
    const state = async () => ({
      xp: (await admin.from("progress").select("xp, discovered_cells").eq("user_id", p.id).single()).data,
      owners: sql(`select count(*) from territory where owner_id = '${p.id}' and cell in (${held.map((x) => `'${x}'`).join(",")})`),
      transfers: sql(`select count(*) from capture_transfers where cell in (${held.map((x) => `'${x}'`).join(",")})`),
    });
    const before = await state();
    const first = await capture(p, held);
    const second = await capture(p, held);
    await retry(first);
    await retry(second);
    assert.equal(first.result.capture.takenCells, 0, "a renewal takes nothing");
    assert.equal(first.result.capture.xp, 0, "a renewal pays no capture XP");
    assert.equal(await points(p, c, MARIBOR), 12);
    assert.equal(await points(p, c, "SI"), 12);
    assert.deepEqual(await state(), before, "owner, XP, discovery and transfer history unchanged");
  });

  test("SCOREBOARD-16 a renewed cell lost and retaken in another mode keeps one point and its first mode", async () => {
    const [p, rival] = await many(2);
    const [cell] = cellsIn(1, MARIBOR);
    await capture(p, [cell], "walk");
    const c = await round();
    await start(c);
    await capture(p, [cell], "walk");
    await capture(rival, [cell], "run");
    await capture(p, [cell], "cycle");
    assert.equal(await points(p, c, MARIBOR), 1);
    assert.equal(await points(rival, c, MARIBOR), 1);
    assert.equal(sql(`select mode from scoreboard_first_claims('${c.id}') where user_id = '${p.id}'`), "walk");
  });

  test("SCOREBOARD-17 a zero-point repeat after a rival equals the score keeps the earlier attainment first", async () => {
    const [a, b, ...fillers] = await many(5);
    const c = await round();
    await start(c);
    const aCells = cellsIn(12, MARIBOR);
    await capture(a, aCells);
    await capture(b, cellsIn(12, MARIBOR));
    for (const f of fillers) await capture(f, cellsIn(10, MARIBOR));
    await capture(a, [aCells[0]]);
    const board = await view(a, c, MARIBOR);
    assert.equal(board.suppressed, false);
    assert.deepEqual(board.rows.slice(0, 2).map((r: Result) => [r.name, r.points, r.rank]), [[a.name, 12, 1], [b.name, 12, 2]]);
    assert.equal((await view(b, c, MARIBOR)).own.gap, 1, "one more point passes the earlier holder of 12");
  });

  test("reviewer and unclassified captures never take a first slot, qualify or rank", async () => {
    const reviewer = await player("reviewer");
    const unknown = await player(null);
    const genuine = await player();
    const c = await round();
    await start(c);
    const cells = cellsIn(10, MARIBOR);
    await capture(reviewer, cells);
    await capture(unknown, cellsIn(10, MARIBOR));
    await capture(genuine, cells);
    assert.equal(await points(reviewer, c, MARIBOR), 0);
    assert.equal(await points(unknown, c, MARIBOR), 0);
    assert.equal(await points(genuine, c, MARIBOR), 10, "the genuine claim still counts");
  });
});

describe("ranks and publication", () => {
  test("SCOREBOARD-07 equal scores at one server instant rank by recorded transaction and two points pass 20", async () => {
    const [l1, l2, p20, p19, p10] = await many(5);
    const c = await round();
    await start(c);
    for (const [p, n] of [[l1, 30], [l2, 30], [p20, 20], [p19, 19], [p10, 10]] as const) await capture(p, cellsIn(n, MARIBOR));
    const instant = new Date(c.startsAt + 1).toISOString();
    sql(`update capture_transfers set at = '${instant}' where to_owner in ('${l1.id}', '${l2.id}') and at >= '${new Date(c.startsAt).toISOString()}'`);
    const board = await view(p19, c, MARIBOR);
    assert.equal(board.suppressed, false);
    assert.deepEqual(board.rows.map((r: Result) => [r.name, r.rank]), [[l1.name, 1], [l2.name, 2], [p20.name, 3], [p19.name, 4], [p10.name, 5]]);
    assert.deepEqual(board.podium.map((r: Result) => r.rank), [1, 2, 3]);
    assert.equal(board.own.rank, 4);
    assert.equal(board.own.gap, 2);
    assert.equal(board.own.name, p19.name, "the pinned row shows the viewer's own name");
    assert.deepEqual(board.own.look, board.rows[3].look, "and the same appearance as the viewer's published row");
  });

  test("SCOREBOARD-05 blocked rivals stay without a profile, opted-out friends and revoked leaders never leak through a cursor", async () => {
    const viewer = await player();
    const entrants = await many(6);
    const [blocked, friend] = await many(2);
    const c = await round();
    await start(c);
    for (const [i, e] of entrants.entries()) await capture(e, cellsIn(i === 0 ? 20 : 10 + i, MARIBOR));
    await capture(blocked, cellsIn(13, MARIBOR));
    await capture(friend, cellsIn(11, MARIBOR));
    const sent = await rpc(viewer.client, "friend_request", { p_name: friend.name });
    assert.equal((await rpc(friend.client, "friend_respond", { p_friendship: sent.friendshipId, p_accept: true })).status, "friends");
    const fs = await settings(friend);
    assert.equal((await rpc(friend.client, "scoreboard_visibility_set", { p_local: false, p_national: true, p_revision: fs.revision })).status, "ok");
    assert.equal((await rpc(viewer.client, "player_block", { p_name: blocked.name })).status, "ok");

    const page = await view(viewer, c, MARIBOR, { p_limit: 3 });
    assert.equal(page.rows?.[0]?.name, entrants[0].name, `the leader under fog is on the first page: ${JSON.stringify(page)}`);
    const all = await rows(viewer, c, MARIBOR);
    assert.equal(all.length, 7, `six entrants and the blocked rival are published: ${JSON.stringify(all)}`);
    const rival = all.find((r) => r.name === blocked.name)!;
    assert.equal(rival.profile, false, "no profile link across a block");
    assert.equal(all.some((r) => r.name === friend.name), false, "an opted-out friend is not published");
    for (const r of all) assert.deepEqual(Object.keys(r).sort(), ["look", "mine", "name", "points", "profile", "rank"]);
    // A SHA-256 signature can contain a 15-hex H3-looking substring by chance.
    // Validate its whole format separately, and check every other field for sensitive data.
    const { next: cursor, ...body } = page;
    assert.match(cursor, /^3\.[a-f0-9]{64}$/);
    assert.doesNotMatch(JSON.stringify(body), /8b[0-9a-f]{13}|capturedAt|"at"|latitude|longitude/, "no geometry, cells or activity times");

    const ls = await settings(entrants[0]);
    assert.equal((await rpc(entrants[0].client, "scoreboard_visibility_set", { p_local: false, p_national: true, p_revision: ls.revision })).status, "ok");
    const continued = await view(viewer, c, MARIBOR, { p_cursor: page.next, p_limit: 3 });
    assert.equal(continued.status, "stale", `the old continuation is refused: ${JSON.stringify(continued)}`);
    const fresh = await rows(viewer, c, MARIBOR);
    assert.equal(fresh.some((r) => r.name === entrants[0].name), false, "the revoked leader is gone");
    assert.equal((await view(viewer, c, MARIBOR, { p_cursor: `3.${"0".repeat(64)}` })).status, "stale", "a forged cursor is refused");
  });

  test("SCOREBOARD-08 ten cells place a player from the first one on and every viewer sees them, without a post-release rewrite", async () => {
    const [first, second, viewer] = await many(3);
    const c = await round();
    await start(c);
    const nobody = await view(viewer, c, MARIBOR);
    assert.deepEqual([nobody.status, nobody.suppressed, nobody.total, nobody.rows, nobody.podium], ["ok", false, 0, [], []], "an empty board says so");
    await capture(first, cellsIn(10, MARIBOR));
    await capture(second, cellsIn(9, MARIBOR));
    for (const who of [first, second, viewer]) {
      for (const scope of [MARIBOR, "SI"]) {
        const board = await view(who, c, scope);
        assert.equal(board.suppressed, false);
        assert.equal(board.total, 1);
        assert.deepEqual(board.rows.map((r: Result) => [r.rank, r.name, r.points]), [[1, first.name, 10]], `${who.name} sees the only qualifier`);
        assert.deepEqual(board.podium.map((r: Result) => r.name), [first.name]);
      }
    }
    assert.deepEqual([(await view(first, c, MARIBOR)).own.rank, (await view(first, c, MARIBOR)).own.gap], [1, null], "alone means first");
    const nine = (await view(second, c, MARIBOR)).own;
    assert.deepEqual([nine.points, nine.qualified, nine.neededCells, nine.rank, nine.place, nine.gap], [9, false, 1, null, null, null]);
    assert.deepEqual([(await view(viewer, c, MARIBOR)).own.points, (await view(viewer, c, MARIBOR)).own.neededCells], [0, 10]);

    await capture(second, cellsIn(1, MARIBOR));
    const two = await view(viewer, c, MARIBOR);
    assert.deepEqual(two.rows.map((r: Result) => [r.rank, r.name]), [[1, first.name], [2, second.name]]);
    assert.equal((await view(second, c, MARIBOR)).own.gap, 1);

    const hidden = await settings(first);
    assert.equal((await rpc(first.client, "scoreboard_visibility_set", { p_local: false, p_national: true, p_revision: hidden.revision })).status, "ok");
    assert.deepEqual((await view(viewer, c, MARIBOR)).rows.map((r: Result) => [r.rank, r.name]), [[1, second.name]], "a hidden player stays hidden on a small board");
    const own = (await view(first, c, MARIBOR)).own;
    assert.deepEqual([own.rank, own.place, own.private], [null, 1, true]);
    const back = await settings(first);
    assert.equal((await rpc(first.client, "scoreboard_visibility_set", { p_local: true, p_national: true, p_revision: back.revision })).status, "ok");

    await freeze(c);
    assert.equal((await rpc(admin, "competition_disqualify", { p_competition: c.id, p_kind: "user", p_user: second.id, p_guild: null, p_reason: "other" })).status, "recorded");
    assert.deepEqual((await view(viewer, c, MARIBOR)).rows.map((r: Result) => r.name), [first.name], "an exclusion during review leaves the others in place");
    await release_(c);
    const released = await view(first, c, MARIBOR);
    assert.deepEqual([released.own.points, released.own.rank], [10, 1]);
    assert.deepEqual([released.rows, released.podium], [[], []], "a released round still shows only your own result");
    const stored = () => sql(`select string_agg(user_id || ':' || coalesce(rank::text, '-'), ',' order by user_id) from scoreboard_results where competition_id = '${c.id}'`);
    const results = stored();
    await release_(c);
    assert.equal(stored(), results, "no rewrite");
  });

  test("SCOREBOARD-12 a removal before release leaves the ranks, a flag after release keeps its frozen result once", async () => {
    const players = await many(7);
    const [removed, flagged] = players;
    const c = await round();
    await start(c);
    for (const [i, p] of players.entries()) await capture(p, cellsIn(20 - i, MARIBOR));
    await freeze(c);
    await rpc(admin, "competition_disqualify", { p_competition: c.id, p_kind: "user", p_user: removed.id, p_guild: null, p_reason: "cheating" });
    await release_(c);
    await rpc(admin, "competition_disqualify", { p_competition: c.id, p_kind: "user", p_user: flagged.id, p_guild: null, p_reason: "cheating" });
    await release_(c);
    assert.equal((await view(removed, c, MARIBOR)).own.rank, null, "excluded from final ranks");
    assert.equal(sql(`select count(*) from scoreboard_results where competition_id = '${c.id}' and user_id = '${removed.id}'`), "0");
    const own = (await view(flagged, c, MARIBOR)).own;
    assert.deepEqual([own.points, own.rank], [19, 1], "the flagged player's frozen result survives once");
    assert.equal(sql(`select count(*) from scoreboard_results where competition_id = '${c.id}' and user_id = '${flagged.id}' and scope = '${MARIBOR}'`), "1");
  });

  test("SCOREBOARD-13 a local-only choice carries into the next round and an older request cannot change it", async () => {
    const [p, ...others] = await many(5);
    const a = await round();
    await start(a);
    const s = await settings(p);
    const chosen = await rpc(p.client, "scoreboard_visibility_set", { p_local: true, p_national: false, p_revision: s.revision });
    assert.equal(chosen.status, "ok");
    await freeze(a);
    const b = await round();
    await start(b);
    for (const q of [p, ...others]) await capture(q, cellsIn(10, MARIBOR));
    const stale = await rpc(p.client, "scoreboard_visibility_set", { p_local: true, p_national: true, p_revision: s.revision });
    assert.equal(stale.status, "stale");
    assert.deepEqual([stale.local, stale.national], [true, false]);
    assert.equal((await rows(others[0], b, MARIBOR)).some((r) => r.name === p.name), true, "local publication carried over");
    assert.equal((await rows(others[0], b, "SI")).some((r) => r.name === p.name), false, "no national disclosure");
  });

  test("SCOREBOARD-19 switching national off hides the row at once and keeps points, private place and released results", async () => {
    const [p, ...others] = await many(6);
    const a = await round();
    await start(a);
    for (const [i, q] of [p, ...others].entries()) await capture(q, cellsIn(10 + i, MARIBOR));
    await freeze(a);
    await release_(a);
    const releasedBefore = (await view(p, a, "SI")).own;
    const b = await round();
    await start(b);
    for (const [i, q] of [p, ...others].entries()) await capture(q, cellsIn(20 - i, MARIBOR));
    assert.equal((await view(p, b, "SI")).own.rank, 1);
    const s = await settings(p);
    assert.equal((await rpc(p.client, "scoreboard_visibility_set", { p_local: true, p_national: false, p_revision: s.revision })).status, "ok");
    assert.equal((await rows(others[0], b, "SI")).some((r) => r.name === p.name), false);
    const own = (await view(p, b, "SI")).own;
    assert.deepEqual([own.points, own.published, own.rank, own.place, own.private], [20, false, null, 1, true]);
    assert.equal((await rows(others[0], b, MARIBOR)).some((r) => r.name === p.name), true, "local stays published");
    assert.deepEqual((await view(p, a, "SI")).own, releasedBefore, "released results unchanged");
  });

  test("SCOREBOARD-27 a blocked pair stays published at unchanged places without profiles or social actions", async () => {
    const [a, b, ...others] = await many(5);
    const c = await round();
    await start(c);
    for (const [i, q] of [a, b, ...others].entries()) await capture(q, cellsIn(20 - i, MARIBOR));
    const before = (await rows(others[0], c, MARIBOR)).map((r) => [r.name, r.rank]);
    assert.equal((await rpc(a.client, "player_block", { p_name: b.name })).status, "ok");
    for (const [viewer, other] of [[a, b], [b, a]]) {
      const list = await rows(viewer, c, MARIBOR);
      assert.deepEqual(list.map((r) => [r.name, r.rank]), before, "same places for everyone");
      assert.equal(list.find((r) => r.name === other.name)!.profile, false);
      assert.equal((await rpc(viewer.client, "player_profile", { p_name: other.name })).status, "not_found", "no profile across the block");
    }
    assert.equal((await rows(others[0], c, MARIBOR)).find((r) => r.name === b.name)!.profile, true, "others keep the profile link");
  });

  test("SCOREBOARD-26 each account reads and changes only its own selection, agreement and position", async () => {
    const one = await player();
    const two = await player("player", false);
    await rpc(two.client, "scoreboard_visibility_set", { p_local: false, p_national: true, p_revision: 1 });
    const c = await round();
    await start(c);
    await capture(one, cellsIn(11, MARIBOR));
    await capture(two, cellsIn(12, HOCE));
    assert.equal((await rpc(one.client, "scoreboard_select", { p_country: "SI", p_code: MARIBOR })).status, "ok");
    assert.equal((await rpc(two.client, "scoreboard_select", { p_country: "SI", p_code: HOCE })).status, "ok");
    const [s1, s2] = [await settings(one), await settings(two)];
    assert.deepEqual([s1.municipality, s1.local], [MARIBOR, true]);
    assert.deepEqual([s2.municipality, s2.local], [HOCE, false]);
    // Settings shows the remembered municipality by name, from the newest usable release.
    assert.deepEqual([s1.municipalityLabel, s2.municipalityLabel], ["Maribor", "Hoče - Slivnica"]);
    assert.equal((await view(one, c, "SI")).own.points, 11);
    assert.equal((await view(two, c, "SI")).own.points, 12);
    assert.equal((await view(one, { id: c.id } as Round, undefined as unknown as string, {})).scope.code, MARIBOR, "default scope is the remembered municipality");
    const spoof = await one.client.rpc("scoreboard_select", { p_country: "SI", p_code: OTHER, p_user: two.id });
    assert.ok(spoof.error, "no client-supplied identity is accepted");
    assert.equal((await settings(two)).municipality, HOCE);
    const direct = await one.client.from("scoreboard_visibility").select("*");
    assert.ok(direct.error || direct.data!.length === 0, "no direct table access");
    const anon = createClient(url, status.PUBLISHABLE_KEY, options);
    assert.ok((await anon.rpc("scoreboard_view", {})).error, "anonymous callers are refused");
  });
});

describe("selection, agreement and transition", () => {
  test("SCOREBOARD-22 an unsupported country fabricates no selection, scores nowhere in Slovenia and Slovenia can still be browsed", async () => {
    const p = await player();
    const c = await round();
    await start(c);
    const unsupported = await rpc(p.client, "scoreboard_select", { p_country: "DE", p_code: null });
    assert.equal(unsupported.status, "unsupported");
    assert.equal(unsupported.country, null);
    await capture(p, cellsIn(10, null));
    assert.equal(await points(p, c, "SI"), 0);
    const regions = await rpc(p.client, "scoreboard_regions", { p_country: "SI", p_query: "mar" });
    assert.deepEqual(regions.regions, [{ code: MARIBOR, label: "Maribor" }]);
    assert.equal((await rpc(p.client, "scoreboard_select", { p_country: "SI", p_code: "999" })).status, "invalid");
    assert.equal((await settings(p)).country, null);
  });

  test("SCOREBOARD-23 a beta round keeps its curve and rewards without geography while the registered round scores linearly", async () => {
    const p = await player();
    const beta = await round(undefined, false);
    await start(beta);
    await capture(p, cellsIn(250, MARIBOR));
    const betaBoard = await rpc(p.client, "competition_mine", { p_competition: beta.id });
    assert.equal(betaBoard.mine.points, 212, "competition-rules-v1 keeps 200 + 50/4");
    assert.equal((await rpc(p.client, "scoreboard_view", { p_competition: beta.id, p_scope: "SI" })).status, "no_round");
    await freeze(beta);
    await release_(beta);
    assert.equal(sql(`select count(*) from scoreboard_scores where competition_id = '${beta.id}'`), "0");
    const rewarded = sql(`select count(*) from competition_rewards where competition_id = '${beta.id}' and user_id = '${p.id}'`);
    assert.ok(Number(rewarded) >= 1, "the beta round still pays under its original rules");
    const next = await round();
    await start(next);
    await capture(p, cellsIn(250, MARIBOR));
    assert.equal(await points(p, next, "SI"), 250);
  });

  test("SCOREBOARD-24 registration without test controls refuses started, non-14-day and fixture rounds and changes nothing", async () => {
    const c = await round(undefined, false);
    const monday = sql(`select to_char(date_trunc('week', now() at time zone 'UTC') + interval '14 days', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`);
    const live = `live-si-${randomBytes(4).toString("hex")}`;
    const attempt = (body: string) => sql(`begin; delete from competition_settings where key = 'test_controls';
      insert into boundary_releases (version, country, digest, source, licence, attribution, algorithm, sealed_at)
        values ('${live}', 'SI', '${randomBytes(32).toString("hex")}', 'rehearsal', 'rehearsal', 'Rehearsal', 'h3-r11-centre-inclusive-lower-code-v1', now());
      ${body}; rollback;`).split("\n").filter(Boolean).pop();
    assert.match(attempt(`update competitions set starts_at = now() - interval '1 minute' where id = '${c.id}';
      select scoreboard_register_round('${c.id}', '${live}')->>'status'`)!, /started/);
    assert.match(attempt(`update competitions set starts_at = '${monday}', ends_at = '${monday}'::timestamptz + interval '7 days' where id = '${c.id}';
      select scoreboard_register_round('${c.id}', '${live}')->>'status'`)!, /invalid_calendar/);
    assert.match(attempt(`update competitions set starts_at = '${monday}', ends_at = '${monday}'::timestamptz + interval '14 days' where id = '${c.id}';
      select scoreboard_register_round('${c.id}', '${release}')->>'status'`)!, /fixture_boundary/);
    assert.match(attempt(`insert into seasons (number,name,starts_at,claims_from,first_round_at,ends_at,rounds,round_seconds)
      values (987654,'Calendar test','${monday}','${monday}','${monday}','${monday}'::timestamptz+interval '112 days',8,1209600);
      update competitions set season_id=(select id from seasons where number=987654),round=3,
        starts_at='${monday}'::timestamptz+interval '28 days',ends_at='${monday}'::timestamptz+interval '42 days' where id='${c.id}';
      select scoreboard_register_round('${c.id}', '${live}')->>'status'`)!, /registered/, "a future Monday 14-day round on a sealed licensed release registers");
    assert.equal(sql(`select count(*) from scoreboard_rounds where competition_id = '${c.id}'`), "0", "every attempt rolled back");
    assert.equal(sql(`select value from competition_settings where key = 'test_controls'`), "on");
  });

  test("SCOREBOARD-18 both scopes default on and legacy retries preserve opt-outs", async () => {
    const p = await player("player", false);
    const others = await many(5);
    const c = await round();
    await start(c);
    for (const q of [p, ...others]) await capture(q, cellsIn(10, MARIBOR));
    const initial = await settings(p);
    assert.deepEqual([initial.agreed, initial.local, initial.national], [true, true, true]);
    for (const scope of [MARIBOR, "SI"])
      assert.equal((await rows(others[0], c, scope)).some((r) => r.name === p.name), true);
    assert.equal((await rpc(p.client, "scoreboard_agree", { p_agreement: "scoreboard-disclosure-v0" })).status, "outdated");
    const agreed = await rpc(p.client, "scoreboard_agree", { p_agreement: "scoreboard-disclosure-v1" });
    assert.deepEqual([agreed.agreed, agreed.local, agreed.national], [true, true, true]);
    await rpc(p.client, "scoreboard_visibility_set", { p_local: false, p_national: true, p_revision: agreed.revision });
    assert.equal((await rows(others[0], c, MARIBOR)).some((r) => r.name === p.name), false);
    const again = await rpc(p.client, "scoreboard_agree", { p_agreement: "scoreboard-disclosure-v1" });
    assert.equal(again.local, false, "a repeated agreement never resets a later choice");
    assert.equal((await rows(others[0], c, "SI")).some((r) => r.name === p.name), true);
    const next = await round();
    await start(next);
    for (const q of [p, ...others]) await capture(q, cellsIn(10, MARIBOR));
    assert.equal((await rows(others[0], next, MARIBOR)).some((r) => r.name === p.name), false);
    assert.equal((await rows(others[0], next, "SI")).some((r) => r.name === p.name), true, "no new prompt in the next round");
  });
});

test("SCOREBOARD-28 activity is assigned after deduplication and survives release", async () => {
  const p = await player();
  const c = await round();
  await start(c);
  const first = cellsIn(10, MARIBOR);
  await capture(p, first);
  await capture(p, first, "run");
  await capture(p, cellsIn(10, MARIBOR), "cycle");
  for (const phase of ["active", "review", "released"]) {
    if (phase === "review") await freeze(c);
    if (phase === "released") await release_(c);
    for (const scope of [MARIBOR, "SI"]) {
      for (const [mode, expected] of Object.entries({ all: 20, walk: 10, run: 0, cycle: 10 })) {
        const board = await view(p, c, scope, { p_mode: mode });
        assert.equal(board.phase, phase);
        assert.equal(board.own.points, expected);
        // Ten cells place in each activity on its own; a released round shows only your own result.
        const placed = expected >= 10;
        assert.equal(board.own.rank, placed ? 1 : null);
        assert.deepEqual(board.rows.map((r: Result) => [r.rank, r.name, r.points]), placed && phase !== "released" ? [[1, p.name, expected]] : []);
      }
    }
  }
  assert.equal((await view(p,c,"SI",{p_mode:"fly"})).status,"invalid");
});

test("SCOREBOARD-34 your season shows only your own places in finished rounds", async () => {
  const [me, rival] = await many(2);
  const [a, b] = [await round(), await round()];
  const g = randomUUID();
  const season = (p: Player, code?: string) => rpc(p.client, "frontier_season_places", { p_code: code ?? null });
  const at = (v: Result, n: number) => v.places.filter((x: Result) => x.round === n);
  assert.equal((await rpc(me.client, "scoreboard_select", { p_country: "SI", p_code: MARIBOR })).status, "ok");
  await start(a);
  try {
    // Rounds 7 and 8 of the season, so that other fixtures' rounds stay out of the way.
    sql(`update scoreboard_rounds set season_round = 7 where competition_id = '${a.id}';
      update scoreboard_rounds set season_round = 8 where competition_id = '${b.id}';
      insert into league_rounds (competition_id, locked_at) values ('${a.id}', now());
      insert into guilds(id, name, name_key, emblem) values ('${g}', 'Stones', '${g}', 'heron');
      insert into guild_members(user_id, guild_id, role) values ('${me.id}', '${g}', 'leader');
      insert into competition_rosters(competition_id, guild_id, members) values ('${a.id}', '${g}', 1);
      insert into competition_roster_members(competition_id, user_id, guild_id) values ('${a.id}', '${me.id}', '${g}');
      insert into league_seats(competition_id, player, tier, pool) values ('${a.id}', '${me.id}', 2, 1), ('${a.id}', '${rival.id}', 2, 1);
      insert into league_seats(competition_id, guild, tier, pool) values ('${a.id}', '${g}', 3, 1)`);
    await capture(rival, cellsIn(14, MARIBOR));
    await capture(me, [...cellsIn(12, MARIBOR), ...cellsIn(10, HOCE)]);
    assert.deepEqual(at(await season(me), 7), [], "a round that is still being played has no place yet");
    await freeze(a);
    assert.deepEqual(at(await season(me), 7), [], "nor has a round in review");
    await release_(a);
    assert.equal(sql(`select league_settle('${a.id}')`), "settled");
    sql(`delete from competition_rewards where competition_id = '${a.id}' and user_id = '${me.id}';
      insert into competition_rewards(competition_id, user_id, kind, key, coins) values
        ('${a.id}', '${me.id}', 'participation', 'x', 15), ('${a.id}', '${me.id}', 'board', 'walk', 40)`);
    const mine = await season(me);
    assert.deepEqual([mine.status, mine.rounds, mine.season.id], ["ok", 8, 1]);
    // 14 beats 12 in Maribor; 22 beats 14 in Slovenia and in the league.
    assert.deepEqual(at(mine, 7), [{ round: 7, local: 2, national: 1, league: 1, guild: 1, coins: 55 }]);
    assert.equal(at(await season(me, HOCE), 7)[0].local, 1, "a municipality you look at has its own place");
    const theirs = at(await season(rival), 7)[0];
    assert.deepEqual([theirs.local, theirs.national, theirs.league, theirs.guild], [null, 2, 2, null], "no home and no guild: no place there");
    assert.doesNotMatch(JSON.stringify(mine), new RegExp(`${rival.id}|${rival.name}|${me.name}`));
    await rpc(me.client, "scoreboard_visibility_set", { p_local: false, p_national: false, p_revision: 1 });
    assert.deepEqual(at(await season(me), 7), at(mine, 7), "a finished round stays as it was");
    await start(b);
    assert.equal((await season(me)).current, 8);
    const anyone = createClient(url, status.PUBLISHABLE_KEY, options);
    assert.ok((await anyone.rpc("frontier_season_places", {})).error, "only for a signed-in player");
  } finally {
    sql(`delete from guilds where id = '${g}'`);
  }
});

test("SCOREBOARD-30 expedition standing is private and linked to scored ground", async () => {
  const [p, other] = await many(2);
  const c = await round();
  await start(c);
  const cells = cellsIn(12, MARIBOR);
  const a = await capture(p, cells);
  const result = (player: Player, id: string) => rpc(player.client, "scoreboard_outcome", { p_expedition: id });
  const outcome = await result(p, a.id);
  assert.equal(outcome.competition.id, c.id);
  assert.equal(outcome.own.points, 12);
  assert.equal((await result(other,a.id)).status,"none");
  assert.equal((await result(p,(await capture(p,cells)).id)).status,"none");
});

test("LEAGUES-09 final promotion precedes reset and group access is private", async () => {
  const members = await many(4);
  const c = await round();
  await start(c);
  sql(`insert into league_rounds(competition_id,locked_at) values ('${c.id}',now())`);
  sql(`update scoreboard_rounds set season_round=8 where competition_id='${c.id}'`);
  for (const [i,p] of members.entries()) {
    await capture(p,cellsIn(20-i,MARIBOR));
    sql(`insert into league_seats(competition_id,player,tier,pool) values ('${c.id}','${p.id}',3,1)`);
  }
  sql(`insert into league_choices(player,enabled) select player,true from league_seats where competition_id='${c.id}'`);
  const read = (p: Player)=>rpc(p.client,"league_view",{p_competition:c.id,p_guild:false});
  assert.equal((await read(await player("reviewer"))).status,"unseated");
  const board = await read(members[0]);
  assert.deepEqual(board.rows.map((v:Result)=>v.toTier),[4,3,3,2]);
  assert.equal(board.rows[0].mine,true);
  await rpc(members[1].client,"scoreboard_visibility_set",{p_local:true,p_national:false,p_revision:1});
  const hidden = (await read(members[0])).rows[1];
  assert.equal(hidden.name,null);
  assert.equal(hidden.points,null);
  await freeze(c);
  await release_(c);
  assert.equal(sql(`select league_settle('${c.id}')`),"settled");
  assert.equal((await read(members[0])).nextTier,2);
  assert.equal(sql(`select league_settle('${c.id}')`),"settled");
  assert.equal((await read(members[0])).nextTier,2);
});

test("LEAGUES-04 a late player joins without moving Bronze or Legend seats or reopening results", async () => {
  const members = await many(4);
  const c = await round();
  await start(c);
  sql(`update scoreboard_rounds set season_round=3 where competition_id='${c.id}';
       insert into league_rounds(competition_id,locked_at) values ('${c.id}',now());
       insert into league_seats(competition_id,player,tier,pool) values
         ${members.map((p,i) => `('${c.id}','${p.id}',${i<2?1:7},1)`).join(",")}`);
  const late = await player();
  const read = (p: Player) => rpc(p.client, "league_view", { p_competition: c.id });
  assert.equal((await read(late)).tier, 1);
  for (const [i,p] of [...members,late].entries()) await capture(p,cellsIn([14,11,15,12,13][i],MARIBOR));
  await freeze(c);
  await release_(c);
  assert.equal(sql(`select league_settle('${c.id}')`), "settled");
  assert.deepEqual(await Promise.all([members[1],members[2],late].map(async p => {
    const v = await read(p);
    return [v.place, v.tier, v.settledTier];
  })), [[3,1,1],[1,7,7],[2,1,1]]);
  const after = await player();
  assert.equal(sql(`select league_lock('${c.id}')`), "locked");
  assert.equal((await read(after)).status, "unseated");
  assert.equal(sql(`select count(*) from league_seats where competition_id='${c.id}'`), "5");
});

test("LEAGUES-08 seeded groups lock once and accept mid-round sign-ups", async () => {
  const entrants = await many(31);
  const c = await round();
  await start(c);
  // Limit this synthetic grouping to the 31 fixture players. All class changes roll back.
  const snapshot = sql(`begin;
    update account_classes set class='test' where user_id not in (${entrants.map(p => `'${p.id}'`).join(",")});
    insert into league_rounds (competition_id) values ('${c.id}');
    select league_lock('${c.id}');
    create temp table original as select player,tier,pool from league_seats where player is not null and competition_id='${c.id}';
    select string_agg(n::text,',' order by n desc) from (select count(*) n from original group by pool) g;
    select league_lock('${c.id}');
    insert into auth.users(id) values (gen_random_uuid());
    select string_agg(n::text,',' order by n desc) from (select count(*) n from league_seats where player is not null and competition_id='${c.id}' and tier=1 group by pool) g;
    select count(*) from (select * from original except select player,tier,pool from league_seats where competition_id='${c.id}') moved;
    select count(*) from league_positions('${c.id}') where place is not null or destination<>tier;
    rollback;`);
  assert.equal(snapshot, "locked\n16,15\nlocked\n16,16\n0\n0");
  assert.ok((await entrants[0].client.rpc("league_lock", { p_round: c.id })).error);
  assert.ok((await entrants[0].client.from("league_seats").select("*")).error);
});

test("LEAGUES-14 repair a locked round without changing peers or publication", async () => {
  const [existing, withdrawn, privatePlayer, reviewer] = await Promise.all([player(), player(), player("player", false), player("reviewer")]);
  await rpc(privatePlayer.client, "scoreboard_visibility_set", { p_local: false, p_national: false, p_revision: 1 });
  const c = await round();
  await start(c);
  const read = (p: Player) => rpc(p.client, "league_view", { p_competition: c.id });
  sql(`insert into league_rounds(competition_id, locked_at) values ('${c.id}', now());
    insert into league_seats(competition_id,player,tier,pool) values ('${c.id}','${existing.id}',3,9);
    insert into league_choices(player,enabled) values ('${withdrawn.id}',false)`);
  try {
    await capture(privatePlayer, cellsIn(12, MARIBOR));
    await capture(withdrawn, cellsIn(11, MARIBOR));
    for (let i = 0; i < 2; i++) {
      assert.equal(sql(`select league_lock('${c.id}')`), "locked");
      assert.equal(sql(`select count(*) from account_classes a where a.class='player' and not exists
        (select 1 from league_seats s where s.player=a.user_id and s.competition_id='${c.id}')`), "0");
      assert.equal(sql(`select tier||','||pool from league_seats where competition_id='${c.id}' and player='${existing.id}'`), "3,9");
    }
    assert.equal((await read(reviewer)).status, "unseated");
    assert.equal((await read(privatePlayer)).rows.find((p: Result) => p.mine).points, 12);
    assert.equal((await read(withdrawn)).tier, 1);
    const late = await player();
    const seat = await read(late);
    assert.equal(seat.tier, 1);
    assert.equal(seat.enabled, true);
    assert.equal((await rpc(late.client, "league_enroll", { p_enabled: false, p_revision: seat.revision })).enabled, true);
    assert.equal((await read(late)).tier, 1);
    // Inspect the same pool even on a stack with many other fixture accounts.
    sql(`update league_seats set pool=999 where competition_id='${c.id}' and player in ('${late.id}','${withdrawn.id}','${privatePlayer.id}')`);
    const peers = (await read(late)).rows.filter((p: Result) => !p.mine);
    assert.deepEqual(peers.map((p: Result) => [p.rank, p.name, p.points, p.look]), [[1,null,null,null],[2,null,null,null]]);
    assert.equal((await settings(privatePlayer)).national, false);
  } finally {
    sql(`delete from league_rounds where competition_id='${c.id}'`);
  }
});

test("LEAGUES-12 LEAGUES-13 everyone sees a confirmed league until its player chooses otherwise", async () => {
  const [seated, unseated, friend, stranger, blocked] = await Promise.all([player(), player(), player(), player(), player()]);
  const c = await round();
  await start(c);
  sql(`insert into league_rounds(competition_id, locked_at) values ('${c.id}', now());
    insert into league_seats(competition_id,player,tier,pool) values ('${c.id}','${seated.id}',2,1);
    insert into friendships(user_low, user_high, requester, status) values (least('${seated.id}'::uuid,'${friend.id}'::uuid), greatest('${seated.id}'::uuid,'${friend.id}'::uuid), '${friend.id}', 'accepted');
    insert into blocks(blocker, blocked) values ('${seated.id}','${blocked.id}')`);
  const seen = (viewer: Player, p: Player) => rpc(viewer.client, "profile_league", { p_name: p.name });
  const choose = (p: Player, audience: string) => rpc(p.client, "league_profile_audience_set", { p_audience: audience });
  const silver = { status: "ok", tier: 2 }, hidden = { status: "hidden" };
  try {
    // Nobody chose: the tier alone, for everyone who is not blocked.
    assert.equal((await rpc(seated.client, "league_profile_audience_get")).audience, "everyone");
    assert.deepEqual([await seen(friend, seated), await seen(stranger, seated), await seen(blocked, seated)], [silver, silver, hidden]);
    await choose(seated, "friends");
    assert.deepEqual([await seen(friend, seated), await seen(stranger, seated), await seen(blocked, seated)], [silver, hidden, hidden]);
    await choose(seated, "private");
    assert.deepEqual([await seen(friend, seated), await seen(stranger, seated)], [hidden, hidden]);
    // Without a seat there is nothing to show, never Bronze, and the choice stays.
    await choose(unseated, "everyone");
    assert.deepEqual(await seen(stranger, unseated), hidden);
    assert.equal((await rpc(unseated.client, "league_profile_audience_get")).audience, "everyone");
  } finally {
    sql(`delete from league_rounds where competition_id='${c.id}'`);
  }
});

test("LEAGUES-10 guild counts a shared cell once and only its top fifteen contributors",async()=>{
  const members=await many(16);
  const c=await round();
  await start(c);
  const guild=randomUUID();
  sql(`insert into guilds(id,name,name_key,emblem) values ('${guild}','Test league','${guild}','heron');
    insert into competition_rosters(competition_id,guild_id,members) values ('${c.id}','${guild}',16);
    insert into competition_roster_members(competition_id,user_id,guild_id) values ${members.map(p=>`('${c.id}','${p.id}','${guild}')`).join(",")}`);
  const shared=cellsIn(1,MARIBOR);
  for(const [i,p] of members.entries()) await capture(p,[...cellsIn(i===15?1:2,MARIBOR),...shared]);
  assert.equal(sql(`select sum(points),sum(points) filter(where counted),count(*) filter(where counted) from league_contributions('${c.id}')`),"32|31|15");
  sql(`delete from guilds where id='${guild}'`);
});

test("LEAGUES-09 Heron promotes in the last round, then resets from Platinum to Silver", async () => {
  const members=await many(4), c=await round();
  await start(c);
  const guilds=members.map(()=>randomUUID());
  try {
    sql(`update scoreboard_rounds set season_round=8 where competition_id='${c.id}';
      insert into league_rounds (competition_id,locked_at) values ('${c.id}',now())`);
    for (const [i,p] of members.entries()) {
      const g=guilds[i];
      sql(`insert into guilds(id,name,name_key,emblem) values ('${g}','${i?"Peer"+i:"Heron"}','${g}','heron');
        insert into guild_members(user_id,guild_id,role) values ('${p.id}','${g}','leader');
        insert into competition_rosters(competition_id,guild_id,members) values ('${c.id}','${g}',1);
        insert into competition_roster_members(competition_id,user_id,guild_id) values ('${c.id}','${p.id}','${g}');
        insert into league_seats(competition_id,guild,tier,pool) values ('${c.id}','${g}',3,1)`);
      await capture(p,cellsIn(20-i,MARIBOR));
    }
    const read=()=>rpc(members[0].client,"league_view",{p_competition:c.id,p_guild:true});
    const live=await read();
    assert.equal(live.rows[0].name,"Heron");
    assert.equal(live.contribution.points,20);
    await freeze(c);
    await release_(c);
    assert.equal(sql(`select league_settle('${c.id}')`),"settled");
    const final=await read();
    assert.deepEqual([final.status,final.place,final.settledTier,final.nextTier],["released",1,4,2]);
  } finally {
    sql(`delete from guilds where id in (${guilds.map(id=>`'${id}'`).join(",")})`);
  }
});

test("LEAGUES-01 LEAGUES-02 first attainment resolves both cutoffs, repeat settlement keeps one result",async()=>{
  const members=await many(30),c=await round();
  // The disposable competition sequence is unrelated to the round within the season.
  sql(`update scoreboard_rounds set season_round=3 where competition_id='${c.id}'`);
  await start(c);
  sql(`insert into league_rounds(competition_id,locked_at) values ('${c.id}',now());
    insert into league_seats(competition_id,player,tier,pool) values ${members.map(p=>`('${c.id}','${p.id}',2,1)`).join(",")}`);
  for (const [i,p] of members.entries()) await capture(p,cellsIn(40-i,MARIBOR));
  const order=()=>sql(`select string_agg(destination::text,',' order by place) from league_positions('${c.id}')`);
  const expected="3,3,3,3,3,3,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1,1,1,1,1,1";
  assert.equal(order(),expected);
  for(const i of [6,24])await capture(members[i],cellsIn(1,MARIBOR));
  assert.equal(order(),expected);
  for(const i of [5,23])assert.equal(sql(`select place from league_positions('${c.id}') where player='${members[i].id}'`),String(i+1));
  await freeze(c);
  await release_(c);
  for(let i=0;i<2;i++)assert.equal(sql(`select league_settle('${c.id}')`),"settled");
  assert.equal(sql(`select string_agg(next_tier::text,',' order by place) from league_seats where competition_id='${c.id}'`),expected);
  assert.equal(sql(`select string_agg(settled_tier::text,',' order by place) from league_seats where competition_id='${c.id}'`),expected);
});

// Frontier activation (D31 revision 10): server attribution, default class, the 14-day official calendar and the service
// pass. SQL scenarios run in one transaction that is rolled back, so the shared local database keeps its seasons.
describe("Frontier activation", () => {
  const run = (body: string) => {
    const out = execFileSync("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", status.DB_URL], {
      input: [
        "begin;",
        "set local client_min_messages = warning;",
        "create temp table r(k text, v jsonb);",
        "create function pg_temp.attempt(q text) returns text language plpgsql as $f$",
        "begin execute q; return 'ok'; exception when others then return sqlerrm; end $f$;",
        `do $$ ${body} $$;`,
        "select k || '=' || v::text from r order by k;",
        "rollback;",
      ].join("\n"),
      encoding: "utf8",
    });
    return Object.fromEntries(out.trim().split("\n").map((l) => [l.slice(0, l.indexOf("=")), JSON.parse(l.slice(l.indexOf("=") + 1))]));
  };
  // A real (non-fixture) release: two unit squares sharing the border x = 1 (002 west, 001 east) in a 2 x 1 country mask.
  const release = `
    delete from public.competition_settings where key = 'test_controls';
    insert into public.boundary_releases (version, country, digest, source, licence, attribution, algorithm)
      values ('activation-test', 'SI', encode(extensions.gen_random_bytes(32), 'hex'), 'synthetic squares', 'test only',
              'Synthetic', 'h3-r11-centre-inclusive-lower-code-v1');
    insert into public.municipalities values ('activation-test', '001', 'East'), ('activation-test', '002', 'West');
    insert into public.boundary_shapes values
      ('activation-test', '002', extensions.st_multi(extensions.st_makeenvelope(0, 0, 1, 1, 4326))),
      ('activation-test', '001', extensions.st_multi(extensions.st_makeenvelope(1, 0, 2, 1, 4326)));
    insert into public.boundary_masks values ('activation-test', extensions.st_multi(extensions.st_makeenvelope(0, 0, 2, 1, 4326)));
    update public.boundary_releases set sealed_at = now() where version = 'activation-test';`;
  const q = (text: string) => text.replaceAll("'", "''");

  test("a new account is a player without any operator step", async () => {
    const { data, error } = await admin.auth.admin.createUser({ email: `${randomUUID()}@example.test`, password: randomUUID(), email_confirm: true });
    assert.ifError(error);
    created.push(data.user!.id);
    assert.equal(sql(`select class from account_classes where user_id = '${data.user!.id}'`), "player");
  });

  test("captured cell centres map to the covering municipality, the lower code on a shared border, outside otherwise", () => {
    const got = run(`begin ${release}
      insert into r values ('mapped', to_jsonb(public.scoreboard_map_cells(
        array['8b0000000000aff', '8b0000000000bff', '8b0000000000cff', '8b0000000000dff'],
        array[0.5, 1.0, 1.5, 5.0]::float8[], array[0.5, 0.5, 0.5, 0.5]::float8[])));
      insert into r values ('releases', to_jsonb((select count(*) from public.boundary_releases b where b.sealed_at is not null
        and not b.fixture and exists (select 1 from public.boundary_masks m where m.version = b.version))));
      insert into r values ('rows', (select jsonb_object_agg(cell, coalesce(code, 'outside')) from public.cell_regions where version = 'activation-test'));
      insert into r values ('retry', to_jsonb(public.scoreboard_map_cells(array['8b0000000000aff'], array[1.5]::float8[], array[0.5]::float8[])));
      insert into r values ('kept', to_jsonb((select code from public.cell_regions where version = 'activation-test' and cell = '8b0000000000aff')));
      insert into r values ('mismatch', to_jsonb(pg_temp.attempt('${q("select public.scoreboard_map_cells(array['8b0000000000aff'], array[]::float8[], array[]::float8[])")}')));
      insert into r values ('client', to_jsonb(has_function_privilege('authenticated', 'public.scoreboard_map_cells(text[], double precision[], double precision[])', 'execute')));
      insert into r values ('sealed', to_jsonb(pg_temp.attempt('${q("delete from public.boundary_shapes where version = 'activation-test'")}')));
    end`);
    assert.equal(got.mapped, 4 * got.releases, "every cell is mapped once into each sealed real release");
    assert.deepEqual(got.rows, { "8b0000000000aff": "002", "8b0000000000bff": "001", "8b0000000000cff": "001", "8b0000000000dff": "outside" });
    assert.deepEqual([got.retry, got.kept], [0, "002"], "a retry never changes an existing mapping");
    assert.match(got.mismatch, /invalid_payload/);
    assert.equal(got.client, false, "players cannot attribute cells");
    assert.match(got.sealed, /boundary_release_sealed/);
  });

  test("the official season runs eight 14-day rounds; the service pass registers each round and seeds its league once", () => {
    const launch = (at: string, confirm: string) => `pg_temp.attempt(format('select public.season_launch_frontier(%L, %L)', ${at}, '${confirm}'))`;
    const got = run(`declare first_monday timestamptz; official integer; begin ${release}
      update public.competitions set status = 'cancelled' where status in ('scheduled', 'active', 'final');
      first_monday := date_trunc('week', (now() at time zone 'UTC') + interval '8 days') at time zone 'UTC';
      insert into r values ('no_confirm', to_jsonb(${launch("first_monday", "yes")}));
      insert into r values ('soon', to_jsonb(${launch("now() + interval '2 hours'", "LAUNCH OFFICIAL SEASON")}));
      insert into r values ('tuesday', to_jsonb(${launch("first_monday + interval '1 day'", "LAUNCH OFFICIAL SEASON")}));
      insert into r values ('launch', public.season_launch_frontier(first_monday, 'LAUNCH OFFICIAL SEASON'));
      insert into r values ('twice', to_jsonb(${launch("first_monday + interval '14 days'", "LAUNCH OFFICIAL SEASON")}));
      select id into official from public.seasons where kind = 'official';
      insert into r values ('calendar', (select jsonb_agg(jsonb_build_array(round, extract(epoch from ends_at - starts_at)::int,
        starts_at = first_monday + (round - 1) * interval '14 days') order by round) from public.competitions where season_id = official));
      insert into r values ('season_end', to_jsonb((select ends_at = first_monday + interval '112 days' from public.seasons where id = official)));
      insert into r values ('beta_ends', to_jsonb((select ends_at = first_monday from public.seasons where kind = 'beta' and status = 'active')));
      insert into r values ('tick', public.frontier_tick());
      insert into r values ('tick_again', public.frontier_tick());
      insert into r values ('registered', (select jsonb_agg(jsonb_build_array(s.season_round, s.boundary_version) order by s.season_round)
        from public.scoreboard_rounds s join public.competitions c on c.id = s.competition_id where c.season_id = official));
      insert into r values ('leagues', to_jsonb((select count(*) from public.league_rounds l join public.competitions c on c.id = l.competition_id where c.season_id = official)));
      insert into r values ('client', to_jsonb(has_function_privilege('authenticated', 'public.frontier_tick()', 'execute')
        or has_function_privilege('authenticated', 'public.season_launch_frontier(timestamptz, text, text)', 'execute')));
    end`);
    assert.match(got.no_confirm, /confirmation_required/);
    assert.match(got.soon, /invalid_schedule/);
    assert.match(got.tuesday, /Monday/);
    assert.equal(got.launch.status, "scheduled");
    assert.match(got.twice, /official_season_exists/);
    assert.deepEqual(got.calendar, [1, 2, 3, 4, 5, 6, 7, 8].map((n) => [n, 14 * 86_400, true]));
    assert.equal(got.season_end, true, "8 x 14 days = 112 days");
    assert.equal(got.beta_ends, true, "the beta preseason ends when the first official round starts");
    assert.deepEqual(got.tick, { registered: 8, seeded: 8, locked: 0, settled: 0 });
    assert.deepEqual(got.tick_again, { registered: 0, seeded: 0, locked: 0, settled: 0 }, "the pass is idempotent");
    assert.deepEqual(got.registered, [1, 2, 3, 4, 5, 6, 7, 8].map((n) => [n, "activation-test"]));
    assert.equal(got.leagues, 8);
    assert.equal(got.client, false);
  });

  // Season start (design/journeys FS01-FS04). Launch an official season, then make it active as the season close does.
  const launchAndActivate = `
      update public.competitions set status = 'cancelled' where status in ('scheduled', 'active', 'final');
      first_monday := date_trunc('week', (now() at time zone 'UTC') + interval '8 days') at time zone 'UTC';
      perform public.season_launch_frontier(first_monday, 'LAUNCH OFFICIAL SEASON');
      select id into official from public.seasons where kind = 'official';`;
  const activate = `
      update public.seasons set status = 'ended' where status = 'active';
      update public.seasons set status = 'active' where id = official;`;
  const as = (id: string) => `perform set_config('request.jwt.claims', json_build_object('sub', '${id}', 'role', 'authenticated')::text, true);`;

  test("NOTIFY-13 a season start reaches every player once, with its own switch and a generic push", async () => {
    const [first, quiet] = await many(2);
    const reviewer = await player("reviewer", false);
    assert.equal((await rpc(quiet.client, "notification_frontier_set", { p_frontier: false })).status, "ok");
    const got = run(`declare first_monday timestamptz; official integer; begin ${launchAndActivate}
      insert into public.push_tokens (token, user_id, platform) values
        ('ExponentPushToken[season-first-${first.id.slice(0, 8)}]', '${first.id}', 'ios'),
        ('ExponentPushToken[season-quiet-${quiet.id.slice(0, 8)}]', '${quiet.id}', 'ios'),
        ('ExponentPushToken[season-review-${reviewer.id.slice(0, 8)}]', '${reviewer.id}', 'ios');
      ${activate}
      -- A repeated activation adds nothing.
      update public.seasons set status = 'ended' where id = official;
      update public.seasons set status = 'active' where id = official;
      insert into r values ('events', (select jsonb_object_agg(u, n) from (select (case user_id when '${first.id}' then 'first'
        when '${quiet.id}' then 'quiet' else 'reviewer' end) u, count(*) n from public.inbox_events
        where kind = 'season_start' and user_id in ('${first.id}', '${quiet.id}', '${reviewer.id}') group by user_id) x));
      -- Only these players' notifications are due, so the claim is about them alone.
      update public.push_outbox set next_attempt_at = now() + interval '1 day'
        where user_id not in ('${first.id}', '${quiet.id}', '${reviewer.id}') and status = 'pending';
      insert into r values ('claim', public.push_claim(200));
      insert into r values ('quiet_outbox', (select jsonb_agg(o.status) from public.push_outbox o join public.inbox_events e on e.id = o.event_id
        where e.kind = 'season_start' and o.user_id = '${quiet.id}'));
      ${as(quiet.id)}
      insert into r values ('quiet_inbox', (select jsonb_agg(e ->> 'kind') from jsonb_array_elements(public.inbox_view('all_kinds') -> 'events') e));
      insert into r values ('quiet_prefs', public.notification_prefs_get() -> 'frontier');
      ${as(first.id)}
      insert into r values ('first_prefs', public.notification_prefs_get() -> 'frontier');
      insert into r values ('older_filters', coalesce((select jsonb_agg(k) from unnest(array['everything', 'every', 'territory', 'friends', 'guild']) k
        where exists (select 1 from jsonb_array_elements(public.inbox_view(k) -> 'events') e where e ->> 'kind' = 'season_start')), '[]'::jsonb));
      insert into r values ('client', to_jsonb(has_function_privilege('authenticated', 'public.season_start_events()', 'execute')));
    end`);
    assert.deepEqual(got.events, { first: 1, quiet: 1 }, "one event per player account, none for the reviewer");
    const mine = got.claim.filter((g: Result) => g.tokens.some((t: string) => t.includes(first.id.slice(0, 8))));
    assert.equal(mine.length, 1);
    assert.equal(mine[0].title, "The Frontier is open");
    assert.equal(mine[0].body, "New season has started. Climb the leaderboard!");
    assert.equal(mine[0].link, "/inbox");
    assert.equal(got.claim.some((g: Result) => g.tokens.some((t: string) => t.includes(quiet.id.slice(0, 8)) || t.includes(reviewer.id.slice(0, 8)))), false);
    assert.doesNotMatch(JSON.stringify(mine[0]), new RegExp(first.name));
    assert.deepEqual(got.quiet_outbox, ["skipped"]);
    assert.deepEqual(got.quiet_inbox, ["season_start"], "the inbox keeps the event when the switch is off");
    assert.equal(got.quiet_prefs, false);
    assert.equal(got.first_prefs, true, "the Frontier switch is on by default");
    assert.deepEqual(got.older_filters, [], "filters an installed app uses never return the new kind");
    assert.equal(got.client, false);
  });

  test("SCOREBOARD-31 the season start shows once per account and season", async () => {
    const [p] = await many(1);
    const got = run(`declare first_monday timestamptz; official integer; begin ${launchAndActivate}
      ${as(p.id)}
      insert into r values ('scheduled_only', public.frontier_season_intro());
      ${activate}
      insert into r values ('first', public.frontier_season_intro());
      insert into r values ('round_end', to_jsonb(public.social_ms(first_monday + interval '14 days')));
      insert into r values ('season', to_jsonb(official));
      insert into r values ('other', public.frontier_season_seen(official + 1000));
      insert into r values ('seen', public.frontier_season_seen(official));
      insert into r values ('again', public.frontier_season_intro());
      insert into r values ('client', to_jsonb(has_function_privilege('authenticated', 'public.frontier_season_intro()', 'execute')
        and has_function_privilege('authenticated', 'public.frontier_season_seen(integer)', 'execute')
        and not has_function_privilege('anon', 'public.frontier_season_intro()', 'execute')));
    end`);
    assert.deepEqual(got.scheduled_only, { status: "none" }, "nothing before the official season is active");
    assert.deepEqual(got.first, { status: "show", season: got.season, number: 1, rounds: 8, round: 1, roundEndsAt: got.round_end, startTier: null, bestTier: null });
    assert.deepEqual(got.other, { status: "invalid" });
    assert.deepEqual(got.seen, { status: "ok" });
    assert.deepEqual(got.again, { status: "none" }, "seen is kept per account, so every session and device agrees");
    assert.equal(got.client, true);
  });

  test("SCOREBOARD-32 a returning player sees the start tier and lifetime best", async () => {
    const [back, fresh] = await many(2);
    const got = run(`declare first_monday timestamptz; official integer; beta integer; earlier uuid; opening uuid; begin ${release}
      select id into beta from public.seasons where status = 'active' and kind = 'beta';
      ${launchAndActivate}
      perform public.frontier_tick();
      -- An earlier season's settled league round: Platinum (4) for the returning player. Writing a past league round
      -- is a test-controls fixture; the controls are off again before the season becomes active.
      insert into public.competition_settings values ('test_controls', 'on') on conflict do nothing;
      insert into public.competitions (season_id, round, starts_at, ends_at, status)
        values (beta, 99, now() - interval '30 days', now() - interval '16 days', 'released') returning id into earlier;
      insert into public.scoreboard_rounds (competition_id, boundary_version, country) values (earlier, 'activation-test', 'SI');
      insert into public.league_rounds (competition_id, locked_at, settled_at) values (earlier, now() - interval '30 days', now() - interval '15 days');
      insert into public.league_seats (competition_id, player, tier, pool, settled_tier) values (earlier, '${back.id}', 3, 1, 4);
      delete from public.competition_settings where key = 'test_controls';
      -- This season's first league round: seated in Silver (2).
      select c.id into opening from public.competitions c join public.league_rounds l on l.competition_id = c.id
        where c.season_id = official order by c.starts_at limit 1;
      insert into public.league_seats (competition_id, player, tier, pool) values (opening, '${back.id}', 2, 1);
      ${activate}
      ${as(back.id)}
      insert into r values ('back', public.frontier_season_intro());
      ${as(fresh.id)}
      insert into r values ('fresh', public.frontier_season_intro());
    end`);
    assert.equal(got.back.status, "show");
    assert.deepEqual([got.back.startTier, got.back.bestTier], [2, 4]);
    assert.equal(got.fresh.status, "show");
    assert.deepEqual([got.fresh.startTier, got.fresh.bestTier], [null, null]);
  });

  test("a lone qualifying guild keeps its tier, so settlement never stalls", async () => {
    const [member] = await many(1), c = await round();
    await start(c);
    const g = randomUUID();
    try {
      sql(`update scoreboard_rounds set season_round = 2 where competition_id = '${c.id}';
        insert into league_rounds (competition_id, locked_at) values ('${c.id}', now());
        insert into guilds(id, name, name_key, emblem) values ('${g}', 'Lone', '${g}', 'heron');
        insert into guild_members(user_id, guild_id, role) values ('${member.id}', '${g}', 'leader');
        insert into competition_rosters(competition_id, guild_id, members) values ('${c.id}', '${g}', 1);
        insert into competition_roster_members(competition_id, user_id, guild_id) values ('${c.id}', '${member.id}', '${g}');
        insert into league_seats(competition_id, guild, tier, pool) values ('${c.id}', '${g}', 3, 1)`);
      await capture(member, cellsIn(12, MARIBOR));
      assert.equal(sql(`select destination from league_positions('${c.id}') where guild = '${g}'`), "3");
      await freeze(c);
      await release_(c);
      assert.equal(sql(`select league_settle('${c.id}')`), "settled");
      assert.equal(sql(`select settled_tier || ',' || next_tier from league_seats where competition_id = '${c.id}'`), "3,3");
    } finally {
      sql(`delete from guilds where id = '${g}'`);
    }
  });
});
