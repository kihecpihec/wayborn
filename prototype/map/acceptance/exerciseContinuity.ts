// GPS-18..20 and CAPTURE-16, GPS continuity end to end: synthetic readings (invented places, one per second) go through the app's
// real session, are recorded as the phone records them, and are then judged as the server judges them.
import assert from "node:assert/strict";
import { cellsToMultiPolygon, latLngToCell } from "h3-js";
import type { ActivityMode, Sample } from "../src/contracts/expedition.ts";
import { canonicalFix, type RecordedFix } from "../src/discovery.ts";
import { createWalkDispatcher, idleWalk } from "../src/adventure/foregroundWalk.ts";
import { summarizeSamples } from "../src/adventure/adventureSummary.ts";
import { evaluateCapture } from "../src/rules/capture.ts";
import { evaluateChunk } from "../src/rules/evaluator.ts";
import { createPreviewScanner } from "../src/territory/preview.ts";
import { segmentsFromSamples } from "../src/adventure/trail.ts";

const LAT = 46.05, LNG = 14.5, METRE = 1 / 111_320;
const LNG_METRE = METRE / Math.cos((LAT * Math.PI) / 180);
const cellAt = (x: number, y: number) => latLngToCell(LAT + y * METRE, LNG + x * LNG_METRE, 11);

type Reading = { x?: number; y?: number; accuracy?: number };

/** A recording adventure fed by a simulated receiver. Positions are metres from the invented origin. */
function adventure(mode: ActivityMode = "walk") {
  const samples: RecordedFix[] = [];
  const preview = createPreviewScanner();
  let state = idleWalk;
  let loops = 0, time = 1_800_000_000_000, x = 0, y = 0, noise = 0;
  const dispatch = createWalkDispatcher((next) => { state = next; }, (previous, next) => {
    if (next.lastSample && next.lastSample !== previous.lastSample) {
      samples.push(next.lastSample);
      loops = cellsToMultiPolygon([...preview.add(next.lastSample, mode).cells]).length;
    }
  });
  dispatch({ type: "start", mode });
  /** One second passes; the receiver reports the position unless told otherwise. */
  const second = (reading: Reading | null = {}) => {
    time += 1000;
    if (reading) {
      // A little deterministic wander, always inside the 3 m jitter filter.
      noise = (noise + 1) % 7;
      dispatch({ type: "fix", fix: {
        latitude: LAT + (reading.y ?? y + (noise % 3) * 0.4) * METRE,
        longitude: LNG + (reading.x ?? x + (noise % 2) * 0.4) * LNG_METRE,
        accuracy: reading.accuracy ?? 5,
        timestamp: time,
      } });
    }
    dispatch({ type: "tick", seconds: 1 });
  };
  const api = {
    walkTo(toX: number, toY: number, speed = 1.5) {
      const steps = Math.max(1, Math.round(Math.hypot(toX - x, toY - y) / speed));
      const [fromX, fromY] = [x, y];
      for (let i = 1; i <= steps; i++) {
        x = fromX + ((toX - fromX) * i) / steps;
        y = fromY + ((toY - fromY) * i) / steps;
        second();
      }
      return api;
    },
    wait(seconds: number) { for (let i = 0; i < seconds; i++) second(); return api; },
    /** No readings at all, wherever the player goes meanwhile. */
    outage(seconds: number, toX = x, toY = y) {
      for (let i = 0; i < seconds; i++) second(null);
      [x, y] = [toX, toY];
      return api;
    },
    /** One bad reading, far off or with poor accuracy. */
    spike(metres: number) { second({ x: x + metres, y }); return api; },
    weak(seconds: number) { for (let i = 0; i < seconds; i++) second({ accuracy: 120 }); return api; },
    /**
     * Readings with the given accuracies, one per second, as a receiver reports them while it settles after
     * a gap. `off` shifts every reading by that many metres, as a poor fix is wrong by about its accuracy.
     */
    warm(accuracies: number[], off: [number, number] = [0, 0]) {
      for (const accuracy of accuracies) second({ x: x + off[0], y: y + off[1], accuracy });
      return api;
    },
    pause(seconds: number, toX = x, toY = y) {
      dispatch({ type: "pause" });
      [x, y] = [toX, toY];
      time += seconds * 1000;
      dispatch({ type: "start" });
      return api;
    },
    result() {
      const wire = samples.map(canonicalFix);
      const server = evaluateChunk(`h3-${mode}-segments-v1`, null, wire);
      assert.ok("state" in server);
      const capture = evaluateCapture(mode, wire);
      assert.equal(loops, capture.loops, "the phone previewed what the server decides");
      return {
        state, samples, capture,
        cells: server.cells,
        distanceM: server.state.distanceM,
        segments: new Set(wire.map((sample: Sample) => sample[1])).size,
      };
    },
  };
  api.wait(2);
  return api;
}

