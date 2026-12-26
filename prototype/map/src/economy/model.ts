// How the economy reads on screen. Display only: balances, ownership, progress and rewards are the
// server's; nothing here computes an amount the server then trusts. Pure; no react-native.
import { formatDistance } from "../navigation/adventureBannerModel";
import { summaryDistance } from "../progressDisplay.ts";
import { wears } from "../avatar/appearance";
import { sameCharacter, type Avatar, type Wearing } from "../avatar/character";
import type { Appearance, CatalogItem, ClaimResult, CosmeticSlot, Goal, GoalWindow, GoalsView, HistoryEntry } from "./types";

export const SLOTS: readonly CosmeticSlot[] = ["head", "outfit", "pants", "shoes", "pack"];
export const SLOT_LABELS: Record<CosmeticSlot, string> = { head: "Head", outfit: "Outfit", pants: "Pants", shoes: "Shoes", pack: "Pack" };

export const grouped = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

export type ItemState = "equipped" | "owned" | "for_sale" | "locked";

export function itemState(item: CatalogItem, owned: ReadonlySet<string>, saved: Wearing): ItemState {
  if (wears(saved, { slot: item.slot, itemId: item.id })) return "equipped";
  if (owned.has(item.id)) return "owned";
  return item.price === null ? "locked" : "for_sale";
}

export const sameLook = (a: Appearance, b: Appearance) => SLOTS.every((slot) => a[slot] === b[slot]);

/** Items and character both. */
export const sameAvatar = (a: Avatar, b: Avatar) => sameLook(a, b) && sameCharacter(a, b);

/** "Gold cap · Trail jacket · Daypack" */
export function lookLabel(look: Appearance, catalog: readonly CatalogItem[]): string {
  return SLOTS.map((slot) => catalog.find((item) => item.id === look[slot])?.name ?? look[slot]).filter(Boolean).join(" · ");
}

/** Coins still needed for an item, or 0 when affordable. */
export const shortfall = (price: number, balance: number) => Math.max(0, price - balance);

/** Goals that every place of an adventure waiting to sync brings closer: new ones, and for the shared goals also revisited ones. */
export const countsPlaces = (goal: Pick<Goal, "metric">) => goal.metric === "new_cells" || goal.metric === "effort_places" || goal.metric === "places_passed";
/** Goals measured in walking metres, where running and cycling count for less (D23). */
export const countsEffort = (goal: Pick<Goal, "metric">) => goal.metric === "effort_distance" || goal.metric === "longest_effort";

