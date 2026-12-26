// The view of the week (design/places/goals/week): its lands, camps, signs and the walk to a new tent.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { leftFrom, spokenLeft, spokenProgress, weekFigure } from "./economy/goalText.ts";
import type { GoalCard } from "./economy/model.ts";
import { campSign, campsDone, seenCamps, trail, walk, walksFrom, weekLand, type Land } from "./economy/weekLands.ts";
import type { Goal } from "./economy/types.ts";

const DAY = 86_400_000;
const start = Date.UTC(2026, 11, 21);
const card = (metric: Goal["metric"], progress: number, target: number, id = "week"): GoalCard => ({
  goal: { id, title: id, subtitle: "", metric, target, modes: null, xp: 180, coins: 40, icon: "boot", progress, status: "in_progress", claimedAt: null },
  window: { cadence: "weekly", start, end: start + 7 * DAY, claimUntil: start + 8 * DAY, current: true, goals: [] },
});

test("each of the four weekly goals has its own land", () => {
  assert.deepEqual((["active_days", "effort_distance", "effort_places", "loops"] as const).map((metric) => weekLand({ metric })), ["meadow", "autumn", "sea", "snow"]);
});

test("a tent stands for every full fifth of the goal, never for a part of one", () => {
  assert.deepEqual([0, 1, 3, 5, 6].map((days) => campsDone({ progress: days, target: 5 })), [0, 1, 3, 5, 5]);
  assert.deepEqual([2999, 3000, 9600, 14_999, 15_000].map((metres) => campsDone({ progress: metres, target: 15_000 })), [0, 1, 3, 4, 5]);
  assert.equal(campsDone({ progress: 48, target: 100 }), 2);
});

test("signs count in the goal's own unit", () => {
  const signs = (metric: Goal["metric"], target: number) => [1, 2, 3, 4, 5].map((camp) => campSign({ metric, target }, camp));
  assert.deepEqual(signs("active_days", 5), ["1", "2", "3", "4", "5"]);
  assert.deepEqual(signs("effort_distance", 15_000), ["3", "6", "9", "12", "15"]);
  assert.deepEqual(signs("effort_places", 100), ["20", "40", "60", "80", "100"]);
  assert.deepEqual(signs("loops", 5), ["1", "2", "3", "4", "5"]);
});

test("every trail passes five camps inside its picture and the walk ends exactly at the camp", () => {
  for (const land of ["meadow", "autumn", "sea", "snow"] as Land[])
    for (const [view, width, height] of [["tall", 71, 163], ["wide", 156, 100]] as const) {
      const points = trail(land, view);
      assert.equal(points.length, 7);
      for (const [x, y] of points.slice(1, 6)) assert.ok(x > 10 && x < width - 10 && y > 30 && y < height - 10, `${land} ${view} ${x},${y}`);
      const steps = walk(points, 3, 4);
      assert.deepEqual([steps[0].x, steps[0].y], [...points[3]]);
      assert.deepEqual([steps.at(-1)!.x, steps.at(-1)!.y, steps.at(-1)!.at], [...points[4], 4]);
      for (let camps = 0; camps <= 5; camps++)
        assert.ok(existsSync(new URL(`../assets/places/goals/week/${land}${view === "wide" ? "-wide" : ""}-${camps}@3x.png`, import.meta.url)));
    }
});

test("the marker walks only to a camp this phone has not shown yet", () => {
  const three = card("active_days", 3, 5);
  assert.equal(walksFrom(three, null), 3, "nothing remembered: no walk");
  assert.equal(walksFrom(three, seenCamps(three)), 3);
  assert.equal(walksFrom(three, seenCamps(card("active_days", 2, 5))), 2);
  assert.equal(walksFrom(three, `${start - 7 * DAY}:week:5`), 0, "a new week starts at the foot of the trail");
  assert.equal(walksFrom(three, `${start}:another:5`), 0);
  assert.equal(walksFrom(three, `${start}:week:nonsense`), 3);
  assert.equal(walksFrom(three, `${start}:week:4`), 3, "never backwards");
});

test("the caption keeps to a count of five or a percentage, and screen readers hear the whole count", () => {
  const goals = [card("active_days", 3, 5), card("effort_distance", 9600, 15_000), card("effort_places", 48, 100), card("loops", 4, 5)].map(({ goal }) => goal);
  assert.deepEqual(goals.map(weekFigure), ["3 / 5", "64%", "48%", "4 / 5"]);
  assert.deepEqual(goals.map(spokenProgress), ["3 of 5 days", "64 percent", "48 of 100 places", "4 of 5 loops"]);
  const now = start + 4 * DAY + 18 * 3_600_000;
  assert.equal(spokenLeft(start + 7 * DAY, now), "2 days 6 hours left");
  assert.equal(spokenLeft(now + 61 * 60_000, now), "1 hour 1 minute left");
  assert.match(leftFrom({ ...card("effort_distance", 3000, 3000), window: { ...card("loops", 1, 1).window, cadence: "daily", claimUntil: now + 372 * 60_000 } }, now), /^Yesterday .* 6h 12m left$/);
});
