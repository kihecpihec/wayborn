// What a journal row calls an adventure (design/simplicity 06). Pure; no react-native.
import { modeLabel, type ActivityMode } from "./activityMode";

const noun: Record<ActivityMode, string> = { walk: "walk", run: "run", cycle: "ride" };

/** "Morning walk" today, "Tuesday · Run" this week, "6 Dec · Walk" before that. */
export function journalTitle(mode: ActivityMode, at: number, now = Date.now()) {
  const date = new Date(at);
  if (date.toDateString() === new Date(now).toDateString()) {
    const hour = date.getHours();
    const part = hour >= 5 && hour < 12 ? "Morning" : hour >= 12 && hour < 18 ? "Afternoon" : hour >= 18 && hour < 22 ? "Evening" : "Night";
    return `${part} ${noun[mode]}`;
  }
  const week = new Date(now);
  week.setHours(0, 0, 0, 0);
  week.setDate(week.getDate() - 6);
  const day = date.toLocaleDateString("en-GB", at >= week.getTime() ? { weekday: "long" } : { day: "numeric", month: "short" });
  return `${day}  ·  ${modeLabel(mode)}`;
}
