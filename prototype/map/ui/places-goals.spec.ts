// The Goals tab as the village notice board (design/places/goals and goals/week): its rules and every frame at 390 × 844. The account is
// real; goal windows, progress and rewards are answered by the test, so each state is exact and nothing is paid. The real
// backend's own claim is GOALS-05 in economy.spec.ts. PLACES_SHOTS=<folder> also saves one screenshot per frame:
//   SUPABASE_WORKDIR=<isolated supabase copy> PLACES_SHOTS=/tmp/goals npx playwright test ui/places-goals.spec.ts
import { test, expect, type Page } from "@playwright/test";
import type { Goal, GoalStatus, GoalsView, HistoryEntry } from "../src/economy/types";
import type { Grant, ProgressionView } from "../src/progression/types";
import { register } from "./accountFixture";
import { finishFromMap, startAdventure } from "./adventure";
import { emulateSafeArea } from "./device";
import { stubGps } from "./gps";
import { bridgeWalkDatabase } from "./sqliteBridge";

const out = process.env.PLACES_SHOTS;
const DAY = 86_400_000;
/** 17:48 UTC today: the daily goals end in 6h 12m, as drawn. */
const today = Math.floor(Date.now() / DAY) * DAY;
const now = today + 17 * 3_600_000 + 48 * 60_000;
const week = today - ((Math.floor(today / DAY) + 3) % 7) * DAY;

// PLACES_SIZE=375x667 checks another phone.
const [width, height] = (process.env.PLACES_SIZE ?? "390x844").split("x").map(Number);
test.use({ viewport: { width, height }, deviceScaleFactor: 2, timezoneId: "Europe/Ljubljana", locale: "en-GB" });

type Id = "daily_distance" | "daily_places" | "daily_close_loop" | "weekly_explore_5_days" | "daily_distance_twice" | "daily_distance_once" | "daily_places_passed" | "daily_places_once"
  | "daily_two_loops" | "daily_loop_places" | "weekly_distance" | "weekly_places" | "weekly_loops";
type Progress = Partial<Record<Id, number | "claimed">>;
const GOALS: Record<Id, Omit<Goal, "progress" | "status" | "claimedAt" | "modes">> = {
  daily_distance: { id: "daily_distance", title: "Daily distance", subtitle: "Walk 3 km, run 4 km or ride 10 km. Mixed activities add up.", metric: "effort_distance", target: 3000, xp: 40, coins: 10, icon: "boot" },
  daily_places: { id: "daily_places", title: "Discover 20 new places", subtitle: "Or revisit known ground: 5 revisited places count as 1 new.", metric: "effort_places", target: 20, xp: 60, coins: 18, icon: "compass" },
  daily_close_loop: { id: "daily_close_loop", title: "Close one loop", subtitle: "Capture ground with a closed route", metric: "captures", target: 1, xp: 80, coins: 10, icon: "loop" },
  weekly_explore_5_days: { id: "weekly_explore_5_days", title: "Explore on 5 days", subtitle: "One adventure a day is enough", metric: "active_days", target: 5, xp: 180, coins: 40, icon: "calendar" },
  // The goals that take turns, as supabase/migrations/202701110001_goal_turns.sql sends them.
  daily_distance_twice: { id: "daily_distance_twice", title: "Walk 1.5 km twice", subtitle: "Or run 2 km or ride 5 km, each time.", metric: "outings", target: 2, xp: 40, coins: 10, icon: "steps" },
  daily_distance_once: { id: "daily_distance_once", title: "2.4 km in one go", subtitle: "Walk 2.4 km, run 3.2 km or ride 8 km in one adventure.", metric: "longest_effort", target: 2400, xp: 40, coins: 10, icon: "signpost" },
  daily_places_passed: { id: "daily_places_passed", title: "Pass 60 places", subtitle: "New or old. Each place counts once in every adventure.", metric: "places_passed", target: 60, xp: 60, coins: 18, icon: "map" },
  daily_places_once: { id: "daily_places_once", title: "12 places in one go", subtitle: "In one adventure. 5 revisited places count as 1 new.", metric: "best_places", target: 12, xp: 60, coins: 18, icon: "binoculars" },
  daily_two_loops: { id: "daily_two_loops", title: "Close 2 loops", subtitle: "In one adventure or in two.", metric: "loops", target: 2, xp: 80, coins: 10, icon: "loops" },
  daily_loop_places: { id: "daily_loop_places", title: "Loop 15 places", subtitle: "Places inside your loops, also ones you already own.", metric: "looped_places", target: 15, xp: 80, coins: 10, icon: "land" },
  weekly_distance: { id: "weekly_distance", title: "Walk 15 km", subtitle: "Or run 20 km or ride 50 km. Mixed activities add up.", metric: "effort_distance", target: 15_000, xp: 180, coins: 40, icon: "boot" },
  weekly_places: { id: "weekly_places", title: "Explore 100 places", subtitle: "5 revisited places count as 1 new.", metric: "effort_places", target: 100, xp: 180, coins: 40, icon: "compass" },
  weekly_loops: { id: "weekly_loops", title: "Close 5 loops", subtitle: "In as many adventures as you like.", metric: "loops", target: 5, xp: 180, coins: 40, icon: "loop" },
};
const FIRST: readonly Id[] = ["daily_distance", "daily_places", "daily_close_loop", "weekly_explore_5_days"];
/** The four goals of a day and its week; the last one named is the week's. */
function goalsView(progress: Progress, yesterday: Progress = {}, serverNow = now, ids: readonly Id[] = FIRST): GoalsView {
  const goal = (id: Id, value: number | "claimed" = 0): Goal => {
    const { target } = GOALS[id];
    const done = value === "claimed" ? target : value;
    const status: GoalStatus = value === "claimed" ? "claimed" : done >= target ? "complete" : "in_progress";
    return { ...GOALS[id], modes: null, progress: done, status, claimedAt: value === "claimed" ? now - 60_000 : null };
  };
  const daily = ids.slice(0, 3);
  const weekly = ids[3];
  return {
    version: "test", serverNow, graceMs: DAY,
    windows: [
      { cadence: "daily", start: today, end: today + DAY, claimUntil: today + 2 * DAY, current: true, goals: daily.map((id) => goal(id, progress[id])) },
      { cadence: "daily", start: today - DAY, end: today, claimUntil: today + DAY, current: false, goals: FIRST.slice(0, 3).map((id) => goal(id, yesterday[id])) },
      { cadence: "weekly", start: week, end: week + 7 * DAY, claimUntil: week + 8 * DAY, current: true, goals: [goal(weekly, progress[weekly])] },
    ],
  };
}
/** 2.1 of 3 km, 15 of 20 places, no loop, 3 of 5 days. */
const RUNNING: Progress = { daily_distance: 2100, daily_places: 15, daily_close_loop: 0, weekly_explore_5_days: 3 };

