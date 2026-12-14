// M8 (D27): pure rules for seasons and competitions on the phone. No network, no storage.
import type { Territory } from "../syncStorage.ts";

/** The scheduler resets ownership within about an hour of a season's end; a phone allows two before it distrusts its cache. */
export const RESET_GRACE_MS = 2 * 3_600_000;

/**
 * A cached territory belongs to one season. Once that season has ended (and the reset had time to run), or the server
 * names another season, the cache is stale: it is hidden until a new projection arrives. Discovery, the revealed map and
 * history are not territory and are never affected. A cache from an older server carries no season and is never stale.
 */
export function territoryStale(territory: Pick<Territory, "season" | "seasonEndsAt">, now: number, currentSeason?: number | null): boolean {
  if (typeof territory.season !== "number") return false;
  if (typeof currentSeason === "number" && currentSeason !== territory.season) return true;
  return typeof territory.seasonEndsAt === "number" && now >= territory.seasonEndsAt + RESET_GRACE_MS;
}

/** The territory to draw: the cached one, or none (kept as `stale`) when it belongs to an ended season. */
export function territoryForSeason(territory: Territory, now: number, currentSeason?: number | null): Territory & { stale?: true } {
  return territoryStale(territory, now, currentSeason)
    ? { asOf: territory.asOf, cells: [], ...(territory.season !== undefined ? { season: territory.season } : {}), stale: true }
    : territory;
}

export type RoundStatus = "scheduled" | "active" | "final" | "released" | "cancelled";
/** What a round's countdown says, from the server's clock difference so a wrong phone clock does not move a deadline. */
export function roundPhase(round: { status: RoundStatus; startsAt: number; endsAt: number; releaseAt?: number | null }, serverNow: number):
  { phase: "upcoming" | "running" | "in_review" | "final" | "cancelled"; msLeft: number } {
  switch (round.status) {
    case "cancelled": return { phase: "cancelled", msLeft: 0 };
    case "scheduled": return { phase: "upcoming", msLeft: Math.max(0, round.startsAt - serverNow) };
    case "active": return { phase: "running", msLeft: Math.max(0, round.endsAt - serverNow) };
    case "final": return { phase: "in_review", msLeft: Math.max(0, (round.releaseAt ?? serverNow) - serverNow) };
    default: return { phase: "final", msLeft: 0 };
  }
}

/** "3d 04h", "4h 12m" or "12m": the remaining time, never negative. */
export function countdownText(ms: number): string {
  const minutes = Math.max(0, Math.floor(ms / 60_000));
  const d = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  const m = minutes % 60;
  if (d > 0) return `${d}d ${String(h).padStart(2, "0")}h`;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  return `${m}m`;
}

/** The published scoring unit (D27) as a preview helper: points for a number of eligible cells. */
export function previewPoints(cells: number): number {
  const n = Math.max(0, Math.floor(cells));
  return Math.min(n, 200) + Math.floor(Math.max(n - 200, 0) / 4);
}
