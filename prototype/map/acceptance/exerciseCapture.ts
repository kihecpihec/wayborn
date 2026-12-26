// CAPTURE, CLAIM, TERRITORY, PRIVACY and ACTIVITY cases against the real local backend: migrations, row-level
// security and the served Edge function. Expected outcomes come from the specification (D15, D22). Routes are
// synthetic squares on an invented metre grid, placed at a random spot per run.
import { timingWords } from "../src/adventure/timing.ts";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { latLngToCell } from "h3-js";
import type { ExpeditionResult, Sample, TerritoryPage } from "../src/contracts/expedition.ts";
import { confirmedCaptureLine, heldNow } from "../src/territory/captureSummary.ts";
import { createPreviewScanner } from "../src/territory/preview.ts";
import { syncStorage } from "../src/storage/syncStorage.ts";
import { migrateWalkStorage } from "../src/storage/walkStorage.ts";
import { cliQuery, recoverCaptures } from "../tools/recoverCaptures.ts";
import { openSqlite } from "./sqliteFixture.ts";
import { fixture } from "./exerciseSubmission.ts";

const METRE = 1 / 111_320;
const root = new URL("../../..", import.meta.url);
const DAY = Date.UTC(2026, 11, 4, 10);
type Point = [number, number];

function place() {
  const lat = 40 + Math.random() * 5;
  const lng = 10 + Math.random() * 5;
  const at = ([x, y]: Point) => [lat + y * METRE, lng + (x * METRE) / Math.cos((lat * Math.PI) / 180)] as const;
  /** One fix every 8 m and 4 s through the corners; a null corner is a gap that breaks the segment. */
  const route = (corners: (Point | null)[], startedAt = DAY): Sample[] => {
    const samples: Sample[] = [];
    let time = startedAt, from: Point | null = null, segment = 0;
    const add = (p: Point) => {
      const [a, b] = at(p);
      samples.push([samples.length, segment, Number(a.toFixed(7)), Number(b.toFixed(7)), 5, (time += 4000)]);
    };
    for (const to of corners) {
      if (!to) { time += 60_000; segment++; from = null; continue; }
      if (!from) add(to);
      else {
        const [x, y] = from;
        const pieces = Math.max(1, Math.round(Math.hypot(to[0] - x, to[1] - y) / 8));
        for (let i = 1; i <= pieces; i++) add([x + ((to[0] - x) * i) / pieces, y + ((to[1] - y) * i) / pieces]);
      }
      from = to;
    }
    return samples;
  };
  return { route, cell: (x: number, y: number) => latLngToCell(...at([x, y]), 11) };
}
const square = (x: number, y: number, size: number): Point[] =>
  [[x, y], [x + size, y], [x + size, y + size], [x, y + size], [x, y]];

type Player = Awaited<ReturnType<typeof fixture>> & { name: string };

async function players(count: number, named = true): Promise<Player[]> {
  const made: Player[] = [];
  for (let i = 0; i < count; i++) {
    const player = await fixture();
    const name = `T${randomUUID().replace(/-/g, "").slice(0, 12)}`;
    if (named) {
      const set = await player.client.rpc("set_display_name", { p_name: name });
      assert.equal(set.data?.status, "ok", JSON.stringify(set));
    }
    made.push(Object.assign(player, { name }));
  }
  return made;
}
const close = (all: Player[]) => Promise.all(all.map((p) => p.close()));

async function walk(player: Player, samples: Sample[], capture = true, id: string = randomUUID()): Promise<ExpeditionResult> {
  await player.chunk(0, samples, id);
  return player.commit(capture ? { captureRules: "capture-rules-v4" } : {}, id, samples);
}
async function owned(player: Player): Promise<Set<string>> {
  const { data, error } = await player.admin.from("territory").select("cell").eq("owner_id", player.accountId);
  assert.ifError(error);
  return new Set(data!.map((row) => row.cell as string));
}
async function view(player: Player): Promise<TerritoryPage> {
  const { data, error } = await player.client.rpc("territory_view", {});
  assert.ifError(error);
  return data as TerritoryPage;
}
async function ledger(player: Player, reason: string) {
  const { data, error } = await player.client.from("xp_events").select("reward_key, amount").eq("reason", reason);
  assert.ifError(error);
  return data!;
}

