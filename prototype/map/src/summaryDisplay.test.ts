// The short forms the simplified screens show (design/simplicity 02, 06, 19, 20). Expected
// strings are the approved frames' own wording.
import assert from "node:assert/strict";
import test from "node:test";
import { achievementLine, goalHeading, historyTitle, progressLabel } from "./economy/model";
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

test("the goals that take turns say what they ask, with the run and the ride beside a walk", () => {
  const heading = (metric: string, target: number) => goalHeading({ metric, target, title: "title", subtitle: "subtitle" } as Parameters<typeof goalHeading>[0], true);
  assert.deepEqual(heading("outings", 2), { title: "Walk 1.5 km twice", detail: "or run 2 km or cycle 5 km, each time" });
  assert.deepEqual(heading("longest_effort", 2_400), { title: "2.4 km in one go", detail: "or run 3.2 km or cycle 8 km" });
  assert.deepEqual(heading("effort_distance", 15_000), { title: "Walk 15 km", detail: "or run 20 km or cycle 50 km" });
  assert.equal(heading("effort_places", 100).title, "Explore 100 places");
  assert.equal(heading("places_passed", 60).title, "Pass 60 places");
  assert.equal(heading("best_places", 12).title, "12 places in one go");
  assert.equal(heading("loops", 5).title, "Close 5 loops");
  assert.equal(heading("looped_places", 15).title, "Loop 15 places");
  // Walking metres, so a percentage: rounded down, never reached too early.
  assert.equal(progressLabel({ metric: "longest_effort", progress: 2_399, target: 2_400 }), "99%");
  assert.equal(progressLabel({ metric: "places_passed", progress: 42, target: 60 }), "42 / 60");
});

test("completed goals name each goal as design/journeys 50 does", () => {
  const goal = (metric: string, target: number, title: string) => ({ metric, target, title, subtitle: "subtitle" }) as Parameters<typeof goalHeading>[0];
  assert.equal(historyTitle({ title: "Discover 20 new places" }, goal("effort_places", 20, "Discover 20 new places")), "Explore places");
  assert.equal(historyTitle({ title: "Daily distance" }, goal("effort_distance", 3_000, "Daily distance")), "Daily distance");
  assert.equal(historyTitle({ title: "Close one loop" }, goal("captures", 1, "Close one loop")), "Close a loop");
  // Yesterday's goal may not be offered today: the entry says itself what it counted.
  assert.equal(historyTitle({ title: "Discover 20 new places", metric: "effort_places", target: 20 }, undefined), "Explore places");
  assert.equal(historyTitle({ title: "Close 2 loops", metric: "loops", target: 2 }, undefined), "Close 2 loops");
  // A goal no longer offered keeps the server's title.
  assert.equal(historyTitle({ title: "Retired goal" }, undefined), "Retired goal");
});

test("achievement rows show progress while open and the target once unlocked", () => {
  const open = { metric: "distance_m", target: 100_000, progress: 84_600, description: "", unlockedAt: null };
  assert.equal(achievementLine(open), "84.6 / 100 km");
  assert.equal(achievementLine({ ...open, metric: "adventures", target: 50, progress: 48 }), "48 / 50 adventures");
  assert.equal(achievementLine({ ...open, metric: "adventures", target: 1, progress: 3, unlockedAt: 1 }), "First adventure");
});