type World = {
  goals: GoalsView;
  history: HistoryEntry[];
  progression: Partial<ProgressionView>;
  /** The answer to a claim, or null when nothing answers. */
  claim: object | null;
  claims: number;
  offline: boolean;
};

/** A registered account whose goals and progression are answered from `world`. */
async function start(page: Page, options: { gps?: "forbid" | "walk"; largeText?: boolean; reduceMotion?: boolean } = {}) {
  page.setDefaultTimeout(20_000);
  // The web tab bar already holds the home indicator's space.
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  if (options.gps === "walk") await page.context().grantPermissions(["geolocation"]);
  if (options.reduceMotion) await page.emulateMedia({ reducedMotion: "reduce" });
  await stubGps(page, options.gps ?? "forbid");
  // An adventure waiting to sync is kept in the phone's database.
  if (options.gps === "walk") await bridgeWalkDatabase(page);
  const world: World = { goals: goalsView(RUNNING), history: [], progression: {}, claim: null, claims: 0, offline: false };
  const rpc = (name: string, answer: () => object | Promise<object>) =>
    page.route(`**/rest/v1/rpc/${name}`, async (route) => {
      if (world.offline) return route.abort("internetdisconnected");
      return route.fulfill({ json: await answer() });
    });
  const wearing = {
    head: "gold_cap", outfit: "trail_jacket", pack: "daypack", base: "masculine", skin: "sand", hair: "short", hairColour: "umber", eyes: "brown",
    facialHair: "none", detail: "none", updatedAt: now - DAY, backdrop: "sunward", styles: {}, title: null, frame: null, headAt: null, outfitAt: null, packAt: null,
  } as unknown as ProgressionView["appearance"];
  await rpc("goals_view", () => world.goals);
  await rpc("goals_history", () => ({ entries: world.history }));
  await rpc("pieces_view", () => ({
    status: "ok", version: "test", serverNow: now, xp: 17_705, level: 19, items: [], inventory: [], appearance: wearing,
    days: { loopkeeper: 19, pathfinder: 36, wayfarer: 7 }, today: { day: today / DAY, places: 0, effortM: 0, loop: false, paths: [], adventures: [] },
    honors: [], pin: { objective: "loopkeeper:20", pinnedAt: now }, receipts: [], history: [], unlocks: [], crest: null, unknownLoops: false, ...world.progression,
  }));
  await rpc("pet_view", () => ({ status: "ok", version: "test", serverNow: now, xp: 17_705, level: 19, pets: [{ id: "unicorn", unlockLevel: 5, ownedAt: now - DAY }], equipped: "unicorn", revision: 1, receipts: [], trip: null }));
  await page.route("**/rest/v1/rpc/economy_state", (route) => (world.offline ? route.abort("internetdisconnected") : route.continue()));
  await rpc("reward_ack", () => ({ status: "ok", through: 0 }));
  await routeClaim(page, world);
  await register(page);
  return world;
}
const routeClaim = (page: Page, world: World) =>
  page.route("**/rest/v1/rpc/goal_claim", async (route) => {
    world.claims++;
    return world.claim ? route.fulfill({ json: world.claim }) : route.abort("internetdisconnected");
  });

