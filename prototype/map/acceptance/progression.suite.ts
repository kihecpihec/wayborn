import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { gridDisk, latLngToCell } from "h3-js";

// Database-layer tests for M10.1 (progression and mastery) against the real local Supabase. Expected values come from
// D30, design/m10-1/HANDOFF.md and docs/m10-1-progression.md, written out by hand, never from the functions under test.
// Progression is switched on for this suite only and off again afterwards, so older suites keep their M5 balances.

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
const sql = (statement: string) =>
  execFileSync("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", status.DB_URL, "-c", statement], { encoding: "utf8" }).trim();
const deactivate = () => sql("delete from public.progression_config");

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
  const name = `P${randomUUID().replace(/-/g, "").slice(0, 10)}`;
  assert.equal((await client.rpc("set_display_name", { p_name: name })).data.status, "ok");
  return { id: data.user!.id, name, client };
}
async function rpc(client: SupabaseClient, name: string, args?: Record<string, unknown>): Promise<Result> {
  const { data, error } = await client.rpc(name, args);
  assert.ifError(error);
  return data as Result;
}
const view = (p: Player) => rpc(p.client, "progression_view");
const balance = async (p: Player) => (await rpc(p.client, "economy_state")).wallet.balance as number;
const ledgerSum = (p: Player) => Number(sql(`select coalesce(sum(delta), 0) from public.coin_ledger where user_id = '${p.id}'`));
const owned = (p: Player) =>
  sql(`select coalesce(string_agg(item_id, ',' order by item_id), '') from public.inventory
       where user_id = '${p.id}' and source in ('level', 'mastery')`);
const backdrops = (v: Result) => (v.honors as string[]).filter((k) => k.startsWith("backdrop:")).map((k) => k.slice(9)).sort();

/** Confirmed XP written directly, as the finalizer or a goal claim writes it. */
async function setXp(p: Player, xp: number) {
  const { error } = await admin.from("progress").upsert({ user_id: p.id, xp }, { onConflict: "user_id" });
  assert.ifError(error);
}

const DAY = 86_400_000;
const today = () => Math.floor(Date.now() / DAY);
/** Noon of the UTC day `back` days ago, kept in the past for today itself. */
const at = (back: number) => (back === 0 ? Date.now() - 60_000 : (today() - back) * DAY + DAY / 2);

const pool = gridDisk(latLngToCell(-20, -130, 11), 40).sort();
let next = 0;
const take = (count: number) => {
  assert.ok(next + count <= pool.length, "cell pool exhausted");
  return pool.slice(next, (next += count));
};

type Walk = {
  mode?: "walk" | "run" | "cycle"; meters?: number; cells?: string[]; capture?: string[] | null; back?: number; id?: string;
  finished?: number;
};
async function adventure(p: Player, walk: Walk = {}): Promise<Result & { id: string }> {
  const id = walk.id ?? randomUUID();
  const mode = walk.mode ?? "walk";
  const finished = walk.finished ?? at(walk.back ?? 0);
  const result = await rpc(admin, "finalize_expedition", {
    p_user: p.id, p_id: id, p_content_hash: "d".repeat(64), p_mode: mode, p_rules_version: `h3-${mode}-segments-v1`,
    p_started_at: finished - 1_800_000, p_finished_at: finished, p_distance_m: walk.meters ?? 0, p_accepted_samples: 10,
    p_rejected_samples: {}, p_cells: walk.cells ?? [],
    p_capture: walk.capture === null || walk.capture === undefined ? null
      : { rules: "capture-rules-v2", cells: walk.capture, loops: walk.capture.length ? 1 : 0 },
  });
  return { ...result, id };
}
/** Path days that already happened, without their adventures: fixtures for high day counts. */
async function seedDays(p: Player, path: string, count: number, fromBack = 1000) {
  const rows = Array.from({ length: count }, (_, i) => ({ user_id: p.id, path, day: today() - fromBack - i, expedition_id: randomUUID() }));
  const { error } = await admin.from("mastery_days").insert(rows);
  assert.ifError(error);
}

before(() => { deactivate(); });
after(async () => {
  deactivate();
  for (const id of created) await admin.auth.admin.deleteUser(id);
});

describe("activation and retroactive reconciliation", () => {
  let veteran: Player;
  before(async () => {
    veteran = await player();
    await setXp(veteran, 495_000); // level 100
    // The two level achievements and the Ranger coat were collected before M10.
    await rpc(veteran.client, "achievements_view");
  });

  test("before activation the client view is inactive and nothing is granted", async () => {
    assert.deepEqual(await view(veteran), { status: "inactive" });
    assert.equal(await balance(veteran), 65);
    assert.equal(owned(veteran), "");
  });

  test("a dry run reports the level 100 veteran's missing rewards and writes nothing", async () => {
    const { data, error } = await admin.rpc("progression_dry_run");
    assert.ifError(error);
    const mine = (data as Result[]).find((r) => r.userId === veteran.id)!;
    assert.deepEqual([mine.coins, mine.items, mine.backdrops], [815, 11, 2]);
    assert.equal(await balance(veteran), 65);
    assert.equal(sql(`select count(*) from public.reward_grants where user_id = '${veteran.id}'`), "0");
  });

  test("activation pays a level 100 veteran 815 coins and 11 pieces once, keeping the paid achievements", async () => {
    const { error } = await admin.rpc("progression_activate");
    assert.ifError(error);
    assert.equal(await balance(veteran), 880);
    assert.equal(ledgerSum(veteran), 880);
    assert.equal(owned(veteran), "atlas_mantle,field_satchel,nightfall_cloak,nightfall_hood,nightfall_pack,"
      + "ridgeline_hat,ridgeline_jacket,ridgeline_pack,surveyor_frame_pack,surveyor_vest,surveyor_visor");
    const v = await view(veteran);
    assert.deepEqual([v.level, backdrops(v)], [100, ["beacon", "frost"]]);
    assert.ok(v.receipts.every((g: Result) => g.origin === "history"));
    assert.equal(v.appearance.outfit, "trail_jacket", "nothing is equipped for the player");
  });

  test("a second activation and a repair reconcile add nothing", async () => {
    const before = [await balance(veteran), owned(veteran), sql(`select count(*) from public.reward_grants where user_id = '${veteran.id}'`)];
    assert.ifError((await admin.rpc("progression_activate")).error);
    assert.deepEqual(await rpc(admin, "progression_reconcile", { p_user: veteran.id }),
      { status: "ok", grants: 0, items: 0, backdrops: 0, coins: 0 });
    assert.deepEqual([await balance(veteran), owned(veteran), sql(`select count(*) from public.reward_grants where user_id = '${veteran.id}'`)], before);
  });
});