const SIDE = 150;
/** A 150 m block, doing `at` halfway along the second side. */
const block = (at: (walk: ReturnType<typeof adventure>) => unknown = () => {}, mode: ActivityMode = "walk") => {
  const walk = adventure(mode).walkTo(SIDE, 0).walkTo(SIDE, SIDE / 2);
  at(walk);
  return walk.walkTo(SIDE, SIDE).walkTo(0, SIDE).walkTo(0, 0).result();
};
/** Standing still for minutes breaks nothing, walks nowhere and discovers nothing, in every mode. */
export function exerciseLongStops() {
  const clean = block();
  assert.deepEqual([clean.segments, clean.capture.loops], [1, 1]);
  assert.ok(Math.abs(clean.distanceM - 4 * SIDE) < 30, String(clean.distanceM));
  // A traffic light, five minutes and half an hour.
  for (const seconds of [90, 300, 1800]) {
    const stopped = block((walk) => walk.wait(seconds));
    assert.deepEqual([stopped.segments, stopped.capture.loops], [1, 1], `${seconds} s`);
    assert.deepEqual(stopped.capture.cells, clean.capture.cells);
    assert.deepEqual(stopped.cells, clean.cells);
    assert.ok(Math.abs(stopped.distanceM - clean.distanceM) < 5, `${stopped.distanceM} vs ${clean.distanceM}`);
    // Reception is on record about every 5 s, not every second.
    const extra = stopped.samples.length - clean.samples.length;
    assert.ok(extra > seconds / 8 && extra < seconds / 4, `${extra} stationary readings`);
    const points = (r: typeof clean) => segmentsFromSamples(r.samples).flat().length;
    assert.ok(Math.abs(points(stopped) - points(clean)) <= 3, "stationary readings are not route points");
    assert.ok(Math.abs(summarizeSamples(stopped.samples)!.meters - stopped.distanceM) < 1);
  }
  for (const mode of ["run", "cycle"] as const) {
    const stopped = block((walk) => walk.wait(240), mode);
    assert.deepEqual([stopped.segments, stopped.capture.loops], [1, 1], mode);
  }
}

/** Isolated bad readings change nothing; a confirmed jump or a vehicle never becomes route. */
export function exerciseNoisyReadings() {
  const clean = block();
  for (const disturb of [
    (walk: ReturnType<typeof adventure>) => walk.spike(60),
    (walk: ReturnType<typeof adventure>) => walk.spike(500),
    (walk: ReturnType<typeof adventure>) => walk.weak(5),
    (walk: ReturnType<typeof adventure>) => walk.wait(100).spike(80).weak(3).spike(-70),
  ]) {
    const result = block(disturb);
    assert.deepEqual([result.segments, result.capture.loops], [1, 1], disturb.toString());
    assert.ok(Math.abs(result.distanceM - clean.distanceM) < 15, "the bad reading adds no distance");
    assert.ok(!result.cells.includes(cellAt(SIDE + 500, SIDE / 2)), "nor a discovery");
  }
  // A long stop never buys a jump.
  const walk = adventure().walkTo(100, 0).wait(300).spike(80);
  const before = walk.result();
  assert.equal(before.segments, 1);
  const moved = walk.walkTo(180, 0, 80).walkTo(200, 0).result();
  assert.equal(moved.segments, 2, "the confirmed jump is not part of the route");
  assert.ok(moved.distanceM < before.distanceM + 25, String(moved.distanceM));
  const driven = adventure().walkTo(30, 0).walkTo(1500, 0, 20).result();
  assert.ok(driven.distanceM < 40, String(driven.distanceM));
  assert.ok(!driven.cells.includes(cellAt(800, 0)));
}

