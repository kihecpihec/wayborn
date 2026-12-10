// Territory capture geometry (D22, capture-rules-v1, trial). Shared by the server (authoritative) and
// the phone (provisional preview), so the two can never disagree about what closes a loop.
//
// A loop exists only inside one continuous accepted segment: pause, weak GPS, a jump or a long gap
// breaks it, and nothing is ever bridged. A loop closes when the track comes back within the closure
// distance of its own earlier path (or crosses it). Only simple, wide enough, not too large loops
// capture their interior. Open routes capture nothing.
import { cellToBoundary, polygonToCells } from "h3-js";
import type { ActivityMode, Sample } from "../contracts/expedition.ts";
import { CAPTURE_RULES_ID, RULES_VERSION_BY_MODE } from "../contracts/expedition.ts";
import { acceptedFixes, crossedCells } from "./evaluator.ts";
import type { Coordinate } from "../geo.ts";

export const CAPTURE_RULES_VERSION = CAPTURE_RULES_ID;

export const CAPTURE_RULES = {
  /** The track must come this close to its own earlier path to close a loop. */
  closureM: 25,
  /** Minimum path length around a loop. */
  minLoopM: 150,
  /** Minimum enclosed area, and minimum mean width (2 x area / perimeter): slivers capture nothing. */
  minAreaM2: 2500,
  minWidthM: 20,
  /** A self-crossing with a shorter path than this is GPS noise and is cut out of the track. */
  knotM: 50,
  /** Largest enclosed area of one loop per mode (D14). */
  maxAreaM2: { walk: 1_000_000, run: 2_000_000, cycle: 2_000_000 } satisfies Record<ActivityMode, number>,
  /** Largest number of cells one adventure can capture; further loops capture nothing. */
  maxCells: 3000,
  /** Largest number of loops evaluated into cells; repeated laps beyond it add nothing. Bounds server work. */
  maxLoops: 100,
} as const;

export type CaptureRejection = "too_small" | "too_large" | "self_crossing" | "limit_reached";
export type CaptureLoop = { ring: Coordinate[]; areaM2: number; cells: string[] };

type Point = { x: number; y: number; at: Coordinate; path: number; cross: number };
const BUCKET_M = 50;

const cross = (a: Point, b: { x: number; y: number }) => a.x * b.y - b.x * a.y;
const length = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(b.x - a.x, b.y - a.y);

function side(a: Point, b: Point, c: Point) {
  return Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
}
/** Where two edges properly cross, as a fraction along a-b; null when they do not. */
function crossing(a: Point, b: Point, c: Point, d: Point): number | null {
  if (side(a, b, c) * side(a, b, d) >= 0 || side(c, d, a) * side(c, d, b) >= 0) return null;
  const denominator = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x);
  return ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / denominator;
}
function nearest(point: Point, a: Point, b: Point): { t: number; distance: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const squared = dx * dx + dy * dy;
  const t = squared === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / squared));
  return { t, distance: Math.hypot(a.x + t * dx - point.x, a.y + t * dy - point.y) };
}

/** Douglas-Peucker, so GPS noise does not count as a self-crossing. */
function simplify(points: Point[], tolerance: number): Point[] {
  if (points.length < 3) return points;
  const keep = new Set([0, points.length - 1]);
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [from, to] = stack.pop()!;
    let worst = 0;
    let index = -1;
    for (let i = from + 1; i < to; i++) {
      const { distance } = nearest(points[i], points[from], points[to]);
      if (distance > worst) [worst, index] = [distance, i];
    }
    if (worst <= tolerance) continue;
    keep.add(index);
    stack.push([from, index], [index, to]);
  }
  return points.filter((_, i) => keep.has(i));
}
function isSimple(ring: Point[]): boolean {
  const open = simplify(ring, 5);
  const n = open.length;
  if (n < 3) return false;
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (crossing(open[i], open[(i + 1) % n], open[j], open[(j + 1) % n]) !== null) return false;
    }
  }
  return true;
}