describe("level rewards", () => {
  before(async () => { assert.ifError((await admin.rpc("progression_activate")).error); });

  test("level 4 to 11 pays 90 coins with one satchel and one coat", async () => {
    const p = await player();
    await setXp(p, 600); // level 4: 5 coins for each of levels 2, 3 and 4
    assert.equal(await balance(p), 15);
    const seen = (await view(p)).receipts.at(-1).seq as number;
    await rpc(p.client, "reward_ack", { p_through: seen });
    await setXp(p, 5_500); // level 11
    assert.equal(await balance(p), 105);
    const receipts = (await view(p)).receipts as Result[];
    assert.equal(receipts.filter((g) => g.kind === "coins").reduce((n, g) => n + g.coins, 0), 90);
    assert.deepEqual(receipts.filter((g) => g.kind === "item").map((g) => g.ref).sort(), ["field_satchel", "ranger_coat"]);
  });

  test("backdrops unlock at 4,500 and 122,500 confirmed XP and not one XP earlier", async () => {
    const p = await player();
    await setXp(p, 4_499);
    assert.deepEqual(backdrops(await view(p)), []);
    await setXp(p, 4_500);
    assert.deepEqual(backdrops(await view(p)), ["beacon"]);
    await setXp(p, 122_499);
    assert.deepEqual(backdrops(await view(p)), ["beacon"]);
    await setXp(p, 122_500);
    assert.deepEqual(backdrops(await view(p)), ["beacon", "frost"]);
  });

  test("levels 101 to 150 add patches at 125 and 150 only, at 10 coins a level", async () => {
    const p = await player();
    await setXp(p, 495_000);
    const hundred = await balance(p);
    assert.equal(hundred, 880);
    await setXp(p, 50 * 150 * 149);
    assert.equal(await balance(p), 880 + 50 * 10);
    assert.deepEqual((await view(p)).honors.filter((k: string) => k.startsWith("patch:")), ["patch:125", "patch:150"]);
    assert.equal(owned(p).split(",").length, 11);
  });

  test("each unlock says how it arrived, with the finish time of a walk confirmed on a later date", async () => {
    const p = await player();
    await setXp(p, 18_900);
    const finished = at(3);
    const walk = await adventure(p, { mode: "cycle", meters: 500, cells: take(10), finished });
    const v = await view(p);
    const jacket = v.unlocks.find((g: Result) => g.ref === "ridgeline_jacket");
    assert.deepEqual([jacket.origin, jacket.mode, jacket.finishedAt], [`adventure:${walk.id}`, "cycle", finished]);
    assert.ok(Math.floor(jacket.grantedAt / DAY) > Math.floor(jacket.finishedAt / DAY), "granted on a later date");
    const satchel = v.unlocks.find((g: Result) => g.ref === "field_satchel");
    assert.deepEqual([satchel.origin, satchel.mode, satchel.finishedAt], ["sync", undefined, undefined]);
    assert.ok(v.unlocks.every((g: Result) => g.kind === "item" || g.kind === "patch"));
    const added = await rpc(p.client, "progression_adventure", { p_expedition: walk.id });
    assert.ok(added.grants.every((g: Result) => g.finishedAt === finished && g.mode === "cycle"));
  });

  test("a goal claim that crosses level 20 pays the goal and the level separately, once", async () => {
    const p = await player();
    await setXp(p, 18_940);
    await adventure(p, { meters: 3_000 }); // completes the daily distance goal, no XP
    await setXp(p, 18_980);
    const start = await balance(p);
    await rpc(p.client, "reward_ack", { p_through: (await view(p)).receipts.at(-1).seq });
    const window = today() * DAY;
    const claimed = await rpc(p.client, "goal_claim", { p_goal: "daily_distance", p_window_start: window });
    assert.deepEqual([claimed.status, claimed.xp, claimed.coins, claimed.totals.xp, claimed.totals.level], ["ok", 40, 10, 19_020, 20]);
    assert.equal(await balance(p), start + 10 + 5);
    const receipts = (await view(p)).receipts as Result[];
    assert.deepEqual(receipts.map((g) => [g.key, g.coins, g.origin]), [
      ["level:20:coins", 5, `goal:daily_distance:${window}`],
      ["item:ridgeline_jacket", 0, `goal:daily_distance:${window}`],
    ]);
    assert.equal((await rpc(p.client, "goal_claim", { p_goal: "daily_distance", p_window_start: window })).replayed, true);
    assert.equal(await balance(p), start + 15);
  });

  test("an achievements read at level 10 and the level settlement never pay the same coins twice", async () => {
    const p = await player();
    const results = await Promise.all([setXp(p, 4_500), rpc(p.client, "achievements_view"), rpc(p.client, "achievements_view")]);
    assert.equal(results.length, 3);
    // levels 2,3,4,6,7,8,9 at 5 coins, then the 15 and 50 coin achievements
    assert.equal(await balance(p), 7 * 5 + 65);
    assert.equal(ledgerSum(p), 100);
  });

  test("concurrent settlements and repairs keep one grant per key and an exact balance", async () => {
    const p = await player();
    await setXp(p, 30_000);
    const calls = Array.from({ length: 6 }, () => rpc(admin, "progression_reconcile", { p_user: p.id }));
    await Promise.all([...calls, setXp(p, 30_000), view(p)]);
    assert.equal(sql(`select count(*) from public.reward_grants where user_id = '${p.id}' and key = 'level:25:coins'`), "1");
    assert.equal(await balance(p), ledgerSum(p));
  });
});

