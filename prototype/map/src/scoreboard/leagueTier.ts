// League tiers for presentation (LEAGUES, design/journeys badges).
//
// The server sends a tier as an integer 1..7 (league_view `tier`, `settledTier`,
// `nextTier`). Anything else is missing data: the caller renders no badge and no tier
// name. Never fall back to Bronze, and never derive a tier from level, appearance,
// place or guild membership (design/journeys/IMPLEMENTATION-HANDOFF.md).
//
// This module must stay free of react-native imports so Node unit tests can load it.

export const LEAGUE_TIER_IDS = ["bronze", "silver", "gold", "platinum", "diamond", "master", "legend"] as const;

export type LeagueTierId = (typeof LEAGUE_TIER_IDS)[number];
export type LeagueLadder = "player" | "guild";

export type LeagueTier = {
  /** 1 (Bronze) to 7 (Legend), as league_view sends it. */
  rank: number;
  id: LeagueTierId;
  name: string;
  /**
   * The tier's light metal or gem colour, the fifth ramp colour of its badge in
   * design/journeys/badges. Used for the tier name beside its badge.
   */
  tone: string;
};

const NAMES: Record<LeagueTierId, string> = {
  bronze: "Bronze",
  silver: "Silver",
  gold: "Gold",
  platinum: "Platinum",
  diamond: "Diamond",
  master: "Master",
  legend: "Legend",
};

const TONES: Record<LeagueTierId, string> = {
  bronze: "#ffa865",
  silver: "#c5ddff",
  gold: "#ffcd36",
  platinum: "#52ead1",
  diamond: "#42caff",
  master: "#cd86ff",
  legend: "#ff873f",
};

/** The tier for an authoritative server value, or null when it is missing or invalid. */
export function leagueTier(value: unknown): LeagueTier | null {
  if (typeof value !== "number" || !Number.isInteger(value)) return null;
  const id = LEAGUE_TIER_IDS[value - 1];
  if (value < 1 || !id) return null;
  return { rank: value, id, name: NAMES[id], tone: TONES[id] };
}

/** Every tier, highest first, as the league ladder lists them. */
export function ladderTiers(): LeagueTier[] {
  return LEAGUE_TIER_IDS.map((_, i) => leagueTier(LEAGUE_TIER_IDS.length - i)!);
}

/** "Silver league" or "Gold guild league". */
export function leagueTitle(tier: LeagueTier, ladder: LeagueLadder) {
  return tier.name + (ladder === "guild" ? " guild league" : " league");
}

/**
 * The tier a league read confirms: the seat while a round runs, the reviewed result
 * after release. Pending, unseated, disabled and guildless reads confirm none.
 */
export function confirmedTier(read: { status: string; tier?: unknown; settledTier?: unknown } | null | undefined) {
  if (read?.status === "ok") return leagueTier(read.tier);
  if (read?.status === "released") return leagueTier(read.settledTier);
  return null;
}

export type LadderMark = "up" | "current" | "down";

/**
 * How a ladder row relates to the current tier: the tier above is where a promotion
 * leads, the tier below is where a demotion leads. Without a current tier no row is
 * marked.
 */
export function ladderMark(row: LeagueTier, current: LeagueTier | null): LadderMark | null {
  if (!current) return null;
  const delta = row.rank - current.rank;
  return delta === 0 ? "current" : delta === 1 ? "up" : delta === -1 ? "down" : null;
}

export type Movement = { label: string; tone: "up" | "down" | "hold" | "review" | "unplaced" };

/** A row's projected movement. The server sends `toTier` only for placed rows. */
export function movement(rank: number | null | undefined, toTier: unknown, tier: unknown): Movement {
  const from = leagueTier(tier);
  const to = leagueTier(toTier);
  if (!rank) return { label: "Not placed", tone: "unplaced" };
  if (!from || !to) return { label: "In review", tone: "review" };
  if (to.rank > from.rank) return { label: "Moving up", tone: "up" };
  if (to.rank < from.rank) return { label: "Moving down", tone: "down" };
  return { label: "Holding", tone: "hold" };
}

/** The outlook under the race scene: "On track for Gold", "Holding Gold". */
export function outlook(rank: number | null | undefined, toTier: unknown, tier: unknown): Movement {
  const m = movement(rank, toTier, tier);
  const to = leagueTier(toTier);
  if (m.tone === "up") return { ...m, label: "On track for " + to!.name };
  if (m.tone === "down") return { ...m, label: "Moving down to " + to!.name };
  if (m.tone === "hold") return { ...m, label: "Holding " + to!.name };
  if (m.tone === "unplaced") return { ...m, label: "Not placed yet" };
  return m;
}

/** LEAGUES: a player needs ten national cells in a round to take a place (league_positions). */
export const LEAGUE_QUALIFYING_CELLS = 10;

/**
 * The own individual row before it qualifies: how many cells are still needed and how far along the player is.
 * Only while the round runs, and only from the server's own points; a placed row, a review or a guild never shows it.
 */
export function leagueQualifying(points: number | null | undefined, rank: number | null | undefined, phase: string): { detail: string; progress: number } | null {
  if (rank || phase !== "active" || points == null || points < 0 || points >= LEAGUE_QUALIFYING_CELLS) return null;
  const n = LEAGUE_QUALIFYING_CELLS - points;
  return { detail: `${n} ${n === 1 ? "cell" : "cells"} to qualify`, progress: points / LEAGUE_QUALIFYING_CELLS };
}
