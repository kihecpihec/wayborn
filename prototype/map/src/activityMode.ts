// Activity modes and specializations as the player sees them (D13). Pure: no react-native imports, so
// Node tests load it. A specialization only preselects the next adventure's mode; it never grants a
// reward, a permission or a limit, and it never changes an adventure that was already started.
import { ACTIVITY_MODES, isActivityMode, type ActivityMode } from "./contracts/expedition.ts";

export { ACTIVITY_MODES, isActivityMode, type ActivityMode };

export const SPECIALIZATIONS = ["walker", "runner", "cyclist"] as const;
export type Specialization = (typeof SPECIALIZATIONS)[number];
/** Walker is the initial default, also when setup was skipped (SPECIALIZATION-03). */
export const DEFAULT_SPECIALIZATION: Specialization = "walker";

export const isSpecialization = (value: unknown): value is Specialization =>
  typeof value === "string" && (SPECIALIZATIONS as readonly string[]).includes(value);

const MODE_LABEL: Record<ActivityMode, string> = { walk: "Walk", run: "Run", cycle: "Cycle" };
const SPECIALIZATION_LABEL: Record<Specialization, string> = { walker: "Walker", runner: "Runner", cyclist: "Cyclist" };
const DEFAULT_MODE: Record<Specialization, ActivityMode> = { walker: "walk", runner: "run", cyclist: "cycle" };

export const modeLabel = (mode: ActivityMode) => MODE_LABEL[mode];
const OUTING: Record<ActivityMode, string> = { walk: "walk", run: "run", cycle: "ride" };
/** The adventure as a noun in copy: "your walk", "your run", "your ride" (design/journeys). */
export const outingLabel = (mode: ActivityMode) => OUTING[mode];
export const specializationLabel = (specialization: Specialization) => SPECIALIZATION_LABEL[specialization];
/** The mode preselected before an adventure starts; any supported mode can still be chosen. */
export const defaultModeFor = (specialization: Specialization) => DEFAULT_MODE[specialization];

/** Minimum distance before a pace or speed means anything; GPS noise dominates below it. */
const MIN_STATS_METERS = 50;
const MIN_STATS_SECONDS = 10;

export type ModeStat = { label: string; value: string };

/**
 * The mode's headline rate: pace in minutes per kilometre for Walk and Run, speed in kilometres per
 * hour for Cycle. It is the average over active time, so pauses and GPS gaps never lower it. Null until
 * there is enough movement to mean anything. D20 trial presentation; no reward depends on it.
 */
export function modeStat(mode: ActivityMode, meters: number, activeSeconds: number): ModeStat | null {
  if (!(meters >= MIN_STATS_METERS) || !(activeSeconds >= MIN_STATS_SECONDS)) return null;
  if (mode === "cycle") {
    return { label: "Avg speed", value: `${((meters / activeSeconds) * 3.6).toFixed(1)} km/h` };
  }
  const perKm = Math.round(activeSeconds / (meters / 1000));
  if (perKm >= 100 * 60) return null; // slower than 99:59 per km is not a pace
  return { label: "Avg pace", value: `${Math.floor(perKm / 60)}:${String(perKm % 60).padStart(2, "0")} /km` };
}