const visible = (page: Page, id: string) => page.getByTestId(id).filter({ visible: true });
async function shot(page: Page, name: string) {
  if (!out) return;
  // The marker may still be walking to a new camp, for three seconds at most.
  await page.waitForTimeout(4_500);
  await page.screenshot({ path: `${out}/${name}.png` });
}
async function open(page: Page, path: string, ready: string) {
  await page.goto(path);
  await expect(visible(page, ready).first()).toBeVisible({ timeout: 30_000 });
}
/** The ground of a control: the board's wood, the same as the app's `places.wood`, or the cave's own dark. */
const WOOD = "rgb(58, 32, 24)", CAVE = "rgb(14, 16, 36)";
const ground = (page: Page, id: string, expected: string) => expect(visible(page, id).first()).toHaveCSS("background-color", expected);
/** Where every goal hangs. Finishing and collecting must not move one. */
const places = (page: Page) => visible(page, "goals-now").locator('[data-testid^="goal-"], [data-testid="goals-pinned"]').evaluateAll((notes) =>
  Object.fromEntries(notes.map((note) => [note.getAttribute("data-testid")!, note.getBoundingClientRect()] as const).map(([id, box]) => [id, [Math.round(box.left), Math.round(box.top)]])));
const TODAY = ["goal-daily_distance", "goal-daily_places", "goal-daily_close_loop"];
/** Today's notes stand under each other, with the week beside them and the pin under everything. */
async function besideEachOther(page: Page) {
  const at = await places(page);
  const [first, second, third, week, pin] = [...TODAY, "goal-weekly_explore_5_days", "goals-pinned"].map((id) => at[id]);
  expect(new Set([first[0], second[0], third[0]]).size).toBe(1);
  expect(first[1] < second[1] && second[1] < third[1]).toBe(true);
  expect(week[0]).toBeGreaterThan(first[0] + 100);
  expect(Math.abs(week[1] - first[1])).toBeLessThanOrEqual(1);
  if (pin) expect(pin[1]).toBeGreaterThan(third[1] + 100);
  return at;
}
const paid = (xp: number, coins: number, total: number, level: number) => ({ status: "ok", goalId: "daily_places", windowStart: today, xp, coins, totals: { xp: total, level, balance: 340 }, replayed: false });