export async function exerciseLoopCapture() {
  const [a] = await players(1);
  const world = place();
  try {
    const result = await walk(a, world.route(square(0, 0, 200)));
    assert.equal(result.capture?.status, "captured");
    assert.equal(result.capture?.loops, 1);
    const mine = await owned(a);
    assert.ok(mine.has(world.cell(100, 100)), "interior");
    assert.ok(mine.has(world.cell(100, 30)), "near the route");
    assert.equal(mine.size, result.capture!.cells);
    assert.equal(result.capture!.takenCells, mine.size);
    assert.equal(result.capture!.xp, 10 * mine.size);
    // Capture earns no discovery XP: the interior stays undiscovered until walked.
    const discovery = await ledger(a, "first_discovery");
    assert.ok(!discovery.some((row) => row.reward_key === world.cell(100, 100)));
    assert.equal(result.xpAwarded, 10 * result.newCellCount + result.capture!.xp);
    assert.equal(result.totals.discoveredCells, discovery.length);
  } finally { await close([a]); }
}

export async function exerciseOpenAndLargeRoutes() {
  const [a] = await players(1);
  const world = place();
  try {
    const open = await walk(a, world.route([[0, 0], [400, 0], [400, 300]]));
    assert.deepEqual([open.capture?.status, open.capture?.xp], ["none", 0]);
    const large = await walk(a, world.route(square(1000, 1000, 2100), DAY + 3_600_000));
    assert.deepEqual([large.capture?.status, large.capture?.rejected.too_large], ["none", 1]);
    assert.equal((await owned(a)).size, 0, "no path band is captured either");
    assert.ok(large.newCellCount > 0 && large.xpAwarded === 10 * large.newCellCount, "discovery XP still counts");
  } finally { await close([a]); }
}

export async function exerciseCrossedAndInterrupted() {
  const [a] = await players(1);
  const world = place();
  try {
    const gap = await walk(a, world.route([[0, 0], [200, 0], [200, 200], null, [0, 200], [0, 0]]));
    assert.equal(gap.capture?.status, "none");
    assert.equal((await owned(a)).size, 0);
    const eight = await walk(a, world.route([[1000, 0], [1150, 0], [1150, 150], [850, -150], [850, 0], [1000, 0]], DAY + 3_600_000));
    assert.equal(eight.capture?.status, "captured");
    const mine = await owned(a);
    assert.ok(!mine.has(world.cell(940, 90)), "outside both lobes");
    assert.ok(!mine.has(world.cell(1090, -60)), "outside both lobes");
  } finally { await close([a]); }
}

export async function exerciseRecapture() {
  const [a] = await players(1);
  const world = place();
  try {
    await walk(a, world.route(square(0, 0, 200)));
    const before = { cells: await owned(a), rows: (await ledger(a, "capture_area")).length };
    const again = await walk(a, world.route(square(0, 0, 200), DAY + 3_600_000));
    assert.deepEqual([again.capture?.takenCells, again.capture?.xp], [0, 0]);
    assert.equal((await ledger(a, "capture_area")).length, before.rows);
    assert.deepEqual(await owned(a), before.cells);
    const bigger = await walk(a, world.route([[0, 0], [400, 0], [400, 200], [0, 200], [0, 0]], DAY + 7_200_000));
    const gained = (await owned(a)).size - before.cells.size;
    assert.ok(gained > 0);
    assert.deepEqual([bigger.capture?.takenCells, bigger.capture?.xp], [gained, 10 * gained]);
  } finally { await close([a]); }
}

export async function exerciseOldClientsAndUnnamed() {
  const [named] = await players(1);
  const [unnamed] = await players(1, false);
  const world = place();
  try {
    // A client without capture (installed M3 app) keeps discovery only.
    const old = await walk(named, world.route(square(0, 0, 200)), false);
    assert.equal(old.capture, undefined);
    assert.equal((await owned(named)).size, 0);
    const nameless = await walk(unnamed, world.route(square(0, 0, 200)));
    assert.deepEqual([nameless.capture?.status, nameless.capture?.xp], ["no_display_name", 0]);
    assert.equal((await owned(unnamed)).size, 0);
    assert.ok(nameless.newCellCount > 0, "discovery is unaffected");
  } finally { await close([named, unnamed]); }
}

