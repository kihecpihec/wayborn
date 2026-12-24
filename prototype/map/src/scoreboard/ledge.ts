// Who stands where on the mountain (design/places frontier). Pure; no react-native.
import type { LeagueTier } from "./leagueTier.ts";

/** Middle and feet of the podium's steps, first to third, in frame points. */
export const STEPS = [{ x: 195, feet: 372 }, { x: 71, feet: 412 }, { x: 319, feet: 436 }] as const;

/** Left edges of the four spots on a league ledge, the one beside the ladder first. */
export const SPOTS = [258, 192, 126, 60] as const;

/**
 * Up to four from the league's list, best place first: you and those nearest to you in it. Someone who can't be drawn (a
 * private player's look is withheld) stays in the list only.
 */
export function ledgeRows<T extends { mine?: boolean }>(rows: readonly T[], drawn: (row: T) => boolean): T[] {
  const mine = rows.findIndex((row) => row.mine);
  return rows
    .map((row, at) => ({ row, at }))
    .filter(({ row, at }) => at === mine || drawn(row))
    .sort((a, b) => Math.abs(a.at - mine) - Math.abs(b.at - mine) || a.at - b.at)
    .slice(0, SPOTS.length)
    .sort((a, b) => a.at - b.at)
    .map(({ row }) => row);
}

/** Each league's ledge on the mountain, Legend first: its left end and width, in frame points. */
export const LEDGES = [[90, 225], [54, 237], [96, 243], [42, 261], [84, 273], [30, 285], [60, 315]] as const;
/** Each badge's left edge, Legend first. */
export const LEDGE_BADGES = [100, 64, 106, 52, 94, 40, 70] as const;
/** From one ledge to the next. */
export const LEDGE_STEP = 81;
/** Where a league is on the mountain: 0 for Legend, 6 for Bronze. */
export const ledgeOf = (tier: LeagueTier) => LEDGES.length - tier.rank;

const seen = new Map<string, number>();
/** Whether you gained a place on this board since this phone last showed it. The new place counts as shown. */
export function climbed(board: string, place: number | null | undefined): boolean {
  if (!place) return false;
  const before = seen.get(board);
  seen.set(board, place);
  return before !== undefined && place < before;
}
/** True the first time something is shown since the app opened. */
export function firstTime(what: string): boolean {
  if (seen.has(what)) return false;
  seen.set(what, 0);
  return true;
}
