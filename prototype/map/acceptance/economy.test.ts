import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { after, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { gridDisk, latLngToCell } from "h3-js";
import { SPECIALIZATION_METADATA_KEY } from "../src/specialization/state.ts";

// Database-layer tests for the M5 economy (wallet, store, appearance, goals, achievements, records),
// run against the real local Supabase. Expected values are written from the contract
// (docs/m5-economy.md) and D07, never from the functions under test. Past windows are produced by
// finalizing expeditions with the service role and explicit times.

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

const DAY = 86_400_000;
const GRACE = 6 * 3_600_000;

// Synthetic mid-Atlantic cells, away from the other suites (territory is shared between players).
const pool = gridDisk(latLngToCell(10, -30, 11), 40).sort();
let next = 0;
function take(count: number) {
  assert.ok(next + count <= pool.length, "cell pool exhausted");
  return pool.slice(next, (next += count));
}

type Player = { id: string; email: string; password: string; client: SupabaseClient };
const created: string[] = [];
async function signIn(email: string, password: string) {
  const client = createClient(url, status.PUBLISHABLE_KEY, options);
  assert.ifError((await client.auth.signInWithPassword({ email, password })).error);
  return client;
}
async function player(): Promise<Player> {
  const email = `${randomUUID()}@example.test`;
  const password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  assert.ifError(error);
  created.push(data.user!.id);
  return { id: data.user!.id, email, password, client: await signIn(email, password) };
}
after(async () => {
  for (const id of created) await admin.auth.admin.deleteUser(id); // cascades to every row
});

type Result = Record<string, any>;
async function rpc(client: SupabaseClient, name: string, args?: Record<string, unknown>): Promise<Result> {
  const { data, error } = await client.rpc(name, args);
  assert.ifError(error);
  return data as Result;
}
async function rows(table: string, user: string) {
  const { data, error } = await admin.from(table).select("*").eq("user_id", user);
  assert.ifError(error);
  return data as Result[];
}
const state = (p: Player) => rpc(p.client, "economy_state");
const balance = async (p: Player) => (await state(p)).wallet.balance as number;
const serverNow = async (p: Player) => (await state(p)).serverNow as number;
const dayStart = (at: number) => Math.floor(at / DAY) * DAY;
const weekStart = (at: number) => dayStart(at) - ((new Date(at).getUTCDay() + 6) % 7) * DAY;
const buy = (p: Player, item: string, price: number, key: string = randomUUID()) =>
  rpc(p.client, "purchase_item", { p_item: item, p_key: key, p_expected_price: price });
const claim = (p: Player, goal: string, windowStart: number | null) =>
  rpc(p.client, "goal_claim", { p_goal: goal, p_window_start: windowStart });
const equip = (p: Player, head: string, outfit: string, pack: string) =>
  rpc(p.client, "equip_appearance", { p_head: head, p_outfit: outfit, p_pack: pack });
const goalIn = (view: Result, cadence: string, id: string) =>
  view.windows.find((w: Result) => w.cadence === cadence && w.current).goals.find((g: Result) => g.id === id);
const history = async (p: Player, goalId: string, windowStart: number) =>
  (await rpc(p.client, "goals_history")).entries.find((e: Result) => e.goalId === goalId && e.windowStart === windowStart);

type Walk = { cells?: string[]; distance?: number; finishedAt?: number; receivedAt?: number; mode?: "walk" | "run" | "cycle"; id?: string; capture?: unknown };
async function finalize(p: Player, walk: Walk = {}): Promise<Result> {
  const mode = walk.mode ?? "walk";
  const finishedAt = walk.finishedAt ?? Date.now();
  return rpc(admin, "finalize_expedition", {
    p_user: p.id, p_id: walk.id ?? randomUUID(), p_content_hash: "a".repeat(64), p_mode: mode,
    p_rules_version: `h3-${mode}-segments-v1`, p_started_at: finishedAt - 60_000, p_finished_at: finishedAt,
    p_distance_m: walk.distance ?? 100, p_accepted_samples: 12, p_rejected_samples: {}, p_cells: walk.cells ?? [],
    p_received_at: walk.receivedAt ?? null, p_capture: walk.capture ?? null,
  });
}
// Test setup only: puts coins in a wallet without going through a reward.
async function fund(p: Player, coins: number) {
  await state(p);
  const { error } = await admin.from("wallets").update({ balance: coins }).eq("user_id", p.id);
  assert.ifError(error);
}

describe("economy_state and the catalog", () => {
  test("a new player gets an empty wallet, the three starter items and the current look, once", async () => {
    const p = await player();
    const first = await state(p);
    assert.equal(first.version, "economy-v1");
    assert.equal(first.wallet.balance, 0);
    assert.deepEqual([first.appearance.head, first.appearance.outfit, first.appearance.pack], ["gold_cap", "trail_jacket", "daypack"]);
    assert.deepEqual(first.inventory.map((i: Result) => i.itemId).sort(), ["daypack", "gold_cap", "trail_jacket"]);
    assert.ok(first.inventory.every((i: Result) => i.source === "starter"));
    assert.equal(first.catalog.length, 14);
    const slots = (slot: string) => first.catalog.filter((i: Result) => i.slot === slot).length;
    assert.deepEqual([slots("head"), slots("outfit"), slots("pack")], [5, 5, 4]);
    assert.deepEqual(
      Object.fromEntries(first.catalog.filter((i: Result) => i.source === "shop").map((i: Result) => [i.name, i.price])),
      { "Straw hat": 90, "Star beanie": 120, "Goggle cap": 150, "Rain slicker": 160, "Rust poncho": 220,
        "Map tube pack": 260, "Star coat": 300, "Lantern pack": 480 },
    );
    const second = await state(p);
    assert.deepEqual(second.inventory, first.inventory);
    assert.deepEqual(second.appearance, first.appearance);
  });

  test("signed-out callers are refused", async () => {
    const anon = createClient(url, status.PUBLISHABLE_KEY, options);
    for (const name of ["economy_state", "goals_view", "achievements_view", "records", "wallet_history"]) {
      assert.ok((await anon.rpc(name)).error, name);
    }
  });
});

describe("purchases", () => {
  test("concurrent purchases never overspend: of 90, 120 and 150 with 250 coins exactly two succeed", async () => {
    for (let round = 0; round < 3; round++) {
      const p = await player();
      await fund(p, 250);
      const results = await Promise.all([buy(p, "straw_hat", 90), buy(p, "star_beanie", 120), buy(p, "goggle_cap", 150)]);
      const bought = results.filter((r) => r.status === "ok");
      assert.equal(bought.length, 2, JSON.stringify(results));
      assert.equal(results.filter((r) => r.status === "insufficient_funds").length, 1);
      const spent = bought.reduce((sum, r) => sum + r.price, 0);
      assert.equal(await balance(p), 250 - spent);
      assert.ok((await balance(p)) >= 0);
      assert.equal((await rows("inventory", p.id)).length, 3 + 2);
      assert.equal((await rows("coin_ledger", p.id)).reduce((sum, r) => sum - r.delta, 0), spent);
    }
  });

  test("insufficient funds reports the shortfall and changes nothing", async () => {
    const p = await player();
    await fund(p, 50);
    assert.deepEqual(await buy(p, "straw_hat", 90), { status: "insufficient_funds", price: 90, balance: 50, shortfall: 40 });
    assert.equal((await rows("inventory", p.id)).length, 3);
    assert.equal((await rows("coin_ledger", p.id)).length, 0);
  });

  test("a duplicate purchase, also a concurrent one, charges once", async () => {
    const p = await player();
    await fund(p, 500);
    const both = await Promise.all([buy(p, "straw_hat", 90), buy(p, "straw_hat", 90)]);
    assert.deepEqual(both.map((r) => r.status).sort(), ["already_owned", "ok"]);
    assert.deepEqual(await buy(p, "straw_hat", 90), { status: "already_owned" });
    assert.equal(await balance(p), 410);
    assert.equal((await rows("coin_ledger", p.id)).length, 1);
  });

  test("the same key replays without a second charge and conflicts for another item; buying does not equip", async () => {
    const p = await player();
    await fund(p, 500);
    const key = randomUUID();
    const first = await buy(p, "straw_hat", 90, key);
    assert.deepEqual(first, { status: "ok", itemId: "straw_hat", price: 90, balance: 410, replayed: false });
    assert.deepEqual(await buy(p, "straw_hat", 90, key), { ...first, replayed: true });
    assert.deepEqual(await buy(p, "star_beanie", 120, key), { status: "key_conflict" });
    assert.equal(await balance(p), 410);
    assert.equal((await rows("coin_ledger", p.id)).length, 1);
    assert.equal((await rows("inventory", p.id)).length, 4);
    assert.equal((await state(p)).appearance.head, "gold_cap");
    // Two players may use the same key.
    const other = await player();
    await fund(other, 90);
    assert.equal((await buy(other, "straw_hat", 90, key)).status, "ok");
  });

  test("a client price or key that is wrong changes neither balance nor inventory", async () => {
    const p = await player();
    await fund(p, 500);
    assert.deepEqual(await buy(p, "straw_hat", 1), { status: "price_changed", price: 90, balance: 500 });
    assert.deepEqual(await buy(p, "straw_hat", 0), { status: "price_changed", price: 90, balance: 500 });
    assert.deepEqual(await buy(p, "straw_hat", -90), { status: "invalid_request" });
    for (const [key, price] of [["short", 90], ["has space key", 90], ["x".repeat(65), 90], [null, 90], [randomUUID(), null]]) {
      const result = await rpc(p.client, "purchase_item", { p_item: "straw_hat", p_key: key, p_expected_price: price });
      assert.deepEqual(result, { status: "invalid_request" });
    }
    assert.equal(await balance(p), 500);
    assert.equal((await rows("inventory", p.id)).length, 3);
    assert.equal((await rows("coin_ledger", p.id)).length, 0);
  });

  test("starter, achievement and unknown items cannot be bought", async () => {
    const p = await player();
    await fund(p, 5000);
    for (const item of ["gold_cap", "daypack", "ranger_hat", "ranger_coat", "bedroll"]) {
      assert.deepEqual(await buy(p, item, 0), { status: "not_for_sale" }, item);
    }
    assert.deepEqual(await buy(p, "crown", 10), { status: "unknown_item" });
    assert.equal(await balance(p), 5000);
    assert.equal((await rows("inventory", p.id)).length, 3);
  });

  test("wallet history is newest first and paged", async () => {
    const p = await player();
    await fund(p, 600);
    await buy(p, "straw_hat", 90);
    await buy(p, "star_beanie", 120);
    await buy(p, "goggle_cap", 150);
    const first = await rpc(p.client, "wallet_history", { p_limit: 2 });
    assert.deepEqual(first.entries.map((e: Result) => [e.delta, e.reason, e.ref, e.balanceAfter]),
      [[-150, "purchase", "goggle_cap", 240], [-120, "purchase", "star_beanie", 390]]);
    assert.equal(first.next, first.entries[1].id);
    const rest = await rpc(p.client, "wallet_history", { p_before: first.next, p_limit: 2 });
    assert.deepEqual(rest.entries.map((e: Result) => e.ref), ["straw_hat"]);
    assert.equal(rest.next, null);
  });
});

describe("appearance", () => {
  test("unowned, wrong-slot and unknown items are rejected and the look is unchanged", async () => {
    const p = await player();
    const before = (await state(p)).appearance;
    assert.deepEqual(await equip(p, "straw_hat", "trail_jacket", "daypack"), { status: "not_owned", itemId: "straw_hat" });
    assert.deepEqual(await equip(p, "gold_cap", "daypack", "daypack"), { status: "wrong_slot", itemId: "daypack" });
    assert.deepEqual(await equip(p, "gold_cap", "trail_jacket", "jetpack"), { status: "unknown_item", itemId: "jetpack" });
    assert.equal((await rpc(p.client, "equip_appearance", { p_head: "gold_cap", p_outfit: null, p_pack: "daypack" })).status, "unknown_item");
    assert.deepEqual((await state(p)).appearance, before);
  });

  test("an equipped item persists across a second client session", async () => {
    const p = await player();
    await fund(p, 90);
    await buy(p, "straw_hat", 90);
    const saved = await equip(p, "straw_hat", "trail_jacket", "daypack");
    assert.equal(saved.status, "ok");
    assert.equal(saved.appearance.head, "straw_hat");
    const elsewhere = { ...p, client: await signIn(p.email, p.password) };
    assert.deepEqual((await state(elsewhere)).appearance, saved.appearance);
  });
});

describe("privacy and write protection", () => {
  const tables = ["wallets", "coin_ledger", "inventory", "appearance", "goal_claims", "achievements"];

  async function playerWithEverything() {
    const p = await player();
    await finalize(p, { distance: 3000 });
    await claim(p, "daily_walk_3km", dayStart(await serverNow(p)));
    await rpc(p.client, "achievements_view");
    return p;
  }

  test("each player reads only their own rows, and no client can write them", async () => {
    const owner = await playerWithEverything();
    const other = await player();
    await state(other);
    for (const table of tables) {
      const mine = await owner.client.from(table).select("*").eq("user_id", owner.id);
      assert.ifError(mine.error);
      assert.ok(mine.data!.length > 0, `${table} has rows to hide`);
      const theirs = await other.client.from(table).select("*").eq("user_id", owner.id);
      assert.ifError(theirs.error);
      assert.deepEqual(theirs.data, [], table);
      const { id: _identity, ...row } = mine.data![0]; // an identity value is refused before privileges are checked
      assert.equal((await owner.client.from(table).insert(row)).error?.code, "42501", `insert ${table}`);
      assert.equal((await owner.client.from(table).update({ user_id: owner.id }).eq("user_id", owner.id)).error?.code, "42501", `update ${table}`);
      assert.equal((await owner.client.from(table).delete().eq("user_id", owner.id)).error?.code, "42501", `delete ${table}`);
    }
    for (const table of ["cosmetic_items", "goal_definitions", "achievement_definitions"]) {
      assert.ifError((await owner.client.from(table).select("id")).error);
      assert.equal((await owner.client.from(table).delete().neq("id", "")).error?.code, "42501", table);
    }
    assert.ok((await owner.client.rpc("economy_post", { p_user: owner.id, p_delta: 1000, p_reason: "goal_reward", p_key: "x", p_ref: "x" })).error);
    assert.ok((await owner.client.rpc("economy_ensure", { p_user: other.id })).error);
  });

  test("the ledger is append-only even for the service role, and account deletion still works", async () => {
    const p = await playerWithEverything();
    const before = await rows("coin_ledger", p.id);
    assert.ok(before.length > 0);
    assert.match((await admin.from("coin_ledger").update({ delta: 999 }).eq("user_id", p.id)).error?.message ?? "", /coin_ledger_append_only/);
    assert.match((await admin.from("coin_ledger").delete().eq("user_id", p.id)).error?.message ?? "", /coin_ledger_append_only/);
    assert.deepEqual(await rows("coin_ledger", p.id), before);
    assert.ifError((await admin.auth.admin.deleteUser(p.id)).error);
    created.splice(created.indexOf(p.id), 1);
    for (const table of tables) assert.equal((await rows(table, p.id)).length, 0, table);
  });
});

describe("goal windows and claims", () => {
  test("windows are UTC, from server time, with the trial goals", async () => {
    const p = await player();
    const view = await rpc(p.client, "goals_view");
    assert.equal(view.version, "economy-v1");
    assert.equal(view.graceMs, GRACE);
    const daily = view.windows.find((w: Result) => w.cadence === "daily" && w.current);
    const weekly = view.windows.find((w: Result) => w.cadence === "weekly" && w.current);
    assert.equal(daily.start, dayStart(view.serverNow));
    assert.equal(daily.end, daily.start + DAY);
    assert.equal(daily.claimUntil, daily.end + GRACE);
    assert.equal(weekly.start, weekStart(view.serverNow));
    assert.equal(weekly.end, weekly.start + 7 * DAY);
    assert.deepEqual(daily.goals.map((g: Result) => [g.title, g.metric, g.target, g.xp, g.coins, g.progress, g.status]), [
      ["Walk 3 km", "distance_m", 3000, 40, 10, 0, "in_progress"],
      ["Discover 20 new places", "new_cells", 20, 60, 18, 0, "in_progress"],
      ["Close one loop", "captures", 1, 80, 10, 0, "in_progress"],
    ]);
    assert.deepEqual(weekly.goals.map((g: Result) => [g.title, g.target, g.xp, g.coins]), [["Explore on 5 days", 5, 180, 40]]);
    const previousDays = view.windows.filter((w: Result) => w.cadence === "daily" && !w.current);
    assert.equal(previousDays.length, view.serverNow < daily.start + GRACE ? 1 : 0, "previous window only during grace");
  });

  test("one expedition counts once for each goal it satisfies, each paid once; a replay changes nothing", async () => {
    const p = await player();
    const now = await serverNow(p);
    const day = dayStart(now);
    const id = randomUUID();
    const walk = { id, distance: 3000, cells: take(20), finishedAt: now };
    const first = await finalize(p, walk);
    const view = await rpc(p.client, "goals_view");
    assert.deepEqual([goalIn(view, "daily", "daily_walk_3km").progress, goalIn(view, "daily", "daily_walk_3km").status], [3000, "complete"]);
    assert.deepEqual([goalIn(view, "daily", "daily_new_places_20").progress, goalIn(view, "daily", "daily_new_places_20").status], [20, "complete"]);
    assert.equal(goalIn(view, "weekly", "weekly_explore_5_days").progress, 1);

    const walked = await claim(p, "daily_walk_3km", day);
    // 200 XP from 20 cells (D07) plus 40 goal XP.
    assert.deepEqual(walked, { status: "ok", goalId: "daily_walk_3km", windowStart: day, xp: 40, coins: 10,
      totals: { xp: 240, level: 2, balance: 10 }, replayed: false });
    const places = await claim(p, "daily_new_places_20", day);
    assert.deepEqual(places.totals, { xp: 300, level: 3, balance: 28 });

    assert.deepEqual(await finalize(p, walk), first, "re-finalizing returns the stored result");
    const again = await claim(p, "daily_walk_3km", day);
    assert.equal(again.replayed, true);
    assert.deepEqual([again.xp, again.coins, again.totals.xp, again.totals.balance], [40, 10, 300, 28]);
    const after = await rpc(p.client, "goals_view");
    assert.deepEqual([goalIn(after, "daily", "daily_walk_3km").progress, goalIn(after, "daily", "daily_walk_3km").status], [3000, "claimed"]);
    assert.ok(goalIn(after, "daily", "daily_walk_3km").claimedAt >= now);
    assert.equal((await rows("goal_claims", p.id)).length, 2);
    assert.equal((await rows("coin_ledger", p.id)).length, 2);
    const changes = await rpc(p.client, "progress_changes", {});
    assert.equal(changes.totals.xp, 300);
    assert.equal(changes.totals.level, 3);
    assert.equal((await history(p, "daily_walk_3km", day)).status, "claimed");

    // Later finalization keeps the goal XP.
    const later = await finalize(p, { cells: take(1) });
    assert.equal(later.totals.xp, 310);
  });

  test("concurrent claims of one goal and window credit the wallet exactly once", async () => {
    for (let round = 0; round < 3; round++) {
      const p = await player();
      const now = await serverNow(p);
      await finalize(p, { distance: 3500, finishedAt: now });
      const results = await Promise.all(Array.from({ length: 6 }, () => claim(p, "daily_walk_3km", dayStart(now))));
      assert.ok(results.every((r) => r.status === "ok"));
      assert.equal(results.filter((r) => !r.replayed).length, 1);
      assert.equal(await balance(p), 10);
      assert.equal((await rows("goal_claims", p.id)).length, 1);
      assert.equal((await rows("coin_ledger", p.id)).length, 1);
      assert.equal((await rows("progress", p.id))[0].xp, 40);
    }
  });

  test("a goal claim concurrent with finalizations loses no XP", async () => {
    const p = await player();
    const now = await serverNow(p);
    await finalize(p, { distance: 3000, finishedAt: now });
    await Promise.all([
      finalize(p, { cells: take(2) }), claim(p, "daily_walk_3km", dayStart(now)), finalize(p, { cells: take(3) }),
    ]);
    assert.equal((await rows("progress", p.id))[0].xp, 20 + 40 + 30);
  });

  test("an unfinished goal, unknown goal or window that is not real and started cannot be claimed", async () => {
    const p = await player();
    const now = await serverNow(p);
    const day = dayStart(now);
    await finalize(p, { distance: 2999.9, finishedAt: now });
    assert.deepEqual(await claim(p, "daily_walk_3km", day), { status: "not_complete", progress: 2999, target: 3000 });
    assert.deepEqual(await claim(p, "daily_fly", day), { status: "unknown_goal" });
    for (const start of [day + DAY, day + 1, -DAY, null]) {
      assert.deepEqual(await claim(p, "daily_walk_3km", start), { status: "invalid_window" }, String(start));
    }
    assert.deepEqual(await claim(p, "weekly_explore_5_days", weekStart(now) + DAY), { status: "invalid_window" });
    assert.deepEqual(await claim(p, "weekly_explore_5_days", weekStart(now) + 7 * DAY), { status: "invalid_window" });
    assert.deepEqual(await claim(p, "daily_walk_3km", day - 3 * DAY), { status: "window_closed" });
    assert.equal(await balance(p), 0);
    assert.equal((await rows("goal_claims", p.id)).length, 0);
  });

  test("an adventure received at or after window end + 6 h does not count and shows late", async () => {
    const late = await player();
    const inTime = await player();
    const day = dayStart(await serverNow(late)) - 3 * DAY;
    const deadline = day + DAY + GRACE;
    await finalize(late, { distance: 3000, finishedAt: day + 3_600_000, receivedAt: deadline });
    await finalize(inTime, { distance: 3000, finishedAt: day + 3_600_000, receivedAt: deadline - 1 });
    const lateEntry = await history(late, "daily_walk_3km", day);
    assert.deepEqual([lateEntry.status, lateEntry.progress, lateEntry.windowEnd], ["late", 3000, day + DAY]);
    assert.equal((await history(inTime, "daily_walk_3km", day)).status, "lapsed");
    assert.equal((await history(inTime, "daily_new_places_20", day)).status, "missed");
    assert.deepEqual(await claim(late, "daily_walk_3km", day), { status: "window_closed" });
    assert.deepEqual(await claim(inTime, "daily_walk_3km", day), { status: "window_closed" });
  });

  test("eligibility follows the receive time while the window can still be claimed", async () => {
    const late = await player();
    const inTime = await player();
    const now = await serverNow(late);
    const day = dayStart(now);
    const deadline = day + DAY + GRACE;
    await finalize(late, { distance: 3000, finishedAt: now, receivedAt: deadline });
    await finalize(inTime, { distance: 3000, finishedAt: now, receivedAt: deadline - 1 });
    assert.deepEqual(await claim(late, "daily_walk_3km", day), { status: "not_complete", progress: 0, target: 3000 });
    assert.equal((await claim(inTime, "daily_walk_3km", day)).status, "ok");
  });

  test("Explore on 5 days counts distinct UTC days of this week", async () => {
    const p = await player();
    const week = weekStart(await serverNow(p));
    for (const offset of [0, 0, 1, 2, 3]) await finalize(p, { finishedAt: week + offset * DAY + 1000 });
    await finalize(p, { finishedAt: week - 1000 }); // last week
    assert.deepEqual(await claim(p, "weekly_explore_5_days", week), { status: "not_complete", progress: 4, target: 5 });
    await finalize(p, { finishedAt: week + 4 * DAY + 1000 });
    const claimed = await claim(p, "weekly_explore_5_days", week);
    assert.deepEqual([claimed.status, claimed.xp, claimed.coins, claimed.totals.balance], ["ok", 180, 40, 40]);
  });

  test("Close one loop counts a confirmed capture", async () => {
    const p = await player();
    await rpc(p.client, "set_display_name", { p_name: `E${randomUUID().slice(0, 8)}` });
    const now = await serverNow(p);
    const result = await finalize(p, { finishedAt: now, capture: { rules: "capture-rules-v1", cells: take(3), loops: 1, claimedAt: now } });
    assert.equal(result.capture.status, "captured");
    assert.equal((await claim(p, "daily_close_loop", dayStart(now))).status, "ok");
    const unlocked = (await rpc(p.client, "achievements_view")).newlyUnlocked;
    assert.ok(unlocked.includes("first_loop"));
    assert.equal((await rpc(p.client, "records")).territoryCells, 3);
  });

  test("the daily distance goal counts walking and running, never cycling", async () => {
    const p = await player();
    const now = await serverNow(p);
    const progress = async () => goalIn(await rpc(p.client, "goals_view"), "daily", "daily_walk_3km").progress;
    await finalize(p, { mode: "cycle", distance: 5000, finishedAt: now });
    assert.equal(await progress(), 0);
    await finalize(p, { mode: "walk", distance: 1000, finishedAt: now });
    await finalize(p, { mode: "run", distance: 2000, finishedAt: now });
    assert.equal(await progress(), 3000);
  });

  test("a run-only goal is not satisfied by a walk, and there is no client input that changes that", async () => {
    const p = await player();
    const goal = `test_run_only_${randomUUID().replaceAll("-", "")}`;
    assert.ifError((await admin.from("goal_definitions").insert({ id: goal, cadence: "daily", title: "Test run",
      subtitle: "Test", metric: "distance_m", target: 1000, modes: ["run"], xp: 5, coins: 1, icon: "boot", sort_order: 999 })).error);
    try {
      const now = await serverNow(p);
      const day = dayStart(now);
      await finalize(p, { mode: "walk", distance: 5000, finishedAt: now });
      await finalize(p, { mode: "cycle", distance: 5000, finishedAt: now });
      assert.deepEqual(await claim(p, goal, day), { status: "not_complete", progress: 0, target: 1000 });
      assert.ok((await p.client.rpc("goal_claim", { p_goal: goal, p_window_start: day, p_mode: "run" })).error);
      // Choosing Runner afterwards does not make the walk eligible.
      assert.ifError((await p.client.auth.updateUser({ data: { [SPECIALIZATION_METADATA_KEY]: { value: "runner", updatedAt: now } } })).error);
      assert.deepEqual(await claim(p, goal, day), { status: "not_complete", progress: 0, target: 1000 });
      await finalize(p, { mode: "run", distance: 1200, finishedAt: now });
      const claimed = await claim(p, goal, day);
      assert.deepEqual([claimed.status, claimed.xp, claimed.coins], ["ok", 5, 1]);
    } finally {
      assert.ifError((await admin.from("goal_definitions").delete().eq("id", goal)).error);
    }
  });
});

describe("achievements and records", () => {
  test("a new player unlocks nothing", async () => {
    const p = await player();
    const view = await rpc(p.client, "achievements_view");
    assert.deepEqual(view.newlyUnlocked, []);
    assert.equal(view.achievements.length, 12);
    assert.ok(view.achievements.every((a: Result) => a.unlockedAt === null));
    assert.equal(await balance(p), 0);
  });

  test("achievements unlock once, with their coins and items, also under concurrent calls", async () => {
    const p = await player();
    await finalize(p, { cells: take(1000) }); // 10,000 XP: past level 10
    const views = await Promise.all(Array.from({ length: 4 }, () => rpc(p.client, "achievements_view")));
    const unlocked = views.flatMap((v) => v.newlyUnlocked).sort();
    assert.deepEqual(unlocked, ["first_steps", "level_10", "level_5", "trailblazer"]);
    assert.equal(await balance(p), 10 + 50 + 15 + 40);
    const inventory = (await state(p)).inventory.filter((i: Result) => i.source === "achievement");
    assert.deepEqual(inventory.map((i: Result) => i.itemId).sort(), ["ranger_coat", "ranger_hat"]);
    const again = await rpc(p.client, "achievements_view");
    assert.deepEqual(again.newlyUnlocked, []);
    const places = again.achievements.find((a: Result) => a.id === "trailblazer");
    assert.deepEqual([places.progress, places.target, places.coins, places.unlockItem], [1000, 1000, 40, "ranger_hat"]);
    assert.ok(places.unlockedAt > 0);
    assert.equal((await rows("coin_ledger", p.id)).length, 4);
    assert.equal((await equip(p, "ranger_hat", "ranger_coat", "daypack")).status, "ok");
    assert.deepEqual(await buy(p, "ranger_hat", 0), { status: "not_for_sale" });
  });

  test("records and mode achievements come from confirmed expeditions", async () => {
    const p = await player();
    await finalize(p, { mode: "walk", distance: 1500, cells: take(2) });
    await finalize(p, { mode: "walk", distance: 500 });
    await finalize(p, { mode: "run", distance: 3000 });
    await finalize(p, { mode: "cycle", distance: 6000 });
    assert.deepEqual(await rpc(p.client, "records"), {
      adventures: 4, distanceM: 11000, discoveredCells: 2, territoryCells: 0, longestM: 6000,
      byMode: { walk: { adventures: 2, distanceM: 2000 }, run: { adventures: 1, distanceM: 3000 }, cycle: { adventures: 1, distanceM: 6000 } },
    });
    const view = await rpc(p.client, "achievements_view");
    assert.deepEqual(view.newlyUnlocked.sort(), ["first_ride", "first_run", "first_steps", "ten_km"]);
    assert.equal(await balance(p), 10 + 10 + 10 + 15);
  });
});