export async function exerciseDisplayNames() {
  const [a, b] = await players(2, false);
  const set = async (player: Player, name: string) => (await player.client.rpc("set_display_name", { p_name: name })).data?.status;
  try {
    const name = `N${randomUUID().replace(/-/g, "").slice(0, 10)}`;
    assert.equal(await set(a, "ab"), "invalid");
    assert.equal(await set(a, "has space"), "invalid");
    assert.equal(await set(a, "Wayborn_1"), "not_allowed");
    assert.equal(await set(a, name), "ok");
    assert.equal(await set(b, name.toUpperCase()), "taken");
    assert.equal(await set(a, name.toUpperCase()), "ok", "only the capitals change");
    assert.equal(await set(a, `${name}x`), "too_soon");
    const direct = await a.client.from("profiles").update({ display_name: "Forged" }).eq("id", a.accountId).select();
    assert.ok(direct.error, "the column is writable only through the validated path");
  } finally { await close([a, b]); }
}

export async function exercisePartialTakeover() {
  const [a, b] = await players(2);
  const world = place();
  try {
    await walk(a, world.route(square(0, 0, 300)));
    const before = await owned(a);
    const taken = await walk(b, world.route(square(200, 0, 300), DAY + 3_600_000));
    const [kept, theirs] = [await owned(a), await owned(b)];
    const overlap = [...before].filter((cell) => theirs.has(cell));
    assert.ok(overlap.length > 0 && overlap.length < before.size);
    assert.deepEqual([...kept].sort(), [...before].filter((cell) => !theirs.has(cell)).sort(), "only the overlap changes");
    assert.deepEqual(taken.capture?.fromRivals, [{ name: a.name, cells: overlap.length }]);
    // The loser keeps XP and revealed ground.
    assert.equal((await ledger(a, "capture_area")).length, before.size);
    const reveals = await a.client.from("capture_reveals").select("cell");
    assert.equal(reveals.data?.length, before.size);
  } finally { await close([a, b]); }
}

export async function exerciseConcurrentClaims() {
  const [a, b] = await players(2);
  const world = place();
  try {
    const mine = world.route(square(0, 0, 300), DAY);
    const theirs = world.route(square(150, 0, 300), DAY + 3_600_000);
    const [first, second] = await Promise.all([walk(a, mine), walk(b, theirs)]);
    assert.equal(first.capture?.status, "captured");
    assert.equal(second.capture?.status, "captured");
    const [held, rival] = [await owned(a), await owned(b)];
    assert.equal([...held].filter((cell) => rival.has(cell)).length, 0, "one owner per cell");
    // The later activity wins the overlap whichever commit ran first.
    assert.equal(rival.size, second.capture!.cells);
  } finally { await close([a, b]); }
}

export async function exerciseLateUpload() {
  const [a, b] = await players(2);
  const world = place();
  try {
    await walk(a, world.route(square(0, 0, 300), DAY + 86_400_000));
    const before = await owned(a);
    const late = await walk(b, world.route(square(0, 0, 300), DAY));
    assert.equal(late.capture?.takenCells, 0);
    assert.deepEqual(await owned(a), before);
    // Claiming to have finished just now does not make old fixes newer.
    const samples = world.route(square(0, 0, 300), DAY);
    const id = randomUUID();
    await b.chunk(0, samples, id);
    const forged = await b.commit({ captureRules: "capture-rules-v1", finishedAt: DAY + 2 * 86_400_000 }, id, samples);
    assert.equal(forged.capture?.takenCells, 0);
    assert.deepEqual(await owned(a), before);
    assert.equal((await b.client.from("capture_reveals").select("cell")).data?.length, before.size, "still revealed to B");
  } finally { await close([a, b]); }
}

