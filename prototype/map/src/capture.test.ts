import assert from "node:assert/strict";
import { test } from "node:test";
import { latLngToCell } from "h3-js";
import type { ActivityMode, Sample } from "./contracts/expedition.ts";
import { evaluateCapture } from "./rules/capture.ts";

// Synthetic metre grid at an invented origin. Expected outcomes follow D22, not the implementation.
const LAT = 46.05, LNG = 14.5, METRE = 1 / 111_320;
const at = (x: number, y: number) => [LAT + y * METRE, LNG + (x * METRE) / Math.cos((LAT * Math.PI) / 180)] as const;
type Leg = [number, number];
/** A track through the corners, one fix every `step` metres every 4 s. A null corner is a 60 s gap. */
function track(corners: (Leg | null)[], step = 8): Sample[] {
  const samples: Sample[] = [];
  let time = 1_800_000_000_000, from: Leg | null = null, segment = 0;
  const add = ([x, y]: Leg) => {
    const [lat, lng] = at(x, y);
    samples.push([samples.length, segment, lat, lng, 5, (time += 4000)]);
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
const square = (size: number, back = 0): (Leg | null)[] => [[0, 0], [size, 0], [size, size], [0, size], [0, back]];
const capture = (corners: (Leg | null)[], mode: ActivityMode = "walk", step?: number) =>
  evaluateCapture(mode, track(corners, step));
const cellAt = (x: number, y: number) => latLngToCell(...at(x, y), 11);

test("a closed loop captures its interior and route cells", () => {
  const result = capture(square(200));
  assert.equal(result.loops, 1);
  assert.ok(result.cells.includes(cellAt(100, 100)), "interior");
  assert.ok(result.cells.includes(cellAt(100, 0)), "route");
  assert.ok(!result.cells.includes(cellAt(400, 400)));
});

test("closing within 25 m counts; stopping 60 m short is an open route", () => {
  assert.equal(capture(square(200, 20)).loops, 1);
  const open = capture(square(200, 60));
  assert.deepEqual([open.loops, open.cells.length], [0, 0]);
});

test("overshooting the start still captures one loop", () => {
  const result = capture([...square(200), [0, 0], [60, 0]]);
  assert.equal(result.loops, 1);
});

test("a loop reached from a lead-in captures only the loop", () => {
  const result = capture([[-300, 0], [0, 0], [200, 0], [200, 200], [0, 200], [0, 0]]);
  assert.equal(result.loops, 1);
  assert.ok(result.cells.includes(cellAt(100, 100)));
  assert.ok(!result.cells.includes(cellAt(-200, 0)));
});

test("out and back, narrow slivers and tiny loops capture nothing", () => {
  for (const corners of [
    [[0, 0], [400, 0], [0, 0]],
    [[0, 0], [400, 0], [400, 15], [0, 15], [0, 0]],
    square(30),
  ] as Leg[][]) assert.deepEqual(capture(corners).cells, []);
});

test("a loop split by a gap is never joined", () => {
  const result = capture([[0, 0], [200, 0], [200, 200], null, [0, 200], [0, 0]]);
  assert.deepEqual([result.loops, result.cells.length], [0, 0]);
});

test("a figure eight captures each simple lobe and nothing across the crossing", () => {
  const result = capture([[0, 0], [150, 0], [150, 150], [-150, -150], [-150, 0], [0, 0]]);
  assert.ok(result.loops >= 1);
  assert.ok(!result.cells.includes(cellAt(-60, 90)), "outside both lobes");
  assert.ok(!result.cells.includes(cellAt(90, -60)), "outside both lobes");
  assert.ok(result.cells.includes(cellAt(115, 40)));
  assert.ok(result.cells.includes(cellAt(-115, -40)));
});

test("loop size limits depend on the mode", () => {
  const big = square(1100);
  assert.deepEqual([capture(big).loops, capture(big).rejected.too_large], [0, 1]);
  assert.equal(capture(big, "run", 20).loops, 1);
});

test("cycling fixes far apart still close a loop", () => {
  assert.equal(capture(square(300), "cycle", 45).loops, 1);
});

test("a small loop inside a large one does not stop the large one", () => {
  const result = capture([[0, 0], [150, 0], [150, 80], [230, 80], [230, 0], [150, 0], [300, 0], [300, 300], [0, 300], [0, 0]]);
  assert.ok(result.cells.includes(cellAt(150, 200)), "inside the large loop");
  assert.ok(result.cells.includes(cellAt(190, 40)), "the small loop");
});
