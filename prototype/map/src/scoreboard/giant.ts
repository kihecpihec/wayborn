// The stone giant of Frontier (design/places frontier/giant): who he holds, where they stand and how he moves. One drawn
// pixel is 3 pt. Pure; no react-native.
import type { LeagueTierId } from "./leagueTier.ts";

/** Every place has its own giant: your municipality, your country and each league. */
export type GiantId = "maribor" | "slovenia" | LeagueTierId;
export type Metal = "gold" | "silver" | "bronze";

/** The frame's y of the header's lower edge. */
export const GIANT_HEADER = 104;
/** Where the words start under a picture: under the first three, and under everything else. */
export const UNDER = { board: 558, rest: 474 } as const;
/** Drawn rows of the two pictures. */
export const ROWS = { board: 186, rest: 158 } as const;
/** Points of one pixel of a character he holds. */
export const PERSON_CELL = 6;

/** Middle of each hand and of his head, in drawn pixels. */
export const HANDS = { board: { left: 21, right: 109 }, duel: { left: 22, right: 108 } } as const;
export const MIDDLE = 65;
/** How high his hands are, first to third, and the row the player ahead or behind stands on. */
export const PALMS = { board: { left: 136, right: 143 }, rest: { left: 107, right: 114 }, high: 112, low: 126 } as const;

/** What his face does. */
export type Face = "asleep" | "awake" | "up";

const STEP = 50;
const ease = (t: number) => t * t * (3 - 2 * t);
/** From below the picture to its place, with a small overshoot. */
export const LIFT = 62;
const LIFT_MS = 8 * STEP;
/** Drawn pixels an arm is under its place, `ms` after it started; null while it is still away. */
function lifted(ms: number): number | null {
  if (ms < 0) return null;
  if (ms <= LIFT_MS) return Math.round(LIFT * (1 - ease(Math.floor(ms / STEP) / 8)));
  return ms < LIFT_MS + STEP ? -2 : 0;
}
const at = (frames: readonly number[], ms: number) => (ms < 0 ? null : frames[Math.min(frames.length - 1, Math.floor(ms / STEP))]);

/** He always moves a little: each hand up and down, his head from side to side, each at its own pace. */
export type IdlePart = "left" | "right" | "head";
/** After `ms` it starts again. `reach`: drawn pixels to each side of the middle. `turns`: how often within `ms`. */
export const IDLE = { ms: 12_000, reach: 1.5, turns: { left: 4, right: 3, head: 2 } } as const;
/** Drawn pixels a part is away from its place, `t` from 0 to 1 through the loop. */
export const idleAt = (part: IdlePart, t: number) => IDLE.reach * Math.sin(2 * Math.PI * IDLE.turns[part] * t);

/** When each part of waking up starts, in ms, and when he is done. Names show once their owner is there. */
export const WAKE = { open: 350, third: 650, second: 1250, first: 1850, crown: 2150, done: 2500 } as const;
export type Pose = {
  face: Face;
  /** Drawn pixels under the place of each hand and above that of the first player and the crown; null: not there yet. */
  left: number | null;
  right: number | null;
  first: number | null;
  crown: number | null;
};
const HELD: Pose = { face: "up", left: 0, right: 0, first: 0, crown: 0 };

/** He opens his eyes, lifts the third and the second player, the first hops onto his head and the crown comes down. */
export function wakeAt(ms: number): Pose {
  if (ms >= WAKE.done) return HELD;
  const landed = ms - WAKE.first - 5 * STEP;
  const dip = landed >= 0 && landed < STEP ? 2 : 0;
  const hand = (from: number) => {
    const under = lifted(ms - from);
    return under === null ? null : under + dip;
  };
  return {
    face: ms < WAKE.open ? "asleep" : ms < WAKE.crown ? "awake" : "up",
    left: hand(WAKE.second), right: hand(WAKE.third),
    first: at([-100, -84, -60, -32, 0, 2, 0], ms - WAKE.first), crown: at([-14, -8, -3, 0, -2, 0], ms - WAKE.crown),
  };
}

/** You gained a place on the board: only your own part comes up again. */
export function gainAt(place: number, ms: number): Pose {
  if (place === 1) return { ...HELD, first: at([-60, -32, 0, 2, 0], ms), crown: at([-14, -8, -3, 0, -2, 0], ms - 5 * STEP) };
  const under = ms < 0 ? LIFT : (lifted(ms) ?? 0);
  return place === 2 ? { ...HELD, left: under } : place === 3 ? { ...HELD, right: under } : HELD;
}
export const GAIN_MS = 800;