/**
 * Scans one adventure's accepted fixes in order. Closed loops are cut out of the remembered path, so a
 * small loop inside a larger one does not stop the larger one from closing later.
 */
export function createLoopScanner(mode: ActivityMode) {
  const maxArea = CAPTURE_RULES.maxAreaM2[mode];
  let path: Point[] = [];
  let buckets = new Map<string, Set<number>>(); // edge index (start point) by grid square
  let origin: Coordinate | null = null;
  const loops: CaptureLoop[] = [];
  const cells = new Set<string>();
  const rejected: Partial<Record<CaptureRejection, number>> = {};
  const refused = new Set<CaptureRejection>(); // one count per reason and segment

  const refuse = (reason: CaptureRejection) => {
    if (refused.has(reason)) return;
    refused.add(reason);
    rejected[reason] = (rejected[reason] ?? 0) + 1;
  };
  const squares = (a: Point, b: Point, pad: number) => {
    const keys: string[] = [];
    const low = (v: number, w: number) => Math.floor((Math.min(v, w) - pad) / BUCKET_M);
    const high = (v: number, w: number) => Math.floor((Math.max(v, w) + pad) / BUCKET_M);
    for (let x = low(a.x, b.x); x <= high(a.x, b.x); x++)
      for (let y = low(a.y, b.y); y <= high(a.y, b.y); y++) keys.push(`${x}:${y}`);
    return keys;
  };

  function project(at: Coordinate): { x: number; y: number } {
    origin ??= at;
    const metres = 111_320;
    const longitude = ((at.longitude - origin.longitude + 540) % 360) - 180;
    return {
      x: longitude * metres * Math.cos((origin.latitude * Math.PI) / 180),
      y: (at.latitude - origin.latitude) * metres,
    };
  }
  function push(at: Coordinate, xy = project(at)) {
    const last = path.at(-1);
    const point: Point = { ...xy, at, path: 0, cross: 0 };
    if (last) {
      point.path = last.path + length(last, point);
      point.cross = last.cross + cross(last, point);
      for (const key of squares(last, point, 0)) {
        const set = buckets.get(key);
        if (set) set.add(path.length - 1);
        else buckets.set(key, new Set([path.length - 1]));
      }
    }
    path.push(point);
  }
  function truncate(size: number) {
    while (path.length > size) {
      const point = path.pop()!;
      const last = path.at(-1);
      if (last) for (const key of squares(last, point, 0)) buckets.get(key)?.delete(path.length - 1);
    }
  }
  const between = (a: Point, b: Point, t: number): Coordinate => ({
    latitude: a.at.latitude + (b.at.latitude - a.at.latitude) * t,
    longitude: a.at.longitude + ((((b.at.longitude - a.at.longitude + 540) % 360) - 180) * t),
  });

  function capture(ring: Point[], areaM2: number) {
    if (loops.length >= CAPTURE_RULES.maxLoops) return refuse("limit_reached");
    const outline = ring.map((p) => [p.at.latitude, p.at.longitude] as [number, number]);
    const found = new Set(polygonToCells(outline, 11));
    for (let i = 0; i < ring.length; i++)
      for (const cell of crossedCells(ring[i].at, ring[(i + 1) % ring.length].at) ?? []) found.add(cell);
    const added = [...found].filter((cell) => !cells.has(cell));
    if (cells.size + added.length > CAPTURE_RULES.maxCells) return refuse("limit_reached");
    for (const cell of added) cells.add(cell);
    loops.push({ ring: ring.map((p) => p.at), areaM2, cells: [...found].sort() });
  }

  /** Looks for a loop closed by the newest edge; cuts it out of the path when one is. */
  function close() {
    const j = path.length - 1;
    if (j < 2) return;
    const end = path[j];
    const previous = path[j - 1];
    const candidates = new Set<number>();
    for (const key of squares(previous, end, CAPTURE_RULES.closureM))
      for (const index of buckets.get(key) ?? []) if (index < j - 1) candidates.add(index);

    for (const i of [...candidates].sort((a, b) => a - b)) {
      const a = path[i];
      const b = path[i + 1];
      const crossed = i < j - 2 ? crossing(previous, end, a, b) : null;
      const near = nearest(end, a, b);
      if (crossed === null && near.distance > CAPTURE_RULES.closureM) continue;
      // The loop runs from the meeting point on the earlier edge, along the track, back to it.
      const t = crossed === null ? near.t : nearest(
        { ...previous, x: previous.x + (end.x - previous.x) * crossed, y: previous.y + (end.y - previous.y) * crossed }, a, b).t;
      const meeting: Point = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, at: between(a, b, t), path: 0, cross: 0 };
      // A crossing closes where the edges cross, not at the newest fix beyond it.
      const last = crossed === null ? end : previous;
      const lastIndex = crossed === null ? j : j - 1;
      const around = length(meeting, b) + (last.path - b.path) + length(last, meeting);
      const twiceArea = Math.abs(cross(meeting, b) + (last.cross - b.cross) + cross(last, meeting));
      const areaM2 = twiceArea / 2;
      const cut = () => {
        const tail = crossed === null ? [] : [end];
        truncate(i + 1);
        push(meeting.at, meeting);
        for (const point of tail) push(point.at, point);
      };
      if (around < CAPTURE_RULES.minLoopM) {
        if (crossed !== null && around < CAPTURE_RULES.knotM) return cut();
        continue;
      }
      if (areaM2 < CAPTURE_RULES.minAreaM2 || (2 * areaM2) / around < CAPTURE_RULES.minWidthM) {
        // Only a real return counts as an attempted loop: walking straight on is not one.
        if (crossed !== null) refuse("too_small");
        continue;
      }
      if (areaM2 > maxArea) {
        refuse("too_large");
        continue;
      }
      const ring = [meeting, ...path.slice(i + 1, lastIndex + 1)];
      if (!isSimple(ring)) {
        refuse("self_crossing");
        continue;
      }
      capture(ring, areaM2);
      cut();
      return;
    }
  }

  return {
    /** The next accepted fix. `continues` is false when a gap separates it from the previous one. */
    add(at: Coordinate, continues: boolean) {
      if (!continues) {
        path = [];
        buckets = new Map();
        refused.clear();
        origin = null;
      }
      push(at);
      close();
    },
    /** Distance back to where the open path began, once it is long enough to become a loop. */
    openLoop(): { start: Coordinate; distanceM: number } | null {
      const start = path[0];
      const end = path.at(-1);
      if (!start || !end || end.path < CAPTURE_RULES.minLoopM) return null;
      return { start: start.at, distanceM: length(start, end) };
    },
    loops: (): readonly CaptureLoop[] => loops,
    cells: (): string[] => [...cells].sort(),
    rejected: (): Partial<Record<CaptureRejection, number>> => ({ ...rejected }),
  };
}

export type CaptureEvaluation = {
  loops: number;
  cells: string[];
  rejected: Partial<Record<CaptureRejection, number>>;
};

/** Authoritative evaluation of a whole expedition's samples (the server, at commit). */
export function evaluateCapture(mode: ActivityMode, samples: Iterable<Sample>): CaptureEvaluation {
  const scanner = createLoopScanner(mode);
  for (const fix of acceptedFixes(RULES_VERSION_BY_MODE[mode], samples))
    scanner.add(fix, fix.continues);
  return { loops: scanner.loops().length, cells: scanner.cells(), rejected: scanner.rejected() };
}

/** Outline of a set of cells, for drawing. */
export const cellOutlines = (cells: readonly string[]) => cells.map((cell) => cellToBoundary(cell));
