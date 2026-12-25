// Your season as eight stones, and the three short rules of each board (design/places frontier/giant 8). Pure.
import type { SeasonPlaces } from "./types";

export type Board = "local" | "national" | "league" | "guilds";
export type SeasonStone = { round: number; state: "done" | "now" | "next"; /** Null: no place, or not known. */ place: number | null; known: boolean };

/** Finished rounds with your place, the one being played, and those to come. */
export function seasonStones(season: SeasonPlaces | null | undefined, board: Board, fallback: { round: number | null; rounds: number | null }): SeasonStone[] {
  const ok = season?.status === "ok" ? season : null;
  const rounds = ok?.rounds ?? fallback.rounds ?? 0;
  const current = ok ? (ok.current ?? null) : fallback.round;
  const places = new Map((ok?.places ?? []).map((round) => [round.round, round[board === "guilds" ? "guild" : board]]));
  return Array.from({ length: rounds }, (_, i) => {
    const round = i + 1;
    if (round === current) return { round, state: "now", place: null, known: true };
    const done = places.has(round) || (current !== null && round < current);
    return { round, state: done ? "done" : "next", place: places.get(round) ?? null, known: places.has(round) };
  });
}

/** What the server paid you for a finished round; null while that is not known. */
export const roundCoins = (season: SeasonPlaces | null | undefined, round: number | undefined) =>
  (season?.status === "ok" && season.places?.find((past) => past.round === round)?.coins) || null;

export type Rule = { mark: string; icon?: "promote" | "lock"; title: string; line: string };
export const RULES: Record<"scoreboard" | "league" | "guilds", readonly Rule[]> = {
  scoreboard: [
    { mark: "1", title: "Every cell is one point", line: "Capture or renew it once per round." },
    { mark: "10", title: "10 cells get you a place", line: "Your points count where you capture." },
    { mark: "=", title: "Equal points", line: "Whoever got there first stays ahead." },
  ],
  league: [
    { mark: "10", title: "10 cells to compete", line: "With fewer you stay in your league." },
    { mark: "", icon: "promote", title: "Best move up, last move down", line: "One league after every round." },
    { mark: "8", title: "A season has eight rounds", line: "Then you start two leagues lower." },
  ],
  guilds: [
    { mark: "1", title: "A cell counts once for your guild", line: "For whoever gets it first." },
    { mark: "15", title: "The best 15 members count", line: "Together they make the guild’s score." },
    { mark: "", icon: "lock", title: "The team is set when a round starts", line: "Join later and you start next round." },
  ],
};
/** D27, as competition_rules returns it; used until that answer is here. */
export const PAY = { participationCoins: 15, boardCoins: [60, 40, 25], guildCoins: [100, 60, 40], championCoins: 300 } as const;