test("GOALS-05 board: today's goals, first day, several ready, done and offline", async ({ page }) => {
  test.setTimeout(240_000);
  const world = await start(page);
  await open(page, "/goals", "goals-now");
  await expect(visible(page, "goal-daily_places")).toContainText("15 / 20");
  const at = await besideEachOther(page);
  await expect(page.getByRole("heading", { name: /^Today, 6 hours 1\d minutes left$/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^This week, / })).toBeVisible();
  await expect(visible(page, "goal-daily_places")).toHaveAccessibleName(/^Explore 20 places, .*15 \/ 20, 6h 1\dm left, reward 60 XP and 18 coins$/);
  await expect(visible(page, "goal-weekly_explore_5_days").getByRole("button", { name: /^Explore on 5 days, 3 of 5 days, .* left, reward 180 XP and 40 coins$/ })).toBeVisible();
  await shot(page, "01");

  world.goals = goalsView({});
  world.progression = { pin: null };
  await open(page, "/goals", "goals-now");
  await expect(visible(page, "goal-daily_distance")).toContainText("0%");
  await expect(visible(page, "goals-pinned")).toHaveCount(0);
  await shot(page, "02");

  // A finished goal turns gold where it hangs. Nothing else moves.
  world.goals = goalsView({ ...RUNNING, daily_places: 20 });
  world.progression = {};
  await open(page, "/goals", "goals-now");
  await expect(visible(page, "goal-daily_places")).toContainText("Finished");
  await expect(visible(page, "goal-daily_places").getByTestId("collect-daily_places")).toBeVisible();
  expect(await places(page)).toEqual(at);
  await shot(page, "03");

  // The week is finished: its button is under the view.
  world.goals = goalsView({ ...RUNNING, weekly_explore_5_days: 5 });
  await open(page, "/goals", "goals-now");
  await expect(visible(page, "goal-weekly_explore_5_days").getByTestId("collect-weekly_explore_5_days")).toBeVisible();
  await expect.poll(() => places(page)).toEqual(at);
  await shot(page, "03-week");

  // What is left from yesterday hangs above everything.
  world.goals = goalsView(RUNNING, { daily_distance: 3000 });
  await open(page, "/goals", "goals-now");
  const strip = visible(page, "goal-daily_distance").first();
  await expect(strip).toContainText(/Yesterday .* 6h 1\dm left/);
  await expect(strip.getByTestId("collect-daily_distance")).toBeVisible();
  await expect(visible(page, "goal-daily_distance")).toHaveCount(2);
  expect((await strip.boundingBox())!.y).toBeLessThan((await visible(page, "goal-daily_places").boundingBox())!.y - 150);
  await shot(page, "04");

  // Collected notes are torn, in their own place.
  world.goals = goalsView({ daily_distance: "claimed", daily_places: "claimed", daily_close_loop: "claimed", weekly_explore_5_days: 4 });
  await open(page, "/goals", "goals-now");
  for (const id of TODAY) await expect(visible(page, id)).toHaveAccessibleName(/, collected, reward \d+ XP and \d+ coins$/);
  await expect(visible(page, "goal-daily_distance")).toContainText("Collected");
  expect(await places(page)).toEqual(at);
  await shot(page, "05");
  world.goals = goalsView({ daily_distance: "claimed", daily_places: "claimed", daily_close_loop: 0, weekly_explore_5_days: "claimed" });
  await open(page, "/goals", "goals-now");
  await expect(visible(page, "goal-weekly_explore_5_days")).toContainText("Collected");
  await expect.poll(() => places(page)).toEqual(at);
  await shot(page, "05-week");

  // Offline after a load keeps the last answer and says so; "Try again" brings the board back.
  world.goals = goalsView(RUNNING);
  await open(page, "/goals", "goals-now");
  await expect(visible(page, "goal-daily_places")).toContainText("15 / 20");
  world.offline = true;
  // Coming back to the app asks the server again.
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(visible(page, "goals-offline")).toBeVisible();
  await expect(visible(page, "goal-daily_places")).toContainText("15 / 20");
  await shot(page, "07");
  world.offline = false;
  await visible(page, "goals-offline").getByRole("button", { name: "Try again" }).click();
  await expect(visible(page, "goals-offline")).toHaveCount(0);

  world.offline = true;
  await open(page, "/goals", "economy-state");
  await expect(visible(page, "economy-state")).toContainText("Can’t reach Wayborn");
  await shot(page, "08");
});