describe("mastery paths and Triple compass", () => {
  before(async () => { assert.ifError((await admin.rpc("progression_activate")).error); });

  test("a familiar 3.2 km loop on held ground reaches day 20 on all three paths and earns the crest once", async () => {
    const p = await player();
    const ground = take(100);
    await adventure(p, { cells: ground, capture: ground, back: 1000 });
    for (const path of ["loopkeeper", "pathfinder", "wayfarer"]) await seedDays(p, path, path === "wayfarer" ? 19 : 18, 1001);
    await rpc(admin, "progression_reconcile", { p_user: p.id });
    assert.deepEqual((await view(p)).days, { loopkeeper: 19, pathfinder: 19, wayfarer: 19 });
    const xp = (await view(p)).xp;

    const walk = await adventure(p, { meters: 3_200, cells: ground, capture: ground });
    assert.deepEqual([walk.xpAwarded, walk.revisitedCellCount, walk.capture.status, walk.capture.takenCells], [0, 100, "captured", 0]);
    const v = await view(p);
    assert.deepEqual([v.xp, v.days], [xp, { loopkeeper: 20, pathfinder: 20, wayfarer: 20 }]);
    // The 100 new places of the first walk are 1,000 XP, so the level 5 satchel is owned too.
    assert.equal(owned(p), "field_satchel,meridian_mantle,northlight_pack,windrunner_hood");
    assert.deepEqual(backdrops(v), ["bloom", "harvest", "hollow"]);
    const added = await rpc(p.client, "progression_adventure", { p_expedition: walk.id });
    assert.deepEqual(added.paths, ["loopkeeper", "pathfinder", "wayfarer"]);
    assert.deepEqual(added.grants.map((g: Result) => g.key).sort(), ["backdrop:bloom", "backdrop:harvest", "backdrop:hollow",
      "loopkeeper:20", "pathfinder:20", "trial:triple_compass", "wayfarer:20"]);

    const count = sql(`select count(*) from public.reward_grants where user_id = '${p.id}'`);
    await adventure(p, { id: walk.id, meters: 3_200, cells: ground, capture: ground, finished: walk.finishedAt });
    await adventure(p, { meters: 3_500, cells: ground, capture: ground });
    assert.equal(sql(`select count(*) from public.reward_grants where user_id = '${p.id}'`), count, "replay and repeat add nothing");
    assert.deepEqual((await view(p)).days, { loopkeeper: 20, pathfinder: 20, wayfarer: 20 }, "one credit per UTC date");
  });

  test("two walks that split the evidence advance the day but not the crest", async () => {
    const p = await player();
    const ground = take(20);
    await adventure(p, { meters: 1_800, cells: ground.slice(0, 12), capture: ground.slice(0, 12), finished: Date.now() - 120_000 });
    await adventure(p, { meters: 1_400, cells: ground.slice(12) });
    const v = await view(p);
    assert.deepEqual(v.days, { loopkeeper: 1, pathfinder: 1, wayfarer: 1 });
    assert.ok(!v.honors.includes("trial:triple_compass"));
    assert.deepEqual([v.today.places, v.today.effortM, v.today.loop, v.today.adventures.length], [20, 3_200, true, 2]);
  });

  test("the view reports the crest's own adventure and today's walks side by side", async () => {
    const split = await player();
    const near = take(20);
    await adventure(split, { meters: 1_800, cells: near.slice(0, 12), capture: near.slice(0, 12), finished: Date.now() - 120_000 });
    await adventure(split, { meters: 1_400, cells: near.slice(12) });
    const day = await view(split);
    assert.deepEqual(day.today.paths, ["loopkeeper", "pathfinder", "wayfarer"]);
    assert.deepEqual(day.today.adventures.map((a: Result) => [a.distanceM, a.places, a.loop, a.trialMet]),
      [[1_800, 12, true, false], [1_400, 8, false, false]]);
    assert.equal(day.crest, null);

    const p = await player();
    const ground = take(100);
    await adventure(p, { cells: ground, capture: ground, back: 9 });
    const walk = await adventure(p, { meters: 3_200, cells: ground, capture: ground, finished: Date.now() - 120_000 });
    await adventure(p, { meters: 3_500, cells: ground, capture: ground });
    assert.deepEqual((await view(p)).crest, {
      mode: "walk", finishedAt: walk.finishedAt, distanceM: 3_200, newPlaces: 0, revisits: 100, takenCells: 0, guildProtected: 0,
    }, "the adventure that earned it, not a later repeat");
  });

  test("revisits are summed before dividing by five, and distance is weighted before flooring", async () => {
    const ground = take(100);
    const near = await player();
    await adventure(near, { cells: ground, back: 30 });
    await adventure(near, { cells: ground.slice(0, 49), back: 2 });
    await adventure(near, { cells: ground.slice(0, 50), back: 2 });
    assert.equal((await view(near)).days.pathfinder, 1, "only the day with 100 new places: 99 revisits are 19 places");
    await adventure(near, { cells: ground.slice(99), back: 2 });
    assert.equal((await view(near)).days.pathfinder, 2, "the hundredth revisit of the day completes it");

    const mixed = await player();
    await adventure(mixed, { mode: "walk", meters: 1_500, back: 3 });
    await adventure(mixed, { mode: "run", meters: 1_000, back: 3 });
    await adventure(mixed, { mode: "cycle", meters: 2_497, back: 3 });
    assert.equal((await view(mixed)).days.wayfarer, 0, "2,999.1 walking metres");
    await adventure(mixed, { mode: "cycle", meters: 3, back: 3 });
    assert.equal((await view(mixed)).days.wayfarer, 1);
  });

  test("the crest needs the recorded mode's own distance in one adventure", async () => {
    const ground = take(20);
    for (const [mode, short, enough] of [["walk", 2_999, 3_000], ["run", 3_999, 4_000], ["cycle", 9_999, 10_000]] as const) {
      const p = await player();
      await adventure(p, { mode, meters: short, cells: ground, capture: ground });
      assert.ok(!(await view(p)).honors.includes("trial:triple_compass"), `${mode} ${short} m`);
      const second = take(20);
      await adventure(p, { mode, meters: enough, cells: second, capture: second });
      assert.ok((await view(p)).honors.includes("trial:triple_compass"), `${mode} ${enough} m`);
    }
  });

  test("an open route closes no loop, and a late confirmation still counts its own date", async () => {
    const p = await player();
    await adventure(p, { meters: 3_100, capture: [], back: 5 });
    await adventure(p, { meters: 3_100, back: 5 });
    const v = await view(p);
    assert.deepEqual(v.days, { loopkeeper: 0, pathfinder: 0, wayfarer: 1 });
    assert.equal(v.today.effortM, 0);
  });

  test("each ladder step grants at its own day and frames repeat every 365", async () => {
    const p = await player();
    const honors = async (days: number) => {
      sql(`delete from public.mastery_days where user_id = '${p.id}'`);
      await seedDays(p, "pathfinder", days);
      await rpc(admin, "progression_reconcile", { p_user: p.id });
      return ((await view(p)).honors as string[]).filter((k) => k.startsWith("pathfinder:")).map((k) => Number(k.split(":")[1])).sort((a, b) => a - b);
    };
    assert.deepEqual(await honors(4), [1]);
    assert.deepEqual(await honors(19), [1, 5]);
    assert.deepEqual(await honors(49), [1, 5]);
    assert.equal(owned(p), "northlight_pack");
    assert.deepEqual(await honors(50), [1, 5, 50]);
    assert.deepEqual(await honors(99), [1, 5, 50]);
    assert.deepEqual(await honors(100), [1, 5, 50, 100]);
    assert.deepEqual(await honors(364), [1, 5, 50, 100, 200]);
    assert.deepEqual(await honors(365), [1, 5, 50, 100, 200, 365]);
    assert.deepEqual(await honors(730), [1, 5, 50, 100, 200, 365, 730]);
    assert.equal(sql(`select count(*) from public.reward_grants where user_id = '${p.id}' and key = 'pathfinder:20'`), "1");
  });
});

