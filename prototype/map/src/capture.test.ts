import assert from "node:assert/strict";
import { test } from "node:test";
import { cellArea, latLngToCell } from "h3-js";
import type { ActivityMode, Sample } from "./contracts/expedition.ts";
import { createCaptureFeed, createLoopScanner, evaluateCapture } from "./rules/capture.ts";

// Synthetic metre grid at an invented origin. Expected outcomes follow D22, not the implementation.
const LAT = 46.05, LNG = 14.5, METRE = 1 / 111_320;
const at = (x: number, y: number) => [LAT + y * METRE, LNG + (x * METRE) / Math.cos((LAT * Math.PI) / 180)] as const;
type Leg = [number, number];
/** A track through the corners, one fix every `step` metres every 4 s. A null corner is a 60 s gap. */
function track(corners: (Leg | null)[], step = 8, accuracy = 5): Sample[] {
  const samples: Sample[] = [];
  let time = 1_800_000_000_000, from: Leg | null = null, segment = 0;
  const add = ([x, y]: Leg) => {
    const [lat, lng] = at(x, y);
    samples.push([samples.length, segment, lat, lng, accuracy, (time += 4000)]);
  };
  for (const to of corners) {
    if (!to) { time += 60_000; segment++; from = null; continue; }
    if (!from) add(to);
    else {
      const [x, y] = from;
      const pieces = Math.max(1, Math.round(Math.hypot(to[0] - x, to[1] - y) / step));
      for (let i = 1; i <= pieces; i++) add([x + ((to[0] - x) * i) / pieces, y + ((to[1] - y) * i) / pieces]);
    }
    from = to;
  }
  return samples;
}
const square = (size: number, short = 0, x = 0, y = 0): Leg[] =>
  [[x, y], [x + size, y], [x + size, y + size], [x, y + size], [x, y + short]];
const capture = (corners: (Leg | null)[], mode: ActivityMode = "walk", step?: number, accuracy?: number) =>
  evaluateCapture(mode, track(corners, step, accuracy));
const cellAt = (x: number, y: number) => latLngToCell(...at(x, y), 11);
const has = (result: { cells: string[] }, x: number, y: number) => result.cells.includes(cellAt(x, y));

test("a closed loop captures its interior and route cells", () => {
  const result = capture(square(200));
  assert.equal(result.loops, 1);
  assert.ok(has(result, 100, 100), "interior");
  assert.ok(has(result, 100, 30), "near the route, inside");
  assert.ok(!has(result, 100, -40), "outside the route");
  assert.ok(!has(result, 400, 400));
});

test("ends within 25 m join; further apart is an open route", () => {
  assert.equal(capture(square(200, 21)).loops, 1);
  for (const short of [32, 60]) assert.deepEqual([capture(square(200, short)).loops, capture(square(200, short)).cells.length], [0, 0]);
});

test("joining across the tolerance needs accurate fixes; actually crossing does not", () => {
  assert.equal(capture(square(200, 20), "walk", 8, 40).loops, 0);
  assert.equal(capture(square(200, 20), "walk", 8, 25).loops, 1);
  assert.equal(capture([...square(200), [0, -40]], "walk", 8, 40).loops, 1);
});

test("separate loops anywhere in one adventure, none returning to its start", () => {
  const result = capture([[-300, -300], ...square(150), [0, -100], [500, -100], ...square(150, 0, 500, 0)]);
  assert.equal(result.loops, 2);
  assert.ok(has(result, 75, 75));
  assert.ok(has(result, 575, 75));
  assert.ok(!has(result, 300, 60), "the way between them encloses nothing");
});

test("two adjacent blocks sharing a side are both captured", () => {
  const result = capture([[100, 0], [0, 0], [0, 100], [100, 100], [100, 0], [200, 0], [200, 100], [100, 100]]);
  assert.equal(result.loops, 2);
  assert.ok(has(result, 50, 50));
  assert.ok(has(result, 150, 50));
});

test("overshoot and repeated laps change nothing", () => {
  const once = capture(square(200));
  assert.deepEqual(capture([...square(200), [0, 0], [60, 0]]).cells.filter((c) => once.cells.includes(c)), once.cells);
  const laps = capture([...square(200), ...square(200), ...square(200)]);
  assert.deepEqual([laps.loops, laps.cells], [1, once.cells]);
});

test("a lead-in captures only the loop", () => {
  const result = capture([[-300, 0], ...square(200)]);
  assert.equal(result.loops, 1);
  assert.ok(!has(result, -200, 0));
});