/** You pass the player ahead: his hands change height, and you hop twice. */
export const PASS_MS = 2300;
const RISE = PALMS.low - PALMS.high;
const HOP = [3, 6, 8, 8, 6, 3, 0, 2, 4, 4, 2, 0];
export function passAt(ms: number): { look: "left" | "ahead" | "right"; raised: number; hop: number } {
  const raised = Math.round(RISE * ease(Math.min(1, Math.max(0, (ms - 900) / 700))));
  return { look: ms < 600 ? "right" : ms < 800 ? "ahead" : "left", raised, hop: ms < 1700 || ms >= PASS_MS ? 0 : HOP[Math.min(HOP.length - 1, Math.floor((ms - 1700) / STEP))] };
}

/** You move up a league. He shakes, the shell cracks and falls off, and the next metal is underneath. */
export const PROMOTION = { shake: 700, crack: 1400, still: 2300, break: 2550, fallen: 4250, open: 4550, done: 5400 } as const;
/** One frame of the falling shell. */
export const FALL_FRAME_MS = 48;
export const FALL_FRAMES = 36;
export type Promotion = { shell: boolean; cracks: number | null; shakes: number; face: Face; hop: number };
export function promotionAt(ms: number): Promotion {
  const shell = ms < PROMOTION.break;
  const step = Math.floor(ms / STEP);
  const shaking = ms >= PROMOTION.shake && ms < PROMOTION.still;
  const strong = ms >= PROMOTION.crack;
  const hop = (from: number, frames: readonly number[]) => (ms < from || ms >= from + frames.length * STEP ? 0 : frames[Math.floor((ms - from) / STEP)]);
  return {
    shell,
    // Four pictures of the cracks growing, then gold light in all of them.
    cracks: !shell || ms < PROMOTION.shake + 200 ? null : ms >= PROMOTION.still ? 4 : Math.min(3, Math.floor((ms - PROMOTION.shake - 200) / 350)),
    shakes: shaking ? (strong ? [2, -2, 1, -1][step % 4] : [1, -1][step % 2]) : 0,
    face: ms < PROMOTION.shake || ms >= PROMOTION.open ? (shell ? "awake" : "up") : "asleep",
    hop: hop(PROMOTION.break, [3, 7, 10, 13, 15, 16, 16, 15, 13, 10, 7, 3]) + hop(PROMOTION.open + 100, HOP),
  };
}
/** Where a shard is in a frame of the fall, in drawn pixels from its place. */
export function fallen(frame: number, [, , , , , , when, vx, vy]: readonly number[]): readonly [number, number] {
  const t = Math.max(0, frame - when);
  return [Math.round(vx * t), Math.round(vy * t + 0.26 * t * t)];
}

/** Two players in a league: you in his left hand, the one just ahead in the other, or the one just behind if you are first. */
export type Duel<T> = { me: T; other: T | null; ahead: boolean; /** The words over him: a number and what it counts. */ figure: string; unit: string };
type Racer = { rank?: number | null; points?: number | null; mine?: boolean };
export function duelOf<T extends Racer>(rows: readonly T[], needed: number | null, overtaken = false): Duel<T> | null {
  const me = rows.find((row) => row.mine);
  if (!me) return null;
  const points = (n: number) => (n === 1 ? "pt" : "pts");
  if (!me.rank) return needed ? { me, other: null, ahead: false, figure: String(needed), unit: `${needed === 1 ? "cell" : "cells"} to qualify` } : { me, other: null, ahead: false, figure: "–", unit: "Not placed yet" };
  const next = rows.find((row) => row.rank === me.rank! - 1) ?? null;
  const last = rows.find((row) => row.rank === me.rank! + 1) ?? null;
  const ahead = me.rank === 1 || (overtaken && !!last);
  const other = ahead ? last : next;
  if (other?.points == null || me.points == null) return { me, other, ahead: ahead || !other, figure: ORDINAL(me.rank), unit: "" };
  // Level points go to whoever got there first, so passing takes one point more.
  const gap = ahead ? me.points - other.points : other.points - me.points + 1;
  if (ahead && gap === 0) return { me, other, ahead, figure: ORDINAL(me.rank), unit: "You got there first" };
  return { me, other, ahead, figure: String(gap), unit: ahead ? `${points(gap)} ahead` : `${points(gap)} to pass` };
}
const ORDINAL = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th");

/** Your league as this phone last showed it. */
export type Shown = { round: number; tier: number; place: number | null };
export type Moment = { kind: "none" } | { kind: "passed" } | { kind: "promoted"; from: number };
/** What is worth showing once. Moving down is never celebrated and never dramatised. */
export function leagueMoment(before: Shown | null, now: Shown): Moment {
  if (!before) return { kind: "none" };
  if (now.tier > before.tier) return { kind: "promoted", from: before.tier };
  return before.round === now.round && before.tier === now.tier && before.place && now.place && now.place < before.place ? { kind: "passed" } : { kind: "none" };
}

/** Long names get smaller first and end in "…" only after that. */
export const longName = (name: string, fits: number) => [...name].length > fits;