export async function exerciseCaptureRollback() {
  const [a] = await players(1);
  try {
    const id = randomUUID();
    // A capture the database refuses, after discovery rows were already written in the same transaction.
    const failed = await a.admin.rpc("finalize_expedition", {
      p_user: a.accountId, p_id: id, p_content_hash: "a".repeat(64), p_mode: "walk",
      p_rules_version: "h3-walk-segments-v1", p_started_at: DAY, p_finished_at: DAY + 60_000, p_distance_m: 10,
      p_accepted_samples: 2, p_rejected_samples: {}, p_cells: [place().cell(0, 0)],
      p_capture: { rules: "capture-rules-v1", loops: 1, cells: ["not-a-cell"] },
    });
    assert.match(failed.error?.message ?? "", /invalid_payload/);
    for (const table of ["expeditions", "discoveries", "xp_events", "captures", "capture_reveals"]) {
      const { data } = await a.client.from(table).select("*");
      assert.deepEqual(data, [], table);
    }
    assert.equal((await owned(a)).size, 0);
  } finally { await close([a]); }
}

export async function exerciseRevealedTerritory() {
  const [owner, viewer, stranger] = await players(3);
  const world = place();
  try {
    await walk(owner, world.route(square(0, 0, 300)));
    // The viewer walks straight across the middle, without capturing. A walk just outside a side could miss
    // every captured cell, depending on where the random place falls on the H3 grid.
    await walk(viewer, world.route([[0, 150], [300, 150]], DAY + 3_600_000), false);
    const all = await owned(owner);
    const seen = await view(viewer);
    const discovered = new Set((await viewer.client.from("discoveries").select("cell")).data!.map((r) => r.cell as string));
    assert.ok(seen.cells.length > 0 && seen.cells.length < all.size);
    assert.deepEqual(seen.cells.map(([cell]) => cell).sort(), [...all].filter((cell) => discovered.has(cell)).sort());
    assert.ok(seen.cells.every(([, name, mine, since]) => name === owner.name && !mine && since === null));
    const text = JSON.stringify(seen);
    for (const secret of [owner.accountId, owner.credentials.email]) assert.ok(!text.includes(secret));
    assert.deepEqual((await view(stranger)).cells, []);
    // No other route to the owner's data.
    assert.ok((await viewer.client.from("territory").select("*")).error);
    for (const table of ["captures", "capture_reveals", "expeditions", "expedition_chunks", "discoveries"]) {
      const { data } = await viewer.client.from(table).select("*").eq("user_id", owner.accountId);
      assert.deepEqual(data, [], table);
    }
    const profile = await viewer.client.from("profiles").select("*").eq("id", owner.accountId);
    assert.deepEqual(profile.data, []);
  } finally { await close([owner, viewer, stranger]); }
}

export async function exerciseForbiddenWrites() {
  const [a] = await players(1);
  try {
    const cell = place().cell(0, 0);
    for (const [table, row] of [
      ["territory", { cell, owner_id: a.accountId, captured_at: DAY, expedition_id: randomUUID() }],
      ["capture_reveals", { user_id: a.accountId, cell }],
      ["xp_events", { user_id: a.accountId, expedition_id: randomUUID(), reason: "capture_area", reward_key: cell, amount: 5, xp_rules_version: "capture-xp-v1", cursor: 1 }],
    ] as const) {
      const { error } = await a.client.from(table).insert(row);
      assert.ok(error, table);
    }
    const call = await a.client.rpc("finalize_expedition", { p_user: a.accountId, p_id: randomUUID() });
    assert.ok(call.error);
  } finally { await close([a]); }
}

async function cache(player: Player) {
  const { sqlite, db } = openSqlite(":memory:");
  await migrateWalkStorage(db);
  const store = syncStorage(db, player.accountId);
  await store.applyChanges(await player.transport.progressChanges(0, 1000));
  return { sqlite, store };
}