test("out and back, narrow slivers and tiny loops capture nothing; 2,500 m² and more does", () => {
  for (const corners of [
    [[0, 0], [400, 0], [0, 0]],
    [[0, 0], [400, 0], [400, 15], [0, 15], [0, 0]],
    square(40),
  ] as Leg[][]) assert.deepEqual(capture(corners).cells, []);
  // 60 x 60 m: no minimum route length beyond what the area itself needs.
  assert.equal(capture(square(60), "walk", 4).loops, 1);
});

test("a gap is never bridged", () => {
  const result = capture([[0, 0], [200, 0], [200, 200], null, [0, 200], [0, 0]]);
  assert.deepEqual([result.loops, result.cells.length], [0, 0]);
});

test("a figure eight captures both lobes and nothing outside them", () => {
  const result = capture([[0, 0], [150, 0], [150, 150], [-150, -150], [-150, 0], [0, 0]]);
  assert.equal(result.loops, 2);
  assert.ok(!has(result, -60, 90));
  assert.ok(!has(result, 90, -60));
  assert.ok(has(result, 110, 40));
  assert.ok(has(result, -110, -40));
});

test("an area over 4 km² is reported, and parts cut from it still count", () => {
  const big = capture(square(2100), "walk", 8);
  assert.deepEqual([big.loops, big.cells.length, big.rejected.too_large], [0, 0, 1]);
  const cut = capture([...square(2100), [2100, 0], [2100, 1050], [0, 1050]], "walk", 8);
  assert.equal(cut.loops, 2);
  assert.equal(cut.rejected.too_large, undefined);
});

test("walking, running and cycling capture the same ground the same way", () => {
  const [walk, run, cycle] = (["walk", "run", "cycle"] as const).map((mode) => capture(square(1100), mode, 8));
  assert.equal(walk.loops, 1);
  assert.deepEqual(run, walk);
  assert.deepEqual(cycle, walk);
  assert.equal(capture(square(300), "cycle", 45).loops, 1);
});

test("the hint points at the nearest place that would enclose ground, not only the start", () => {
  const scanner = createLoopScanner("walk");
  // A lead-in, then three sides of a block that would close against the lead-in's far end.
  for (const [, , latitude, longitude, accuracy, timestamp] of track([[-300, 0], [0, 0], [100, 0], [100, 100], [0, 100], [0, 60]]))
    scanner.add({ latitude, longitude, accuracy, timestamp }, true);
  const hint = scanner.closable(150)!;
  assert.ok(hint.distanceM > 25 && hint.distanceM <= 70, String(hint.distanceM));
});

/** The hint after every fix from `from` metres into the route on. */
function hints(corners: Leg[], from: number) {
  const scanner = createLoopScanner("walk");
  const samples = track(corners, 5);
  return samples.flatMap(([, , latitude, longitude, accuracy, timestamp], i) => {
    scanner.add({ latitude, longitude, accuracy, timestamp }, true);
    return i * 5 >= from ? [scanner.closable(150)] : [];
  });
}

test("a closed loop is not called open again, whichever way the player walks on", () => {
  // Field report, 25 December 2026: the Map said "27 m to close your loop!" at the moment it closed.
  const around = square(200);
  assert.ok(hints(around, 740)[0], "still open just before");
  for (const [way, on] of [["along the loop", [200, 0]], ["away from it", [0, -300]], ["through it", [140, 140]]] as [string, Leg][])
    assert.deepEqual(hints([...around, [0, 0], on], 790).filter(Boolean), [], way);
});

test("a second loop beside a closed one is still offered, and counts only its new ground", () => {
  const [hint] = hints([[200, 0], [0, 0], [0, 200], [200, 200], [200, 0], [400, 0], [400, 200], [260, 200]], 1340);
  assert.ok(hint, "the second block can be closed");
  assert.ok(Math.abs(hint.distanceM - 60) < 6, String(hint.distanceM));
  assert.ok(hint.areaM2 > 30_000 && hint.areaM2 < 44_000, `${Math.round(hint.areaM2)} m² of about 40,000`);
});

test("what a loop captured stays captured, whatever the player walks next", () => {
  // Each of these lost ground under capture-rules-v3, which only read the finished drawing.
  const small = square(60);
  assert.equal(capture(small).cells.length, 1);
  assert.deepEqual(capture([...small, [0, 0], [30, 0], [30, 60]]).cells, capture(small).cells, "cut in two halves that are too small alone");
  const large = capture(square(200)).cells;
  const lanes = Array.from({ length: 10 }, (_, i): Leg[] => i % 2 ? [[i * 20, 200], [i * 20, 0]] : [[i * 20, 0], [i * 20, 200]]).flat();
  const mown = capture([...square(200), [0, 0], ...lanes]).cells;
  assert.ok(large.every((cell) => mown.includes(cell)), "walked over until no hole is left");
});

