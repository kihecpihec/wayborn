// Short texts the notice board and its notes share. Pure.
import { grouped, percentLabel, progressLabel, timeLeft, type GoalCard } from "./model";

/** Facts on one line of paper: "40 XP  ·  10 coins". Wide spaces, which the browser would otherwise collapse. */
export const facts = (...parts: readonly string[]) => parts.join(" \u00a0·\u00a0 ");
export const rewardText = ({ xp, coins }: { xp: number; coins: number }, plus = false) =>
  facts(`${plus ? "+" : ""}${grouped(xp)} XP`, `${plus ? "+" : ""}${grouped(coins)} coins`);

/** A goal left from the window before: "Yesterday · 6h 12m left". */
export const leftFrom = ({ window }: GoalCard, now: number) => facts(window.cadence === "daily" ? "Yesterday" : "Last week", `${timeLeft(window.claimUntil, now)} left`);

/** For screen readers: "2 days 6 hours left". */
export function spokenLeft(end: number, now: number) {
  const units: Record<string, string> = { d: "day", h: "hour", m: "minute" };
  const words = timeLeft(end, now).split(" ").map((part) => {
    const n = parseInt(part, 10);
    return `${n} ${units[part.slice(-1)]}${n === 1 ? "" : "s"}`;
  });
  return `${words.join(" ")} left`;
}

/** The count of a goal on its own: "3 / 5 days" for days. */
export const countLabel = (goal: Counted) => (goal.metric === "active_days" ? `${progressLabel(goal)} days` : progressLabel(goal));

type Counted = Pick<GoalCard["goal"], "metric" | "progress" | "target">;
/** The figure under the week's view, where the reward stands beside it: a count of five or fewer, or a percentage. */
export const weekFigure = (goal: Counted) => (goal.metric === "active_days" || goal.target < 10 ? progressLabel(goal) : percentLabel(goal));
/** For screen readers: "3 of 5 days", "48 of 100 places", "64 percent". */
export function spokenProgress(goal: Counted) {
  const figure = progressLabel(goal);
  if (figure.endsWith("%")) return figure.replace("%", " percent");
  const unit = goal.metric === "active_days" ? " days" : goal.metric === "loops" || goal.metric === "captures" ? " loops" : goal.metric.includes("place") ? " places" : "";
  return figure.replace(" / ", " of ") + unit;
}
