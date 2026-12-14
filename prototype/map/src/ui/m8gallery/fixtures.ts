// Development-only fixtures for the M8 design gallery. Every name, number and date is a synthetic design sample, never seed
// data and never a production rule; the real rules are in competition.rules (competition_rules()).
import type { EmblemId } from "../../guild/types";
import type { BoardView, CompetitionRules, CompetitionState, Contribution, GuildStanding, HistoryRound, MyRound, PlayerStanding, Round } from "../../competition/types";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Wednesday 17 February 2027, 20:00 UTC: the fixture "now". The round started Monday 00:00 UTC and ends Monday 00:00 UTC. */
export const NOW = Date.UTC(2027, 1, 17, 20, 0);
export const ROUND_START = Date.UTC(2027, 1, 15, 0, 0);
export const ROUND_END = ROUND_START + 7 * DAY;
export const SEASON_END = Date.UTC(2027, 2, 15, 0, 0);

export const looks: Record<string, Record<string, unknown>> = {
  maja: { head: "gold_cap", outfit: "trail_jacket", pack: "daypack" },
  luka: { head: "straw_hat", outfit: "rain_slicker", pack: "map_tube_pack", character: "masculine" },
  ana: { head: "star_beanie", outfit: "star_coat", pack: "lantern_pack", character: "feminine" },
  tilen: { head: "ranger_hat", outfit: "ranger_coat", pack: "bedroll", character: "masculine" },
  nika: { head: "goggle_cap", outfit: "rust_poncho", pack: "daypack", character: "feminine" },
};

export const round = (patch: Partial<Round> = {}): Round => ({
  id: "r-demo", round: 3, rounds: 8, seasonId: 2, season: "Season 2", status: "active", startsAt: ROUND_START, endsAt: ROUND_END, releaseAt: null, ...patch,
});

export const state = (patch: Partial<CompetitionState> = {}): CompetitionState => ({
  now: NOW,
  season: { id: 2, name: "Season 2", startsAt: SEASON_END - 56 * DAY, firstRoundAt: SEASON_END - 56 * DAY, endsAt: SEASON_END, resetsAt: SEASON_END, rounds: 8 },
  current: { ...round(), rostered: true, guildRostered: true },
  latest: round({ round: 2, status: "released", startsAt: ROUND_START - 7 * DAY, endsAt: ROUND_START }),
  upcoming: [round({ round: 4, status: "scheduled", startsAt: ROUND_END, endsAt: ROUND_END + 7 * DAY }), round({ round: 5, status: "scheduled", startsAt: ROUND_END + 7 * DAY, endsAt: ROUND_END + 14 * DAY })],
  nextSeason: null,
  ...patch,
});

const guild = (rank: number, name: string, emblem: EmblemId, points: number, members: number, cells: number, mine = false): GuildStanding => ({ rank, guildId: `g-${emblem}`, name, emblem, points, members, cells, mine });
export const guildRows: GuildStanding[] = [
  guild(1, "Northgate", "northgate", 4210, 26, 4980),
  guild(2, "Heron", "heron", 3980, 24, 4410, true),
  guild(3, "Mossgate", "mossgate", 3410, 28, 3920),
  guild(4, "Starfall", "starfall", 3120, 19, 3300),
  guild(5, "Ember Watch", "ember", 2870, 22, 3010),
  guild(6, "Riverbend Rovers", "riverbend", 2240, 17, 2330),
];

const person = (rank: number, name: string, look: Record<string, unknown>, points: number, cells: number, via: PlayerStanding["via"]): PlayerStanding => ({ rank, name, look, points, cells, mine: via === "you", via });
export const walkRows: PlayerStanding[] = [
  person(1, "Luka P.", looks.luka, 212, 250, "friend"),
  person(2, "Maja K.", looks.maja, 188, 188, "you"),
  person(3, "Ana R.", looks.ana, 143, 143, "guild"),
  person(4, "Tilen V.", looks.tilen, 96, 96, "public"),
  person(5, "Nika S.", looks.nika, 41, 41, "friend"),
];

export const boardView = (board: BoardView["board"], status: Round["status"], rows: BoardView["rows"]): BoardView => ({
  status: "ok", competition: round({ status, releaseAt: status === "final" ? ROUND_END + DAY : null }), board, provisional: status === "active", inReview: status === "final",
  total: rows?.length ?? 0, myRank: 2, rows,
});

export const contributions: Contribution[] = [
  { name: "Maja K.", look: looks.maja, cells: 188, points: 188, modes: { walk: 188 }, mine: true, counted: true },
  { name: "Luka P.", look: looks.luka, cells: 250, points: 212, modes: { cycle: 250 }, mine: false, counted: true },
  { name: "Ana R.", look: looks.ana, cells: 143, points: 143, modes: { run: 143 }, mine: false, counted: true },
  { name: "Tilen V.", look: looks.tilen, cells: 96, points: 96, modes: { walk: 96 }, mine: false, counted: true },
  { name: "Nika S.", look: looks.nika, cells: 4, points: 4, modes: { walk: 4 }, mine: false, counted: false },
];

export const mine = (patch: Partial<MyRound> = {}): MyRound => ({
  status: "ok", competition: round(), provisional: true, inReview: false, rostered: true,
  mine: { cells: 188, points: 188, modes: { walk: 188 }, qualified: true, boards: { walk: { cells: 188, points: 188 } } },
  guild: { id: "g-heron", name: "Heron", rank: 2, points: 3980, cells: 4410, contributions },
  rewards: [], ...patch,
});

export const history: HistoryRound[] = [
  { ...round({ round: 2, status: "released", startsAt: ROUND_START - 7 * DAY, endsAt: ROUND_START }), guild: { name: "Heron", emblem: "heron", rank: 1, points: 4120 }, boards: [{ board: "walk", rank: 2, points: 171 }], coins: 100 + 40, items: [], flagged: false },
  { ...round({ round: 1, status: "released", startsAt: ROUND_START - 14 * DAY, endsAt: ROUND_START - 7 * DAY }), guild: { name: "Heron", emblem: "heron", rank: 3, points: 2980 }, boards: [], coins: 40, items: [], flagged: false },
  { ...round({ round: 8, seasonId: 1, season: "Founding season", status: "released", startsAt: ROUND_START - 21 * DAY, endsAt: ROUND_START - 14 * DAY }), guild: { name: "Heron", emblem: "heron", rank: 2, points: 3500 }, boards: [{ board: "walk", rank: 1, points: 205 }], coins: 60 + 60 + 300, items: ["s1_cap", "s1_pennant"], flagged: false },
];

export const rules: CompetitionRules = {
  version: "competition-rules-v1",
  scoring: { fullPointCells: 200, cellsPerExtraPoint: 4, minimumCells: 10, countedMembers: 15, minimumRoster: 2, unit: "a cell scores once per guild and round, the first time a member takes it" },
  rounds: { lengthDays: 7, startsAt: "Monday 00:00 UTC", firstSeasonRounds: 4, seasonRounds: 8 },
  reviewHours: 24,
  rewards: { guildCoins: [100, 60, 40], participationCoins: 15, boardCoins: [60, 40, 25], championCoins: 300, seasonItemRounds: 2 },
  ties: "points, then ground held at the end, then the earlier last claim; equal on all three share the rank",
  visibility: "Guild standings are public. Individual boards show you, friends and guild mates; global only by choice.",
};
