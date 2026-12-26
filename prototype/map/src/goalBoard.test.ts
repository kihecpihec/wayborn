// Where goals hang on the village notice board (design/places/goals/week/README.md, "The board") and what a failed collect says.
import assert from "node:assert/strict";
import { test } from "node:test";
import { collectProblem, goalBoard, goalPaper, type GoalCard } from "./economy/model.ts";
import type { Goal, GoalStatus, GoalsView } from "./economy/types.ts";

const DAY = 86_400_000;
const today = Date.UTC(2026, 11, 23);
const week = Date.UTC(2026, 11, 21);
const METRIC: Record<string, Goal["metric"]> = { distance: "effort_distance", places: "effort_places", loop: "captures", days: "active_days" };
const goal = (id: string, status: GoalStatus): Goal =>
  ({ id, title: id, subtitle: "", metric: METRIC[id], target: 5, modes: null, xp: 10, coins: 1, icon: "boot", progress: status === "in_progress" ? 1 : 5, status, claimedAt: null });
const view = (daily: GoalStatus[], weekly: GoalStatus, yesterday: GoalStatus[] = []): GoalsView => {
  const window = (cadence: "daily" | "weekly", start: number, days: number, current: boolean, goals: Goal[]) =>
    ({ cadence, start, end: start + days * DAY, claimUntil: start + (days + 1) * DAY, current, goals });
  const names = ["distance", "places", "loop"];
  return {
    version: "test", serverNow: today + DAY / 2, graceMs: DAY,
    windows: [
      window("weekly", week, 7, true, [goal("days", weekly)]),
      window("daily", today, 1, true, daily.map((status, i) => goal(names[i], status))),
      window("daily", today - DAY, 1, false, yesterday.map((status, i) => goal(names[i], status))),
    ],
  };
};
const names = (cards: GoalCard[]) => cards.map(({ goal: { id } }) => id);
const running: GoalStatus[] = ["in_progress", "in_progress", "in_progress"];

test("a goal keeps its place when it is finished and when it is collected", () => {
  for (const daily of [running, ["in_progress", "complete", "in_progress"], ["claimed", "claimed", "complete"], ["claimed", "claimed", "claimed"]] as GoalStatus[][])
    for (const weekly of ["in_progress", "complete", "claimed"] as const) {
      const board = goalBoard(view(daily, weekly));
      assert.deepEqual([names(board.daily), names(board.weekly), names(board.earlier)], [["distance", "places", "loop"], ["days"], []]);
      assert.deepEqual(board.daily.map((card) => card.goal.status), daily);
    }
});

test("only a finished goal nobody collected is left from an earlier day", () => {
  assert.deepEqual(names(goalBoard(view(running, "in_progress", ["in_progress", "claimed"])).earlier), []);
  const { earlier } = goalBoard(view(running, "in_progress", ["complete", "claimed", "complete"]));
  assert.deepEqual(earlier.map(({ goal: g, window }) => [g.id, window.current]), [["distance", false], ["loop", false]]);
});

test("everything that can be collected is counted for the Map, the oldest deadline first", () => {
  const { ready } = goalBoard(view(["complete", "claimed", "claimed"], "complete", ["claimed", "complete"]));
  assert.deepEqual(ready.map(({ goal: g, window }) => [g.id, window.current]), [["places", false], ["distance", true], ["days", true]]);
  assert.equal(goalBoard(view(running, "in_progress")).ready.length, 0);
});

test("each kind of goal has its own paper", () => {
  assert.deepEqual((["distance_m", "effort_distance", "new_cells", "effort_places", "captures", "active_days"] as const).map((metric) => goalPaper({ metric })),
    ["distance", "distance", "places", "places", "loop", "days"]);
  assert.deepEqual((["longest_effort", "outings", "places_passed", "best_places", "loops", "looped_places"] as const).map((metric) => goalPaper({ metric })),
    ["distance", "distance", "places", "places", "loop", "loop"]);
});

test("a lost answer can be tried again; only the server's word says it is too late", () => {
  assert.equal(collectProblem(null), "unreachable");
  assert.equal(collectProblem({ status: "window_closed" }), "closed");
  assert.equal(collectProblem({ status: "not_complete", progress: 1, target: 5 }), "unconfirmed");
});