/** Real signal loss: recovered in place for capture only, never across movement, never on trust. */
export function exerciseSignalLoss() {
  const recovered = block((walk) => walk.outage(60));
  assert.deepEqual([recovered.segments, recovered.capture.loops], [2, 1]);
  const long = block((walk) => walk.outage(200));
  assert.deepEqual([long.capture.loops, long.capture.cells.length], [0, 0]);
  assert.ok(long.capture.rejected.interrupted);
  const weak = block((walk) => walk.weak(180));
  assert.deepEqual([weak.segments, weak.capture.loops], [2, 0]);
  // The whole third side happens without GPS: 150 m in one outage.
  const unseen = adventure().walkTo(SIDE, 0).walkTo(SIDE, SIDE).outage(110, 0, SIDE).walkTo(0, 0).result();
  assert.deepEqual([unseen.segments, unseen.capture.loops], [2, 0]);
  assert.ok(!unseen.cells.includes(cellAt(SIDE / 2, SIDE)), "the unseen side is not discovered");
  assert.ok(unseen.distanceM < 3 * SIDE + 20, "nor counted");

  // The server judges the samples itself. Claiming one segment proves nothing.
  const reading = (sequence: number, metres: number, seconds: number): Sample =>
    [sequence, 0, LAT, Number((LNG + metres * LNG_METRE).toFixed(7)), 5, 1_800_000_000_000 + seconds * 1000];
  const judged = (samples: Sample[]) => {
    const result = evaluateChunk("h3-walk-segments-v1", null, samples);
    assert.ok("state" in result);
    return result.state.distanceM;
  };
  assert.equal(judged([reading(0, 0, 0), reading(1, 40, 300)]), 0, "five unrecorded minutes are a gap");
  const standing = Array.from({ length: 60 }, (_, i) => reading(i, 0, i * 5));
  assert.equal(judged([...standing, reading(60, 40, 297)]), 0, "recorded waiting does not buy a teleport");
  assert.ok(judged([...standing, reading(60, 8, 300)]) > 7, "walking on after waiting counts");
}

/** A manual pause closes a loop only when resumed on the spot; nothing done while paused counts. */
export function exerciseManualPause() {
  const clean = block();
  for (const seconds of [5, 60, 600]) {
    const result = block((walk) => walk.pause(seconds));
    assert.deepEqual([result.segments, result.capture.loops], [2, 1], `${seconds} s`);
    assert.deepEqual(result.capture.cells, clean.capture.cells);
    assert.ok(Math.abs(result.distanceM - clean.distanceM) < 5);
    assert.deepEqual([...new Set(result.samples.map((s) => s.segment))], [0, 2]);
  }
  // Resumed further on, near or far: the stretch in between was never recorded, so nothing is joined.
  for (const metres of [20, 60]) {
    const shortcut = adventure().walkTo(SIDE, 0).walkTo(SIDE, SIDE / 2).pause(60, SIDE, SIDE / 2 + metres)
      .walkTo(SIDE, SIDE).walkTo(0, SIDE).walkTo(0, 0).result();
    assert.deepEqual([shortcut.capture.loops, shortcut.capture.cells.length], [0, 0], `${metres} m`);
    assert.ok(shortcut.distanceM < clean.distanceM - metres + 5, "movement while paused is not counted");
  }
}

/**
 * CAPTURE-18: the first readings after a gap are often poor while the receiver settles (field walk,
 * 14 December 2026: 26 to 42 m for a few seconds). One poor reading neither joins nor breaks a track
 * by itself; the first settled reading decides, so a poor reading never proves the player was in place.
 */
