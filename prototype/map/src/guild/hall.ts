// What the guild hall shows (design/places guild): who stands where, how they move, the guild's ground as pixels and its
// place in the guild league. Pure; no react-native.
import { leagueTier, outlook } from "../scoreboard/leagueTier.ts";
import { ordinal } from "../scoreboard/model.ts";
import type { League } from "../scoreboard/LeaguePanel";
import type { GuildRole, RosterEntry } from "./types.ts";

/** Middle and feet of each place on the carpet, in frame points: you in front, the Leader behind you, then the others.
 * The rows are 91 points apart, so the front row's hats stay below the faces behind them (change 0062). */
export const HALL_PLACES = [
  { x: 195.5, feet: 472 }, { x: 195.5, feet: 381 }, { x: 114.5, feet: 472 }, { x: 276.5, feet: 472 }, { x: 114.5, feet: 381 }, { x: 276.5, feet: 381 },
] as const;

const RANK: Record<GuildRole, number> = { leader: 0, officer: 1, member: 2 };

/**
 * Up to six members: you, the Leader, Officers, then the order of the member list. Someone with a block between you isn't
 * drawn, because their look is withheld. It says nothing about who is online.
 */
export function hallMembers(roster: readonly RosterEntry[]): RosterEntry[] {
  const place = (entry: RosterEntry) => (entry.you ? -1 : RANK[entry.role]);
  return roster
    .map((entry, at) => ({ entry, at }))
    .filter(({ entry }) => entry.you || (!entry.blocked && entry.look !== null))
    .sort((a, b) => place(a.entry) - place(b.entry) || a.at - b.at)
    .slice(0, HALL_PLACES.length)
    .map(({ entry }) => entry);
}

/** One beat of the hall. */
export const BEAT_MS = 150;
export type Rest = "still" | "breath" | "blink";
/** What the member in a place does on a beat: they breathe and blink, no two starting at the same moment. */
export function restAt(place: number, beat: number): Rest {
  if ((beat + place * 3) % 16 < 6) return "breath";
  return (beat + place * 5) % 24 === 0 ? "blink" : "still";
}

/** A new member walks to their place in whole drawn pixels, from the nearer side; 0 when they have arrived. */
export const WALK_BEATS = 8;
export function walkIn(place: number, beat: number): number {
  const left = Math.max(0, WALK_BEATS - beat);
  return left * 6 * (HALL_PLACES[place].x < 195 ? -1 : 1);
}

/** The wall map redraws in 900 ms when the guild's ground has changed: how much of it is there, from the top. */
export const mapDrawn = (beat: number) => Math.min(1, Math.max(0, beat / 6));

/**
 * The ground on an old map: each member's own, filled, woven every fourth square and with a dark edge. `rows` come from the
 * server: one letter for who holds a square, "." for nobody. The answer adds what the square is: f fill, w weave, e edge.
 */
export function groundPixels(rows: readonly string[]): string[][] {
  const at = (x: number, y: number) => rows[y]?.[x] ?? ".";
  // Between two members only one of them draws the line, so it stays thin.
  const edge = (x: number, y: number) => {
    const own = at(x, y);
    return at(x + 1, y) === "." || at(x, y + 1) === "." || at(x - 1, y) !== own || at(x, y - 1) !== own;
  };
  const inside = (x: number, y: number, own: string) => at(x, y) === own && !edge(x, y);
  return rows.map((row, y) =>
    [...row].map((own, x) => {
      if (own === ".") return ".";
      // Ground too narrow to have an inside shows its color, not its edge.
      if (edge(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dy]) => inside(x + dx, y + dy, own))) return `${own}e`;
      return `${own}${(x + y) % 4 === 0 ? "w" : "f"}`;
    }),
  );
}

export type GuildRace = { tier: number | null; title: string; line: string };
/** The hall's league card (design/places navigation 2): the guild's place and what the next one takes. */
export function guildRace(read: League | null | undefined): GuildRace {
  const quiet = (line: string, tier: number | null = null): GuildRace => ({ tier, title: "Guild league", line });
  if (!read) return quiet("View league");
  if (read.status === "pending") return quiet("Results in review");
  if (read.status === "unseated") return quiet("No seat this round");
  if (read.status === "released") {
    const settled = leagueTier(read.settledTier);
    if (!settled) return quiet("View results");
    return { tier: settled.rank, title: `${settled.name} league`, line: read.place ? `Finished ${ordinal(read.place)}` : "Not placed" };
  }
  const tier = leagueTier(read.tier);
  const mine = read.status === "ok" ? read.rows?.find((row) => row.mine) : undefined;
  if (!tier || !mine) return quiet("View league");
  if (!mine.rank) return { tier: tier.rank, title: `${tier.name} league`, line: "Not placed yet" };
  const title = `${ordinal(mine.rank)} in the ${tier.name} league`;
  if (read.phase !== "active") return { tier: tier.rank, title, line: "Results in review" };
  const ahead = read.rows?.find((row) => row.rank === mine.rank! - 1);
  if (ahead?.points != null && mine.points != null) {
    const gap = ahead.points - mine.points + 1;
    return { tier: tier.rank, title, line: `${gap} ${gap === 1 ? "pt" : "pts"} to take ${ordinal(mine.rank - 1)}` };
  }
  return { tier: tier.rank, title, line: outlook(mine.rank, mine.toTier, read.tier).label };
}