describe("appearance, backdrops and older apps", () => {
  before(async () => { assert.ifError((await admin.rpc("progression_activate")).error); });

  test("an older app reads a newer worn item as the starter and saving it back keeps the item", async () => {
    const p = await player();
    await setXp(p, 19_000);
    assert.equal((await rpc(p.client, "appearance_save", { p_appearance: { outfit: "ridgeline_jacket", backdrop: "beacon" } })).status, "ok");
    const legacy = await rpc(p.client, "economy_state");
    assert.equal(legacy.appearance.outfit, "trail_jacket");
    assert.ok(legacy.catalog.every((i: Result) => i.source !== "level" && i.source !== "mastery"));
    assert.ok(legacy.inventory.every((i: Result) => i.source !== "level" && i.source !== "mastery"));
    const saved = await rpc(p.client, "equip_appearance",
      { p_head: "gold_cap", p_outfit: "trail_jacket", p_pack: "daypack", p_character: { skin: "deep" } });
    assert.equal(saved.status, "ok");
    const mine = (await view(p)).appearance;
    assert.deepEqual([mine.outfit, mine.skin, mine.backdrop], ["ridgeline_jacket", "deep", "beacon"]);
    // Choosing a different item in the older app still works.
    await rpc(p.client, "equip_appearance", { p_head: "gold_cap", p_outfit: "ranger_coat", p_pack: "daypack" });
    assert.equal((await view(p)).appearance.outfit, "ranger_coat");
  });

  test("a save with anything unowned changes nothing at all", async () => {
    const p = await player();
    await setXp(p, 4_500);
    const before = (await view(p)).appearance;
    const refused: [Result, string][] = [
      [{ outfit: "ranger_coat", backdrop: "frost" }, "not_owned"],
      [{ outfit: "ridgeline_jacket", backdrop: "beacon" }, "not_owned"],
      [{ styles: { meridian_mantle: { palette: "solstice" } } }, "not_owned"],
      [{ styles: { meridian_mantle: { entrance: true } } }, "not_owned"],
      [{ styles: { ranger_coat: { palette: "solstice" } } }, "invalid_request"],
      [{ title: "loopkeeper:5" }, "not_owned"],
      [{ frame: "loopkeeper:365" }, "not_owned"],
      [{ balance: "1000" }, "invalid_request"],
    ];
    for (const [appearance, expected] of refused) {
      assert.equal((await rpc(p.client, "appearance_save", { p_appearance: appearance })).status, expected, JSON.stringify(appearance));
    }
    assert.deepEqual((await view(p)).appearance, before);
  });

  test("owned styles, titles and frames save, and an entrance keeps the time it was enabled", async () => {
    const p = await player();
    await seedDays(p, "loopkeeper", 365);
    await rpc(admin, "progression_reconcile", { p_user: p.id });
    const first = await rpc(p.client, "appearance_save", { p_appearance: {
      outfit: "meridian_mantle", title: "loopkeeper:200", frame: "loopkeeper:365",
      styles: { meridian_mantle: { palette: "solstice", entrance: true } } } });
    assert.equal(first.status, "ok", JSON.stringify(first));
    const enabled = first.appearance.styles.meridian_mantle.entranceAt;
    const again = await rpc(p.client, "appearance_save", { p_appearance: { styles: { meridian_mantle: { entrance: true } }, skin: "tan" } });
    assert.deepEqual(again.appearance.styles.meridian_mantle, { palette: "solstice", entrance: true, entranceAt: enabled });
    assert.equal(again.appearance.outfitAt, first.appearance.outfitAt, "an unrelated save keeps the equip time");
    const off = await rpc(p.client, "appearance_save", { p_appearance: { title: null, styles: { meridian_mantle: { entrance: false, palette: null } } } });
    assert.deepEqual([off.appearance.title, off.appearance.styles.meridian_mantle], [null, {}]);
  });

  test("another player sees the look, palette, backdrop, honor shelf, title and frame and nothing private; a block hides all of it", async () => {
    const owner = await player(), stranger = await player();
    await seedDays(owner, "loopkeeper", 365);
    await setXp(owner, 4_500);
    await rpc(admin, "progression_reconcile", { p_user: owner.id });
    const before = await rpc(stranger.client, "player_profile", { p_name: owner.name });
    assert.deepEqual([before.title, before.look.frame], [null, undefined], "nothing is shown before it is chosen");
    await rpc(owner.client, "appearance_save", { p_appearance: {
      outfit: "meridian_mantle", backdrop: "hollow", title: "loopkeeper:5", frame: "loopkeeper:365",
      styles: { meridian_mantle: { palette: "solstice", entrance: true } } } });
    const seen = await rpc(stranger.client, "player_profile", { p_name: owner.name });
    assert.deepEqual([seen.status, seen.backdrop, seen.look.outfit, seen.look.palettes], ["ok", "hollow", "meridian_mantle", { meridian_mantle: "solstice" }]);
    assert.deepEqual(seen.shelf, ["loopkeeper:1"]);
    assert.deepEqual([seen.title, seen.look.frame, seen.level], ["loopkeeper:5", "loopkeeper:365", 10]);
    const raw = JSON.stringify(seen);
    for (const secret of ["entrance", "inventory", "days", "grantedAt", "styles", owner.id]) {
      assert.ok(!raw.includes(secret), `${secret} must not be in a public profile`);
    }
    await rpc(stranger.client, "player_block", { p_name: owner.name });
    assert.deepEqual(await rpc(stranger.client, "player_profile", { p_name: owner.name }), { status: "not_found" });
  });
});

describe("honor shelf", () => {
  before(async () => { assert.ifError((await admin.rpc("progression_activate")).error); });

  test("everyone sees the emblems and the crest in the order they were earned, without dates", async () => {
    const owner = await player(), newcomer = await player(), stranger = await player();
    // Earned out of alphabetical order: Wayfarer, the crest, then Loopkeeper with its title and level patches.
    await seedDays(owner, "wayfarer", 1);
    await rpc(admin, "progression_reconcile", { p_user: owner.id });
    sql(`select public.progression_grant('${owner.id}', 'trial:triple_compass', 'crest', 'triple_compass', 'history')`);
    await seedDays(owner, "loopkeeper", 20);
    await setXp(owner, 4_500);
    await rpc(admin, "progression_reconcile", { p_user: owner.id });
    const expected = ["wayfarer:1", "trial:triple_compass", "loopkeeper:1"];
    const own = await view(owner);
    assert.deepEqual(own.shelf, expected);
    assert.ok(own.honors.includes("loopkeeper:5"), "the title is earned");
    const seen = await rpc(stranger.client, "player_profile", { p_name: owner.name });
    assert.deepEqual(seen.shelf, expected);
    assert.equal(seen.title, null, "an earned title is shown only once chosen");
    assert.deepEqual((await rpc(stranger.client, "player_profile", { p_name: newcomer.name })).shelf, []);
    assert.deepEqual((await view(newcomer)).shelf, []);
    assert.ok((await stranger.client.rpc("honor_shelf", { p_user: owner.id })).error, "only through a profile");
    deactivate();
    assert.deepEqual((await rpc(stranger.client, "player_profile", { p_name: owner.name })).shelf, []);
  });
});

