// How well recording and capture work under realistic GPS noise. Not a pass/fail test and not device evidence:
// it compares conditions and rule changes. Invented places only.
//
//   npx tsx benchmarks/gpsField.ts [runs]      (100 by default, about 15 s on eight cores)
//
// Every walk goes through the app's real session (as the phone records it) and is then judged by the rules the
// server runs. The error of a receiver drifts, so noise is a first-order Gauss-Markov process per axis plus a little
// white noise, not independent readings (independent noise would be far too kind to capture and too harsh on distance).
import { execFile } from "node:child_process";
import { availableParallelism } from "node:os";
import { promisify } from "node:util";
import { createWalkDispatcher, idleWalk } from "../src/adventure/foregroundWalk.ts";
import type { ActivityMode } from "../src/contracts/expedition.ts";
import { canonicalFix, type RecordedFix } from "../src/discovery.ts";
import { evaluateCapture } from "../src/rules/capture.ts";
import { evaluateChunk } from "../src/rules/evaluator.ts";
import { RULES_VERSION_BY_MODE } from "../src/contracts/expedition.ts";

type Point = [number, number];
type Reception = {
  /** Drift per axis (metres) and how long it stays correlated (seconds). */
  sigma: number; tau: number; white: number;
  /** Reported accuracy range (metres). */
  accuracy: [number, number];
  /** Chance per second of one far-off reading, and of an outage of `outageS` seconds. */
  spike: number; outage: number; outageS: [number, number];
};
export const RECEPTION: Record<string, Reception> = {
  open: { sigma: 2, tau: 40, white: 0.3, accuracy: [3, 6], spike: 0, outage: 0, outageS: [0, 0] },
  street: { sigma: 5, tau: 60, white: 0.4, accuracy: [6, 16], spike: 0.002, outage: 0.001, outageS: [4, 12] },
  // Set so that a walk of 20 to 25 minutes breaks about as often as the field walk of 14 December 2026 (9 segments).
  dense: { sigma: 9, tau: 80, white: 0.4, accuracy: [10, 30], spike: 0.003, outage: 0.003, outageS: [5, 25] },
};

const LAT = 46.05, LNG = 14.5, METRE = 1 / 111_320, LNG_METRE = METRE / Math.cos((LAT * Math.PI) / 180);

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The true position each second along the corners. A number is a stop of that many seconds. */
export function route(steps: (Point | number)[], speed: number): Point[] {
  const out: Point[] = [steps[0] as Point];
  for (const step of steps.slice(1)) {
    const [x, y] = out[out.length - 1];
    if (typeof step === "number") for (let i = 0; i < step; i++) out.push([x, y]);
    else {
      const n = Math.max(1, Math.round(Math.hypot(step[0] - x, step[1] - y) / speed));
      for (let i = 1; i <= n; i++) out.push([x + ((step[0] - x) * i) / n, y + ((step[1] - y) * i) / n]);
    }
  }
  return out;
}

export function record(truth: Point[], reception: Reception | null, seed: number, mode: ActivityMode = "walk") {
  const next = random(seed);
  const normal = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  const samples: RecordedFix[] = [];
  let state = idleWalk;
  const dispatch = createWalkDispatcher((value) => { state = value; }, (before, after) => {
    if (after.lastSample && after.lastSample !== before.lastSample) samples.push(after.lastSample);
  });
  dispatch({ type: "start", mode });
  const keep = reception ? Math.exp(-1 / reception.tau) : 0;
  let ex = reception ? normal() * reception.sigma : 0, ey = reception ? normal() * reception.sigma : 0, silent = 0;
  truth.forEach(([x, y], i) => {
    let accuracy = 5, dx = 0, dy = 0, heard = true;
    if (reception) {
      const push = reception.sigma * Math.sqrt(1 - keep * keep);
      ex = ex * keep + normal() * push;
      ey = ey * keep + normal() * push;
      const [low, high] = reception.accuracy;
      // A receiver knows roughly when it is wrong: the reported radius follows the real error, loosely.
      accuracy = Math.min(high * 1.5, Math.max(low, 0.5 * Math.hypot(ex, ey) + low + next() * (high - low) * 0.6));
      [dx, dy] = [ex + normal() * reception.white, ey + normal() * reception.white];
      if (next() < reception.spike) dx += 40 + next() * 60;
      if (silent > 0) { silent--; heard = false; }
      else if (next() < reception.outage) silent = Math.round(reception.outageS[0] + next() * (reception.outageS[1] - reception.outageS[0]));
    }
    if (heard)
      dispatch({ type: "fix", fix: { latitude: LAT + (y + dy) * METRE, longitude: LNG + (x + dx) * LNG_METRE, accuracy, timestamp: 1_800_000_000_000 + i * 1000 } });
    dispatch({ type: "tick", seconds: 1 });
  });
  const wire = samples.map(canonicalFix);
  const server = evaluateChunk(RULES_VERSION_BY_MODE[mode], null, wire);
  if (!("state" in server)) throw new Error(server.reason);
  return {
    phone: state.track.meters, phoneCells: state.discovery.cells, active: state.track.elapsed,
    distance: server.state.distanceM, cells: server.cells, capture: evaluateCapture(mode, wire), wire,
    segments: new Set(wire.map((s) => s[1])).size,
  };
}

