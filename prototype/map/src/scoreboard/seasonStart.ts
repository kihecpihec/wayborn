// The season start screen (design/journeys FS01, FS02, SCOREBOARD-31/32): what the server's
// frontier_season_intro says, turned into the screen's words. Pure, so it is unit tested.
import { compactLeft } from "./model";
import { leagueTier } from "./leagueTier";

export type SeasonIntro =
  | { status: "none" }
  | {
      status: "show";
      season: number;
      number: number;
      rounds: number;
      round: number;
      roundEndsAt: number;
      /** The player's league seat this season; null before the first seat. */
      startTier: number | null;
      /** The highest settled league from earlier seasons; null for a first season. */
      bestTier: number | null;
    };

export type SeasonShow = Extract<SeasonIntro, { status: "show" }>;

export const isSeasonIntro = (v: SeasonIntro) =>
  v?.status === "none" ||
  (v?.status === "show" && [v.season, v.number, v.rounds, v.round, v.roundEndsAt].every((n) => typeof n === "number"));

const DAY = 86_400_000;

export type SeasonStartCopy = {
  kicker: string;
  left: string;
  title: string;
  hook: string;
  climb: string;
  /** FS02: the tier you start in and your earlier best above it, labelled on the ladder. */
  start: number | null;
  best: number | null;
};

/** "14d left": whole days while a day or more is left, then hours and minutes. */
export function seasonLeft(ms: number): string {
  return ms >= DAY ? `${Math.ceil(ms / DAY)}d left` : `${compactLeft(ms)} left`;
}

export function seasonStartCopy(intro: SeasonShow, now: number): SeasonStartCopy {
  const start = leagueTier(intro.startTier);
  const best = leagueTier(intro.bestTier);
  const left = intro.roundEndsAt - now;
  const base = {
    kicker: `SEASON ${intro.number}   /   ROUND ${intro.round} OF ${intro.rounds}`,
    left: seasonLeft(left),
  };
  // FS02: a player with a league from an earlier season.
  if (start && best) {
    const higher = best.rank > start.rank;
    return {
      ...base,
      title: `Season ${intro.number} is open`,
      hook: higher
        ? `You start this season in ${start.name}. ${best.name}, your best, stays on your record.`
        : `You start this season in ${start.name}. Beat your rivals and climb to Legend.`,
      climb: higher ? "Climb back up" : "Climb your league",
      start: start.rank,
      best: higher ? best.rank : null,
    };
  }
  // FS01. "Today" only while the first round is in its first day; a later first open says it has started.
  const today = intro.round === 1 && left > 13 * DAY;
  return {
    ...base,
    title: "The Frontier is open",
    hook: `${today ? "A new season starts today." : "A new season has started."} Beat your rivals and climb from Bronze to Legend.`,
    climb: "Climb your league",
    start: null,
    best: null,
  };
}