export async function exerciseHistoricalCard() {
  const [a, b] = await players(2);
  const world = place();
  try {
    const result = await walk(a, world.route(square(0, 0, 300)));
    const device = await cache(a);
    const cells = (await device.store.captures())[result.id];
    assert.deepEqual([...cells].sort(), [...(await owned(a))].sort(), "the card draws the confirmed cell union");
    assert.equal((await device.store.revealedCells()).length, cells.length);
    assert.ok((await device.store.confirmedCells()).length < cells.length, "capture is not counted as discovery");
    assert.match(confirmedCaptureLine(result.capture!).headline, /^\d+ cells captured$/);
    // ACTIVITY-01: active time and pauses are told apart between the start and the end.
    assert.deepEqual(timingWords({ startedAt: 0, endedAt: 750_000, activeSeconds: 600, pauseAt: 0.5 }), { value: "10 min", note: "2 min paused" });

    await walk(b, world.route(square(0, 0, 300), DAY + 3_600_000));
    const later = await cache(a);
    assert.deepEqual((await later.store.captures())[result.id], cells, "history keeps the original capture");
    assert.equal(heldNow(cells, (await view(a)).cells), "You hold none of it now");
    device.sqlite.close();
    later.sqlite.close();
  } finally { await close([a, b]); }
}

export async function exercisePrivateCapture() {
  const [a, b] = await players(2);
  const world = place();
  try {
    await walk(a, world.route(square(0, 0, 300)));
    const { data } = await b.client.from("captures").select("*").eq("user_id", a.accountId);
    assert.deepEqual(data, []);
    // Zone images are drawn on the owner's device from these rows; no image file or URL exists to share.
    const changes = await b.transport.progressChanges(0, 1000);
    assert.deepEqual(changes.changes, []);
  } finally { await close([a, b]); }
}

export async function exerciseStaleTerritory() {
  const { sqlite, db } = openSqlite(":memory:");
  try {
    await migrateWalkStorage(db);
    const store = syncStorage(db, "account-a");
    const cell = place().cell(0, 0);
    assert.equal(await store.saveTerritory({ asOf: 2000, cells: [[cell, "Newer", false, null]] }), true);
    assert.equal(await store.saveTerritory({ asOf: 1000, cells: [[cell, "You", true, 900]] }), false);
    assert.deepEqual((await store.territory()).cells, [[cell, "Newer", false, null]]);
  } finally { sqlite.close(); }
}

export async function exerciseManyLoops() {
  const [a] = await players(1);
  const world = place();
  try {
    // Starts away from every loop, then two blocks sharing a side and a third loop elsewhere. None
    // returns to the adventure's start.
    const result = await walk(a, world.route([[-300, -300], [100, 0], [0, 0], [0, 100], [100, 100], [100, 0], [200, 0], [200, 100],
      [100, 100], [100, 300], [600, 300], [750, 300], [750, 450], [600, 450], [600, 300]]));
    assert.equal(result.capture?.loops, 3);
    const mine = await owned(a);
    for (const [x, y] of [[50, 50], [150, 50], [675, 375]]) assert.ok(mine.has(world.cell(x, y)), `${x},${y}`);
    assert.ok(!mine.has(world.cell(400, 150)), "ground only passed by is not captured");
    // Overlapping and adjacent loops pay once per cell.
    const rows = await ledger(a, "capture_area");
    assert.equal(rows.length, mine.size);
    assert.equal(result.capture?.xp, 10 * mine.size);
    assert.equal(new Set(rows.map((row) => (row.reward_key as string).split(":")[0])).size, mine.size);
  } finally { await close([a]); }
}