const block = (w: number, h: number, stop = 0): (Point | number)[] => [[0, 0], [w, 0], ...(stop ? [stop] : []), [w, h], [0, h], [0, 0]];
export const CASES: { name: string; steps: (Point | number)[]; speed?: number; mode?: ActivityMode }[] = [
  { name: "block 80 x 80 m", steps: block(80, 80) },
  { name: "block 150 x 100 m", steps: block(150, 100) },
  { name: "block 660 x 280 m, 2 min stop", steps: block(660, 280, 120) },
  { name: "run 660 x 280 m", steps: block(660, 280), speed: 3.2, mode: "run" },
  { name: "ride 1500 x 900 m", steps: block(1500, 900, 30), speed: 6, mode: "cycle" },
  { name: "out and back 400 m", steps: [[0, 0], [400, 0], [0, 0]] },
  { name: "both pavements, 400 x 14 m", steps: block(400, 14) },
  { name: "loop left 45 m open", steps: [[0, 0], [150, 0], [150, 150], [0, 150], [0, 45]] },
  { name: "standing still 10 min", steps: [[0, 0], 600] },
];

function report(index: number, runs: number) {
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  const { name, steps, speed = 1.35, mode = "walk" } = CASES[index];
  const truth = route(steps, speed);
  const ideal = record(truth, null, 0, mode);
  console.log(`\n${name} (ideal: ${ideal.distance.toFixed(0)} m, ${ideal.cells.length} places, ${ideal.capture.cells.length} captured)`);
  for (const [label, reception] of Object.entries(RECEPTION)) {
    const all = Array.from({ length: runs }, (_, i) => record(truth, reception, i + 1, mode));
    const overlap = (found: string[]) => {
      const wanted = new Set(ideal.capture.cells);
      const shared = found.filter((c) => wanted.has(c)).length;
      return shared / Math.max(1, found.length + wanted.size - shared);
    };
    const hit = all.filter((r) => r.capture.cells.length);
    const distance = mean(all.map((r) => r.distance));
    console.log([
      `  ${label.padEnd(7)}`,
      `captured ${((100 * hit.length) / runs).toFixed(0).padStart(3)}%`,
      `overlap ${hit.length && ideal.capture.cells.length ? (100 * mean(hit.map((r) => overlap(r.capture.cells)))).toFixed(0) + "%" : "-"}`.padEnd(13),
      `distance ${distance.toFixed(0)} m${ideal.distance ? ` (${((100 * (distance - ideal.distance)) / ideal.distance).toFixed(0)}%)` : ""}`.padEnd(24),
      `places ${mean(all.map((r) => r.cells.length)).toFixed(1)}`,
      `not visited ${mean(all.map((r) => r.cells.filter((c) => !ideal.cells.includes(c)).length)).toFixed(1)}`,
      `segments ${mean(all.map((r) => r.segments)).toFixed(1)}`,
      `phone against server ${mean(all.map((r) => Math.abs(r.phone - r.distance))).toFixed(1)} m`,
    ].join("  "));
  }
}

/** One process per case, as many at a time as there are cores to spare. */
async function main() {
  const [runs = "100", only] = process.argv.slice(2);
  if (only) return report(Number(only), Number(runs));
  console.log(`${runs} runs each. overlap = shared / combined captured cells against the same route without noise.`);
  const out: string[] = [];
  const waiting = CASES.map((_, i) => i);
  await Promise.all(Array.from({ length: Math.min(CASES.length, Math.max(1, availableParallelism() - 2)) }, async () => {
    for (let i = waiting.shift(); i !== undefined; i = waiting.shift())
      out[i] = (await promisify(execFile)(process.execPath, [...process.execArgv, process.argv[1], runs, String(i)])).stdout;
  }));
  console.log(out.join(""));
}
if (process.argv[1]?.endsWith("gpsField.ts")) void main();