test("GOALS-05 collect: one tap, no second payment, and what is shown when nothing answers", async ({ page }) => {
  test.setTimeout(240_000);
  const world = await start(page);
  world.goals = goalsView({ ...RUNNING, daily_places: 20 });
  world.progression = { xp: 17_705 };
  await open(page, "/goals", "goals-now");
  // No answer says nothing about the reward: nothing tears and it can be tried again.
  await visible(page, "collect-daily_places").click();
  await expect(visible(page, "goal-daily_places")).toContainText("Couldn’t collect");
  await expect(visible(page, "goal-daily_places").getByRole("button", { name: /Couldn’t reach Wayborn\. Try again\. A reward is never paid twice\./ })).toBeVisible();
  await expect(visible(page, "collect-daily_places")).toHaveText("Try again");
  await expect(visible(page, "collected-screen")).toHaveCount(0);
  await shot(page, "10");

  // The next answer pays. Two fast taps ask once.
  world.claims = 0;
  world.claim = paid(60, 18, 17_765, 19);
  await visible(page, "collect-daily_places").dblclick();
  world.goals = goalsView({ ...RUNNING, daily_places: "claimed" });
  const collected = visible(page, "collected-screen");
  await expect(collected).toBeVisible();
  expect(world.claims).toBe(1);
  await expect(collected).toContainText("+60 XP");
  await expect(collected).toContainText("+18 coins");
  await expect(collected).toContainText("1,235 XP to level 20");
  await shot(page, "15");
  await collected.getByRole("button", { name: "Done", exact: true }).click();
  await expect(visible(page, "goal-daily_places")).toContainText("Collected");
  await expect(visible(page, "collect-daily_places")).toHaveCount(0);

  // From the note itself, across a level: the level's own rewards are apart, and no second receipt opens over it.
  world.goals = goalsView({ ...RUNNING, daily_places: 20 });
  world.progression = { xp: 18_980 };
  await open(page, `/goals/daily_places?window=${today}`, "goal-screen");
  await expect(visible(page, "goal-screen")).toContainText("All 20 credits confirmed.");
  await expect(page.getByRole("button", { name: "What counts?" })).toHaveCount(0);
  await shot(page, "14");
  world.claim = null;
  await page.getByRole("button", { name: "Collect", exact: true }).click();
  await expect(visible(page, "goal-screen").getByRole("alert")).toContainText("Couldn’t reach Wayborn.");
  await shot(page, "14-failed");
  const origin = `goal:daily_places:${today}`;
  const grant = (seq: number, key: string, kind: Grant["kind"], ref: string, coins: number): Grant => ({ seq, key, kind, ref, coins, origin, grantedAt: now });
  world.progression = {
    xp: 19_040, level: 20, inventory: [{ itemId: "ridgeline_jacket", source: "level", acquiredAt: now }],
    receipts: [grant(1, "level:20:coins", "coins", "20", 5), grant(2, "level:20:item", "item", "ridgeline_jacket", 0)],
  };
  world.claim = paid(60, 18, 19_040, 20);
  await page.getByRole("button", { name: "Try again to collect" }).click();
  await expect(visible(page, "collected-level-reward")).toContainText("Level 20");
  await expect(visible(page, "collected-level-reward")).toContainText("+5 coins");
  await expect(visible(page, "collected-level-reward")).toContainText("Ridgeline jacket");
  await expect(page.getByTestId("receipt-screen")).toHaveCount(0);
  await shot(page, "16");

  // Leaving while the server still answers: nothing opens over the board, and the level's own receipt comes as usual.
  world.goals = goalsView({ ...RUNNING, daily_places: 20 });
  world.progression = { xp: 18_980 };
  await open(page, "/goals", "goals-now");
  await visible(page, "goal-daily_places").getByRole("button", { name: /^Explore 20 places/ }).click();
  let answer = () => {};
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/rest/v1/rpc/goal_claim", async (route) => {
    await held;
    return route.fulfill({ json: paid(60, 18, 19_040, 20) });
  });
  await visible(page, "goal-screen").getByTestId("collect-reward").click();
  await visible(page, "goal-screen").getByRole("button", { name: "Back", exact: true }).click();
  world.goals = goalsView({ ...RUNNING, daily_places: "claimed" });
  world.progression = {
    xp: 19_040, level: 20, inventory: [{ itemId: "ridgeline_jacket", source: "level", acquiredAt: now }],
    receipts: [grant(1, "level:20:coins", "coins", "20", 5), grant(2, "level:20:item", "item", "ridgeline_jacket", 0)],
  };
  answer();
  await expect(page.getByTestId("receipt-screen")).toBeVisible();
  await expect(page.getByTestId("collected-screen")).toHaveCount(0);
  await page.unroute("**/rest/v1/rpc/goal_claim");
  await routeClaim(page, world);

  // The server refuses for good: the reason stays and there is nothing to press again.
  world.progression = {};
  world.goals = goalsView({ ...RUNNING, daily_places: 20 });
  await open(page, "/goals", "goals-now");
  world.claim = { status: "window_closed" };
  await visible(page, "collect-daily_places").click();
  await expect(visible(page, "goal-daily_places")).toContainText("The time to collect this reward has passed.");
  await expect(visible(page, "collect-daily_places")).toHaveCount(0);
  await shot(page, "10-closed");
});

test("GOALS-05 notes and history: daily, weekly, ended, collected this week, nothing yet", async ({ page }) => {
  test.setTimeout(240_000);
  const world = await start(page);
  await open(page, `/goals/daily_places?window=${today}`, "goal-screen");
  await expect(visible(page, "goal-progress")).toHaveText("15 / 20");
  await expect(visible(page, "goal-rules")).toHaveCount(0);
  await shot(page, "12");
  await open(page, `/goals/weekly_explore_5_days?window=${week}`, "goal-screen");
  await expect(visible(page, "goal-progress")).toHaveText("3 / 5 days");
  await page.getByRole("button", { name: "What counts?" }).click();
  await expect(visible(page, "goal-rules")).toContainText("Confirmed adventures only");
  await shot(page, "13");
  world.goals = goalsView(RUNNING, {}, today + 2 * DAY + 3_600_000);
  await open(page, `/goals/daily_places?window=${today}`, "goal-screen");
  await expect(visible(page, "goal-screen")).toContainText("This goal has ended");
  await expect(page.getByRole("button", { name: "Collect", exact: true })).toHaveCount(0);
  await shot(page, "17");

  world.goals = goalsView(RUNNING);
  await open(page, "/goals/history", "history-screen");
  await expect(visible(page, "history-screen")).toContainText("Nothing here yet.");
  await shot(page, "19");
  const entry = (goalId: string, title: string, windowStart: number, xp: number, coins: number): HistoryEntry =>
    ({ goalId, cadence: "daily", windowStart, windowEnd: windowStart + DAY, title, status: "claimed", xp, coins, progress: 20, target: 20, claimedAt: windowStart + DAY });
  world.history = [entry("daily_places", "Discover 20 new places", week + DAY, 60, 18), entry("daily_distance", "Daily distance", week, 40, 10)];
  await open(page, "/goals/history", "history-screen");
  await expect(visible(page, "history-xp")).toContainText("+100");
  await expect(visible(page, "history-screen").getByRole("tablist")).toHaveCSS("background-color", WOOD);
  await expect(visible(page, "history-daily_places-claimed")).toHaveAccessibleName(/, Collected, 60 XP and 18 coins$/);
  await shot(page, "18");
});