export async function exerciseRewardCooldown() {
  const [a, b] = await players(2);
  const world = place();
  const loop = (offset: number) => world.route(square(0, 0, 200), DAY + offset);
  try {
    const first = await walk(a, loop(0));
    const cells = first.capture!.cells;
    assert.equal(first.capture!.xp, 10 * cells);
    assert.equal((await walk(b, loop(3_600_000))).capture!.xp, 10 * cells);
    // Within 24 hours: ownership still moves, the reward does not repeat.
    const back = await walk(a, loop(7_200_000));
    assert.deepEqual([back.capture!.takenCells, back.capture!.xp], [cells, 0]);
    assert.equal((await owned(a)).size, cells);
    // 24 hours after the last reward it pays again (the stored time is moved back instead of waiting).
    const { data, error } = await a.admin.from("capture_rewards").select("cell, rewarded_at").eq("user_id", a.accountId);
    assert.ifError(error);
    const aged = await a.admin.from("capture_rewards").upsert(
      data!.map((row) => ({ user_id: a.accountId, cell: row.cell, rewarded_at: Number(row.rewarded_at) - 86_400_000 })));
    assert.ifError(aged.error);
    await walk(b, loop(10_800_000));
    const later = await walk(a, loop(14_400_000));
    // D27: the second payment for a cell within one season is 5 XP (the first is 10); the 24 hour rule itself is unchanged.
    assert.equal(later.capture!.xp, 5 * cells);
    assert.equal((await ledger(a, "capture_area")).length, 2 * cells);
  } finally { await close([a, b]); }
}

export async function exerciseRetriedCapture() {
  const [a] = await players(1);
  const world = place();
  try {
    const samples = world.route(square(0, 0, 200));
    const id = randomUUID();
    await a.chunk(0, samples, id);
    const commit = () => a.commit({ captureRules: "capture-rules-v1" }, id, samples);
    const [one, two] = await Promise.all([commit(), commit()]);
    const three = await commit(); // the response was lost; the phone sends it again
    assert.deepEqual(two, one);
    assert.deepEqual(three, one);
    assert.equal((await ledger(a, "capture_area")).length, one.capture!.cells);
    assert.equal(three.totals.xp, one.xpAwarded);
  } finally { await close([a]); }
}

export async function exerciseTiedClaims() {
  // The same activity time: whichever commits first, the same adventure wins.
  for (const highFirst of [true, false]) {
    const [a, b] = await players(2);
    try {
      const low = `00000000-0000-4000-8000-${randomUUID().slice(-12)}`;
      const high = `ffffffff-ffff-4fff-bfff-${randomUUID().slice(-12)}`;
      const world = place();
      const samples = world.route(square(0, 0, 200));
      const lower = () => walk(a, samples, true, low);
      const higher = () => walk(b, samples, true, high);
      await (highFirst ? higher() : lower());
      await (highFirst ? lower() : higher());
      assert.ok((await owned(b)).has(world.cell(100, 100)));
      assert.equal((await owned(a)).size, 0);
    } finally { await close([a, b]); }
  }
}

export async function exerciseLargestCapture() {
  const [a] = await players(1);
  const world = place();
  try {
    // Just under 4 km².
    const started = performance.now();
    const result = await walk(a, world.route(square(0, 0, 1960)));
    const elapsed = performance.now() - started;
    assert.equal(result.capture?.status, "captured");
    assert.ok(result.capture!.cells > 1500, String(result.capture!.cells));
    assert.equal(result.capture!.takenCells, result.capture!.cells);
    assert.ok(elapsed < 20_000, `${Math.round(elapsed)} ms`);
    console.log(`4 km² capture: ${result.capture!.cells} cells, upload and commit ${Math.round(elapsed)} ms`);
  } finally { await close([a]); }
}

/** A loop with the last corner approached in a new segment, `jump` metres on and `waitS` later. */
function splitLoop(world: ReturnType<typeof place>, x: number, jump: number, waitS: number): Sample[] {
  const samples = world.route(square(x, 0, 200));
  return samples.map(([sequence, , lat, lng, accuracy, at], i): Sample =>
    i <= 75 ? [sequence, 0, lat, lng, accuracy, at]
      : [sequence, 1, Number((lat - jump * METRE).toFixed(7)), lng, accuracy, at + waitS * 1000]);
}

export async function exerciseResumedTrack() {
  const [a] = await players(1);
  const world = place();
  try {
    const waited = await walk(a, splitLoop(world, 0, 0, 16));
    assert.deepEqual([waited.capture?.status, waited.capture?.loops], ["captured", 1]);
    assert.ok((await owned(a)).has(world.cell(100, 100)));
    const moved = await walk(a, splitLoop(world, 1000, 70, 16).map(([s, g, lat, lng, acc, at]): Sample =>
      [s, g, lat, lng, acc, at + 3_600_000]));
    assert.deepEqual([moved.capture?.status, moved.capture?.xp], ["none", 0]);
    assert.ok(moved.capture?.rejected.interrupted);
    assert.ok(!(await owned(a)).has(world.cell(1100, 100)));
  } finally { await close([a]); }
}

