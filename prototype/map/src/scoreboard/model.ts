// SCOREBOARD presentation rules (scoreboard-rules-v1, design/scoreboard). Pure, so Node tests can load it.
// The phone never computes a place: it only words what the server confirmed.
import type { OwnStanding, StandingRow, StandingsSettings, StandingsView } from "./types";

const COUNTRIES: Record<string, string> = { SI: "Slovenia", AT: "Austria", HR: "Croatia", IT: "Italy", HU: "Hungary" };
export const countryName = (code: string | null | undefined) => (code ? (COUNTRIES[code.toUpperCase()] ?? code.toUpperCase()) : "No country");

export function ordinal(n: number): string {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return n + suffix;
}

/** The Settings row value: where other players can see your score. Before the agreement nothing is published. */
export function visibilitySummary(settings: Pick<StandingsSettings, "agreed" | "local" | "national"> | null | undefined): string {
  if (!settings?.agreed) return "Hidden";
  if (settings.local && settings.national) return "Local & National";
  if (settings.local) return "Local only";
  if (settings.national) return "National only";
  return "Hidden";
}

export type Scope = "local" | "national";

/** Which variant of the standings panel to draw (design S01, S05–S12, S28). */
export type PanelState =
  | "loading"
  | "offline" // the read failed: never show cached rivals or a predicted place (S08)
  | "no_round" // S12
  | "scheduled" // S12 with a start time
  | "cancelled" // S28
  | "unavailable" // S09: never partial
  | "released" // S11: your own result only
  | "suppressed" // S06: fewer than five published qualifiers
  | "board"; // S01, S02, S05, S07, S10

export function panelState(view: StandingsView | null | undefined): PanelState {
  if (view === undefined) return "loading";
  if (view === null || view.status === "invalid") return "offline";
  if (view.status === "stale") return "loading"; // the caller restarts from the first page
  if (view.status === "no_round" || view.status === "scheduled" || view.status === "cancelled" || view.status === "unavailable") return view.status;
  if (view.phase === "released") return "released";
  return view.suppressed ? "suppressed" : "board";
}

/** The pinned own row: place, points and what to do next. Only a confirmed server value is ever shown. */
export function ownLine(own: OwnStanding, scope: Scope, suppressed: boolean): { place: string; detail: string; tone: "success" | "accent" | "secondary" } {
  if (!own.qualified) {
    const n = own.neededCells;
    return { place: "–", detail: `${n} ${n === 1 ? "cell" : "cells"} to qualify`, tone: "accent" };
  }
  if (suppressed) return { place: "–", detail: "Qualified  ·  places show at 5 players", tone: "secondary" };
  if (own.rank != null) {
    if (own.rank === 1) return { place: "1", detail: "You lead", tone: "success" };
    const gap = own.gap ?? 1;
    return { place: String(own.rank), detail: `${gap} ${gap === 1 ? "pt" : "pts"} to take ${ordinal(own.rank - 1)}`, tone: "success" };
  }
  if (own.place != null)
    return { place: String(own.place), detail: "Private place", tone: "secondary" };
  return { place: "–", detail: scope === "local" ? "Not shown in Local standings" : "Not shown in National standings", tone: "secondary" };
}

/** S05, S06: the share of the qualifying cells already claimed, from the server's count; none once qualified. */
export function qualifyProgress(own: Pick<OwnStanding, "qualified" | "points" | "neededCells">): number | null {
  if (own.qualified || own.neededCells <= 0) return null;
  return Math.max(0, own.points) / (Math.max(0, own.points) + own.neededCells);
}

/** "Round 3 of 8  ·  6 days left", from the server clock so a wrong phone clock never moves a deadline. */
export function roundLine(view: StandingsView): string {
  const c = view.competition;
  if (!c) return "";
  const name = c.round ? "Round " + c.round + (c.rounds ? " of " + c.rounds : "") : "Round";
  if (view.phase === "review") return `${name}  ·  Results in review`;
  if (view.phase === "released") return `${name}  ·  Finished`;
  if (view.phase === "cancelled") return `${name}  ·  Cancelled`;
  const now = view.serverNow ?? Date.now();
  if (view.phase === "scheduled") return `${name}  ·  Starts in ${timeLeft(c.startsAt - now)}`;
  return `${name}  ·  ${timeLeft(c.endsAt - now)} left`;
}

/**
 * design/journeys S01: "Round 3 of 8" and, in gold beside a clock, "6d 4h left". Later phases say what happens
 * instead; the deadline always comes from the server clock.
 */
