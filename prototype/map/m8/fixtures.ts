import type { EmblemId } from "../src/guild/types";
export const screens = {
  overview: "Weekly Frontier",
  guilds: "Guild standings",
  individual: "Individual",
  members: "Contributions",
  rules: "Rules",
  visibility: "Visibility",
  season: "Season countdown",
  reset: "Ownership reset",
  fresh: "New season",
  history: "Season history",
  archive: "Season results",
  results: "Weekly results",
  reward: "Reward reveal",
  gear: "Seasonal gear",
  upcoming: "Upcoming",
  review: "Under review",
  empty: "No scores",
  solo: "No guild",
  late: "Roster locked",
  loading: "Loading",
  offline: "Offline",
  error: "Load failed",
  denied: "Access changed",
  cancelled: "Cancelled",
  removed: "Disqualified",
  noReward: "No reward",
  blank: "No history",
  tie: "Shared rank",
  pending: "Pending sync",
  stale: "Stale territory",
  inbox: "Inbox",
};
export type Screen = keyof typeof screens;
export type Jump = (id: Screen) => void;
export type Entry = {
  name: string;
  score: number;
  rank?: number;
  emblem?: EmblemId;
  look?: object;
  mine?: boolean;
  detail?: string;
};
export const guilds: Entry[] = [
  { name: "Northgate", score: 1240, emblem: "northgate" },
  { name: "Heron", score: 1186, emblem: "heron", mine: true },
  { name: "Mossgate", score: 1040, emblem: "mossgate" },
  { name: "Starfall", score: 972, emblem: "starfall" },
  { name: "Ember Watch", score: 845, emblem: "ember" },
  { name: "Riverbend Rovers", score: 692, emblem: "riverbend" },
];
export const players: Entry[] = [
  { name: "Nika", score: 240, look: { skin: "tan", hair: "long", head: "star_beanie", outfit: "star_coat" } },
  {
    name: "Jure",
    score: 221,
    look: { head: "ranger_hat", hairColour: "ginger", facialHair: "beard", outfit: "ranger_coat" },
  },
  { name: "Luka", score: 188, mine: true, look: {} },
  { name: "Tara", score: 156, look: { head: "straw_hat", outfit: "rust_poncho", skin: "deep" } },
  { name: "Bora", score: 145, look: { head: "goggle_cap", outfit: "rain_slicker", hairColour: "silver" } },
  { name: "Eva", score: 134, look: { head: "star_beanie", skin: "brown", hair: "braids" } },
];
export const modes = ["Walk", "Run", "Cycle"] as const;
export const boards = {
  Walk: players,
  Run: [1, 3, 5, 0, 4].map((p, i) => ({
    ...players[p],
    score: [262, 211, 198, 181, 99][i],
    rank: [1, 3, 4, 7, 9][i],
  })),
  Cycle: [4, 5, 3, 1, 0].map((p, i) => ({ ...players[p], score: [381, 306, 270, 258, 210][i] })),
};
export const members = [0, 1, 4, 2, 3, 5].map((p, i) => ({
  ...players[p],
  score: [240, 221, 210, 188, 171, 156][i],
  detail: ["Walk", "Walk", "Cycle", "Walk", "Run", "Cycle"][i],
}));
export const rounds = [
  { score: 930, rank: 4, cells: 112, coins: 15 },
  { score: 1104, rank: 2, cells: 162, coins: 60 },
  { score: 1190, rank: 1, cells: 197, coins: 100 },
  { score: 1186, rank: 2, cells: 188, coins: 85 },
];
export const seasonTable = guilds.map((row, i) => ({ ...row, score: [4640, 4410, 4020, 3850, 3320, 2688][i] }));
// Simulated server time, never read the real season or the account.
export const end = Date.UTC(2027, 0, 18);
export const week = 7 * 86400000;
export const local = (date: number) =>
  new Date(date).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  });
