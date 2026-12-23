// Short texts the notice board and its notes share. Pure.
import { grouped, progressLabel, type GoalCard } from "./model";

/** Facts on one line of paper: "40 XP  ·  10 coins". Wide spaces, which the browser would otherwise collapse. */
export const facts = (...parts: readonly string[]) => parts.join(" \u00a0·\u00a0 ");
export const rewardText = ({ xp, coins }: { xp: number; coins: number }, plus = false) =>
  facts(`${plus ? "+" : ""}${grouped(xp)} XP`, `${plus ? "+" : ""}${grouped(coins)} coins`);

/** "01:00", or "Wed 01:00" when that is not today on this device. */
export function deadline(time: number, now: number) {
  const at = new Date(time);
  const clock = at.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  return at.toDateString() === new Date(now).toDateString() ? clock : `${at.toLocaleDateString(undefined, { weekday: "short" })} ${clock}`;
}

/** "Collect by Fri 01:00"; a goal of the window before says which one it was. */
export function collectBy({ window }: GoalCard, now: number) {
  const by = deadline(window.claimUntil, now);
  return window.current ? `Collect by ${by}` : facts(window.cadence === "daily" ? "Yesterday" : "Last week", `by ${by}`);
}

/** The count of a goal on its own: "3 / 5 days" for days. */
export const countLabel = (goal: GoalCard["goal"]) => (goal.metric === "active_days" ? `${progressLabel(goal)} days` : progressLabel(goal));
