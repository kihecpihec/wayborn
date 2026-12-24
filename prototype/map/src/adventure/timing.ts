// When an adventure began and ended, how long it moved and where it rested (design/places map 19 to 28). Pure; times
// only, never coordinates.
import { modeStat, type ActivityMode } from "../activityMode.ts";
import { formatCells, summaryDuration } from "../progressDisplay.ts";

/** One recorded stretch: from its first to its last reading. Pauses and gaps lie between two of them. */
export type Span = { from: number; to: number };

export type Timing = {
  startedAt: number;
  endedAt: number;
  /** Recorded time without pauses and gaps; null when another phone recorded it and only its start and end are known. */
  activeSeconds: number | null;
  /** The middle of the longest break as a share of the whole time; null without one that is worth showing. */
  pauseAt: number | null;
};

/** A break shorter than this is not said: it would read "0 min paused". */
const PAUSE_MS = 60_000;

/** `spans` in recording order. */
export function timingOf(spans: readonly Span[]): Timing | null {
  if (!spans.length) return null;
  const startedAt = spans[0].from;
  const endedAt = spans[spans.length - 1].to;
  let longest = 0;
  let middle = 0;
  for (let i = 1; i < spans.length; i++) {
    const gap = spans[i].from - spans[i - 1].to;
    if (gap <= longest) continue;
    longest = gap;
    middle = spans[i - 1].to + gap / 2;
  }
  const activeSeconds = spans.reduce((sum, { from, to }) => sum + Math.max(0, to - from), 0) / 1000;
  const timing = { startedAt, endedAt, activeSeconds, pauseAt: null };
  return pausedMinutes(timing) && endedAt > startedAt ? { ...timing, pauseAt: (middle - startedAt) / (endedAt - startedAt) } : timing;
}

/** Whole minutes between the start and the end that were not recorded. */
export function pausedMinutes({ startedAt, endedAt, activeSeconds }: Timing): number {
  const paused = activeSeconds === null ? 0 : endedAt - startedAt - activeSeconds * 1000;
  return paused >= PAUSE_MS ? Math.floor(paused / 60_000) : 0;
}

export const timingSeconds = ({ startedAt, endedAt, activeSeconds }: Timing) => activeSeconds ?? Math.max(0, endedAt - startedAt) / 1000;

/** The words under the middle of the line: "24 min" with "3 min paused", "Active time" or "Total time". */
export function timingWords(timing: Timing): { value: string; note: string } {
  const paused = pausedMinutes(timing);
  return {
    value: summaryDuration(timingSeconds(timing) * 1000),
    note: timing.activeSeconds === null ? "Total time" : paused ? `${summaryDuration(paused * 60_000)} paused` : "Active time",
  };
}

type Words = { value: string; label: string };
/** The average over the active time: pace on foot, speed on a ride. A dash when it is too short to say. */
export function rateFigure(mode: ActivityMode, meters: number, seconds: number | null): Words {
  return (seconds === null ? null : modeStat(mode, meters, seconds)) ?? { value: "–", label: mode === "cycle" ? "Avg speed" : "Avg pace" };
}

/** The ground an adventure brought: captured cells, else its new places. `null` places are not known yet. */
export function groundFigure({ cells, places, confirmed }: { cells: number; places: number | null; confirmed: boolean }): Words {
  if (cells > 0) return { value: formatCells(cells), label: confirmed ? "Captured" : "To capture" };
  if (places) return { value: String(places), label: places === 1 ? "New place" : "New places" };
  return places === null ? { value: "–", label: "New places" } : { value: formatCells(0), label: "Captured" };
}
