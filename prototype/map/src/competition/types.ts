// The M8 server contract (supabase/migrations/202612170001_competitions.sql). Times are milliseconds since the epoch, UTC.
import type { EmblemId } from "../guild/types";

export type RoundStatus = "scheduled" | "active" | "final" | "released" | "cancelled";
/** `beta` seasons are TestFlight rehearsals (flagged rewards, no season items); `official` seasons are the public ones. */
export type SeasonKind = "beta" | "official";
export type Board = "guild" | "walk" | "run" | "cycle";
export type Round = {
  id: string; round: number; rounds: number | null; seasonId: number; season: string; seasonKind: SeasonKind; seasonNumber: number | null; status: RoundStatus;
  startsAt: number; endsAt: number; releaseAt: number | null;
};
export type CompetitionState = {
  now: number;
  /** `open` is true for the beta preseason: it has no end (and no reset) until official Season 1 is scheduled. */
  season: { id: number; name: string; kind: SeasonKind; number: number | null; open: boolean; startsAt: number; firstRoundAt: number | null; endsAt: number | null; resetsAt: number | null; rounds: number | null } | null;
  current: (Round & { rostered: boolean; guildRostered: boolean }) | null;
  latest: Round | null;
  upcoming: Round[];
  nextSeason: { id: number; name: string; kind: SeasonKind; number: number | null; startsAt: number; rounds: number | null } | null;
};
export type GuildStanding = { rank: number; guildId: string; name: string; emblem: EmblemId; points: number; cells: number; members: number; mine: boolean };
export type PlayerStanding = { rank: number; name: string; look: Record<string, unknown> | null; points: number; cells: number; mine: boolean; via: "you" | "friend" | "guild" | "public" };
export type BoardView = {
  status: "ok" | "invalid" | "not_available"; competition?: Round; board?: Board; provisional?: boolean; inReview?: boolean;
  total?: number; myRank?: number | null; rows?: (GuildStanding | PlayerStanding)[];
};
export type Contribution = { name: string; look: Record<string, unknown> | null; cells: number; points: number; modes: Record<string, number>; mine: boolean; counted: boolean };
export type MyRound = {
  status: "ok" | "not_available"; competition: Round; provisional: boolean; inReview: boolean; rostered: boolean;
  mine: { cells: number; points: number; modes: Record<string, number>; qualified: boolean; boards: Record<string, { cells: number; points: number }> };
  guild: { id: string; name: string; rank: number | null; points: number | null; cells: number | null; contributions: Contribution[] } | null;
  rewards: { kind: string; coins: number; item: string | null; beta: boolean }[];
};
export type HistoryRound = Round & {
  guild: { name: string; emblem: EmblemId; rank: number; points: number } | null;
  boards: { board: Board; rank: number; points: number }[]; coins: number; beta: boolean; items: string[]; flagged: boolean;
};
export type CompetitionRules = {
  version: string;
  scoring: { fullPointCells: number; cellsPerExtraPoint: number; minimumCells: number; countedMembers: number; minimumRoster: number; unit: string };
  rounds: { lengthDays: number; startsAt: string; officialSeasonRounds: number };
  beta: string;
  reviewHours: number;
  rewards: { guildCoins: number[]; participationCoins: number; boardCoins: number[]; championCoins: number; seasonItemRounds: number };
  ties: string; visibility: string;
};
export type SeasonView = {
  status: "ok" | "not_available";
  season?: { id: number; name: string; kind: SeasonKind; number: number | null; open: boolean; startsAt: number; endsAt: number | null; rounds: number | null };
  /** True once the season has ended and every round is released or cancelled. */
  final?: boolean;
  standings?: { rank: number; guildId: string; name: string; emblem: EmblemId; points: number; rounds: number; mine: boolean }[];
  myGuild?: { rank: number; points: number } | null;
  rewards?: { kind: string; coins: number; item: string | null; beta: boolean; round: number }[];
  flagged?: boolean;
};
