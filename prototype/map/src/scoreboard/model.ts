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