describe("a shelf the player picks", () => {
  before(async () => { assert.ifError((await admin.rpc("progression_activate")).error); });
  const spotsSeen = async (by: Player, of: Player) => (await rpc(by.client, "player_profile", { p_name: of.name })).shelfSpots;
  const set = (p: Player, spots: (string | null)[]) => rpc(p.client, "shelf_set", { p_spots: spots });
  /** Two emblems, one patch and the first achievement. */
  async function decorated(): Promise<Player> {
    const p = await player();
    await seedDays(p, "wayfarer", 1);
    await seedDays(p, "loopkeeper", 1);
    await setXp(p, 19_120);
    await rpc(admin, "progression_reconcile", { p_user: p.id });
    sql(`select public.progression_grant('${p.id}', 'patch:125', 'patch', '125', 'history')`);
    await adventure(p);
    await rpc(p.client, "achievements_view");
    return p;
  }

  test("until a player picks, the shelf is their honors in order; after a save everyone sees exactly the picked spots", async () => {
    const owner = await decorated(), stranger = await player();
    const own = await view(owner);
    const first = [...own.shelf, null, null, null, null].slice(0, 4);
    assert.equal(own.shelf.length, 2);
    assert.deepEqual([own.shelfSpots, await spotsSeen(stranger, owner)], [first, first]);
    assert.ok(own.shelfEarned.includes("achievement:first_steps") && own.shelfEarned.includes("patch:125"), "the owner can pick them");
    const before = JSON.stringify(await rpc(stranger.client, "player_profile", { p_name: owner.name }));
    for (const secret of ["achievement:", "patch:", "shelfEarned", "unlocked"]) assert.ok(!before.includes(secret), `${secret} is private until it is picked`);

    const picked = [null, "achievement:first_steps", "loopkeeper:1", "patch:125"];
    assert.deepEqual(await set(owner, picked), { status: "ok", spots: picked });
    const seen = await rpc(stranger.client, "player_profile", { p_name: owner.name });
    assert.deepEqual([seen.shelfSpots, (await view(owner)).shelfSpots], [picked, picked]);
    assert.deepEqual([seen.shelf, (await view(owner)).shelf], [["loopkeeper:1"], ["loopkeeper:1"]], "older apps get only what they can draw");
    assert.ok(!JSON.stringify(seen).includes("achievement:level_5"), "what was not picked stays private");

    // What is earned later never pushes itself onto a shelf somebody picked.
    sql(`select public.progression_grant('${owner.id}', 'trial:triple_compass', 'crest', 'triple_compass', 'history')`);
    assert.deepEqual(await spotsSeen(stranger, owner), picked);
    assert.equal((await set(owner, [null, null, null, null])).status, "ok");
    assert.deepEqual(await spotsSeen(stranger, owner), [null, null, null, null], "a shelf may be left empty");

    await rpc(stranger.client, "player_block", { p_name: owner.name });
    assert.deepEqual(await rpc(stranger.client, "player_profile", { p_name: owner.name }), { status: "not_found" });
  });

  test("a save with one thing that is not earned, unknown, there twice or the wrong shape changes nothing", async () => {
    const owner = await decorated(), other = await player();
    const kept = ["wayfarer:1", null, null, "achievement:first_steps"];
    assert.equal((await set(owner, kept)).status, "ok");
    for (const [spots, answer] of [
      [["loopkeeper:1", "pathfinder:1", null, null], "not_owned"], // someone else's emblem
      [["loopkeeper:1", "achievement:hundred_km", null, null], "not_owned"],
      [["loopkeeper:1", "league:1:7", null, null], "not_owned"],
      [["loopkeeper:1", "loopkeeper:365", null, null], "not_owned"], // a frame is not for the shelf
      [["loopkeeper:1", "coins:1", null, null], "not_owned"],
      [["loopkeeper:1", "loopkeeper:1", null, null], "invalid"],
      [["loopkeeper:1"], "invalid"],
      [["loopkeeper:1", null, null, null, null], "invalid"],
      [[], "invalid"],
    ] as [(string | null)[], string][]) assert.equal((await set(owner, spots)).status, answer, JSON.stringify(spots));
    assert.deepEqual((await view(owner)).shelfSpots, kept);
    // Same thing by a player who has none of it, and by nobody.
    assert.equal((await set(other, kept)).status, "not_owned");
    assert.ok((await createClient(url, status.PUBLISHABLE_KEY, options).rpc("shelf_set", { p_spots: kept })).error, "signed in only");
    for (const [name, args] of [["shelf_spots", { p_user: owner.id }], ["shelf_earned", { p_user: owner.id }], ["league_badges", { p_user: owner.id }]] as const)
      assert.ok((await other.client.rpc(name, args)).error, `${name} is not for apps`);
    assert.ok((await other.client.from("shelf_choices").select("*")).error, "the choice is read through a profile only");
    // Something that is no longer earned leaves its spot empty.
    sql(`delete from public.achievements where user_id = '${owner.id}' and achievement_id = 'first_steps'`);
    assert.deepEqual((await view(owner)).shelfSpots, ["wayfarer:1", null, null, null]);
    deactivate();
    assert.equal((await set(owner, kept)).status, "inactive");
    assert.ifError((await admin.rpc("progression_activate")).error);
    await admin.auth.admin.deleteUser(owner.id);
    assert.equal(sql(`select count(*) from public.shelf_choices where user_id = '${owner.id}'`), "0");
  });

  test("a finished season gives one badge of the highest league reached, once every result is out", async () => {
    const player_ = await player(), seated = await player(), fell = await player();
    // Three seasons in one transaction that is rolled back: finished, finished but with a result still out, and running.
    const out = execFileSync("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", status.DB_URL], { encoding: "utf8", input: `
      begin;
      set local session_replication_role = replica;
      update public.seasons set status = 'ended' where status = 'active';
      create temp table round_of(season integer, round integer, id uuid default gen_random_uuid());
      insert into round_of(season, round) select s, r from generate_series(91, 93) s, generate_series(1, 3) r;
      insert into public.seasons(kind, number, name, starts_at, claims_from, first_round_at, ends_at, rounds, round_seconds, status)
        select 'official', n, 'Season ' || n, t, t, t, t + interval '21 days', 3, 604800, case n when 93 then 'active' else 'ended' end
        from (select n, timestamptz '2020-01-06 00:00Z' + (n - 91) * interval '70 days' t from generate_series(91, 93) n) x;
      insert into public.competitions(id, season_id, round, starts_at, ends_at, status)
        select o.id, z.id, o.round, z.starts_at + (o.round - 1) * interval '7 days', z.starts_at + o.round * interval '7 days',
          case when o.season = 92 and o.round = 3 then 'final' else 'released' end
        from round_of o join public.seasons z on z.number = o.season;
      insert into public.league_rounds(competition_id, locked_at, settled_at)
        select id, now(), case when season = 92 and round = 3 then null else now() end from round_of;
      -- Silver, then Gold, then down again; the other player held a seat and never took a place.
      insert into public.league_seats(competition_id, player, tier, pool, points, place, settled_tier, next_tier)
        select id, '${player_.id}', 1, 1, 40, case round when 3 then null else 1 end, case round when 1 then 2 when 2 then 3 else 2 end, 1 from round_of;
      insert into public.league_seats(competition_id, player, tier, pool, points, place, settled_tier, next_tier)
        select id, '${seated.id}', 1, 1, 0, null, 1, 1 from round_of;
      -- Started in Gold and dropped after every round, so no result ever says Gold.
      insert into public.league_seats(competition_id, player, tier, pool, points, place, settled_tier, next_tier)
        select id, '${fell.id}', greatest(1, 4 - round), 1, 10, 9, greatest(1, 3 - round), 1 from round_of;
      select 'badges=' || string_agg(season || ':' || tier, ',') from public.league_badges('${player_.id}');
      select 'fell=' || string_agg(season || ':' || tier, ',') from public.league_badges('${fell.id}');
      select 'seated=' || count(*) from public.league_badges('${seated.id}');
      select set_config('request.jwt.claims', json_build_object('sub', '${player_.id}', 'role', 'authenticated')::text, true) is null;
      select 'lower=' || (public.shelf_set(array['league:91:2', null, null, null]) ->> 'status');
      select 'set=' || (public.shelf_set(array[null, 'league:91:3', null, null]) ->> 'status');
      select 'spots=' || public.shelf_spots('${player_.id}')::text;
      update public.league_rounds set settled_at = now() where settled_at is null;
      update public.competitions set status = 'released' where status = 'final' and season_id = (select id from public.seasons where number = 92);
      select 'later=' || string_agg(season || ':' || tier, ',' order by season) from public.league_badges('${player_.id}');
      select 'offered=' || string_agg(key, ',' order by place) from public.shelf_earned('${player_.id}');
      rollback;` });
    const read = Object.fromEntries(out.split("\n").filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
    assert.deepEqual(read, {
      badges: "91:3", fell: "91:3", seated: "0", lower: "not_owned", set: "ok", spots: '[null, "league:91:3", null, null]',
      later: "91:3,92:3", offered: "league:92:3,league:91:3",
    });
  });
});

