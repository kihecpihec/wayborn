// The short forms the simplified screens show (design/simplicity 02, 06, 19, 20). Expected
// strings are the approved frames' own wording.
import assert from "node:assert/strict";
import test from "node:test";
import { achievementLine, goalHeading, historyTitle } from "./economy/model";
import { journalTitle } from "./journalTitle";
import { summaryDistance, summaryDuration } from "./progressDisplay";

test("summary distances drop a zero decimal and keep two below a kilometre", () => {
  assert.equal(summaryDistance(2_100), "2.1 km");
  assert.equal(summaryDistance(12_000), "12 km");
  assert.equal(summaryDistance(84_600), "84.6 km");
  assert.equal(summaryDistance(1_234_500), "1,234.5 km");
  assert.equal(summaryDistance(350), "0.35 km");
});

test("summary durations read in minutes, then hours", () => {
  assert.equal(summaryDuration(24 * 60_000 + 8_000), "24 min");
  assert.equal(summaryDuration(65 * 60_000), "1 h 05 min");
});

test("journal rows are named by time of day, then weekday, then date", () => {
  const now = new Date(2026, 11, 16, 20, 0).getTime(); // Wednesday
  assert.equal(journalTitle("walk", new Date(2026, 11, 16, 8, 0).getTime(), now), "Morning walk");
  assert.equal(journalTitle("run", new Date(2026, 11, 16, 15, 0).getTime(), now), "Afternoon run");
  assert.equal(journalTitle("cycle", new Date(2026, 11, 16, 19, 0).getTime(), now), "Evening ride");
  // design/journeys 06: "Tuesday run", "Sunday ride"; an older date reads the same way.
  assert.equal(journalTitle("run", new Date(2026, 11, 15, 9, 0).getTime(), now), "Tuesday run");
  assert.equal(journalTitle("cycle", new Date(2026, 11, 13, 9, 0).getTime(), now), "Sunday ride");
  assert.equal(journalTitle("walk", new Date(2026, 11, 6, 9, 0).getTime(), now), "6 Dec walk");
});

test("goal rows state the task once", () => {
  const goal = (metric: string, target: number) => ({ metric, target, title: "title", subtitle: "subtitle" }) as Parameters<typeof goalHeading>[0];
  assert.deepEqual(goalHeading(goal("effort_distance", 3_000)), { title: "Walk 3 km", detail: "or run 4 km or cycle 10 km" });
  assert.deepEqual(goalHeading(goal("effort_places", 20)), { title: "Explore places", detail: null });
  assert.deepEqual(goalHeading(goal("effort_places", 20), true), { title: "Explore 20 places", detail: null });
  // design/journeys 02: "Close a loop".
  assert.deepEqual(goalHeading(goal("captures", 1)), { title: "Close a loop", detail: null });
});

test("completed goals name each goal as design/journeys 50 does", () => {
  const goal = (metric: string, target: number, title: string) => ({ metric, target, title, subtitle: "subtitle" }) as Parameters<typeof goalHeading>[0];
  assert.equal(historyTitle({ title: "Discover 20 new places" }, goal("effort_places", 20, "Discover 20 new places")), "Explore places");
  assert.equal(historyTitle({ title: "Daily distance" }, goal("effort_distance", 3_000, "Daily distance")), "Daily distance");
  assert.equal(historyTitle({ title: "Close one loop" }, goal("captures", 1, "Close one loop")), "Close a loop");
  // A goal no longer offered keeps the server's title.
  assert.equal(historyTitle({ title: "Retired goal" }, undefined), "Retired goal");
});

test("achievement rows show progress while open and the target once unlocked", () => {
  const open = { metric: "distance_m", target: 100_000, progress: 84_600, description: "", unlockedAt: null };
  assert.equal(achievementLine(open), "84.6 / 100 km");
  assert.equal(achievementLine({ ...open, metric: "adventures", target: 50, progress: 48 }), "48 / 50 adventures");
  assert.equal(achievementLine({ ...open, metric: "adventures", target: 1, progress: 3, unlockedAt: 1 }), "First adventure");
});