test("GOALS mastery and trials: signs, a path, the crest", async ({ page }) => {
  test.setTimeout(240_000);
  const world = await start(page);
  await open(page, "/goals", "goals-now");
  await ground(page, "goal-history", WOOD);
  await page.getByRole("tab", { name: "Mastery", exact: true }).click();
  for (const id of ["goal-history", "mastery-help", "open-mastery-how"]) await ground(page, id, WOOD);
  await expect(visible(page, "path-loopkeeper")).toHaveAccessibleName("Loopkeeper. Close a valid loop. 19 / 20 days, next Meridian mantle, pinned");
  await expect(visible(page, "path-pathfinder")).toContainText("36 / 50 days");
  await shot(page, "20");
  await visible(page, "path-loopkeeper").click();
  await expect(visible(page, "path-today")).toContainText("Today: close a valid loop");
  await ground(page, "path-help", WOOD);
  await expect(page.getByRole("button", { name: "Remove pin" })).toBeVisible();
  await shot(page, "22");
  for (const [path, ready, name] of [["/goals/rewards/loopkeeper", "path-rewards-screen", "r15"], ["/goals/mastery-how", "mastery-how-screen", "r49"], ["/goals/mastery/pathfinder", "path-screen", "r65"],
    ["/goals/mastery/wayfarer", "path-screen", "r66"], ["/goals/what-counts", "trial-rules-screen", "rG05"], ["/goals/trial", "trial-screen", "23-pushed"]]) {
    await open(page, path, ready);
    await shot(page, name);
  }
  world.progression = { days: { loopkeeper: 0, pathfinder: 0, wayfarer: 0 }, pin: null };
  await open(page, "/goals", "goals-now");
  await page.getByRole("tab", { name: "Mastery", exact: true }).click();
  await expect(visible(page, "path-wayfarer")).toContainText("0 / 1 day");
  await shot(page, "21");

  const walk = (distanceM: number, places: number, loop: boolean, finishedAt: number) => ({ mode: "walk" as const, finishedAt, distanceM, places, loop, trialMet: false });
  world.progression = { pin: null, today: { day: today / DAY, places: 20, effortM: 3200, loop: true, paths: ["loopkeeper", "pathfinder", "wayfarer"], adventures: [walk(1800, 12, true, now - 7_200_000), walk(1400, 8, false, now - 3_600_000)] } };
  await open(page, "/goals", "goals-now");
  await page.getByRole("tab", { name: "Trials", exact: true }).click();
  await expect(visible(page, "trial-requirements")).toContainText("Walk 3 km, run 4 km or cycle 10 km");
  for (const id of ["goal-history", "trial-help"]) await ground(page, id, CAVE);
  await shot(page, "23");
  await visible(page, "open-trial-result").click();
  await expect(visible(page, "trial-walks")).toBeVisible();
  await shot(page, "r16");
  world.progression = { pin: null, honors: ["trial:triple_compass"], crest: { mode: "walk", finishedAt: now, distanceM: 3200, newPlaces: 21, revisits: 5, takenCells: 7, guildProtected: 0 } };
  await open(page, "/goals", "goals-now");
  await page.getByRole("tab", { name: "Trials", exact: true }).click();
  await expect(visible(page, "trial-earned")).toHaveText("Crest earned");
  await expect(visible(page, "trial-requirements")).toContainText("22");
  await shot(page, "24");
});

test("GOALS opens from the Map, which counts the rewards that are ready", async ({ page }) => {
  test.setTimeout(120_000);
  const world = await start(page);
  await open(page, "/", "map-goals");
  await expect(visible(page, "map-goals")).toHaveAccessibleName("Goals");
  world.goals = goalsView({ ...RUNNING, daily_places: 20 });
  await open(page, "/", "map-goals");
  await expect(visible(page, "map-goals")).toHaveAccessibleName("Goals, 1 reward ready to collect");
  await shot(page, "map");
  await visible(page, "map-goals").click();
  await expect(visible(page, "collect-daily_places")).toBeVisible();
  await expect(visible(page, "tab-bar")).toHaveCount(0);
  await shot(page, "from-map");
  await visible(page, "goals-screen").getByRole("button", { name: "Back", exact: true }).click();
  await expect(visible(page, "map-goals")).toBeVisible();
});