export function exerciseWarmupResume() {
  const clean = block();
  // A 18 s outage, the player walking on 20 m meanwhile, then 32, 27 and 25 m readings before settling.
  const settled = block((walk) => walk.outage(18, SIDE, SIDE / 2 + 20).warm([32, 27, 25]));
  assert.deepEqual([settled.segments, settled.capture.loops], [2, 1]);
  assert.ok(settled.capture.cells.length >= clean.capture.cells.length - 3, "the same ground is captured");
  assert.ok(settled.distanceM < clean.distanceM - 10, "the unrecorded 20 m are not counted");
  assert.ok(settled.cells.length <= clean.cells.length, "nor discovered");
  // A pause resumed on the spot, 20 m off at first with a poor reading, still joins.
  const paused = block((walk) => walk.pause(600).warm([30], [0, -20]).warm([5]));
  assert.equal(paused.capture.loops, 1);
  assert.ok(paused.distanceM < clean.distanceM + 5, "nothing is counted across the pause");

  // Poor readings never prove anything. Resumed 50 m further on, the first reading (accuracy 40 m)
  // claims the old place; the settled reading says where the player really is: nothing is joined.
  const shortcut = block((walk) => walk.pause(60, SIDE, SIDE / 2 + 50).warm([40], [0, -50]));
  assert.deepEqual([shortcut.capture.loops, shortcut.capture.cells.length], [0, 0]);
  assert.ok(shortcut.capture.rejected.interrupted);
  assert.ok(shortcut.distanceM < clean.distanceM - 45, "the 50 m during the pause are not counted");
  // The same for an interruption: the player is 70 m away when reception settles.
  const gone = block((walk) => walk.outage(18, SIDE, SIDE / 2 + 70).warm([35], [0, -70]));
  assert.deepEqual([gone.capture.loops, gone.capture.cells.length], [0, 0]);
  // Reception that never settles joins nothing, however close the readings claim to be.
  const never = block((walk) => walk.outage(18).warm(Array(30).fill(40)));
  assert.equal(never.capture.loops, 0);
  assert.ok(never.capture.rejected.interrupted);
}

/**
 * CAPTURE-20: the player goes on under an overpass and reception returns further along (field report, 25 December 2026).
 * The loop holds; the unseen stretch counts for nothing else.
 */
export function exerciseMovingDropout() {
  const speeds = { walk: 1.4, run: 3, cycle: 6 } as const;
  /** A 300 m block with `seconds` of silence halfway along the second side, `metres` walked meanwhile. */
  const crossing = (mode: ActivityMode, seconds: number, metres: number, warm: number[] = []) => {
    const speed = speeds[mode];
    return adventure(mode).walkTo(300, 0, speed).walkTo(300, 100, speed).outage(seconds, 300, 100 + metres).warm(warm)
      .walkTo(300, 300, speed).walkTo(0, 300, speed).walkTo(0, 0, speed).result();
  };
  for (const [mode, seconds, metres, warm] of [
    ["walk", 25, 35, []], ["walk", 40, 55, []], ["walk", 25, 35, [38, 31]], ["run", 22, 66, []], ["cycle", 14, 84, []],
  ] as const) {
    const label = `${mode} ${metres} m`;
    const clean = crossing(mode, 0, 0), crossed = crossing(mode, seconds, metres, [...warm]);
    assert.deepEqual([crossed.segments, crossed.capture.loops], [2, 1], label);
    const same = crossed.capture.cells.filter((cell) => clean.capture.cells.includes(cell)).length;
    assert.ok(same >= clean.capture.cells.length - 2 && crossed.capture.cells.length <= clean.capture.cells.length + 2, `${label}: the same ground`);
    assert.ok(crossed.distanceM < clean.distanceM - metres * 0.7, `${label}: the unseen stretch is no distance`);
    assert.ok(crossed.cells.every((cell) => clean.cells.includes(cell)), `${label}: nor a discovery`);
  }
  // The middle of a long unseen stretch is not discovered.
  assert.ok(!crossing("cycle", 14, 84).cells.includes(cellAt(300, 142)));
  // Too far, too long, or faster than possible: nothing is joined.
  for (const [mode, seconds, metres] of [["walk", 30, 75], ["run", 40, 115], ["cycle", 20, 115], ["walk", 130, 40], ["walk", 1, 55]] as const) {
    const refused = crossing(mode, seconds, metres);
    assert.deepEqual([refused.capture.loops, refused.capture.cells.length], [0, 0], `${mode} ${metres} m in ${seconds} s`);
    assert.ok(refused.capture.rejected.interrupted);
  }
  // A long unseen step passes 20 m beside an earlier stretch without closing anything against it.
  const beside = adventure("run").walkTo(100, 0, 3).walkTo(100, 200, 3).walkTo(200, 200, 3).walkTo(200, 95, 3).walkTo(160, 95, 3)
    .walkTo(120, 60, 3).outage(20, 120, 0).walkTo(300, -60, 3).result();
  assert.ok(!beside.capture.cells.includes(cellAt(110, 30)));
}
