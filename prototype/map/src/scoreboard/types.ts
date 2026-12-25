// The SCOREBOARD server contract (supabase/migrations/202612240001_scoreboard.sql, scoreboard-rules-v1).
// Rows never carry cells, ids, times or regions. Times are milliseconds since the epoch, UTC.
import type { Round, SeasonKind } from "../competition/types";

export const AGREEMENT = "scoreboard-disclosure-v1";

export type StandingsSettings = {
  status: "ok" | "outdated" | "stale" | "agreement_required" | "unsupported" | "invalid";
  agreement: string;
  agreed: boolean;
  local: boolean;
  national: boolean;
  revision: number;
  /** The selected country, or null before a supported country was chosen. */
  country: string | null;
  /** The remembered municipality for the selected country. */
  municipality: string | null;
  municipalityLabel: string | null;
  homes: Record<string, string>;
  supported: string[];
};

export type StandingRow = {
  rank: number;
  name: string;
  look: Record<string, unknown> | null;
  points: number;
  mine: boolean;
  /** False for yourself and across a block in either direction: no profile, no social actions. */
  profile: boolean;
};

export type OwnStanding = {
  /** The viewer's own display name and appearance, for the pinned row. */
  name: string | null;
  look: Record<string, unknown> | null;
  points: number;
  qualified: boolean;
  neededCells: number;
  published: boolean;
  rank: number | null;
  /** Your place among the published set while you are not published yourself. */
  place: number | null;
  private: boolean;
  gap: number | null;
};

export type StandingsView = {
  status: "ok" | "no_round" | "scheduled" | "cancelled" | "unavailable" | "stale" | "invalid";
  serverNow?: number;
  competition?: Round;
  phase?: "active" | "review" | "released" | "scheduled" | "cancelled";
  scope?: { country: string; code: string | null; label: string | null; local: boolean };
  boundaryVersion?: string;
  attribution?: string;
  provisional?: boolean;
  /** Only true on a released round, which shows your own result alone. A board is never held back (SCOREBOARD rule 6). */
  suppressed?: boolean;
  total?: number | null;
  podium?: StandingRow[];
  rows?: StandingRow[];
  next?: string | null;
  own?: OwnStanding;
};

export type Region = { code: string; label: string };
export type RegionPage = { status: "ok" | "unsupported" | "invalid"; country?: string; regions?: Region[]; next?: string | null };

/** Your own places in the finished rounds of the running season (SCOREBOARD-34). Null: you had no place there. */
export type SeasonPlaces = {
  status: "ok" | "no_season";
  season?: { id: number; name: string; kind: SeasonKind; number: number | null };
  rounds?: number;
  /** The round being played or reviewed; null between rounds. */
  current?: number | null;
  places?: { round: number; local: number | null; national: number | null; league: number | null; guild: number | null; coins: number }[];
};
