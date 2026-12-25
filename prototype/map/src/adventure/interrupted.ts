// An adventure interrupted because the app was closed, or because recording stopped (STORE-05, STORE-06): how long it can be
// continued, the session it continues from, and how the time it stopped is said. Pure.
import type { ActivityMode } from "../contracts/expedition.ts";
import { resumeDiscovery, type RecordedFix } from "../discovery.ts";
import { summarizeSamples } from "./adventureSummary.ts";
import { idleWalk, type Session } from "./foregroundWalk.ts";

/** Provisional (Ismar, 25 December 2026): goals and seasons count an adventure on the day it is finished. */
const CONTINUE_MS = 3 * 3_600_000;
/** GPS time can run a little ahead of the phone's clock. */
const CLOCK_MS = 60_000;

/** `endedAt`: the last recorded reading; null when there is none, or when this build cannot replay the adventure. */
export function canContinue(endedAt: number | null | undefined, now: number): boolean {
  return endedAt != null && now - endedAt <= CONTINUE_MS && endedAt - now <= CLOCK_MS;
}

/** The session as it stood at the last stored reading; null when nothing was recorded. */
export function restoreSession(samples: readonly RecordedFix[], mode: ActivityMode): Session | null {
  const summary = summarizeSamples(samples, mode);
  if (!summary) return null;
  return { ...idleWalk, phase: "interrupted", mode, track: summary.track, discovery: resumeDiscovery(samples, mode), lastSample: samples[samples.length - 1] };
}

const midnight = (at: number) => new Date(at).setHours(0, 0, 0, 0);

/** "today at 18:42", "yesterday at 18:42", "on Tuesday at 18:42", "on 12 December at 18:42". `clock` writes the time. */
export function stoppedWhen(at: number, now: number, clock: (at: number) => string): string {
  // Rounded, because a day with a clock change is an hour shorter or longer.
  const days = Math.round((midnight(now) - midnight(at)) / 86_400_000);
  const date = (options: Intl.DateTimeFormatOptions) => new Date(at).toLocaleDateString("en-GB", options);
  const day = days <= 0 ? "today" : days === 1 ? "yesterday" : days < 7 ? `on ${date({ weekday: "long" })}` : `on ${date({ day: "numeric", month: "long" })}`;
  return `${day} at ${clock(at)}`;
}

/** What the player's character says about an interrupted adventure, naming every choice under it. */
export function interruptedWords({ outing, endedAt, now, closed, clock }: {
  /** "walk", "run" or "ride". */
  outing: string;
  endedAt: number | null;
  now: number;
  /** The app was closed; otherwise it stayed open and only recording stopped. */
  closed: boolean;
  clock: (at: number) => string;
}): { goOn: boolean; body: string } {
  if (canContinue(endedAt, now))
    return { goOn: true, body: `${closed ? "Wayborn closed" : "Recording stopped"} at ${clock(endedAt!)}. Go on, save it, or throw it away?` };
  const what = endedAt === null ? `Wayborn closed during your ${outing}` : `Your ${outing} stopped ${stoppedWhen(endedAt, now, clock)}`;
  return { goOn: false, body: `${what}. Save it, or throw it away?` };
}

/** The question behind the trash can. `distance` is null when nothing was walked. */
export function discardWords(outing: string, distance: string | null, places: number) {
  const ground = places > 0 ? ` and its ${places === 1 ? "new place" : `${places} new places`}` : "";
  return { title: "Really throw it away?", message: `Your ${distance ? `${distance} ` : ""}${outing}${ground} will be gone for good.` };
}