test("the phone promises exactly what the server grants, on noisy streets, and never takes any back", () => {
  let seed = 11;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let walk = 0; walk < 60; walk++) {
    const block = 40 + random() * 120, noise = random() * 5;
    const corners: Leg[] = [[0, 0]];
    for (let turn = 0; turn < 30; turn++) {
      const [x, y] = corners.at(-1)!, by = random() < 0.5 ? -block : block;
      corners.push(random() < 0.5 ? [Math.max(0, Math.min(5 * block, x + by)), y] : [x, Math.max(0, Math.min(5 * block, y + by))]);
    }
    let east = 0, north = 0;
    const samples = track(corners, 6).map(([seq, segment, lat, lng, , at]): Sample => {
      east = east * 0.9 + (random() - 0.5) * noise;
      north = north * 0.9 + (random() - 0.5) * noise;
      return [seq, segment, lat + north * METRE, lng + (east * METRE) / Math.cos((LAT * Math.PI) / 180), 5 + random() * 15, at];
    });
    const feed = createCaptureFeed("walk");
    let shown: string[] = [];
    for (const sample of samples) {
      if (!feed.push(sample)) continue;
      const now = feed.snapshot().cells;
      if (now.length !== shown.length) assert.ok(shown.every((cell) => now.includes(cell)), `walk ${walk}: ground was taken back`);
      shown = now;
    }
    assert.deepEqual(evaluateCapture("walk", samples).cells, shown, `walk ${walk}`);
  }
});

test("reaching the adventure limit keeps every loop completed before it", () => {
  // Seven 1.9 km loops (about 3.6 km² each) walked from north to south: the last ones pass 20 km².
  const corners: (Leg | null)[] = [];
  const ys = [0, 1, 2, 3, 4, 5, 6].map((n) => 6000 - n * 2200);
  ys.forEach((y) => corners.push(null, ...square(1900, 0, 0, y)));
  const result = capture(corners, "walk", 12);
  assert.ok((result.rejected.limit_reached ?? 0) >= 1, "the limit was reached");
  assert.ok(result.loops >= 4 && result.loops < 7);
  for (let n = 0; n < result.loops; n++) assert.ok(has(result, 950, ys[n] + 950), `loop ${n + 1} kept`);
  assert.ok(!has(result, 950, ys[6] + 950), "the last loop is the one turned away");
});

test("a small loop is not inflated by hexagon edges", () => {
  const area = (cells: string[]) => cells.length * 2150; // a resolution-11 cell is about 2,150 m²
  for (const size of [70, 100, 200]) {
    const result = capture(square(size));
    assert.ok(result.cells.length >= 1);
    assert.ok(area(result.cells) <= size * size * 1.3, `${size} m loop captured ${area(result.cells)} m²`);
  }
});

test("a minimum-size loop still owns a cell, and an open tail adds none", () => {
  assert.ok(capture(square(60)).cells.length >= 1);
  const plain = capture(square(100));
  const tailed = capture([[-1500, 0], ...square(100)]);
  assert.equal(tailed.loops, 1);
  assert.deepEqual(tailed.cells, plain.cells);
});

/**
 * The shape of the walk that captured nothing in the field, as the released app recorded it: two
 * blocks, with segments split by short waits (nothing recorded for 16 s) and single dropped readings.
 */
function releasedAppWalk(): Sample[] {
  const samples: Sample[] = [];
  let time = 1_800_000_000_000, segment = 0, x = 0, y = 0;
  const add = (seconds: number, split = false) => {
    time += seconds * 1000;
    if (split) segment++;
    const [lat, lng] = at(x, y);
    samples.push([samples.length, segment, Number(lat.toFixed(7)), Number(lng.toFixed(7)), 5, time]);
  };
  add(0);
  const corners = [[250, 0], [250, 200], [0, 200], [0, 0], [0, -240], [-300, -240], [-300, 0], [0, 0]];
  let n = 0;
  for (const [toX, toY] of corners) {
    const [fromX, fromY] = [x, y];
    const steps = Math.round(Math.hypot(toX - x, toY - y) / 3.6);
    for (let i = 1; i <= steps; i++) {
      x = fromX + ((toX - fromX) * i) / steps;
      y = fromY + ((toY - fromY) * i) / steps;
      n++;
      if (n === 15) { add(3, true); continue; } // a dropped reading
      // One wait on each block, and one more.
      if (n === 180 || n === 400 || n === 520) { add(16, true); continue; }
      add(2);
    }
  }
  return samples;
}