/** Time left on the server's clock: "6h 12m", "4d 6h", "12m". */
export function timeLeft(end: number, serverNow: number): string {
  const minutes = Math.max(0, Math.ceil((end - serverNow) / 60_000));
  const d = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  const m = minutes % 60;
  if (d > 0) return `${d}d ${h}h`;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/** "3.0 / 3 km", "62%", "12 / 20", "3 / 5". Progress never reads past the target. */
export function progressLabel(goal: Pick<Goal, "metric" | "progress" | "target">): string {
  const done = Math.min(goal.progress, goal.target);
  // The shared distance goals count walking, running and cycling in walking-equivalent metres (D23): a percentage is the
  // honest reading. Rounded down, so an unfinished goal never reads as reached.
  if (countsEffort(goal)) return percentLabel(goal);
  if (goal.metric === "distance_m") {
    // Rounded down, so an unfinished goal never reads as reached.
    return `${(Math.floor(done / 100) / 10).toFixed(1)} / ${formatTargetKm(goal.target)} km`;
  }
  return `${grouped(done)} / ${grouped(goal.target)}`;
}
/** "64%", rounded down. */
export const percentLabel = (goal: Pick<Goal, "progress" | "target">) => `${Math.floor((Math.min(goal.progress, goal.target) / goal.target) * 100)}%`;
const formatTargetKm = (m: number) => (m % 1000 === 0 ? String(m / 1000) : (m / 1000).toFixed(1));
export { formatDistance };

/** "Firefly keeper": the lantern is the player's with this many daily goals collected. The server decides. */
export const FIREFLIES = 30;
export const FIREFLY_KEEPER = "firefly_keeper";

type AchievementProgress = { metric: string; target: number; progress: number; description: string; unlockedAt: number | null };

/** An unfinished achievement's figure ("84.6 / 100 km"), or a finished one's target ("First adventure"). */
export function achievementLine(a: AchievementProgress): string {
  const done = Math.min(a.progress, a.target);
  if (a.unlockedAt !== null) {
    const first = a.target === 1;
    if (a.metric === "adventures") return first ? "First adventure" : `${grouped(a.target)} adventures`;
    if (a.metric === "adventures_run" && first) return "First run";
    if (a.metric === "adventures_cycle" && first) return "First ride";
    if (a.metric === "captures") return first ? "First loop" : `${grouped(a.target)} loops`;
    if (a.metric === "places") return `${grouped(a.target)} places`;
    if (a.metric === "level") return `Level ${a.target}`;
    if (a.metric === "daily_goals") return `${grouped(a.target)} fireflies`;
    if (a.metric === "distance_m") return summaryDistance(a.target);
    return a.description.replace(/\.$/, "");
  }
  if (a.metric === "distance_m") return `${summaryDistance(done).replace(/ km$/, "")} / ${summaryDistance(a.target)}`;
  const value = `${grouped(done)} / ${grouped(a.target)}`;
  if (a.metric === "adventures") return `${value} adventures`;
  if (a.metric === "places") return `${value} places`;
  if (a.metric === "daily_goals") return `${value} fireflies`;
  if (a.metric === "captures") return `${value} loops`;
  if (a.metric === "level") return `Level ${value}`;
  // A target the app has no unit for keeps its full description, so nothing is guessed.
  return `${value} · ${a.description.replace(/\.$/, "")}`;
}


export type GoalCard = { goal: Goal; window: GoalWindow };

/** Metres of running and cycling that count as one walking metre in the shared distance goal (D23). */
const EFFORT = { run: 0.75, cycle: 0.3 } as const;
const km = (metres: number) => summaryDistance(metres).replace(/ km$/, "");

/** "or run 4 km or cycle 10 km": the same distance on the run and by bike. */
const otherwise = (walking: number) => `or run ${km(walking / EFFORT.run)} km or cycle ${km(walking / EFFORT.cycle)} km`;
/** "Walk 3 km, run 4 km or cycle 10 km" */
export const anyWay = (walking: number) => `Walk ${km(walking)} km, run ${km(walking / EFFORT.run)} km or cycle ${km(walking / EFFORT.cycle)} km`;
/** An outing is an adventure at least this long, in walking metres. The server decides (change 0070). */
export const OUTING_M = 1500;

/**
 * What a goal asks for. The shared distance goals name the Run and Cycle equivalents; `full`
 * adds the target where no figure is shown beside the title (claiming and the goal itself).
 */
export function goalHeading(goal: Pick<Goal, "metric" | "target" | "title" | "subtitle">, full = false): { title: string; detail: string | null } {
  if (goal.metric === "effort_distance")
    return { title: `Walk ${km(goal.target)} km`, detail: otherwise(goal.target) };
  if (goal.metric === "longest_effort") return { title: `${km(goal.target)} km in one go`, detail: otherwise(goal.target) };
  if (goal.metric === "outings")
    return { title: `Walk ${km(OUTING_M)} km ${goal.target === 2 ? "twice" : `${grouped(goal.target)} times`}`, detail: `${otherwise(OUTING_M)}, each time` };
  if (goal.metric === "places_passed") return { title: `Pass ${grouped(goal.target)} places`, detail: "New or old" };
  if (goal.metric === "best_places") return { title: `${grouped(goal.target)} places in one go`, detail: null };
  if (goal.metric === "loops") return { title: `Close ${grouped(goal.target)} loops`, detail: null };
  if (goal.metric === "looped_places") return { title: `Loop ${grouped(goal.target)} places`, detail: "Inside your loops" };
  if (goal.metric === "effort_places") return { title: full ? `Explore ${grouped(goal.target)} places` : "Explore places", detail: null };
  if (goal.metric === "captures" && goal.target === 1) return { title: "Close a loop", detail: null };
  if (goal.metric === "captures" || goal.metric === "active_days") return { title: goal.title, detail: null };
  return { title: goal.title, detail: goal.subtitle };
}

/**
 * A goal's name in Completed goals (design/journeys 50): the short task where it reads better ("Explore places",
 * "Close a loop"); the shared distance goal keeps its own name, "Daily distance", since its target varies by mode.
 */
export function historyTitle(entry: Pick<HistoryEntry, "title"> & Partial<Pick<HistoryEntry, "metric" | "target">>, goal: Pick<Goal, "metric" | "target"> | undefined): string {
  // Yesterday's goals may not be today's, so the entry's own words come first.
  const metric = entry.metric ?? goal?.metric;
  const target = entry.metric ? entry.target : goal?.target;
  if (!metric || !target || metric === "effort_distance") return entry.title;
  return goalHeading({ metric, target, title: entry.title, subtitle: "" }).title;
}

/**
 * The Goals tab: the running daily and weekly windows, plus completed but unclaimed goals of the
 * previous window while the server still accepts the claim.
 */
export function goalSections(view: GoalsView): { daily: GoalCard[]; weekly: GoalCard[]; earlier: GoalCard[] } {
  const cards = (window: GoalWindow) => window.goals.map((goal) => ({ goal, window }));
  const current = (cadence: string) => view.windows.filter((w) => w.current && w.cadence === cadence).flatMap(cards);
  return {
    daily: current("daily"),
    weekly: current("weekly"),
    earlier: view.windows.filter((w) => !w.current).flatMap(cards).filter((c) => c.goal.status === "complete"),
  };
}

export const findGoal = (view: GoalsView | null, goalId: string, windowStart: number): GoalCard | null => {
  const window = view?.windows.find((w) => w.start === windowStart && w.goals.some((g) => g.id === goalId));
  const goal = window?.goals.find((g) => g.id === goalId);
  return window && goal ? { goal, window } : null;
};

export const goalKey = ({ goal, window }: GoalCard) => `${goal.id}:${window.start}`;

/** The paper of each kind of goal on the notice board (design/places goals M01). */
export function goalPaper({ metric }: Pick<Goal, "metric">): "distance" | "places" | "loop" | "days" {
  if (countsPlaces({ metric }) || metric === "best_places") return "places";
  if (metric === "captures" || metric === "loops" || metric === "looped_places") return "loop";
  return metric === "active_days" ? "days" : "distance";
}

export type GoalBoard = {
  /** Finished goals of the windows before, the oldest deadline first. */
  earlier: GoalCard[];
  /** Today's goals and this week's, each in its own place whatever its state. */
  daily: GoalCard[];
  weekly: GoalCard[];
  /** Everything that can be collected now. */
  ready: GoalCard[];
};

/**
 * The notice board (design/places/goals/week, "The board"): today's notes beside the view of the week. A goal keeps its
 * place when it is finished and when it is collected; only what is left from an earlier window hangs above them.
 */
export function goalBoard(view: GoalsView): GoalBoard {
  const { daily, weekly, earlier } = goalSections(view);
  const byDeadline = (a: GoalCard, b: GoalCard) => a.window.claimUntil - b.window.claimUntil;
  const left = [...earlier].sort(byDeadline);
  return { earlier: left, daily, weekly, ready: [...left, ...[...daily, ...weekly].filter((card) => card.goal.status === "complete")].sort(byDeadline) };
}

/** Why a goal wasn't collected. No answer says nothing about the reward, so trying again is safe: it is never paid twice. */
export type CollectProblem = "unreachable" | "closed" | "unconfirmed";
export const collectProblem = (result: ClaimResult | null): CollectProblem =>
  !result ? "unreachable" : result.status === "window_closed" ? "closed" : "unconfirmed";

const DAY = 86_400_000;
export const weekStart = (time: number) => {
  const day = Math.floor(time / DAY);
  // 1 January 1970 was a Thursday; weeks start on Monday (UTC).
  return (day - ((day + 3) % 7)) * DAY;
};

/** GOL-05: one week of history, with totals of what was actually collected. */
export function historyWeek(entries: readonly HistoryEntry[], serverNow: number, weeksAgo: 0 | 1) {
  const from = weekStart(serverNow) - weeksAgo * 7 * DAY;
  const inWeek = entries.filter((e) => e.windowStart >= from && e.windowStart < from + 7 * DAY);
  const claimed = inWeek.filter((e) => e.status === "claimed");
  return {
    rows: inWeek.filter((e) => e.status !== "missed"),
    claimed: claimed.length,
    unclaimed: inWeek.filter((e) => e.status === "complete" || e.status === "lapsed").length,
    xp: claimed.reduce((sum, e) => sum + e.xp, 0),
    coins: claimed.reduce((sum, e) => sum + e.coins, 0),
    days: Array.from({ length: 7 }, (_, i) => {
      const start = from + i * DAY;
      const daily = inWeek.filter((e) => e.cadence === "daily" && e.windowStart === start);
      return {
        start,
        today: serverNow >= start && serverNow < start + DAY,
        future: start > serverNow,
        done: daily.filter((e) => e.status === "claimed").length,
        waiting: daily.filter((e) => e.status === "complete" || e.status === "lapsed").length,
        total: Math.max(3, daily.length),
      };
    }),
  };
}

export const HISTORY_STATUS: Record<HistoryEntry["status"], string> = {
  claimed: "Collected",
  complete: "Complete · not collected",
  lapsed: "Not collected in time",
  late: "Synced late · not eligible",
  in_progress: "In progress",
  missed: "Not reached",
};

/** The signed-in player's idempotency key for one purchase attempt. */
export const purchaseKey = (itemId: string, now: number, random: number) =>
  `${itemId.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 24)}-${now.toString(36)}-${Math.floor(random * 1e9).toString(36)}`;
