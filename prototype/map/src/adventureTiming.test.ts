import assert from "node:assert/strict";
import { test } from "node:test";
import { groundFigure, rateFigure, timingOf, timingWords } from "./adventure/timing.ts";
import { summarizeSamples } from "./adventure/adventureSummary.ts";

const MIN = 60_000;

test("a walk with one pause knows its start, end, active time and where it rested", () => {
  const timing = timingOf([{ from: 0, to: 18 * MIN }, { from: 21 * MIN, to: 27 * MIN }])!;
  assert.deepEqual({ ...timing, pauseAt: undefined }, { startedAt: 0, endedAt: 27 * MIN, activeSeconds: 24 * 60, pauseAt: undefined });
  assert.ok(Math.abs(timing.pauseAt! - 19.5 / 27) < 1e-9);
  assert.deepEqual(timingWords(timing), { value: "24 min", note: "3 min paused" });
});

test("the tent stands at the longest break and every break counts as paused", () => {
  const timing = timingOf([{ from: 0, to: 10 * MIN }, { from: 11 * MIN, to: 20 * MIN }, { from: 25 * MIN, to: 30 * MIN }])!;
  assert.equal(timing.pauseAt, 22.5 / 30);
  assert.equal(timingWords(timing).note, "6 min paused");
});

test("a break under a minute is not shown, and no readings have no time", () => {
  const timing = timingOf([{ from: 0, to: 5 * MIN }, { from: 5 * MIN + 40_000, to: 9 * MIN }])!;
  assert.equal(timing.pauseAt, null);
  assert.equal(timingWords(timing).note, "Active time");
  assert.equal(timingOf([]), null);
});

test("another phone's adventure says its total time and never a pause", () => {
  assert.deepEqual(timingWords({ startedAt: 0, endedAt: 48 * MIN, activeSeconds: null, pauseAt: null }), { value: "48 min", note: "Total time" });
});

test("stored readings give the same stretches: a new segment is a break, never active time", () => {
  const fix = (segment: number, timestamp: number) => ({ sequence: timestamp, segment, timestamp, latitude: 46.05, longitude: 14.5, accuracy: 5 });
  const summary = summarizeSamples([fix(0, 0), fix(0, 2 * MIN), fix(1, 5 * MIN), fix(1, 6 * MIN)])!;
  assert.deepEqual(summary.spans, [{ from: 0, to: 2 * MIN }, { from: 5 * MIN, to: 6 * MIN }]);
  assert.equal(summary.activeSeconds, 180);
});

test("the figures: pace on foot, speed on a ride, a dash when it is too short", () => {
  assert.deepEqual(rateFigure("walk", 2000, 1200), { value: "10:00 /km", label: "Avg pace" });
  assert.deepEqual(rateFigure("cycle", 11_700, 2880), { value: "14.6 km/h", label: "Avg speed" });
  assert.deepEqual(rateFigure("run", 3, 5), { value: "–", label: "Avg pace" });
  assert.deepEqual(rateFigure("walk", 2000, null), { value: "–", label: "Avg pace" });
});

test("the ground: captured cells, else new places, else none; an estimate is never called captured", () => {
  assert.deepEqual(groundFigure({ cells: 14, places: 8, confirmed: true }), { value: "14 cells", label: "Captured" });
  assert.deepEqual(groundFigure({ cells: 1, places: 0, confirmed: false }), { value: "1 cell", label: "To capture" });
  assert.deepEqual(groundFigure({ cells: 0, places: 8, confirmed: true }), { value: "8", label: "New places" });
  assert.deepEqual(groundFigure({ cells: 0, places: 0, confirmed: true }), { value: "0 cells", label: "Captured" });
  assert.deepEqual(groundFigure({ cells: 0, places: null, confirmed: false }), { value: "–", label: "New places" });
});