test("adventures recorded by the released app are still recovered", () => {
  const samples = releasedAppWalk();
  assert.equal(new Set(samples.map((s) => s[1])).size, 5);
  const result = evaluateCapture("walk", samples);
  assert.equal(result.loops, 2);
  for (const [x, y] of [[125, 100], [-150, -120]]) assert.ok(result.cells.includes(cellAt(x, y)));
  const area = result.cells.reduce((sum, cell) => sum + cellArea(cell, "m2"), 0);
  assert.ok(area > 0.8 * 122_000 && area < 1.15 * 122_000, String(area));
});

/**
 * Field walk of 14 December 2026, as structure only (invented place): a loop recorded with accurate
 * fixes, broken by a gap whose first readings are poor while the receiver settles. `gapS` seconds pass
 * after `at`, `skipped` fixes of walking go unrecorded, and the first readings after the gap have the
 * given accuracies. `step` 2 is how the app marks a manual pause.
 */
function gapped(opts: { at: number; gapS: number; accuracies: number[]; skipped?: number; step?: 1 | 2; stray?: [number, number, number] }) {
  const all = track(square(160, 0), 6);
  const before = all.slice(0, opts.at);
  const after = all.slice(opts.at + (opts.skipped ?? 0));
  const last = before[before.length - 1];
  const out: Sample[] = [...before];
  const first = last[5] + opts.gapS * 1000;
  // A poor reading that claims to be somewhere else (metres from the last recorded fix).
  if (opts.stray) {
    const [dx, dy, accuracy] = opts.stray;
    out.push([0, 0, last[2] + dy * METRE, last[3] + (dx * METRE) / Math.cos((LAT * Math.PI) / 180), accuracy, first]);
  }
  // The walk goes on at its own pace: only the start of the rest moves in time.
  const start = first + (opts.stray ? 4000 : 0);
  after.forEach((sample, i) => out.push([0, 0, sample[2], sample[3], opts.accuracies[i] ?? 5, start + sample[5] - after[0][5]]));
  // Segments as the app records them: one break at the gap (a step of 2 marks a pause).
  let segment = 0;
  return out.map((sample, i): Sample => {
    if (i === before.length) segment += opts.step ?? 1;
    return [i, segment, sample[2], sample[3], sample[4], sample[5]];
  });
}

test("a 17 s dropout whose first readings are poor (32, 27, 25 m) is still joined in place", () => {
  const result = evaluateCapture("walk", gapped({ at: 40, gapS: 17, accuracies: [32, 26.6, 25] }));
  assert.equal(result.loops, 1);
  assert.deepEqual(result.rejected, {});
});

test("a pause resumed on the spot is joined even when the first reading is poor and stray", () => {
  // 3,485 s later the first reading (27 m) is 29 m from the pause spot; the next one, accurate, is on it.
  const result = evaluateCapture("walk", gapped({ at: 40, gapS: 3485, step: 2, accuracies: [], stray: [29, 0, 27.1] }));
  assert.equal(result.loops, 1);
});

test("a poor reading never proves the player was in place: the settled reading decides", () => {
  // The player walked on 48 m while the app was paused (8 fixes unrecorded). A poor reading claims
  // the old place; the settled one is 48 m away.
  const moved = gapped({ at: 40, gapS: 3485, step: 2, skipped: 8, accuracies: [], stray: [5, 0, 40] });
  const result = evaluateCapture("walk", moved);
  assert.deepEqual([result.loops, result.cells.length], [0, 0]);
  assert.ok(result.rejected.interrupted);
  // The same without any poor reading is refused as before.
  assert.equal(evaluateCapture("walk", gapped({ at: 40, gapS: 3485, step: 2, skipped: 8, accuracies: [] })).loops, 0);
});

test("readings that never settle join nothing", () => {
  const result = evaluateCapture("walk", gapped({ at: 40, gapS: 17, accuracies: Array(25).fill(40) }));
  assert.equal(result.loops, 0);
  assert.ok(result.rejected.interrupted);
});

test("accurate fixes still decide at once, and a gap of over two minutes is still never joined", () => {
  assert.equal(evaluateCapture("walk", gapped({ at: 40, gapS: 17, accuracies: [] })).loops, 1);
  const long = evaluateCapture("walk", gapped({ at: 40, gapS: 300, accuracies: [32, 20] }));
  assert.equal(long.loops, 0);
});

test("the live preview reaches the same verdict as the server while readings settle", () => {
  const samples = gapped({ at: 40, gapS: 17, accuracies: [32, 26.6, 25] });
  const feed = createCaptureFeed("walk");
  for (const sample of samples) {
    feed.push(sample);
    feed.snapshot(); // a verdict asked for while a poor reading is waiting changes nothing later
  }
  assert.deepEqual(feed.snapshot(), evaluateCapture("walk", samples));
  assert.equal(feed.snapshot().loops, 1);
});
