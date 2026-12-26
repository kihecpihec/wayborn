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
const GRACE = 24 * 3_600_000; // D23: the late claim window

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
const entitled: string[] = [];
after(async () => {
  for (const id of created) await admin.auth.admin.deleteUser(id); // cascades to every row
  // Entitlements are immutable while the account exists; once it is gone the test rows can be removed.
  if (entitled.length) assert.ifError((await admin.from("cosmetic_entitlements").delete().in("user_id", entitled)).error);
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

/** What every player owns from the start; what came with the clothes (change 0060) and the pieces (0064) older apps are not told. */
const FREE = ["daypack", "gold_cap", "trail_jacket", "headscarf", "none", "trail_skirt", "khaki_pants", "swing_skirt", "trail_boots"];

describe("economy_state and the catalog", () => {
  test("a new player gets an empty wallet, the three starter items and the current look, once", async () => {
    const p = await player();
    const first = await state(p);
    assert.equal(first.version, "economy-v1");
    assert.equal(first.wallet.balance, 0);
    assert.deepEqual([first.appearance.head, first.appearance.outfit, first.appearance.pack], ["gold_cap", "trail_jacket", "daypack"]);
    assert.deepEqual(first.inventory.map((i: Result) => i.itemId).sort(), ["daypack", "gold_cap", "trail_jacket"]);
    assert.ok(first.inventory.every((i: Result) => i.source === "starter"));
    assert.deepEqual((await rows("inventory", p.id)).map((i) => i.item_id).sort(), [...FREE].sort());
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
      assert.equal((await rows("inventory", p.id)).length, FREE.length + 2);
      assert.equal((await rows("coin_ledger", p.id)).reduce((sum, r) => sum - r.delta, 0), spent);
    }
  });

  test("insufficient funds reports the shortfall and changes nothing", async () => {
    const p = await player();
    await fund(p, 50);
    assert.deepEqual(await buy(p, "straw_hat", 90), { status: "insufficient_funds", price: 90, balance: 50, shortfall: 40 });
    assert.equal((await rows("inventory", p.id)).length, FREE.length);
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
    assert.equal((await rows("inventory", p.id)).length, FREE.length + 1);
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
    assert.equal((await rows("inventory", p.id)).length, FREE.length);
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
    assert.equal((await rows("inventory", p.id)).length, FREE.length);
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
    await claim(p, "daily_distance", dayStart(await serverNow(p)));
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
      ["Daily distance", "effort_distance", 3000, 40, 10, 0, "in_progress"],
      ["Discover 20 new places", "effort_places", 20, 60, 18, 0, "in_progress"],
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
    assert.deepEqual([goalIn(view, "daily", "daily_distance").progress, goalIn(view, "daily", "daily_distance").status], [3000, "complete"]);
    assert.deepEqual([goalIn(view, "daily", "daily_places").progress, goalIn(view, "daily", "daily_places").status], [20, "complete"]);
    assert.equal(goalIn(view, "weekly", "weekly_explore_5_days").progress, 1);

    const walked = await claim(p, "daily_distance", day);
    // 200 XP from 20 cells (D07) plus 40 goal XP.
    assert.deepEqual(walked, { status: "ok", goalId: "daily_distance", windowStart: day, xp: 40, coins: 10,
      totals: { xp: 240, level: 2, balance: 10 }, replayed: false });
    const places = await claim(p, "daily_places", day);
    assert.deepEqual(places.totals, { xp: 300, level: 3, balance: 28 });

    assert.deepEqual(await finalize(p, walk), first, "re-finalizing returns the stored result");
    const again = await claim(p, "daily_distance", day);
    assert.equal(again.replayed, true);
    assert.deepEqual([again.xp, again.coins, again.totals.xp, again.totals.balance], [40, 10, 300, 28]);
    const after = await rpc(p.client, "goals_view");
    assert.deepEqual([goalIn(after, "daily", "daily_distance").progress, goalIn(after, "daily", "daily_distance").status], [3000, "claimed"]);
    assert.ok(goalIn(after, "daily", "daily_distance").claimedAt >= now);
    assert.equal((await rows("goal_claims", p.id)).length, 2);
    assert.equal((await rows("coin_ledger", p.id)).length, 2);
    const changes = await rpc(p.client, "progress_changes", {});
    assert.equal(changes.totals.xp, 300);
    assert.equal(changes.totals.level, 3);
    assert.equal((await history(p, "daily_distance", day)).status, "claimed");

    // Later finalization keeps the goal XP.
    const later = await finalize(p, { cells: take(1) });
    assert.equal(later.totals.xp, 310);
  });

  test("concurrent claims of one goal and window credit the wallet exactly once", async () => {
    for (let round = 0; round < 3; round++) {
      const p = await player();
      const now = await serverNow(p);
      await finalize(p, { distance: 3500, finishedAt: now });
      const results = await Promise.all(Array.from({ length: 6 }, () => claim(p, "daily_distance", dayStart(now))));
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
      finalize(p, { cells: take(2) }), claim(p, "daily_distance", dayStart(now)), finalize(p, { cells: take(3) }),
    ]);
    assert.equal((await rows("progress", p.id))[0].xp, 20 + 40 + 30);
  });

  test("an unfinished goal, unknown goal or window that is not real and started cannot be claimed", async () => {
    const p = await player();
    const now = await serverNow(p);
    const day = dayStart(now);
    await finalize(p, { distance: 2999.9, finishedAt: now });
    assert.deepEqual(await claim(p, "daily_distance", day), { status: "not_complete", progress: 2999, target: 3000 });
    assert.deepEqual(await claim(p, "daily_fly", day), { status: "unknown_goal" });
    for (const start of [day + DAY, day + 1, -DAY, null]) {
      assert.deepEqual(await claim(p, "daily_distance", start), { status: "invalid_window" }, String(start));
    }
    assert.deepEqual(await claim(p, "weekly_explore_5_days", weekStart(now) + DAY), { status: "invalid_window" });
    assert.deepEqual(await claim(p, "weekly_explore_5_days", weekStart(now) + 7 * DAY), { status: "invalid_window" });
    assert.deepEqual(await claim(p, "daily_distance", day - 3 * DAY), { status: "window_closed" });
    assert.equal(await balance(p), 0);
    assert.equal((await rows("goal_claims", p.id)).length, 0);
  });

  test("an adventure received at or after window end + 24 h does not count and shows late", async () => {
    const late = await player();
    const inTime = await player();
    const day = dayStart(await serverNow(late)) - 3 * DAY;
    const deadline = day + DAY + GRACE;
    await finalize(late, { distance: 3000, finishedAt: day + 3_600_000, receivedAt: deadline });
    await finalize(inTime, { distance: 3000, finishedAt: day + 3_600_000, receivedAt: deadline - 1 });
    const lateEntry = await history(late, "daily_distance", day);
    assert.deepEqual([lateEntry.status, lateEntry.progress, lateEntry.windowEnd], ["late", 3000, day + DAY]);
    assert.equal((await history(inTime, "daily_distance", day)).status, "lapsed");
    assert.equal((await history(inTime, "daily_places", day)).status, "missed");
    assert.deepEqual(await claim(late, "daily_distance", day), { status: "window_closed" });
    assert.deepEqual(await claim(inTime, "daily_distance", day), { status: "window_closed" });
  });

  test("eligibility follows the receive time while the window can still be claimed", async () => {
    const late = await player();
    const inTime = await player();
    const now = await serverNow(late);
    const day = dayStart(now);
    const deadline = day + DAY + GRACE;
    await finalize(late, { distance: 3000, finishedAt: now, receivedAt: deadline });
    await finalize(inTime, { distance: 3000, finishedAt: now, receivedAt: deadline - 1 });
    assert.deepEqual(await claim(late, "daily_distance", day), { status: "not_complete", progress: 0, target: 3000 });
    assert.equal((await claim(inTime, "daily_distance", day)).status, "ok");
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

  test("one shared daily distance goal: 3 km walking, 4 km running or 10 km cycling, mixed activities add up (D23)", async () => {
    const progressOf = async (p: Player) => goalIn(await rpc(p.client, "goals_view"), "daily", "daily_distance");
    const complete = [["walk", 3000], ["run", 4000], ["cycle", 10000]] as const;
    for (const [mode, distance] of complete) {
      const p = await player();
      await finalize(p, { mode, distance: distance - 1, finishedAt: await serverNow(p) });
      assert.deepEqual([(await progressOf(p)).status, (await progressOf(p)).progress], ["in_progress", 2999], `${mode} one metre short`);
      await finalize(p, { mode, distance: 1, finishedAt: await serverNow(p) });
      assert.deepEqual([(await progressOf(p)).status, (await progressOf(p)).progress], ["complete", 3000], mode);
    }
    // Halves of each, a half walk plus a half cycle, and a distance that is more than enough.
    const mixes: [string, [("walk" | "run" | "cycle"), number][], string][] = [
      ["half walk + half run", [["walk", 1500], ["run", 2000]], "complete"],
      ["half walk + half cycle", [["walk", 1500], ["cycle", 5000]], "complete"],
      ["a bit over a third each", [["walk", 1000], ["run", 1400], ["cycle", 3400]], "complete"],
      ["just under", [["walk", 1500], ["run", 1999]], "in_progress"],
    ];
    for (const [label, parts, status] of mixes) {
      const p = await player();
      for (const [mode, distance] of parts) await finalize(p, { mode, distance, finishedAt: await serverNow(p) });
      assert.equal((await progressOf(p)).status, status, label);
    }
  });

  test("the shared distance goal pays one reward, however far or in how many modes", async () => {
    const p = await player();
    const now = await serverNow(p);
    const day = dayStart(now);
    await finalize(p, { mode: "walk", distance: 9000, finishedAt: now });
    await finalize(p, { mode: "run", distance: 12000, finishedAt: now });
    await finalize(p, { mode: "cycle", distance: 30000, finishedAt: now });
    const first = await claim(p, "daily_distance", day);
    assert.deepEqual([first.status, first.xp, first.coins, first.replayed], ["ok", 40, 10, false]);
    assert.equal((await claim(p, "daily_distance", day)).replayed, true);
    assert.equal(await balance(p), 10);
    assert.equal((await rows("goal_claims", p.id)).length, 1);
    assert.equal((await rows("coin_ledger", p.id)).length, 1);
  });

  test("an adventure counts in the mode it was recorded in, never the saved specialization", async () => {
    const p = await player();
    const now = await serverNow(p);
    assert.ifError((await p.client.auth.updateUser({ data: { [SPECIALIZATION_METADATA_KEY]: { value: "cyclist", updatedAt: now } } })).error);
    await finalize(p, { mode: "walk", distance: 3000, finishedAt: now });
    assert.deepEqual([goalIn(await rpc(p.client, "goals_view"), "daily", "daily_distance").progress], [3000]);
  });

  test("an established player can finish the places goal by revisiting known ground, for the same single reward (D23)", async () => {
    const placesOf = async (p: Player) => goalIn(await rpc(p.client, "goals_view"), "daily", "daily_places");
    const p = await player();
    const now = await serverNow(p);
    const known = take(100);
    await finalize(p, { cells: known, finishedAt: now - 5 * DAY }); // discovered earlier: today they are revisits
    await finalize(p, { cells: known.slice(0, 99), finishedAt: now });
    assert.deepEqual([(await placesOf(p)).progress, (await placesOf(p)).status], [19, "in_progress"], "99 revisits are 19 places");
    await finalize(p, { cells: known.slice(99), finishedAt: now + 1 });
    // Revisits are counted per adventure (99 + 1 are two adventures here): 100 revisits in total.
    assert.deepEqual([(await placesOf(p)).progress, (await placesOf(p)).status], [20, "complete"]);
    const mixed = await player();
    const earlier = take(50);
    await finalize(mixed, { cells: earlier, finishedAt: now - 5 * DAY });
    await finalize(mixed, { cells: [...earlier, ...take(10)], finishedAt: now });
    assert.deepEqual([(await placesOf(mixed)).progress, (await placesOf(mixed)).status], [20, "complete"], "10 new + 50 revisited");
    const first = await claim(mixed, "daily_places", dayStart(now));
    assert.deepEqual([first.status, first.xp, first.coins], ["ok", 60, 18]);
    // New places and revisits are one goal: a second route to the same reward never pays twice.
    await finalize(mixed, { cells: take(20), finishedAt: now + 1 });
    assert.equal((await claim(mixed, "daily_places", dayStart(now))).replayed, true);
    assert.equal((await rows("goal_claims", mixed.id)).filter((c) => c.goal_id === "daily_places").length, 1);
  });

  test("the late claim window is 24 hours: a goal from yesterday is still claimable, then closes", async () => {
    const p = await player();
    const now = await serverNow(p);
    const yesterday = dayStart(now) - DAY;
    await finalize(p, { distance: 3000, finishedAt: yesterday + 3_600_000 });
    const view = await rpc(p.client, "goals_view");
    const previous = view.windows.find((w: Result) => w.cadence === "daily" && !w.current);
    assert.ok(previous, "yesterday is still shown for 24 h");
    assert.equal(previous.claimUntil, yesterday + DAY + GRACE);
    assert.equal(goalIn({ windows: [{ ...previous, current: true }] }, "daily", "daily_distance").status, "complete");
    assert.equal((await claim(p, "daily_distance", yesterday)).status, "ok");
    assert.deepEqual(await claim(p, "daily_distance", yesterday - DAY), { status: "window_closed" }, "two days ago is closed");
  });

  /** Starts the turns in the past for one test: 27 days ago for the daily goals and four weeks ago for the weekly one, so today and this week have the first goals again. */
  async function withTurns(now: number, run: (from: { day: number; week: number }) => Promise<void>) {
    const { data: before, error } = await admin.from("goal_rotations").select("slot, starts_at");
    assert.ifError(error);
    const from = { day: dayStart(now) - 27 * DAY, week: weekStart(now) - 28 * DAY };
    const set = async (slot: string, at: number) => assert.ifError((await admin.from("goal_rotations").update({ starts_at: at }).eq("slot", slot)).error);
    try {
      for (const slot of ["move", "explore", "loop"]) await set(slot, from.day);
      await set("week", from.week);
      await run(from);
    } finally {
      for (const row of before!) await set(row.slot, row.starts_at);
    }
  }
  const MOVE = ["daily_distance", "daily_distance_twice", "daily_distance_once"];
  const EXPLORE = ["daily_places", "daily_places_passed", "daily_places_once"];
  const LOOP = ["daily_close_loop", "daily_two_loops", "daily_loop_places"];

  test("goals take turns by date: one of each kind a day, never two days running, all 27 combinations, and four weeks", async () => {
    const p = await player();
    const now = await serverNow(p);
    const { data: planned } = await admin.from("goal_rotations").select("starts_at");
    for (const row of planned!) {
      assert.equal(weekStart(row.starts_at), row.starts_at, "the turns start on a Monday");
      assert.ok(row.starts_at > now - 7 * DAY, "no window that had started when the migration ran changes its goals");
    }
    await withTurns(now, async (from) => {
      const entries: Result[] = (await rpc(p.client, "goals_history", { p_days: 60 })).entries;
      const day = (n: number) => entries.filter((e) => e.cadence === "daily" && e.windowStart === from.day + n * DAY);
      const days = Array.from({ length: 27 }, (_, n) => day(n));
      for (const [n, goals] of days.entries()) {
        assert.deepEqual(goals.map((g) => [g.xp, g.coins]), [[40, 10], [60, 18], [80, 10]], `day ${n}`);
        assert.ok(MOVE.includes(goals[0].goalId) && EXPLORE.includes(goals[1].goalId) && LOOP.includes(goals[2].goalId), `day ${n}`);
        if (n) for (const slot of [0, 1, 2]) assert.notEqual(goals[slot].goalId, days[n - 1][slot].goalId, `day ${n}`);
      }
      assert.equal(new Set(days.map((goals) => goals.map((g) => g.goalId).join())).size, 27);
      assert.deepEqual(days[0].map((g) => g.goalId), ["daily_distance", "daily_places", "daily_close_loop"]);
      for (const n of [-1, -2, -20]) assert.deepEqual(day(n).map((g) => g.goalId), ["daily_distance", "daily_places", "daily_close_loop"], `day ${n}`);
      const weeks = Array.from({ length: 6 }, (_, n) => entries.filter((e) => e.cadence === "weekly" && e.windowStart === from.week + (n - 1) * 7 * DAY));
      assert.deepEqual(weeks.map((goals) => goals.map((g) => [g.goalId, g.xp, g.coins])),
        ["weekly_explore_5_days", "weekly_explore_5_days", "weekly_distance", "weekly_places", "weekly_loops", "weekly_explore_5_days"].map((id) => [[id, 180, 40]]));
    });
  });

  test("each new goal completes exactly at its target, in every mode", async () => {
    const now = Date.now();
    const day = dayStart(now);
    const cells = gridDisk(latLngToCell(12, -34, 11), 9).sort(); // 271 places of this test's own
    const names = new Map<string, Player>();
    const at = async (name: string, metric: string) => {
      const { data, error } = await admin.rpc("economy_goal_progress", { p_user: names.get(name)!.id, p_metric: metric, p_modes: null, p_start: day, p_end: day + DAY, p_grace: GRACE });
      assert.ifError(error);
      const row = Array.isArray(data) ? data[0] : data;
      assert.equal(row.reached, row.eligible);
      return Number(row.eligible);
    };
    for (const name of ["walk", "run", "cycle", "places", "loops"]) names.set(name, await player());
    const go = (name: string, walk: Walk) => finalize(names.get(name)!, { finishedAt: now, ...walk });

    // One adventure: 2.4 km walking, 3.2 km running, 8 km cycling. An outing: 1.5, 2 and 5 km.
    for (const [mode, once, outing] of [["walk", 2400, 1500], ["run", 3200, 2000], ["cycle", 8000, 5000]] as const) {
      await go(mode, { mode, distance: once - 1 - outing + 1 });
      await go(mode, { mode, distance: outing - 1 });
      assert.equal(await at(mode, "outings"), 0, `${mode}: shorter adventures are no outings`);
      assert.ok((await at(mode, "longest_effort")) < 2400, `${mode}: two adventures don't add up to one`);
      await go(mode, { mode, distance: outing });
      assert.equal(await at(mode, "outings"), 1, mode);
      await go(mode, { mode, distance: once - 2 });
      assert.ok((await at(mode, "longest_effort")) < 2400, `${mode}: just short`);
      await go(mode, { mode, distance: once });
      assert.equal(await at(mode, "longest_effort"), 2400, mode);
      assert.equal(await at(mode, "outings"), 3, mode);
    }

    // 11 new places in one adventure, then 9 new and 14 revisited (11 again), then 9 new and 15 revisited (12).
    await go("places", { cells: cells.slice(0, 11) });
    assert.equal(await at("places", "best_places"), 11);
    await go("places", { cells: [...cells.slice(11, 20), ...cells.slice(0, 11), ...cells.slice(20, 20)] });
    assert.equal(await at("places", "best_places"), 11, "9 new and 11 revisited are 11");
    assert.equal(await at("places", "places_passed"), 31);
    await go("places", { cells: [...cells.slice(20, 29), ...cells.slice(0, 15)] });
    assert.equal(await at("places", "best_places"), 12, "9 new and 15 revisited are 12");
    assert.equal(await at("places", "places_passed"), 55);
    await go("places", { cells: cells.slice(0, 4) });
    assert.equal(await at("places", "places_passed"), 59);
    await go("places", { cells: cells.slice(0, 1) });
    assert.equal(await at("places", "places_passed"), 60);
    assert.equal(await at("places", "loops"), 0);

    // Loops and the places inside them, also ones the player already owns.
    await rpc(names.get("loops")!.client, "set_display_name", { p_name: `E${randomUUID().slice(0, 8)}` });
    const loop = (from: number, to: number, loops: number) => go("loops", { capture: { rules: "capture-rules-v1", cells: cells.slice(from, to), loops, claimedAt: now } });
    await loop(100, 107, 1);
    assert.deepEqual([await at("loops", "loops"), await at("loops", "looped_places")], [1, 7]);
    await loop(100, 107, 1);
    assert.deepEqual([await at("loops", "loops"), await at("loops", "looped_places")], [2, 14]);
    await loop(110, 111, 3);
    assert.deepEqual([await at("loops", "loops"), await at("loops", "looped_places"), await at("loops", "captures")], [5, 15, 3]);
  });

  test("yesterday's goal is paid for yesterday, once, and is unknown for today", async () => {
    const p = await player();
    const now = await serverNow(p);
    const yesterday = dayStart(now) - DAY;
    await finalize(p, { distance: 2400, finishedAt: yesterday + 3_600_000 });
    await finalize(p, { distance: 3000, finishedAt: now });
    await withTurns(now, async () => {
      const windows: Result[] = (await rpc(p.client, "goals_view")).windows.filter((w: Result) => w.cadence === "daily");
      const ids = (current: boolean) => windows.find((w) => w.current === current)!.goals.map((g: Result) => [g.id, g.status]);
      assert.deepEqual(ids(true), [["daily_distance", "complete"], ["daily_places", "in_progress"], ["daily_close_loop", "in_progress"]]);
      assert.deepEqual(ids(false), [["daily_distance_once", "complete"], ["daily_places_passed", "in_progress"], ["daily_two_loops", "in_progress"]],
        "yesterday is day 26: 26 % 3, (26 + 8) % 3 and (26 + 2) % 3");
      assert.deepEqual(await claim(p, "daily_distance_once", dayStart(now)), { status: "unknown_goal" });
      assert.deepEqual(await claim(p, "daily_distance", yesterday), { status: "unknown_goal" });
      const paid = await claim(p, "daily_distance_once", yesterday);
      assert.deepEqual([paid.status, paid.xp, paid.coins, paid.replayed, paid.totals.balance], ["ok", 40, 10, false, 10]);
      const again = await claim(p, "daily_distance_once", yesterday);
      assert.deepEqual([again.replayed, again.totals.balance], [true, 10]);
      const entry = await history(p, "daily_distance_once", yesterday);
      assert.deepEqual([entry.status, entry.title, entry.metric, entry.icon], ["claimed", "2.4 km in one go", "longest_effort", "signpost"]);
      assert.equal((await rows("goal_claims", p.id))[0].economy_version, "economy-v2");
    });
    // The turns moved, and what was collected stays in the history.
    assert.equal((await history(p, "daily_distance_once", yesterday)).status, "claimed");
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
    assert.equal(view.achievements.length, 13);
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

const CHARACTER = { base: "feminine", skin: "honey", hair: "braids", hairColour: "chestnut", eyes: "green", facialHair: "none", detail: "glasses" };
const FOUNDERS = ["00151820-4002-4a9e-a37d-0f96934ab42c", "cfde5ed7-641f-4742-9807-e86bd028dbd3"];
const saveLook = (p: Player, character: unknown, head = "gold_cap", outfit = "trail_jacket", pack = "daypack") =>
  rpc(p.client, "equip_appearance", { p_head: head, p_outfit: outfit, p_pack: pack, p_character: character });
async function founder() {
  const p = await player();
  entitled.push(p.id);
  assert.ifError((await admin.from("cosmetic_entitlements").insert({ user_id: p.id, item_id: "founders_crown", reason: "test", granted_at: Date.now() })).error);
  return p;
}

describe("character personalization (D24)", () => {
  test("existing and new players start with the shipped character, and every option is free", async () => {
    const p = await player();
    const first = await state(p);
    const { updatedAt: _updated, head: _h, outfit: _o, pack: _k, ...character } = first.appearance;
    assert.deepEqual(character, { base: "masculine", skin: "peach", hair: "crop", hairColour: "ink", eyes: "umber", facialHair: "none", detail: "none" });
    const saved = await saveLook(p, CHARACTER);
    assert.equal(saved.status, "ok");
    assert.deepEqual({ ...saved.appearance, updatedAt: undefined }, { ...CHARACTER, head: "gold_cap", outfit: "trail_jacket", pack: "daypack", updatedAt: undefined });
    assert.equal(await balance(p), 0, "no coins involved");
    assert.deepEqual(await rows("coin_ledger", p.id), []);
    assert.deepEqual((await rows("appearance", p.id))[0].hair_colour, "chestnut");
  });

  test("every option works on both bases, including facial hair, and only the fields that are sent change", async () => {
    const p = await player();
    for (const base of ["masculine", "feminine"]) {
      const result = await saveLook(p, { base, facialHair: "beard", detail: "blush", hair: "bun" });
      assert.deepEqual([result.status, result.appearance.base, result.appearance.facialHair, result.appearance.hair], ["ok", base, "beard", "bun"]);
    }
    const partial = await saveLook(p, { skin: "deep" });
    assert.deepEqual([partial.appearance.skin, partial.appearance.base, partial.appearance.facialHair], ["deep", "feminine", "beard"]);
    const unchanged = await saveLook(p, null);
    assert.deepEqual(unchanged.appearance, partial.appearance, "no character argument leaves the character as saved");
  });

  test("saving the look already worn changes nothing, including its timestamp", async () => {
    const p = await player();
    const first = await saveLook(p, CHARACTER);
    const second = await saveLook(p, CHARACTER);
    assert.equal(second.appearance.updatedAt, first.appearance.updatedAt);
    const third = await saveLook(p, { ...CHARACTER, eyes: "blue" });
    assert.ok(third.appearance.updatedAt >= first.appearance.updatedAt);
    assert.equal(third.appearance.eyes, "blue");
  });

  test("unknown values, unknown fields and wrong types are refused and change nothing", async () => {
    const p = await player();
    const before = (await state(p)).appearance;
    const bad: unknown[] = [{ skin: "lilac" }, { hair: "mohawk" }, { base: "neutral" }, { hairColour: "pink" }, { eyes: "red" },
      { facialHair: "goatee" }, { detail: "monocle" }, { head: "founders_crown" }, { skin: 3 }, { skin: null }, "porcelain", [1], 7];
    for (const character of bad) {
      const result = await saveLook(p, character);
      assert.equal(result.status, "invalid_character", JSON.stringify(character));
    }
    assert.deepEqual((await state(p)).appearance, before);
    // The worn items are checked first, and a failed save changes neither part.
    assert.equal((await saveLook(p, { skin: "tan" }, "straw_hat")).status, "not_owned");
    assert.deepEqual((await state(p)).appearance, before);
    assert.ok((await p.client.from("appearance").update({ skin: "tan" }).eq("user_id", p.id)).error, "no direct writes");
  });
});

describe("the Founder's Crown (D24)", () => {
  test("it is granted by migration to exactly two account ids, immutably", async () => {
    const { data, error } = await admin.from("cosmetic_entitlements").select("*");
    assert.ifError(error);
    const grants = data!.filter((row) => row.reason === "founder");
    assert.deepEqual(grants.map((row) => row.user_id).sort(), [...FOUNDERS].sort());
    assert.ok(grants.every((row) => row.item_id === "founders_crown"));
    // Immutability, shown on an entitled test account (the founders' own accounts do not exist in a local database).
    const holder = await founder();
    assert.match((await admin.from("cosmetic_entitlements").update({ reason: "x" }).eq("user_id", holder.id)).error?.message ?? "", /immutable/);
    assert.match((await admin.from("cosmetic_entitlements").delete().eq("user_id", holder.id)).error?.message ?? "", /immutable/);
    assert.equal((await admin.from("cosmetic_entitlements").select("*").eq("user_id", holder.id)).data!.length, 1);
  });

  test("nobody else sees it, buys it, unlocks it or wears it, and nothing grants it automatically", async () => {
    const p = await player();
    const first = await state(p);
    assert.ok(!first.catalog.some((item: Result) => item.id === "founders_crown"));
    assert.ok(!first.inventory.some((item: Result) => item.itemId === "founders_crown"));
    assert.equal(first.catalog.length, 14);
    assert.deepEqual(await buy(p, "founders_crown", 0), { status: "unknown_item" });
    assert.equal((await equip(p, "founders_crown", "trail_jacket", "daypack")).status, "not_owned");
    // Even code with full database rights cannot put it in an inventory without an entitlement.
    const forced = await admin.from("inventory").insert({ user_id: p.id, item_id: "founders_crown", source: "founder", acquired_at: Date.now() });
    assert.match(forced.error?.message ?? "", /not_entitled/);
    const disguised = await admin.from("inventory").insert({ user_id: p.id, item_id: "founders_crown", source: "achievement", acquired_at: Date.now() });
    assert.match(disguised.error?.message ?? "", /not_entitled/);
    // An achievement that granted it would fail the same way: every achievement a heavy player can reach leaves it out.
    await finalize(p, { cells: take(1000) });
    await rpc(p.client, "achievements_view");
    assert.ok(!(await state(p)).inventory.some((item: Result) => item.itemId === "founders_crown"));
    assert.ok((await p.client.from("cosmetic_entitlements").insert({ user_id: p.id, item_id: "founders_crown", reason: "me", granted_at: 1 })).error);
    assert.deepEqual(await rows("cosmetic_entitlements", p.id) as unknown[], []);
  });

  test("an entitled account has it by default and wears or removes it freely, with no gameplay effect", async () => {
    const p = await founder();
    const first = await state(p);
    const crown = first.catalog.find((item: Result) => item.id === "founders_crown");
    assert.deepEqual([crown.slot, crown.source, crown.price, crown.name], ["head", "founder", null, "Founder's Crown"]);
    assert.deepEqual(first.inventory.find((item: Result) => item.itemId === "founders_crown").source, "founder");
    assert.equal(first.catalog.length, 15);
    assert.deepEqual(await buy(p, "founders_crown", 0), { status: "not_for_sale" });

    await finalize(p, { distance: 3000, cells: take(5) });
    const goalsBefore = (await rpc(p.client, "goals_view")).windows;
    const xpBefore = (await rows("progress", p.id))[0].xp;
    for (const head of ["founders_crown", "gold_cap", "founders_crown", "gold_cap"]) {
      assert.equal((await equip(p, head, "trail_jacket", "daypack")).appearance.head, head);
    }
    assert.equal((await equip(p, "founders_crown", "star_coat", "daypack")).status, "not_owned", "other items still need owning");
    assert.deepEqual((await rpc(p.client, "goals_view")).windows, goalsBefore);
    assert.equal((await rows("progress", p.id))[0].xp, xpBefore);
    assert.equal(await balance(p), 0);
    assert.deepEqual(await rows("coin_ledger", p.id), []);
    assert.ok((await state(p)).inventory.some((item: Result) => item.itemId === "founders_crown"), "permanent after unequipping");
  });

  test("other players see an owner's current appearance and crown on their territory, only inside their own revealed map", async () => {
    const owner = await founder();
    const viewer = await player();
    const stranger = await player();
    const name = `F${randomUUID().slice(0, 8)}`;
    await rpc(owner.client, "set_display_name", { p_name: name });
    assert.equal((await equip(owner, "founders_crown", "trail_jacket", "daypack")).status, "ok");
    assert.equal((await saveLook(owner, CHARACTER, "founders_crown")).status, "ok");
    const cells = take(3);
    const now = await serverNow(owner);
    assert.equal((await finalize(owner, { finishedAt: now, capture: { rules: "capture-rules-v1", cells, loops: 1, claimedAt: now } })).capture.status, "captured");
    const view = (p: Player) => rpc(p.client, "territory_view", { p_after: "", p_limit: 2000 });

    assert.deepEqual((await view(stranger)).owners, {}, "nothing is revealed to someone who has not been there");
    await finalize(viewer, { cells });
    const seen = await view(viewer);
    assert.deepEqual(seen.cells.map((cell: unknown[]) => cell[1]), [name, name, name]);
    assert.deepEqual(seen.owners, { [name]: { ...CHARACTER, face: "smile", head: "founders_crown", outfit: "trail_jacket", pants: "khaki_pants", shoes: "trail_boots", pack: "daypack", flag: null } });
    assert.ok(!JSON.stringify(seen).includes(owner.id), "no account id");
    // The current look: a later change shows on the next load.
    await saveLook(owner, { hair: "buzz" }, "gold_cap");
    assert.deepEqual((await view(viewer)).owners[name].hair, "buzz");
    assert.equal((await view(viewer)).owners[name].head, "gold_cap");
  });

  test("TERRITORY-04 a flag colors its owner's ground for everyone who revealed it, and only the owner can choose it", async () => {
    const owner = await player();
    const viewer = await player();
    const stranger = await player();
    const name = `C${randomUUID().slice(0, 8)}`;
    await rpc(owner.client, "set_display_name", { p_name: name });
    const cells = take(2);
    const now = await serverNow(owner);
    await finalize(owner, { finishedAt: now, capture: { rules: "capture-rules-v1", cells, loops: 1, claimedAt: now } });
    await finalize(viewer, { cells });
    const seen = async (p: Player) => (await rpc(p.client, "territory_view", { p_after: "", p_limit: 2000 })).owners[name]?.flag;
    const economy = () => rpc(owner.client, "economy_state");
    // Nobody has a color until they choose one.
    assert.equal((await economy()).flag, null);
    assert.equal(await seen(viewer), null);
    const before = await economy();
    for (const flag of ["green", "turquoise", "gold", "pink", "purple", "white"]) {
      assert.deepEqual(await rpc(owner.client, "flag_save", { p_flag: flag }), { status: "ok", flag });
      assert.equal(await seen(viewer), flag);
    }
    assert.equal(await seen(stranger), undefined, "nothing about an owner whose ground isn't revealed");
    for (const flag of ["red", "Green", "", "#ffffff", null]) assert.equal((await rpc(owner.client, "flag_save", { p_flag: flag })).status, "invalid_request");
    const after = await economy();
    assert.equal(after.flag, "white", "a refused color changes nothing");
    // Free, and nothing else moves. An older app saves a look without knowing about flags.
    assert.deepEqual([after.wallet, after.inventory, after.appearance.head], [before.wallet, before.inventory, before.appearance.head]);
    assert.equal((await saveLook(owner, { hair: "buzz" })).status, "ok");
    assert.equal((await economy()).flag, "white");
    // Straight to the table, or without an account.
    await viewer.client.from("appearance").update({ flag: "pink" }).eq("user_id", owner.id);
    assert.equal((await economy()).flag, "white");
    assert.ok((await createClient(url, status.PUBLISHABLE_KEY, options).rpc("flag_save", { p_flag: "pink" })).error);
  });
});

describe("what other players see of an owner (PRIVACY-03, D24)", () => {
  test("the appearance other players see holds only the worn items and the character, and only for revealed ground", async () => {
    const owner = await player();
    const viewer = await player();
    const name = `P${randomUUID().slice(0, 8)}`;
    await rpc(owner.client, "set_display_name", { p_name: name });
    await fund(owner, 500);
    await saveLook(owner, CHARACTER);
    const cells = take(3);
    const now = await serverNow(owner);
    await finalize(owner, { finishedAt: now, capture: { rules: "capture-rules-v1", cells, loops: 1, claimedAt: now } });
    const view = () => rpc(viewer.client, "territory_view", { p_after: "", p_limit: 2000 });
    const before = await view();
    assert.deepEqual([before.cells, before.owners, before.next], [[], {}, null], "nothing before revealing the ground");
    await finalize(viewer, { cells });
    const seen = await view();
    assert.deepEqual(Object.keys(seen.owners[name]).sort(),
      ["base", "detail", "eyes", "face", "facialHair", "flag", "hair", "hairColour", "head", "outfit", "pack", "pants", "shoes", "skin"]);
    const text = JSON.stringify(seen);
    for (const secret of [owner.id, "updatedAt", "balance", "inventory", "entitlement", "ledger"]) assert.ok(!text.includes(secret), secret);
  });
});

describe("mode rewards and fairness (MODE_REWARDS, D14, D23)", () => {
  const day = (p: Player) => serverNow(p).then(dayStart);

  test("equal-effort fixtures earn the same rewards in every mode, within a tolerance of zero", async () => {
    // Representative equal efforts of one outing: 3 km walking, 4 km running and 10 km cycling (D23).
    const fixtures = [["walk", 3000, 40], ["run", 4000, 25], ["cycle", 10000, 15]] as const;
    const rewards: unknown[] = [];
    for (const [mode, distance, minutes] of fixtures) {
      const p = await player();
      const now = await serverNow(p);
      const result = await finalize(p, { mode, distance, cells: take(30), finishedAt: now });
      const claimed = await claim(p, "daily_distance", await day(p));
      // Discovery XP depends on the places found only: the same 30 places pay the same in every mode.
      rewards.push([result.xpAwarded, claimed.status, claimed.xp, claimed.coins, minutes > 0]);
    }
    assert.deepEqual(rewards[0], [300, "ok", 40, 10, true]);
    assert.deepEqual(rewards[1], rewards[0]);
    assert.deepEqual(rewards[2], rewards[0]);
  });

  test("more distance never pays more: goal coins are the same for 3 km and 400 km, in any mode", async () => {
    const goalCoins: number[] = [];
    for (const [mode, distance] of [["walk", 3000], ["walk", 60000], ["run", 80000], ["cycle", 400000]] as const) {
      const p = await player();
      const now = await serverNow(p);
      await finalize(p, { mode, distance, finishedAt: now });
      await claim(p, "daily_distance", dayStart(now));
      await claim(p, "daily_distance", dayStart(now)); // a second claim never pays
      goalCoins.push((await rows("coin_ledger", p.id)).filter((row) => row.reason === "goal_reward").reduce((sum, row) => sum + row.delta, 0));
    }
    assert.deepEqual(goalCoins, [10, 10, 10, 10]);
    // At most 10 + 18 + 10 coins a day from goals, whatever the mode or distance.
    const p = await player();
    const now = await serverNow(p);
    await finalize(p, { mode: "cycle", distance: 400000, cells: take(300), finishedAt: now });
    await rpc(p.client, "set_display_name", { p_name: `D${randomUUID().slice(0, 8)}` });
    await finalize(p, { mode: "cycle", distance: 1000, finishedAt: now + 1, capture: { rules: "capture-rules-v1", cells: take(3), loops: 1, claimedAt: now } });
    for (const goal of ["daily_distance", "daily_places", "daily_close_loop"]) await claim(p, goal, dayStart(now));
    const total = (await rows("coin_ledger", p.id)).filter((row) => row.reason === "goal_reward").reduce((sum, row) => sum + row.delta, 0);
    assert.equal(total, 38);
  });

  test("first-discovery XP cannot be repeated by changing modes", async () => {
    const p = await player();
    const cells = take(10);
    const walk = await finalize(p, { mode: "walk", cells });
    const run = await finalize(p, { mode: "run", cells });
    const ride = await finalize(p, { mode: "cycle", cells });
    assert.deepEqual([walk.xpAwarded, run.xpAwarded, ride.xpAwarded], [100, 0, 0]);
  });

  test("a recorded Walk keeps its rewards exactly once when the preference changes and the upload is retried", async () => {
    const p = await player();
    const now = await serverNow(p);
    const walk = { id: randomUUID(), mode: "walk" as const, distance: 3000, cells: take(4), finishedAt: now };
    const first = await finalize(p, walk);
    for (const value of ["runner", "cyclist", "walker"]) {
      assert.ifError((await p.client.auth.updateUser({ data: { [SPECIALIZATION_METADATA_KEY]: { value, updatedAt: now + 1 } } })).error);
      assert.deepEqual(await finalize(p, walk), first);
    }
    assert.equal(first.mode, "walk");
    assert.equal((await rows("progress", p.id))[0].xp, 40);
    assert.equal((await rows("expeditions", p.id)).length, 1);
    assert.deepEqual(goalIn(await rpc(p.client, "goals_view"), "daily", "daily_distance").progress, 3000);
  });

  test("movement outside a mode's rules is never upgraded: a walk cannot claim another mode's rules or a bonus", async () => {
    const p = await player();
    const now = Date.now();
    const base = {
      p_user: p.id, p_id: randomUUID(), p_content_hash: "a".repeat(64), p_mode: "walk", p_started_at: now - 60_000,
      p_finished_at: now, p_distance_m: 3000, p_accepted_samples: 12, p_rejected_samples: {}, p_cells: take(2),
    };
    // A walk that claims cycling's rules version is refused outright, with nothing stored or paid.
    const refused = await admin.rpc("finalize_expedition", { ...base, p_rules_version: "h3-cycle-segments-v1" });
    assert.match(refused.error?.message ?? "", /unsupported_rules_version/);
    assert.deepEqual(await rows("expeditions", p.id), []);
    assert.equal((await rows("progress", p.id)).length === 0 || (await rows("progress", p.id))[0].xp === 0, true);
    // An invented bonus in the capture payload is ignored: capture XP is the server's 10 per newly taken cell.
    await rpc(p.client, "set_display_name", { p_name: `B${randomUUID().slice(0, 8)}` });
    const claimedAt = now;
    const result = await rpc(admin, "finalize_expedition", { ...base, p_id: randomUUID(), p_rules_version: "h3-walk-segments-v1",
      p_capture: { rules: "capture-rules-v1", cells: take(3), loops: 1, claimedAt, xp: 99999, bonus: 99999, mode: "cycle" } });
    assert.equal(result.mode, "walk");
    assert.equal(result.capture.xp, 30);
    assert.ok(result.xpAwarded < 1000);
  });

  test("a capture is limited to one reward per cell in 24 hours in every mode, and a replay returns the same result", async () => {
    const p = await player();
    await rpc(p.client, "set_display_name", { p_name: `C${randomUUID().slice(0, 8)}` });
    const now = await serverNow(p);
    const cells = take(5);
    const capture = { rules: "capture-rules-v1", cells, loops: 1, claimedAt: now };
    const ride = { id: randomUUID(), mode: "cycle" as const, distance: 12000, finishedAt: now, capture };
    const first = await finalize(p, ride);
    assert.deepEqual([first.capture.status, first.capture.xp], ["captured", 50]);
    const second = await finalize(p, { mode: "cycle", distance: 12000, finishedAt: now + 1000, capture });
    assert.equal(second.capture.xp, 0, "the same ground again within 24 hours pays nothing");
    const walked = await finalize(p, { mode: "walk", distance: 3000, finishedAt: now + 2000, capture });
    assert.equal(walked.capture.xp, 0, "the cap does not depend on the mode");
    assert.deepEqual(await finalize(p, ride), first, "replaying the first ride returns the stored result");
  });
});