test("GOALS board during an adventure, then with its places waiting to sync", async ({ page }) => {
  test.setTimeout(240_000);
  const world = await start(page, { gps: "walk" });
  await page.route("**/functions/v1/expeditions/**", (route) => route.abort("internetdisconnected"));
  await startAdventure(page);
  // The notice board stays on the Map while recording and says when this walk counts (design/places map 11).
  await visible(page, "map-goals").click();
  await expect(visible(page, "goals-screen")).toContainText("This walk counts after you finish.");
  await expect(visible(page, "goal-daily_places")).toContainText("15 / 20");
  await expect(visible(page, "active-adventure-banner")).toBeVisible();
  await shot(page, "09");
  await page.goBack();
  await expect(visible(page, "map-goals")).toBeVisible();
  await page.getByRole("tab", { name: "Profile", exact: true }).click();
  await visible(page, "open-collection").click();
  await visible(page, "open-mastery-gear").click();
  await page.getByRole("tab", { name: "Mastery", exact: true }).click();
  await expect(visible(page, "mastery-recording")).toHaveText("Progress updates after confirmation.");
  await expect(visible(page, "open-mastery-how")).toHaveCount(0);
  await shot(page, "r58");
  await page.goBack();
  await page.getByRole("tab", { name: "Map", exact: true }).click();
  await finishFromMap(page);
  world.goals = goalsView({ ...RUNNING, daily_places: 12 });
  await page.goto("/goals");
  // The saved adventure's place is shown apart and never counted.
  await expect(visible(page, "goal-daily_places")).toContainText(/\+\d+ to sync/, { timeout: 30_000 });
  await expect(visible(page, "goal-daily_places")).toContainText("12 / 20");
  await shot(page, "06");
});

test("GOALS board with large text and Reduce Motion", async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    (globalThis as { __waybornTestLargeText?: boolean }).__waybornTestLargeText = true;
  });
  const world = await start(page, { reduceMotion: true });
  world.goals = goalsView(RUNNING);
  await open(page, "/goals", "goals-now");
  await expect(visible(page, "goals-pinned")).toBeVisible();
  // One column: today, the week with its wide view, then the pin. Every note starts at the same edge.
  const down = Object.entries(await places(page)).sort((a, b) => a[1][1] - b[1][1]).map(([id]) => id);
  expect(down).toEqual([...TODAY, "goal-weekly_explore_5_days", "goals-pinned"]);
  const left = await visible(page, "goals-now").locator('[data-testid^="goal-"]').evaluateAll((notes) => new Set(notes.map((note) => Math.round(note.getBoundingClientRect().left))).size);
  expect(left).toBe(1);
  // The browser has no text size setting: grow the board's text itself by 40 %, as the largest ordinary setting does.
  await visible(page, "goals-now").evaluate((board) => {
    for (const text of board.querySelectorAll<HTMLElement>("[dir]")) {
      const style = getComputedStyle(text);
      const [size, line] = [parseFloat(style.fontSize), parseFloat(style.lineHeight)];
      text.style.fontSize = `${size * 1.4}px`;
      text.style.lineHeight = `${line * 1.4}px`;
    }
  });
  await shot(page, "11");
  await visible(page, "goals-pinned").scrollIntoViewIfNeeded();
  await shot(page, "11-down");
  // Collecting fades the lower half instead of dropping it.
  world.goals = goalsView({ ...RUNNING, daily_places: 20 });
  world.claim = paid(60, 18, 17_765, 19);
  await open(page, "/goals", "goals-now");
  await visible(page, "collect-daily_places").click();
  await expect(visible(page, "collected-screen")).toBeVisible();
});