describe("clothes", () => {
  const wardrobe = (p: Player) => rpc(p.client, "wardrobe_view");
  const save = (p: Player, appearance: Result) => rpc(p.client, "appearance_save", { p_appearance: { ...appearance, drawn: "clothes" } });
  const buy = (p: Player, item: string, price: number) =>
    rpc(p.client, "purchase_item", { p_item: item, p_key: randomUUID(), p_expected_price: price });
  async function fund(p: Player, coins: number) {
    await rpc(p.client, "economy_state");
    assert.ifError((await admin.from("wallets").update({ balance: coins }).eq("user_id", p.id)).error);
  }
  /** Collected daily goals on days long past, as the claims themselves are stored. */
  async function collected(p: Player, count: number, goal = "daily_places", fromBack = 100) {
    const { error } = await admin.from("goal_claims").insert(Array.from({ length: count }, (_, i) => ({
      user_id: p.id, goal_id: goal, window_start: (today() - fromBack - i) * DAY, xp: 0, coins: 0, claimed_at: at(fromBack + i), economy_version: "economy-v1" })));
    assert.ifError(error);
  }
  const look = (a: Result) => [a.head, a.outfit, a.pack, a.hair];
  const keeper = async (p: Player) =>
    (await rpc(p.client, "achievements_view")).achievements.find((a: Result) => a.id === "firefly_keeper");

  test("no hat, the headscarf, the trail skirt and every hairstyle are free, and the rest has its approved price", async () => {
    const p = await player();
    const mine = await wardrobe(p);
    const clothes = mine.items.filter((i: Result) => !["level", "mastery"].includes(i.source));
    assert.deepEqual(clothes.filter((i: Result) => i.source === "starter").map((i: Result) => i.id).sort(), ["headscarf", "none", "trail_skirt"]);
    assert.deepEqual(Object.fromEntries(clothes.filter((i: Result) => i.source === "shop").map((i: Result) => [i.name, i.price])), {
      "Flower crown": 100, "Breeze set": 160, "Overalls": 180, "Climber": 200, "Meadow dress": 240, "Puffer jacket": 260,
      "Duster coat": 320, "Starlight gown": 400, "Rain cloud": 450, "Galaxy coat": 500, "Ember crown": 550, "Glider wings": 600 });
    assert.deepEqual(clothes.filter((i: Result) => i.source === "achievement").map((i: Result) => i.id).sort(),
      ["firefly_lantern", "map_poncho", "spark_runner", "wind_cape"]);
    for (const hair of ["bob", "shag", "undercut", "waves", "fringe", "afro", "coils", "puffs", "side_braid", "space_buns", "box_braids", "locs", "cornrows"]) {
      assert.equal((await save(p, { hair })).appearance.hair, hair);
    }
    const free = await save(p, { head: "none", outfit: "trail_skirt" });
    assert.deepEqual(look(free.appearance), ["none", "trail_skirt", "daypack", "cornrows"]);
    assert.equal((await save(p, { hair: "mohawk" })).status, "invalid_character");
  });

  test("bought clothes cost their price once and are worn, and clothes that are not owned change nothing", async () => {
    const p = await player();
    await fund(p, 1_000);
    assert.equal((await save(p, { pack: "glider_wings" })).status, "not_owned");
    assert.equal((await save(p, { outfit: "wind_cape" })).status, "not_owned");
    assert.equal((await buy(p, "wind_cape", 0)).status === "ok", false, "an earned piece is not for sale");
    assert.equal((await buy(p, "glider_wings", 600)).status, "ok");
    assert.equal(await balance(p), 400);
    assert.notEqual((await buy(p, "glider_wings", 600)).status, "ok");
    assert.equal(await balance(p), 400);
    assert.equal((await save(p, { pack: "glider_wings" })).appearance.pack, "glider_wings");
    const stranger = await player();
    assert.equal((await rpc(stranger.client, "player_profile", { p_name: p.name })).look.pack, "glider_wings", "others see what is worn");
  });

  test("an app from before the clothes never hears of them, and saving what it shows keeps the real choice", async () => {
    const p = await player();
    await fund(p, 2_000);
    for (const [item, price] of [["rain_cloud", 450], ["glider_wings", 600]] as const) assert.equal((await buy(p, item, price)).status, "ok");
    const worn = ["rain_cloud", "trail_skirt", "glider_wings", "afro"];
    assert.deepEqual(look((await save(p, { head: worn[0], outfit: worn[1], pack: worn[2], hair: worn[3] })).appearance), worn);
    const state = await rpc(p.client, "economy_state"), old = await view(p);
    const stand = ["gold_cap", "trail_jacket", "daypack", "curls"];
    assert.deepEqual(look(state.appearance), stand);
    assert.deepEqual(look(old.appearance), stand);
    assert.equal(state.catalog.length, 14);
    const clothes = new Set((await wardrobe(p)).items.map((i: Result) => i.id).filter((id: string) => !old.items.some((i: Result) => i.id === id)));
    assert.equal(clothes.size, 19);
    assert.ok([...state.inventory, ...old.inventory].every((i: Result) => !clothes.has(i.itemId)));
    // Both ways an older app saves: what it was told comes back, with another skin.
    assert.equal((await rpc(p.client, "equip_appearance", { p_head: stand[0], p_outfit: stand[1], p_pack: stand[2], p_character: { hair: stand[3], skin: "deep" } })).status, "ok");
    assert.deepEqual(look((await wardrobe(p)).appearance), worn);
    const saved = await rpc(p.client, "appearance_save", { p_appearance: { head: stand[0], outfit: stand[1], pack: stand[2], hair: stand[3], skin: "tan" } });
    assert.deepEqual([look(saved.appearance), saved.appearance.skin], [stand, "tan"]);
    assert.deepEqual(look((await wardrobe(p)).appearance), worn);
    // A real change in the older app counts, and only for what was changed.
    await rpc(p.client, "appearance_save", { p_appearance: { head: stand[0], outfit: stand[1], pack: stand[2], hair: "buzz" } });
    assert.deepEqual(look((await wardrobe(p)).appearance), ["rain_cloud", "trail_skirt", "glider_wings", "buzz"]);
    // An app that draws clothes can really choose the gold cap.
    assert.equal((await save(p, { head: "gold_cap" })).appearance.head, "gold_cap");
  });

  test("30 collected daily goals give the lantern and 50 coins once, and weekly goals catch no firefly", async () => {
    const p = await player();
    await collected(p, 29);
    await collected(p, 3, "weekly_explore_5_days", 300);
    const before = await keeper(p);
    assert.deepEqual([before.progress, before.target, before.unlockedAt, before.unlockItem], [29, 30, null, "firefly_lantern"]);
    assert.ok((await wardrobe(p)).inventory.every((i: Result) => i.itemId !== "firefly_lantern"));
    const coins = await balance(p);
    await collected(p, 1, "daily_distance");
    assert.notEqual((await keeper(p)).unlockedAt, null);
    await keeper(p);
    assert.equal(await balance(p), coins + 50);
    const mine = await wardrobe(p);
    assert.equal(mine.inventory.filter((i: Result) => i.itemId === "firefly_lantern").length, 1);
    assert.equal(mine.receipts.filter((r: Result) => r.ref === "firefly_lantern").length, 1);
    assert.ok((await view(p)).receipts.every((r: Result) => r.ref !== "firefly_lantern"), "an older app has no page for it");
    assert.equal((await save(p, { pack: "firefly_lantern" })).appearance.pack, "firefly_lantern");
  });

  test("a first loop gives the spark runner, and players who closed theirs before the clothes receive it too", async () => {
    const p = await player();
    await adventure(p, { meters: 1_000, cells: take(3), capture: take(2) });
    await rpc(p.client, "achievements_view");
    const mine = await wardrobe(p);
    assert.ok(mine.inventory.some((i: Result) => i.itemId === "spark_runner" && i.source === "achievement"));
    assert.equal(mine.receipts.filter((r: Result) => r.ref === "spark_runner").length, 1);

    const earlier = await player();
    const { error } = await admin.from("achievements").insert(["first_loop", "veteran", "cartographer"].map((achievement_id) => ({ user_id: earlier.id, achievement_id, unlocked_at: at(200) })));
    assert.ifError(error);
    // The statement of the migration itself, run once more.
    const migration = readFileSync(`${root}/supabase/migrations/202701060001_clothes.sql`, "utf8");
    const backfill = migration.match(/select public\.clothes_earn\(a\.user_id[^;]+;/)?.[0];
    assert.ok(backfill);
    sql(backfill);
    sql(backfill);
    const theirs = await wardrobe(earlier);
    assert.deepEqual(theirs.inventory.map((i: Result) => i.itemId).filter((id: string) => ["spark_runner", "wind_cape", "map_poncho"].includes(id)).sort(),
      ["map_poncho", "spark_runner", "wind_cape"]);
    assert.equal(theirs.receipts.filter((r: Result) => r.kind === "item").length, 3);
  });
});

describe("shirts, pants, shoes and faces", () => {
  const pieces = (p: Player) => rpc(p.client, "pieces_view");
  const save = (p: Player, appearance: Result) => rpc(p.client, "appearance_save", { p_appearance: { ...appearance, drawn: "pieces" } });
  const buy = (p: Player, item: string, price: number) =>
    rpc(p.client, "purchase_item", { p_item: item, p_key: randomUUID(), p_expected_price: price });
  async function fund(p: Player, coins: number) {
    await rpc(p.client, "economy_state");
    assert.ifError((await admin.from("wallets").update({ balance: coins }).eq("user_id", p.id)).error);
  }
  const worn = (a: Result) => [a.outfit, a.pants, a.shoes, a.face];
  const legs = async (p: Player) => (await pieces(p)).inventory.map((i: Result) => i.itemId).filter((id: string) => /_pants|jeans|shorts|swing|_boots|sneakers|_shoes/.test(id)).sort();
  const FREE = ["khaki_pants", "swing_skirt", "trail_boots"];

  test("everyone has three pieces, four are for sale at their approved prices, and an outfit brings the rest", async () => {
    const p = await player();
    const first = await pieces(p);
    const listed = first.items.filter((i: Result) => ["pants", "shoes"].includes(i.slot));
    assert.equal(listed.length, 12);
    assert.deepEqual(Object.fromEntries(listed.filter((i: Result) => i.price !== null).map((i: Result) => [i.name, i.price])),
      { "Sneakers": 80, "Jeans": 90, "Rain boots": 100, "Snow boots": 120 });
    assert.deepEqual(await legs(p), FREE);
    assert.deepEqual(worn(first.appearance), ["trail_jacket", "khaki_pants", "trail_boots", "smile"]);

    await fund(p, 1_000);
    const denied = await save(p, { pants: "climbing_pants" });
    assert.deepEqual([denied.status, denied.itemId], ["not_owned", "climbing_pants"]);
    assert.equal((await save(p, { pants: "trail_boots" })).status, "wrong_slot");
    assert.equal((await save(p, { shoes: "clogs" })).status, "unknown_item");
    assert.deepEqual(worn((await pieces(p)).appearance), ["trail_jacket", "khaki_pants", "trail_boots", "smile"]);
    assert.equal((await buy(p, "climbing_pants", 0)).status, "not_for_sale");

    assert.equal((await buy(p, "climber", 200)).status, "ok");
    assert.deepEqual(await legs(p), [...FREE, "climbing_pants", "climbing_shoes"].sort());
    // The Puffer jacket has the same pants: they are there once.
    assert.equal((await buy(p, "puffer", 260)).status, "ok");
    assert.equal((await pieces(p)).inventory.filter((i: Result) => i.itemId === "climbing_pants" && i.source === "set").length, 1);
    assert.equal((await buy(p, "jeans", 90)).status, "ok");
    assert.equal(await balance(p), 450);
    assert.deepEqual(worn((await save(p, { outfit: "trail_jacket", pants: "jeans", shoes: "climbing_shoes" })).appearance), ["trail_jacket", "jeans", "climbing_shoes", "smile"]);
  });

  test("players who had an outfit before the pieces own all of it and look the same", async () => {
    const p = await player(), other = await player();
    await fund(p, 1_000);
    await rpc(other.client, "economy_state");
    assert.equal((await buy(p, "breeze_set", 160)).status, "ok");
    // As it was before the migration: the outfit without its pieces.
    const out = sql(`
      begin;
      delete from public.inventory where source = 'set' and user_id = '${p.id}';
      update public.appearance set outfit = 'breeze_set' where user_id = '${p.id}';
      ${["insert into public.inventory(user_id, item_id, source, acquired_at)\n  select v.user_id", "update public.appearance a set pants"].map((start) => {
        // The statements of the migration itself, each run twice.
        const migration = readFileSync(`${root}/supabase/migrations/202701070001_pieces.sql`, "utf8");
        const from = migration.indexOf(start);
        assert.ok(from > 0, start);
        const statement = migration.slice(from, migration.indexOf(";", from) + 1);
        return statement + statement;
      }).join("\n")}
      select 'owned=' || count(*) from public.inventory where user_id = '${p.id}' and item_id = 'linen_pants' and source = 'set';
      select 'worn=' || pants || ',' || shoes || ',' || face from public.appearance where user_id = '${p.id}';
      select 'other=' || pants || ',' || shoes || ',' || (select count(*) from public.inventory where user_id = '${other.id}' and source = 'set') from public.appearance where user_id = '${other.id}';
      rollback;`);
    assert.match(out, /owned=1\b/);
    assert.match(out, /worn=linen_pants,trail_boots,smile/);
    assert.match(out, /other=khaki_pants,trail_boots,0/);
  });

  test("an app from before the pieces sees none of them, and only another outfit there changes the pants", async () => {
    const p = await player();
    await fund(p, 1_000);
    for (const [item, price] of [["climber", 200], ["jeans", 90], ["sneakers", 80]] as const) assert.equal((await buy(p, item, price)).status, "ok");
    const mine = ["trail_jacket", "jeans", "sneakers", "wink"];
    assert.deepEqual(worn((await save(p, { pants: "jeans", shoes: "sneakers", face: "wink" })).appearance), mine);
    const state = await rpc(p.client, "economy_state"), old = await view(p), wardrobe = await rpc(p.client, "wardrobe_view");
    for (const told of [state, old, wardrobe]) {
      assert.ok(["pants", "shoes", "face"].every((key) => !(key in told.appearance)));
      assert.ok(!/jeans|sneakers|climbing_|khaki/.test(JSON.stringify(told)), "nothing an older app can't draw");
    }
    // Each older app sends back all it knows.
    const sent = { head: "gold_cap", outfit: "trail_jacket", pack: "daypack", hair: "crop", skin: "tan" };
    const saves: ((outfit: string) => Promise<Result>)[] = [
      (outfit) => rpc(p.client, "equip_appearance", { p_head: sent.head, p_outfit: outfit, p_pack: sent.pack, p_character: { hair: sent.hair, skin: sent.skin } }),
      (outfit) => rpc(p.client, "appearance_save", { p_appearance: { ...sent, outfit } }),
      (outfit) => rpc(p.client, "appearance_save", { p_appearance: { ...sent, outfit, drawn: "clothes" } }),
    ];
    for (const older of saves) {
      const same = await older("trail_jacket");
      assert.equal(same.status, "ok");
      assert.ok(!("pants" in same.appearance));
      assert.deepEqual(worn((await pieces(p)).appearance), mine);
    }
    assert.equal((await saves[2]("climber")).appearance.outfit, "climber");
    assert.deepEqual(worn((await pieces(p)).appearance), ["climber", "climbing_pants", "climbing_shoes", "wink"]);
    await saves[2]("trail_jacket");
    assert.deepEqual(worn((await pieces(p)).appearance), ["trail_jacket", "khaki_pants", "trail_boots", "wink"]);
  });

  test("twelve faces are free and others see the whole look, and an unknown face changes nothing", async () => {
    const p = await player(), stranger = await player();
    for (const face of ["laugh", "happy", "wink", "cheeky", "smirk", "calm", "shy", "surprised", "sleepy", "sad", "angry", "smile", "shy"])
      assert.equal((await save(p, { face })).appearance.face, face);
    assert.equal((await save(p, { face: "furious", pants: "swing_skirt" })).status, "invalid_character");
    assert.deepEqual(worn((await pieces(p)).appearance), ["trail_jacket", "khaki_pants", "trail_boots", "shy"]);
    assert.equal((await save(p, { pants: "swing_skirt" })).status, "ok");
    assert.deepEqual(worn((await rpc(stranger.client, "player_profile", { p_name: p.name })).look), ["trail_jacket", "swing_skirt", "trail_boots", "shy"]);
    assert.equal(await balance(p), 0);
    const anonymous = createClient(url, status.PUBLISHABLE_KEY, options);
    assert.ok((await anonymous.rpc("pieces_view")).error);
  });
});

describe("receipts, pin and access", () => {
  before(async () => { assert.ifError((await admin.rpc("progression_activate")).error); });

  test("acknowledging is monotonic and never removes a reward", async () => {
    const p = await player();
    await setXp(p, 600);
    const receipts = (await view(p)).receipts as Result[];
    assert.equal(receipts.length, 3);
    await rpc(p.client, "reward_ack", { p_through: receipts.at(-1)!.seq });
    assert.deepEqual((await view(p)).receipts, []);
    await rpc(p.client, "reward_ack", { p_through: 0 });
    assert.deepEqual((await view(p)).receipts, []);
    assert.equal(await balance(p), 15);
    await rpc(p.client, "reward_ack", { p_through: 9_999_999_999 });
    await setXp(p, 1_000); // level 5 pays its achievement, not level coins
    assert.deepEqual((await view(p)).receipts.map((g: Result) => g.key), ["achievement:level_5", "item:field_satchel"],
      "a cursor past the end never hides later rewards");
  });

  test("one private pin can be replaced and removed, and stays after it is reached", async () => {
    const p = await player();
    assert.equal((await rpc(p.client, "objective_pin", { p_objective: "loopkeeper:20" })).pin.objective, "loopkeeper:20");
    assert.equal((await rpc(p.client, "objective_pin", { p_objective: "trial:triple_compass" })).pin.objective, "trial:triple_compass");
    for (const bad of ["loopkeeper:21", "walker:20", "trial:twin_circuit", "loopkeeper:0"]) {
      assert.equal((await rpc(p.client, "objective_pin", { p_objective: bad })).status, "unknown_objective", bad);
    }
    assert.equal((await view(p)).pin.objective, "trial:triple_compass");
    const ground = take(20);
    await adventure(p, { meters: 3_000, cells: ground, capture: ground });
    assert.equal((await view(p)).pin.objective, "trial:triple_compass");
    assert.equal((await rpc(p.client, "objective_pin", { p_objective: null })).pin, null);
  });

  test("clients cannot read or write progression tables or run operator functions", async () => {
    const p = await player();
    for (const table of ["reward_grants", "mastery_days", "objective_pins", "reward_cursor", "progression_config"]) {
      assert.ok((await p.client.from(table).select("*")).error, table);
    }
    assert.ok((await p.client.rpc("progression_activate")).error);
    assert.ok((await p.client.rpc("progression_reconcile", { p_user: p.id })).error);
    assert.ok((await p.client.rpc("progression_dry_run")).error);
    const anonymous = createClient(url, status.PUBLISHABLE_KEY, options);
    for (const name of ["progression_view", "appearance_save", "reward_ack", "objective_pin"]) {
      assert.ok((await anonymous.rpc(name, name === "appearance_save" ? { p_appearance: {} } : name === "reward_ack" ? { p_through: 1 } : name === "objective_pin" ? { p_objective: null } : {})).error, name);
    }
  });

  test("deleting the account removes every progression record", async () => {
    const p = await player();
    await setXp(p, 4_500);
    await adventure(p, { meters: 3_000 });
    await rpc(p.client, "objective_pin", { p_objective: "wayfarer:5" });
    await rpc(p.client, "reward_ack", { p_through: 1 });
    assert.equal((await rpc(p.client, "account_erase", { p_confirm: "delete my account" })).status, "ok");
    const left = sql(`select (select count(*) from public.reward_grants where user_id = '${p.id}')
      + (select count(*) from public.mastery_days where user_id = '${p.id}')
      + (select count(*) from public.objective_pins where user_id = '${p.id}')
      + (select count(*) from public.reward_cursor where user_id = '${p.id}')
      + (select count(*) from public.coin_ledger where user_id = '${p.id}')`);
    assert.equal(left, "0");
  });
});