/** Commits samples with the empty capture the first evaluator produced for a split loop. */
async function commitAsMissed(player: Player, samples: Sample[]): Promise<ExpeditionResult> {
  const id = randomUUID();
  await player.chunk(0, samples, id);
  const claimedAt = samples[samples.length - 1][5];
  const { data: chunks, error: read } = await player.admin.from("expedition_chunks")
    .select("sha256, cells").eq("user_id", player.accountId).eq("expedition_id", id);
  assert.ifError(read);
  const { data, error } = await player.admin.rpc("finalize_expedition", {
    p_user: player.accountId, p_id: id, p_content_hash: chunks![0].sha256, p_mode: "walk",
    p_rules_version: "h3-walk-segments-v1", p_started_at: samples[0][5], p_finished_at: claimedAt,
    p_distance_m: 800, p_accepted_samples: samples.length, p_rejected_samples: {}, p_cells: chunks![0].cells,
    p_received_at: claimedAt + 1000,
    p_capture: { rules: "capture-rules-v1", claimedAt, cells: [], loops: 0, rejected: {} },
  });
  assert.ifError(error);
  return data as ExpeditionResult;
}

export async function exerciseCaptureRecovery() {
  const [a, b] = await players(2);
  const [unnamed] = await players(1, false);
  const world = place();
  // The CLI's explicit --workdir overrides SUPABASE_WORKDIR. Keep recovery on the fixture stack.
  const workdir = process.env.SUPABASE_WORKDIR || fileURLToPath(root);
  const run = (player: Player, apply: boolean) =>
    recoverCaptures(cliQuery("--local", workdir), apply, player.accountId);
  const xp = async (player: Player) =>
    (await player.client.from("progress").select("xp, cursor").single()).data as { xp: number; cursor: number };
  try {
    const missed = await commitAsMissed(a, splitLoop(world, 0, 0, 16));
    assert.equal(missed.capture?.status, "none");
    // A rival walks over the right half afterwards: newer ownership must survive the recovery.
    await walk(b, world.route([[100, 0], [300, 0], [300, 200], [100, 200], [100, 0]], DAY + 3_600_000));
    const rivals = await owned(b);
    await commitAsMissed(unnamed, splitLoop(world, 1000, 0, 16));
    const before = await xp(a);

    const [plan] = run(a, false);
    assert.equal(plan.status, "recovered");
    assert.ok(plan.takenCells! > 0 && plan.takenCells! < plan.addedCells!, "the rival keeps the overlap");
    assert.deepEqual([await xp(a), (await owned(a)).size], [before, 0], "a dry run writes nothing");

    const [done] = run(a, true);
    assert.equal(done.status, "recovered");
    assert.deepEqual(await owned(b), rivals, "newer legitimate ownership is untouched");
    const mine = await owned(a);
    assert.equal(mine.size, plan.takenCells);
    assert.ok(mine.has(world.cell(40, 100)));
    const rows = await ledger(a, "capture_area");
    assert.equal(rows.length, plan.takenCells);
    assert.equal((await xp(a)).xp, before.xp + 10 * plan.takenCells!);
    const revealed = await a.client.from("capture_reveals").select("cell");
    assert.equal(revealed.data!.length, plan.addedCells, "the whole interior is revealed, also what was lost since");

    // The installed app learns of it through the ordinary progress pull.
    const page = (await a.client.rpc("progress_changes", { after_cursor: before.cursor })).data;
    const types = page.changes.map((change: { type: string }) => change.type);
    assert.ok(types.includes("capture") && types.includes("expedition"));
    const result = page.changes.find((c: { type: string }) => c.type === "expedition").result as ExpeditionResult;
    assert.deepEqual([result.capture?.status, result.capture?.takenCells, result.capture?.xp],
      ["captured", plan.takenCells, 10 * plan.takenCells!]);
    assert.equal(result.xpAwarded, missed.xpAwarded + 10 * plan.takenCells!);
    assert.equal(run(a, true)[0].status, "already_applied");
    assert.equal((await xp(a)).xp, before.xp + 10 * plan.takenCells!);

    // Eligibility is fixed at the start: no username then, nothing to recover, even if chosen since.
    await unnamed.client.rpc("set_display_name", { p_name: `T${randomUUID().replace(/-/g, "").slice(0, 12)}` });
    assert.deepEqual(run(unnamed, true), []);
    assert.equal((await owned(unnamed)).size, 0);
    const denied = await a.client.rpc("recover_capture",
      { p_user: a.accountId, p_id: missed.id, p_revision: "x", p_capture: {}, p_dry_run: false });
    assert.ok(denied.error, "a player cannot call it");
  } finally { await close([a, b, unnamed]); }
}

