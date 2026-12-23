// The village notice board's order (design/places/goals/README.md, "How the board works") and what a failed collect says.
import assert from "node:assert/strict";
import { test } from "node:test";
import { collectBy, deadline } from "./economy/goalText.ts";
import { collectProblem, goalBoard, goalPaper, type BoardNote } from "./economy/model.ts";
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
const names = (rows: BoardNote[][]) => rows.map((row) => row.map((note) => (note.type === "goal" ? note.card.goal.id : "pin")));
const running: GoalStatus[] = ["in_progress", "in_progress", "in_progress"];

test("an odd number of notes puts the pinned objective across the board, above the pairs", () => {
  assert.deepEqual(names(goalBoard(view(running, "in_progress"), true).rows), [["pin"], ["distance", "places"], ["loop", "days"]]);
});

test("an even number keeps the pinned objective beside the weekly goal", () => {
  const board = goalBoard(view(["in_progress", "complete", "in_progress"], "in_progress"), true);
  assert.deepEqual(names(board.rows), [["distance", "loop"], ["days", "pin"]]);
  assert.deepEqual(board.ready.map((card) => card.goal.id), ["places"]);
});

test("with nothing pinned the weekly goal goes across when one is left over", () => {
  assert.deepEqual(names(goalBoard(view(running, "in_progress"), false).rows), [["distance", "places"], ["loop", "days"]]);
  assert.deepEqual(names(goalBoard(view(["claimed", "in_progress", "in_progress"], "in_progress"), false).rows), [["places", "loop"], ["days"]]);
});

test("ready goals come first by the time left to collect them: yesterday, today, the week", () => {
  const board = goalBoard(view(["complete", "claimed", "claimed"], "complete", ["claimed", "complete"]), true);
  assert.deepEqual(board.ready.map(({ goal: g, window }) => [g.id, window.current]), [["places", false], ["distance", true], ["days", true]]);
  assert.deepEqual(names(board.rows), [["pin"]]);
});

test("a goal of an earlier day that was not finished, or was collected, is not on the board", () => {
  const board = goalBoard(view(running, "in_progress", ["in_progress", "claimed"]), false);
  assert.deepEqual([board.ready.length, board.collected.length], [0, 0]);
});

test("collected goals stay as stubs, and the next daily goals are named only when all of today's are collected", () => {
  const some = goalBoard(view(["claimed", "claimed", "in_progress"], "in_progress"), false);
  assert.deepEqual(some.collected.map((card) => card.goal.id), ["distance", "places"]);
  assert.equal(some.nextDaily, null);
  assert.equal(goalBoard(view(["claimed", "claimed", "claimed"], "in_progress"), false).nextDaily, today + DAY);
  // One that is ready but not collected is still to do today.
  assert.equal(goalBoard(view(["claimed", "claimed", "complete"], "in_progress"), false).nextDaily, null);
});

test("large text uses one column in the same order, the pinned objective first", () => {
  assert.deepEqual(names(goalBoard(view(running, "in_progress"), true, 1).rows), [["pin"], ["distance"], ["places"], ["loop"], ["days"]]);
});

test("each kind of goal has its own paper", () => {
  assert.deepEqual((["distance_m", "effort_distance", "new_cells", "effort_places", "captures", "active_days"] as const).map((metric) => goalPaper({ metric })),
    ["distance", "distance", "places", "places", "loop", "days"]);
});

test("a lost answer can be tried again; only the server's word says it is too late", () => {
  assert.equal(collectProblem(null), "unreachable");
  assert.equal(collectProblem({ status: "window_closed" }), "closed");
  assert.equal(collectProblem({ status: "not_complete", progress: 1, target: 5 }), "unconfirmed");
});

test("a deadline names its day unless it is today, and an earlier goal says which window it was", () => {
  const now = new Date(2026, 11, 23, 12).getTime();
  assert.doesNotMatch(deadline(new Date(2026, 11, 23, 18).getTime(), now), /[A-Za-z]{3} /);
  assert.match(deadline(new Date(2026, 11, 25, 1).getTime(), now), /Fri/);
  const { ready } = goalBoard(view(["complete", "claimed", "claimed"], "claimed", ["claimed", "complete"]), false);
  assert.match(collectBy(ready[0], now), /^Yesterday .* by /);
  assert.match(collectBy(ready[1], now), /^Collect by /);
});
