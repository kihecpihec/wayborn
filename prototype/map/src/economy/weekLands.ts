// The lands of the week (design/places/goals/week, "The board" and "Other goals"): where the trail goes, where its five
// camps stand and how far the player has come. The points are those of export_app.py, in drawn pixels. Pure; no react-native.
import { goalPaper, grouped, type GoalCard } from "./model";
import type { Goal } from "./types";

export type Land = "meadow" | "autumn" | "sea" | "snow";
export type Point = readonly [x: number, y: number];
export const CAMPS = 5;

/** Each kind of weekly goal has its own land: the castle for days, the windmill for distance, the lighthouse for places, the hut for loops. */
export function weekLand({ metric }: Pick<Goal, "metric">): Land {
  return ({ days: "meadow", distance: "autumn", places: "sea", loop: "snow" } as const)[goalPaper({ metric })];
}

/** The picture beside today's notes, and the one across the board for large text. */
export const VIEW = { tall: { width: 71, height: 163 }, wide: { width: 156, height: 100 } } as const;
export type View = keyof typeof VIEW;

const TALL: readonly Point[] = [[5, 170], [22, 143], [49, 124], [21, 103], [50, 79], [26, 64], [40, 51]];
const WIDE: readonly Point[] = [[-6, 88], [24, 80], [56, 66], [84, 79], [116, 64], [138, 50], [150, 42]];
const mirrored = (points: readonly Point[], width: number): Point[] => points.map(([x, y]) => [width - x, y]);

/** The trail from its start over the five camps to what waits at its end. */
export function trail(land: Land, view: View): readonly Point[] {
  const turned = land === "autumn" || land === "snow";
  if (view === "wide") return turned ? mirrored(WIDE, 156) : WIDE;
  if (!turned) return TALL;
  const points = mirrored(TALL, 70);
  return land === "snow" ? [...points.slice(0, -1), [37, 51]] : points;
}

/** How tall the tent of each camp is; further away is smaller. */
export const TENTS = [11, 11, 10, 9, 8] as const;

/** Camps reached: one for every fifth of the goal. Only confirmed progress counts. */
export const campsDone = ({ progress, target }: Pick<Goal, "progress" | "target">) =>
  target > 0 ? Math.max(0, Math.min(CAMPS, Math.floor((CAMPS * progress) / target))) : 0;

/** What the sign of a camp says: "4" for days and loops, "9" for 9 km, "60" for places. */
export function campSign({ metric, target }: Pick<Goal, "metric" | "target">, camp: number): string {
  const at = (camp * target) / CAMPS;
  if (goalPaper({ metric }) !== "distance") return grouped(at);
  return String(Math.round(at / 100) / 10);
}

/** The walk between two camps along the drawn trail, as steps from `from` to `to`. A smooth line through the points (Catmull-Rom). */
export function walk(points: readonly Point[], from: number, to: number, steps = 12): { at: number; x: number; y: number }[] {
  const line = [points[0], ...points, points[points.length - 1]];
  const out: { at: number; x: number; y: number }[] = [];
  for (let camp = from; camp < to; camp++) {
    const [a, b, c, d] = line.slice(camp, camp + 4);
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const on = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      out.push({ at: camp + t, x: on(0), y: on(1) });
    }
  }
  const [x, y] = points[to];
  return [...out, { at: to, x, y }];
}

/** What this phone remembers of the view: the week, its goal and the camps the player has already seen. */
export const seenCamps = ({ goal, window }: GoalCard) => `${window.start}:${goal.id}:${campsDone(goal)}`;

/**
 * The camp the marker walks from when the board opens. A new week starts at the foot of the trail. A phone that remembers
 * nothing shows the view as it is, so nobody watches five old days.
 */
export function walksFrom(card: GoalCard, seen: string | null): number {
  const now = campsDone(card.goal);
  if (!seen) return now;
  const [start, goal, camps] = seen.split(":");
  const before = start === String(card.window.start) && goal === card.goal.id ? Number(camps) : 0;
  return Number.isInteger(before) && before >= 0 && before < now ? before : now;
}