test("GOALS-14: the board tears only after the server has paid, and each week has its own land", async ({ page }) => {
  test.setTimeout(240_000);
  const world = await start(page);
  world.goals = goalsView({ ...RUNNING, daily_places: 20 });
  await open(page, "/goals", "goals-now");
  const note = visible(page, "goal-daily_places");
  await expect(note).toBeVisible();
  const before = await places(page);
  let answer = () => {};
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/rest/v1/rpc/goal_claim", async (route) => {
    await held;
    world.goals = goalsView({ ...RUNNING, daily_places: "claimed" });
    return route.fulfill({ json: paid(60, 18, 17_765, 19) });
  });
  await visible(page, "collect-daily_places").click();
  await expect(visible(page, "collect-daily_places")).toHaveText("Collecting");
  await page.waitForTimeout(600);
  await expect(note).toContainText("Finished");
  await expect(note).not.toContainText("Collected");
  await shot(page, "14-collecting");
  answer();
  await expect(visible(page, "goal-daily_places")).toContainText("Collected", { timeout: 5_000 });
  // The tear itself, as fast as the browser can be photographed.
  if (out) for (let i = 1; i <= 8; i++) await page.screenshot({ path: `${out}/tear-${i}.png`, scale: "css" });
  await visible(page, "collected-screen").getByRole("button", { name: "Done", exact: true }).click();
  await expect(visible(page, "goal-daily_places")).toContainText("Collected");
  await expect(visible(page, "collect-daily_places")).toHaveCount(0);
  expect(await places(page)).toEqual(before);
  await page.unroute("**/rest/v1/rpc/goal_claim");
  await routeClaim(page, world);

  // The other three weeks: the goal's own words, its figure and where its next sign stands.
  const weeks = [
    [["daily_distance_twice", "daily_places_passed", "daily_two_loops", "weekly_distance"], { daily_distance_twice: 1, daily_places_passed: 42, daily_two_loops: 1, weekly_distance: 9600 }, "Walk 15 km", "64%", "12", /^Walk 15 km, 64 percent, /],
    [["daily_distance_once", "daily_places_once", "daily_loop_places", "weekly_places"], { daily_distance_once: 912, daily_places_once: 8, daily_loop_places: 0, weekly_places: 48 }, "Explore 100 places", "48%", "60", /^Explore 100 places, 48 of 100 places, /],
    [["daily_distance", "daily_places_once", "daily_two_loops", "weekly_loops"], { daily_distance: 2100, daily_places_once: 8, daily_two_loops: 1, weekly_loops: 4 }, "Close 5 loops", "4 / 5", "5", /^Close 5 loops, 4 of 5 loops, /],
  ] as const;
  for (const [index, [ids, progress, title, figure, sign, name]] of weeks.entries()) {
    world.goals = goalsView(progress, {}, now, ids);
    await open(page, "/goals", "goals-now");
    const view = visible(page, `goal-${ids[3]}`);
    await expect(view).toContainText(title);
    await expect(view).toContainText(figure);
    await expect(view.getByText(sign, { exact: true })).toBeVisible();
    await expect(view.getByRole("button", { name })).toBeVisible();
    await shot(page, `week-${index + 2}`);
  }
  await expect(visible(page, "goal-daily_places_once")).toHaveAccessibleName(/^12 places in one go, 8 \/ 12, /);
  await expect(visible(page, "goal-daily_two_loops")).toContainText("1 / 2");

  // A new camp: the marker walks to it once, the first time the board opens after it counts.
  const marker = async () => (await visible(page, "week-marker").boundingBox())!;
  world.goals = goalsView({ weekly_loops: 2 }, {}, now, ["daily_distance", "daily_places", "daily_close_loop", "weekly_loops"]);
  await page.evaluate(() => { for (const key of Object.keys(localStorage)) if (key.startsWith("wayborn.week-camp.")) localStorage.removeItem(key); });
  await open(page, "/goals", "goals-now");
  const second = await marker();
  world.goals = goalsView({ weekly_loops: 3 }, {}, now, ["daily_distance", "daily_places", "daily_close_loop", "weekly_loops"]);
  await open(page, "/goals", "goals-now");
  await expect.poll(async () => Math.abs((await marker()).y - second.y), { intervals: [50] }).toBeLessThan(3);
  await expect.poll(async () => second.y - (await marker()).y, { timeout: 5_000 }).toBeGreaterThan(20);
  await page.waitForTimeout(1_500);
  const third = await marker();
  await shot(page, "new-tent");
  await open(page, "/goals", "goals-now");
  await expect(visible(page, "week-marker")).toBeVisible();
  expect(Math.abs((await marker()).y - third.y)).toBeLessThan(1);

  // The opened goals say what counts, and the history names goals that are not today's.
  world.goals = goalsView({ daily_distance_twice: 1, daily_places_passed: 42 }, {}, now, weeks[0][0]);
  await open(page, `/goals/daily_distance_twice?window=${today}`, "goal-screen");
  await expect(visible(page, "goal-screen")).toContainText("or run 2 km or cycle 5 km, each time");
  await page.getByRole("button", { name: "What counts?" }).click();
  await expect(visible(page, "goal-rules")).toContainText("Walk 1.5 km, run 2 km or cycle 5 km, in each of 2 adventures.");
  await shot(page, "goal-twice");
  await open(page, `/goals/weekly_distance?window=${week}`, "goal-screen");
  await expect(visible(page, "goal-screen")).toContainText("or run 20 km or cycle 50 km");
  await shot(page, "goal-week-distance");
  world.history = [{ goalId: "daily_loop_places", cadence: "daily", windowStart: week, windowEnd: week + DAY, title: "Loop 15 places", status: "claimed", xp: 80, coins: 10, progress: 19, target: 15, claimedAt: week + DAY, metric: "looped_places", icon: "land" }];
  await open(page, "/goals/history", "history-screen");
  await expect(visible(page, "history-daily_loop_places-claimed")).toHaveAccessibleName(/^Loop 15 places, .*Collected, 80 XP and 10 coins$/);
});