export function roundParts(view: StandingsView): { round: string; left: string | null } {
  const c = view.competition;
  if (!c) return { round: "", left: null };
  const name = c.round ? "Round " + c.round + (c.rounds ? " of " + c.rounds : "") : "Round";
  // S10, S11, S12, S28: the gold slot names the phase once the round isn't running.
  if (view.phase === "review") return { round: name, left: "In review" };
  if (view.phase === "released") return { round: name, left: "Finished" };
  if (view.phase === "cancelled" || view.status === "cancelled") return { round: name, left: "Cancelled" };
  if (view.phase === "scheduled" || view.status === "scheduled") return { round: name, left: "Scheduled" };
  const now = view.serverNow ?? Date.now();
  return { round: name, left: `${compactLeft(c.endsAt - now)} left` };
}

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** A 24-hour local clock time, "01:00". */
export function clockTime(ms: number): string {
  return new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
}

/** "today", "tomorrow" or the weekday of a local date relative to now. */
export function dayWord(ms: number, now: number): string {
  const day = (t: number) => {
    const d = new Date(t);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000;
  };
  const delta = day(ms) - day(now);
  if (delta === 0) return "today";
  if (delta === 1) return "tomorrow";
  return new Date(ms).toLocaleDateString("en-GB", { weekday: "long" });
}

/** S10: when a reviewed round becomes final, from the server's release time. */
export function finalLine(releaseAt: number | null | undefined, now: number): string {
  return releaseAt ? `Final ${dayWord(releaseAt, now)} at ${clockTime(releaseAt)}` : "Final after review";
}

/** S12: the scheduled round's start, from the server's start time. */
export function scheduledCopy(round: { round: number; rounds: number | null; startsAt: number }, now: number): { title: string; line: string } {
  const which = round.round === 1 ? "The first round" : `Round ${round.round}`;
  const count = round.rounds ? `Each season has ${NUMBER_WORDS[round.rounds] ?? round.rounds} rounds of 14 days.` : "Rounds last 14 days.";
  return { title: `The round starts ${dayWord(round.startsAt, now)}`, line: `${which} starts at ${clockTime(round.startsAt)}. ${count}` };
}

/** "6d 4h", "5h 12m", "9m": the two largest units, as in the S01 round line. */
export function compactLeft(ms: number): string {
  const minutes = Math.max(0, Math.floor(ms / 60_000));
  const days = Math.floor(minutes / 1440),
    hours = Math.floor((minutes % 1440) / 60);
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes % 60}m`;
  return minutes < 1 ? "<1m" : `${minutes}m`;
}

export function timeLeft(ms: number): string {
  const minutes = Math.max(0, Math.floor(ms / 60_000));
  const days = Math.floor(minutes / 1440);
  if (days >= 2) return `${days} days`;
  if (days === 1) return "1 day";
  const hours = Math.floor(minutes / 60);
  if (hours >= 1) return `${hours}h ${String(minutes % 60).padStart(2, "0")}m`;
  return minutes < 1 ? "<1m" : `${minutes}m`;
}

/** What to say after a confirmed adventure (design S22): one meaningful change, never a guess. */
export function outcomeLine(before: OwnStanding | null, after: OwnStanding, label: string): string | null {
  if (after.rank == null) return after.qualified ? null : after.neededCells > 0 && (before?.neededCells ?? 10) > after.neededCells ? `${after.neededCells} cells to qualify in ${label}` : null;
  if (before?.rank != null && after.rank < before.rank) return `Up to ${ordinal(after.rank)} in ${label}`;
  if (before?.rank == null) return `Placed ${ordinal(after.rank)} in ${label}`;
  return null;
}

export type Nearby = {
  /** Your place on the board (published or private), or null before you have one. */
  reference: number | null;
  /** The next player up and the points you need to pass them. */
  above: { row: StandingRow; points: number } | null;
  /** The next player down and your lead over them. */
  below: { row: StandingRow; points: number } | null;
  /** False until the player below you is found; load the next page while the server offers one. */
  complete: boolean;
};

/**
 * The Map's standing peek: the rivals on either side of you. The server's gap wins for a published place (it already
 * resolves equal points by first attainment); otherwise passing someone takes one point more than they have.
 */
export function nearbyStandings(own: OwnStanding, rows: readonly StandingRow[]): Nearby {
  const reference = own.rank ?? own.place ?? null;
  if (reference === null) return { reference, above: null, below: null, complete: true };
  const others = rows.filter((r) => !r.mine);
  const up = others.filter((r) => r.rank < reference).at(-1) ?? null;
  const down = others.find((r) => r.rank > reference) ?? null;
  return {
    reference,
    above: up && { row: up, points: own.rank != null && own.gap != null ? own.gap : up.points - own.points + 1 },
    below: down && { row: down, points: own.points - down.points },
    complete: down !== null,
  };
}