/** CAPTURE-22: what the phone said was captured is what the server grants, whatever the player walks after closing the loop. */
export async function exerciseKeptCapture() {
  const [a] = await players(1);
  const world = place();
  const phone = createPreviewScanner();
  try {
    // A loop of 60 m, then once through the middle: two halves that would each be too small alone.
    const loop = world.route(square(0, 0, 60));
    const samples = world.route([...square(0, 0, 60), [30, 0], [30, 60]]);
    let shown = 0;
    let promised: ReadonlySet<string> = new Set();
    for (const [index, [, segment, latitude, longitude, accuracy, timestamp]] of samples.entries()) {
      promised = phone.add({ sequence: index, segment, latitude, longitude, accuracy, timestamp }, "walk").cells;
      assert.ok(promised.size >= shown, "no captured ground disappears while walking");
      shown = promised.size;
      if (index === loop.length - 1) assert.ok(shown > 0, "captured the moment the loop closes");
    }
    const result = await walk(a, samples);
    assert.equal(result.capture?.status, "captured");
    assert.deepEqual([...await owned(a)].sort(), [...promised].sort(), "exactly the ground the phone showed");
  } finally { await close([a]); }
}

/** CAPTURE-19: the capture rules id moved on; walks queued before the change must still commit. */
export async function exerciseRulesBump() {
  const [a] = await players(1);
  const world = place();
  try {
    const samples = world.route(square(0, 0, 200));
    // Walks started before a bump and queued offline carry the id they were started with.
    for (const captureRules of ["capture-rules-v1", "capture-rules-v2", "capture-rules-v3"] as const) {
      const queued = randomUUID();
      await a.chunk(0, samples, queued);
      const legacy = await a.commit({ captureRules }, queued, samples);
      assert.equal(legacy.capture?.status, "captured");
      assert.equal(legacy.capture?.rules, "capture-rules-v4", "the server names the rules it evaluated with");
      assert.ok(legacy.capture!.cells > 0);
      // The retry after a lost response sends the same id again and gets the same stored answer.
      assert.deepEqual(await a.commit({ captureRules }, queued, samples), legacy);
    }
    // The history records the rules the server evaluated with, not the id the phone started with.
    const { data } = await a.client.from("captures").select("rules_version");
    assert.deepEqual(data, Array(3).fill({ rules_version: "capture-rules-v4" }));
    // An id nobody defined is still refused, with nothing written.
    const refused = await a.admin.rpc("finalize_expedition", {
      p_user: a.accountId, p_id: randomUUID(), p_content_hash: "b".repeat(64), p_mode: "walk",
      p_rules_version: "h3-walk-segments-v1", p_started_at: DAY, p_finished_at: DAY + 60_000, p_distance_m: 10,
      p_accepted_samples: 2, p_rejected_samples: {}, p_cells: [world.cell(0, 0)],
      p_capture: { rules: "capture-rules-v5", loops: 1, cells: [world.cell(0, 0)] },
    });
    assert.match(refused.error?.message ?? "", /unsupported_rules_version/);
    assert.equal((await a.client.from("captures").select("rules_version")).data?.length, 3);
  } finally { await close([a]); }
}
