// Territory capture geometry (D22, capture-rules-v4, trial). Shared by the server (authoritative) and
// the phone (provisional preview), so the two can never disagree about what is enclosed. The same rules
// apply to Walk, Run and Cycle, except how far a player may have moved during a signal interruption.
//
// Capture is every area the adventure's track encloses, anywhere along it, not only loops back to the
// start. Each continuous accepted segment is drawn as a stroke half the closing tolerance wide on each
// side, so passes within the tolerance join; the holes left in that stroke are the enclosed areas.
// Because holes are read from the whole drawing, any number of loops, shared sides, crossings and
// overshoots work. They are read each time the track closes one, and what a loop captured stays captured: walking on
// through it splits or covers the hole, but takes nothing back. Two passes only join across the tolerance when both are accurate enough to say they
// are that close; otherwise the track must actually cross or nearly touch itself.
//
// Standing still and single bad readings do not break the track (see `follows`). A genuine signal
// interruption does, and is joined for capture only (D22 amendments) when the track resumes near where it
// stopped: see `resumesNearby`. A manual pause is joined the same way, but only when resumed on
// essentially the same spot. Distance and discovery never join.
import { cellToLatLng, gridDisk, latLngToCell } from "h3-js";
import type { ActivityMode, Sample } from "../contracts/expedition.ts";
import { CAPTURE_RULES_ID, RULES_VERSION_BY_MODE } from "../contracts/expedition.ts";
import { createFixReader, type AcceptedFix } from "./evaluator.ts";
import { rulesForMode } from "./modeRules.ts";
import { distance, type Coordinate } from "../geo.ts";

export const CAPTURE_RULES_VERSION = CAPTURE_RULES_ID;

export const CAPTURE_RULES = {
  /** Two passes of the track this close join, closing a loop. */
  closureM: 25,
  /** Both passes need a fix at least this accurate to join across the tolerance. */
  closureAccuracyM: 25,
  /** Minimum enclosed area, and minimum mean width (2 x area / perimeter): slivers capture nothing. */
  minAreaM2: 2500,
  minWidthM: 20,
  /** Largest single enclosed area (D14). Larger ones capture nothing; smaller areas inside still count. */
  maxAreaM2: 4_000_000,
  /** Server protection: the most cells one adventure captures. Roughly 20 km². */
  maxCells: 10_000,
  /**
   * A signal interruption is joined only if the track resumes this close, within this time, judged on an accurate
   * fix, and without the recent movement being faster than the mode allows. A player keeps moving under an overpass:
   * a break takes 15 s on foot and 10 s cycling, which is 20 m walking, 50 m running and 60 m riding (amendment 3).
   */
  resumeM: { walk: 60, run: 100, cycle: 100 } satisfies Record<ActivityMode, number>,
  resumeMaxMs: 120_000,
  resumeSpeedWindowMs: 10_000,
  /**
   * After a manual pause the player must be essentially where they paused. There is no time limit: only
   * this short step is ever drawn, whatever happened during the pause.
   */
  pausedResumeM: 15,
  /**
   * A reading less accurate than `closureAccuracyM` cannot say where the player is, so it never joins a
   * break by itself: the first accurate ("settled") reading after it must arrive within this time and
   * number of readings and agree. Until then poor readings are held back, and drawn only if the break
   * is joined or the track goes on (field walk, 14 December 2026: warm-up readings of 26 to 42 m).
   */
  settleMs: 10_000,
  settleReadings: 8,
  /** While settling the player may have walked on: half the mode's top speed, on top of the tolerance. */
  settleDriftShare: 0.5,
} as const;

/** `interrupted`: nothing was captured and the track had breaks too large to join. */
export type CaptureRejection = "too_small" | "too_large" | "limit_reached" | "interrupted";
export type CaptureSnapshot = {
  /** How many separate enclosed areas are captured. */
  loops: number;
  cells: string[];
  rejected: Partial<Record<CaptureRejection, number>>;
};

/** Grid spacing in metres. A stroke of radius 0.75 x this or more has no leaks. */
const GRID_M = 4;
const THIN_M = 3;
/** A hole of fewer grid squares can't belong to a loop of the least area and width: 30 m by 84 m leaves 18. */
const LEAST_SQUARES = 12;
/** What the stroke leaves open inside the smallest square loop that captures. */
const MIN_HOLE_M2 = (Math.sqrt(CAPTURE_RULES.minAreaM2) - CAPTURE_RULES.closureM) ** 2;
/** Cell sampling spacing in grid squares (12 m), well inside a resolution-11 cell. */
const SAMPLE_STEP = 3;

type Fix = Coordinate & { accuracy: number; timestamp: number };
type Point = { x: number; y: number; accurate: boolean };
type Run = [number, number]; // first and last covered column
type Gap = { row: number; from: number; to: number; parent: number; outside: boolean };
type Hole = Pick<Gap, "row" | "from" | "to">;
type Region = { gaps: Hole[]; areaM2: number; key: string };

/** How much of [from, to] these runs of squares cover, each to its edges. */
const covered = (from: number, to: number, runs: readonly Run[]) =>
  runs.reduce((sum, [a, b]) => sum + Math.max(0, Math.min(to, b + 0.5) - Math.max(from, a - 0.5)), 0);

/** The size of one hole as it was walked. `list`: its gaps, from the first row on. */
function measure(list: Hole[]): Region {
  let squares = 0;
  let overlap = 0;
  const byRow = new Map<number, Hole[]>();
  for (const gap of list) {
    squares += gap.to - gap.from + 1;
    for (const other of byRow.get(gap.row - 1) ?? [])
      overlap += Math.max(0, Math.min(gap.to, other.to) - Math.max(gap.from, other.from) + 1);
    const row = byRow.get(gap.row);
    if (row) row.push(gap);
    else byRow.set(gap.row, [gap]);
  }
  // The area as walked: the hole plus the half stroke around it.
  const radius = CAPTURE_RULES.closureM / 2;
  const edges = 2 * list.length + 2 * (squares - overlap);
  const perimeter = (edges * GRID_M * Math.PI) / 4;
  const areaM2 = squares * GRID_M * GRID_M + perimeter * radius + Math.PI * radius * radius;
  const width = (2 * areaM2) / (perimeter + 2 * Math.PI * radius);
  return {
    gaps: list,
    areaM2: width < CAPTURE_RULES.minWidthM ? 0 : areaM2,
    key: `${list[0].row}:${list[0].from}:${squares}`,
  };
}

/** One continuous segment drawn on a grid: rows of covered column runs. */
function createStroke() {
  const rows = new Map<number, Run[]>();
  let minRow = Infinity;
  let maxRow = -Infinity;

  /** The first of these runs that ends at `column` or later. */
  function firstFrom(runs: readonly Run[], column: number): number {
    let low = 0;
    let high = runs.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (runs[middle][1] < column) low = middle + 1;
      else high = middle;
    }
    return low;
  }
  /** How many runs of a row touch [from, to] in the row beside it, corners included. */
  function touching(row: number, from: number, to: number): number {
    const runs = rows.get(row);
    if (!runs) return 0;
    const first = firstFrom(runs, from - 1);
    let next = first;
    while (next < runs.length && runs[next][0] <= to + 1) next++;
    return next - first;
  }

  /**
   * Covers squares of one row. True when that closed a hole, however small: the stroke is one connected shape, so a run
   * that touches its neighbours once more than it needs to has closed one.
   */
  function cover(row: number, from: number, to: number): boolean {
    // The runs that become one with the new squares.
    const runs = rows.get(row) ?? [];
    let change = 0;
    let joined = 0;
    let [first, last] = [from, to];
    for (let i = firstFrom(runs, from - 1); i < runs.length && runs[i][0] <= to + 1; i++) {
      const [start, end] = runs[i];
      if (start <= from && end >= to) return false;
      change -= touching(row - 1, start, end) + touching(row + 1, start, end) - 1;
      joined++;
      first = Math.min(first, start);
      last = Math.max(last, end);
    }
    change += touching(row - 1, first, last) + touching(row + 1, first, last) - 1;
    fill(row, from, to);
    // Joining two runs can fill one hole while it closes another, which leaves the count as it was.
    return change > 0 || (joined > 1 && change === 0);
  }

  function fill(row: number, from: number, to: number) {
    const runs = rows.get(row);
    if (!runs) {
      rows.set(row, [[from, to]]);
      minRow = Math.min(minRow, row);
      maxRow = Math.max(maxRow, row);
      return;
    }
    const i = firstFrom(runs, from - 1);
    let j = i;
    while (j < runs.length && runs[j][0] <= to + 1) {
      from = Math.min(from, runs[j][0]);
      to = Math.max(to, runs[j][1]);
      j++;
    }
    runs.splice(i, j - i, [from, to]);
  }

  /** The gaps between the runs of a row that reach into [from, to]. */
  function gapsAt(row: number, from: number, to: number): Run[] {
    const runs = rows.get(row);
    const gaps: Run[] = [];
    if (!runs) return gaps;
    for (let i = Math.max(1, firstFrom(runs, from)); i < runs.length && runs[i - 1][1] < to; i++)
      if (runs[i][0] > from) gaps.push([runs[i - 1][1] + 1, runs[i][0] - 1]);
    return gaps;
  }

  /** The holes beside these squares that are large enough to matter, each once. */
  function holesBeside(spans: readonly (readonly [row: number, from: number, to: number])[]): Region[] {
    const seen = new Map<string, Hole[]>(); // the gaps looked at, and with which others
    const found: Region[] = [];
    for (const [row, from, to] of spans) {
      for (let at = row - 1; at <= row + 1; at++) {
        for (const gap of gapsAt(at, from - 1, to + 1)) {
          if (seen.has(`${at}:${gap[0]}`)) continue;
          const list: Hole[] = [{ row: at, from: gap[0], to: gap[1] }];
          seen.set(`${at}:${gap[0]}`, list);
          let squares = 0;
          let outside = false;
          for (let i = 0; i < list.length && !outside; i++) {
            const { row: y, from: first, to: last } = list[i];
            squares += last - first + 1;
            for (const next of [y - 1, y + 1]) {
              const runs = rows.get(next);
              // Past the first or last run of a row is the open air.
              if (!runs || first < runs[0][0] || last > runs[runs.length - 1][1]) {
                outside = true;
                break;
              }
              for (const other of gapsAt(next, first, last)) {
                const key = `${next}:${other[0]}`;
                const known = seen.get(key);
                // A closed hole was read to its end, so this belongs to one that turned out to be open.
                if (known && known !== list) outside = true;
                if (known) continue;
                seen.set(key, list);
                list.push({ row: next, from: other[0], to: other[1] });
              }
            }
          }
          if (!outside && squares >= LEAST_SQUARES) found.push(measure(list.sort((a, b) => a.row - b.row || a.from - b.from)));
        }
      }
    }
    return found;
  }

  /**
   * Everything within `radius` of the segment a-b: one span per row, because the shape is convex. Returns the holes that
   * this may have closed.
   */
  function line(a: Point, b: Point, radius: number): Region[] {
    let closed = false;
    const spans: [number, number, number][] = [];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const squared = dx * dx + dy * dy;
    const first = Math.ceil((Math.min(a.y, b.y) - radius) / GRID_M);
    const last = Math.floor((Math.max(a.y, b.y) + radius) / GRID_M);
    for (let row = first; row <= last; row++) {
      const y = row * GRID_M;
      let low = Infinity;
      let high = -Infinity;
      for (const end of [a, b]) {
        const rest = radius * radius - (y - end.y) ** 2;
        if (rest < 0) continue;
        low = Math.min(low, end.x - Math.sqrt(rest));
        high = Math.max(high, end.x + Math.sqrt(rest));
      }
      if (squared > 0) {
        // The straight part: points beside the segment, within the radius of its line.
        const length = Math.sqrt(squared);
        const sides: [number, number][] = [];
        if (dy !== 0) {
          const centre = a.x + ((y - a.y) * dx) / dy;
          const half = (radius * length) / Math.abs(dy);
          sides.push([centre - half, centre + half]);
        } else if (Math.abs(y - a.y) <= radius) sides.push([-Infinity, Infinity]);
        for (let [from, to] of sides) {
          // Keep only where the nearest point of the line lies between the ends.
          if (dx !== 0) {
            const one = a.x - ((y - a.y) * dy) / dx;
            const two = one + squared / dx;
            from = Math.max(from, Math.min(one, two));
            to = Math.min(to, Math.max(one, two));
          } else if ((y - a.y) * dy < 0 || (y - b.y) * dy > 0) continue;
          if (from <= to) {
            low = Math.min(low, from);
            high = Math.max(high, to);
          }
        }
      }
      const from = Math.ceil(low / GRID_M);
      const to = Math.floor(high / GRID_M);
      if (from > to) continue;
      closed = cover(row, from, to) || closed;
      spans.push([row, from, to]);
    }
    return closed ? holesBeside(spans) : [];
  }

  /** The enclosed areas: gaps between covered runs that cannot reach the outside. */
  function holes(): Region[] {
    const gaps: Gap[] = [];
    const find = (i: number): number => {
      while (gaps[i].parent !== i) i = gaps[i].parent = gaps[gaps[i].parent].parent;
      return i;
    };
    let above: number[] = [];
    for (let row = minRow; row <= maxRow; row++) {
      const runs = rows.get(row) ?? [];
      const current: number[] = [];
      for (let i = 0; i <= runs.length; i++) {
        const from = i === 0 ? -Infinity : runs[i - 1][1] + 1;
        const to = i === runs.length ? Infinity : runs[i][0] - 1;
        current.push(gaps.length);
        gaps.push({ row, from, to, parent: gaps.length, outside: !isFinite(from) || !isFinite(to) || row === minRow || row === maxRow });
      }
      let k = 0;
      for (const index of current) {
        const gap = gaps[index];
        while (k < above.length && gaps[above[k]].to < gap.from) k++;
        for (let j = k; j < above.length && gaps[above[j]].from <= gap.to; j++) {
          const a = find(above[j]);
          const b = find(index);
          if (a === b) continue;
          gaps[b].parent = a;
          gaps[a].outside ||= gaps[b].outside;
        }
      }
      above = current;
    }
    const regions = new Map<number, Hole[]>();
    for (let i = 0; i < gaps.length; i++) {
      const root = find(i);
      if (gaps[root].outside) continue;
      const list = regions.get(root);
      if (list) list.push(gaps[i]);
      else regions.set(root, [gaps[i]]);
    }
    return [...regions.values()].map(measure);
  }

  return { line, holes, empty: () => rows.size === 0, runs: (row: number): readonly Run[] => rows.get(row) ?? [] };
}

function createSegment(origin: Coordinate) {
  const stroke = createStroke();
  const track: Point[] = [];
  const twice: number[] = []; // running shoelace sum
  const travelled: number[] = [];
  let enclosed: Region[] | null = null; // the holes, until the next fix changes the drawing
  const metres = 111_320;
  const scale = Math.cos((origin.latitude * Math.PI) / 180);
  const project = (at: Coordinate) => ({
    x: (((at.longitude - origin.longitude + 540) % 360) - 180) * metres * scale,
    y: (at.latitude - origin.latitude) * metres,
  });
  const unproject = (x: number, y: number): [number, number] => [
    origin.latitude + y / metres,
    ((origin.longitude + x / (metres * scale) + 540) % 360) - 180,
  ];

  const regions = () => (enclosed ??= stroke.empty() ? [] : stroke.holes());

  /**
   * What joining the newest fix to `index` would enclose, split into ground that is new and ground inside an area
   * that is closed already. Measured on up to 64 rows of the drawing; the stroke itself is neither.
   */
  function newGround(index: number, closed: ReadonlyMap<number, Run[]>): { fresh: number; known: number } {
    const last = track.length - 1;
    let low = Infinity, high = -Infinity;
    for (let i = index; i <= last; i++) {
      low = Math.min(low, track[i].y);
      high = Math.max(high, track[i].y);
    }
    const step = Math.max(1, Math.ceil((high - low) / GRID_M / 64));
    const crossings = new Map<number, [x: number, direction: number][]>(); // by row
    for (let i = index; i <= last; i++) {
      const a = track[i], b = track[i === last ? index : i + 1];
      const [from, to] = a.y < b.y ? [a.y, b.y] : [b.y, a.y];
      for (let row = Math.ceil(from / GRID_M / step) * step; row * GRID_M < to; row += step) {
        const x = a.x + ((row * GRID_M - a.y) * (b.x - a.x)) / (b.y - a.y);
        const list = crossings.get(row);
        if (list) list.push([x, a.y < b.y ? 1 : -1]);
        else crossings.set(row, [[x, a.y < b.y ? 1 : -1]]);
      }
    }
    let fresh = 0, known = 0;
    for (const [row, list] of crossings) {
      list.sort((a, b) => a[0] - b[0]);
      let winding = 0;
      for (let i = 0; i + 1 < list.length; i++) {
        winding += list[i][1];
        if (!winding) continue;
        const from = list[i][0] / GRID_M, to = list[i + 1][0] / GRID_M;
        const inside = covered(from, to, closed.get(row) ?? []);
        known += inside;
        fresh += Math.max(0, to - from - inside - covered(from, to, stroke.runs(row)));
      }
    }
    const square = step * GRID_M * GRID_M;
    return { fresh: fresh * square, known: known * square };
  }

  const at = (index: number): Coordinate => {
    const [latitude, longitude] = unproject(track[index].x, track[index].y);
    return { latitude, longitude };
  };

  return {
    /** `unseen`: nothing was received on the way here from the last fix. Returns the holes this may have closed. */
    add(fix: Fix, unseen = false): Region[] {
      const point = { ...project(fix), accurate: fix.accuracy <= CAPTURE_RULES.closureAccuracyM };
      const last = track.at(-1) ?? point;
      const step = Math.hypot(point.x - last.x, point.y - last.y);
      // A long unseen step only connects its ends: nobody knows what it passed close to.
      const wide = point.accurate && last.accurate && !(unseen && step > CAPTURE_RULES.closureM);
      const closed = stroke.line(last, point, wide ? CAPTURE_RULES.closureM / 2 : THIN_M);
      enclosed = null;
      travelled.push((travelled.at(-1) ?? 0) + step);
      twice.push((twice.at(-1) ?? 0) + last.x * point.y - point.x * last.y);
      track.push(point);
      return closed;
    },
    regions,
    /**
     * The cells of one enclosed area: those centred inside the area as walked (so a small loop is
     * neither inflated nor shrunk by hexagon edges), plus when the loop was completed, which decides
     * the order the adventure limit is applied in.
     */
    cells(region: Region): { cells: string[]; closedAt: number } {
      const radius = CAPTURE_RULES.closureM / 2;
      const byRow = new Map<number, Hole[]>();
      for (const gap of region.gaps) {
        const row = byRow.get(gap.row);
        if (row) row.push(gap);
        else byRow.set(gap.row, [gap]);
      }
      /** Is (x, y) within `reach` metres of the hole? */
      const near = (x: number, y: number, reach: number) => {
        for (let row = Math.ceil((y - reach) / GRID_M); row <= Math.floor((y + reach) / GRID_M); row++) {
          const gaps = byRow.get(row);
          if (!gaps) continue;
          const half = Math.sqrt(Math.max(0, reach * reach - (row * GRID_M - y) ** 2));
          if (gaps.some((g) => g.from * GRID_M <= x + half && g.to * GRID_M >= x - half)) return true;
        }
        return false;
      };
      const candidates = new Set<string>();
      const sample = (x: number, y: number) => candidates.add(latLngToCell(...unproject(x, y), 11));
      for (const gap of region.gaps) {
        if (gap.row % SAMPLE_STEP !== 0) continue;
        for (let column = gap.from; column <= gap.to; column += SAMPLE_STEP) sample(column * GRID_M, gap.row * GRID_M);
        sample(gap.to * GRID_M, gap.row * GRID_M);
      }
      if (!candidates.size) for (const gap of region.gaps) sample(gap.from * GRID_M, gap.row * GRID_M);
      const found = new Set<string>();
      for (const cell of new Set([...candidates].flatMap((c) => gridDisk(c, 1)))) {
        const [latitude, longitude] = cellToLatLng(cell);
        const centre = project({ latitude, longitude });
        if (near(centre.x, centre.y, radius + GRID_M)) found.add(cell);
      }
      // Never an empty capture: a loop big enough to count owns at least the cell at its middle.
      if (!found.size) {
        let row = 0, column = 0;
        for (const gap of region.gaps) {
          row += gap.row;
          column += (gap.from + gap.to) / 2;
        }
        found.add(latLngToCell(...unproject((column / region.gaps.length) * GRID_M, (row / region.gaps.length) * GRID_M), 11));
      }
      // The loop is complete when the walk last passes beside it.
      let closedAt = 0;
      for (let i = track.length - 1; i >= 0 && !closedAt; i--)
        if (near(track[i].x, track[i].y, radius + 2 * GRID_M)) closedAt = i + 1;
      return { cells: [...found], closedAt };
    },
    /**
     * The nearest earlier point of this segment that, joined to the newest fix, would enclose new ground:
     * what the "Close the loop" and "too large" hints show. Not a promise: the drawing decides.
     * Ground inside a loop that is closed already is not new, so walking on beside it is not an open loop.
     */
    closable(reachM: number): { start: Coordinate; distanceM: number; areaM2: number } | null {
      const j = track.length - 1;
      const end = track[j];
      type Candidate = { index: number; distanceM: number; areaM2: number };
      // The nearest point of each stretch of the track that passes within reach.
      const passes: Candidate[] = [];
      let pass: Candidate | null = null;
      for (let i = 0; i < j; i++) {
        const point = track[i];
        const distanceM = Math.hypot(point.x - end.x, point.y - end.y);
        if (distanceM > reachM) {
          pass = null;
          continue;
        }
        if (distanceM <= CAPTURE_RULES.closureM || (pass && distanceM >= pass.distanceM)) continue;
        const areaM2 = Math.abs(twice[j] - twice[i] + end.x * point.y - point.x * end.y) / 2;
        const around = travelled[j] - travelled[i] + distanceM;
        if (areaM2 < CAPTURE_RULES.minAreaM2 || (2 * areaM2) / around < CAPTURE_RULES.minWidthM) continue;
        if (pass) Object.assign(pass, { index: i, distanceM, areaM2 });
        else passes.push((pass = { index: i, distanceM, areaM2 }));
      }
      if (!passes.length) return null;
      passes.sort((a, b) => a.distanceM - b.distanceM);
      const closed = new Map<number, Run[]>();
      for (const region of regions()) {
        // An area over the limit is not captured, so cutting across it still encloses new ground.
        if (region.areaM2 > CAPTURE_RULES.maxAreaM2) continue;
        for (const { row, from, to } of region.gaps) {
          const list = closed.get(row);
          if (list) list.push([from, to]);
          else closed.set(row, [[from, to]]);
        }
      }
      for (const { index, distanceM, areaM2 } of passes) {
        if (!closed.size) return { start: at(index), distanceM, areaM2 };
        const { fresh, known } = newGround(index, closed);
        if (fresh >= MIN_HOLE_M2) return { start: at(index), distanceM, areaM2: (areaM2 * fresh) / (fresh + known) };
      }
      return null;
    },
  };
}

/**
 * Whether a break is only a hiccup: `next` is near where the track stopped. The speed check
 * looks back over several seconds, so a vehicle reported as a chain of short "jumps" is never joined.
 * Further away than two passes may join, the player must also have been able to move there during the
 * silence itself, so a position that jumps is not taken for movement.
 * Accuracy is not judged here: the scanner never lets a poor reading decide alone (see `settleMs`), and a
 * step to or from a poor fix is drawn thin, so it cannot enclose ground by width.
 */
function resumesNearby(
  recent: readonly Fix[], next: Fix, seenAt: number, paused: boolean, mode: ActivityMode, extraM = 0,
): boolean {
  const last = recent.at(-1);
  if (!last) return false;
  // The interruption is timed from the last confirmed reception, not from the last step walked.
  const waited = next.timestamp - seenAt;
  if (waited <= 0 || (!paused && waited > CAPTURE_RULES.resumeMaxMs)) return false;
  const metres = distance(last, next);
  const reach = (ms: number) => (rulesForMode(mode).maxSpeedMps * ms) / 1000;
  if (metres > (paused ? CAPTURE_RULES.pausedResumeM : CAPTURE_RULES.resumeM[mode]) + extraM) return false;
  if (metres > CAPTURE_RULES.closureM && metres > reach(waited)) return false;
  const since = recent[0];
  return distance(since, next) <= reach(next.timestamp - since.timestamp);
}

/** Collects what one adventure's accepted fixes enclose, segment by segment. */
export function createLoopScanner(mode: ActivityMode) {
  /** Everything captured so far. It only ever grows. */
  const kept = { loops: 0, cells: new Set<string>() };
  /** Why areas of the ended segments did not count. */
  const refused: CaptureSnapshot["rejected"] = {};
  let segment: ReturnType<typeof createSegment> | null = null;
  // The latest fixes, from the newest one older than the speed window onwards.
  const recent: Fix[] = [];
  let breaks = 0;
  // Cells of the open segment's areas, so an unchanged area is not recomputed on every fix.
  const cache = new Map<string, { cells: string[]; closedAt: number }>();
  /** Areas turned away by the adventure limit. */
  const full = new Set<string>();
  // Poor readings that follow a break, until a settled one decides whether it is joined.
  let held: { fixes: Fix[]; gap: { seenAt: number; paused: boolean } } | null = null;

  /** Draws a fix on the open segment. */
  function take(fix: Fix, unseen = false) {
    keep(segment!.add(fix, unseen));
    recent.push(fix);
    while (recent.length > 2 && recent[1].timestamp <= fix.timestamp - CAPTURE_RULES.resumeSpeedWindowMs) recent.shift();
  }
  /** Ends the open segment, if any, and starts a new one with these fixes. */
  function begin(fixes: Fix[]) {
    if (segment) breaks++;
    settle();
    refuse(refused);
    cache.clear();
    full.clear();
    segment = createSegment({ latitude: fixes[0].latitude, longitude: fixes[0].longitude });
    for (const fix of fixes) take(fix);
  }

  const counts = ({ areaM2 }: Region) => areaM2 >= CAPTURE_RULES.minAreaM2 && areaM2 <= CAPTURE_RULES.maxAreaM2;

  /** Keeps the ground of these areas of the open segment, for good. */
  function keep(regions: readonly Region[]) {
    const fitting = regions.filter(counts).map((region) => {
      let found = cache.get(region.key);
      if (!found) cache.set(region.key, (found = segment!.cells(region)));
      return { ...found, key: region.key };
    });
    // The adventure limit applies in the order the loops were completed, so reaching it only turns
    // away later loops and never takes back one that was already captured.
    fitting.sort((a, b) => a.closedAt - b.closedAt || (a.key < b.key ? -1 : 1));
    for (const { cells, key } of fitting) {
      const added = cells.filter((cell) => !kept.cells.has(cell));
      full.delete(key);
      if (kept.cells.size + added.length > CAPTURE_RULES.maxCells) {
        full.add(key);
        continue;
      }
      for (const cell of added) kept.cells.add(cell);
      if (added.length) kept.loops++;
    }
  }

  /** Counts the areas of the open segment that do not count, by reason. */
  function refuse(reasons: CaptureSnapshot["rejected"]) {
    const regions = segment?.regions() ?? [];
    const count = (reason: CaptureRejection, matches: (region: Region) => boolean) => {
      const found = regions.filter(matches).length;
      if (found) reasons[reason] = (reasons[reason] ?? 0) + found;
    };
    count("too_large", ({ areaM2 }) => areaM2 > CAPTURE_RULES.maxAreaM2);
    count("limit_reached", ({ key }) => full.has(key));
    // A sliver beside or inside ground that was captured is not a loop that failed.
    if (!kept.loops && regions.some(({ areaM2 }) => areaM2 < CAPTURE_RULES.minAreaM2)) reasons.too_small = (reasons.too_small ?? 0) + 1;
  }

  /** Reads the finished drawing of the open segment. */
  function settle() {
    if (segment) keep(segment.regions());
  }

  return {
    /**
     * The next accepted fix. `continues` is false when a gap separates it from the previous one;
     * `seenAt` and `paused` then say what kind of gap it was.
     */
    add(fix: Fix, continues: boolean, seenAt = recent.at(-1)?.timestamp ?? fix.timestamp, paused = false) {
      const settled = fix.accuracy <= CAPTURE_RULES.closureAccuracyM;
      if (held) {
        // A break is waiting for a settled reading, and it is judged by that one alone.
        const { fixes, gap } = held;
        const inTime = fix.timestamp - fixes[0].timestamp <= CAPTURE_RULES.settleMs;
        if (inTime && !settled && fixes.length < CAPTURE_RULES.settleReadings) {
          fixes.push(fix);
          return;
        }
        held = null;
        if (inTime && settled) {
          const { seenAt: since, paused: wasPaused } = gap;
          const drift = (rulesForMode(mode).maxSpeedMps * CAPTURE_RULES.settleDriftShare * (fix.timestamp - fixes[0].timestamp)) / 1000;
          if (resumesNearby(recent, fix, since, wasPaused, mode)) take(fix, true);
          // The first reading was nearby and the settled one confirms the track went on from it.
          else if (continues && resumesNearby(recent, fixes[0], since, wasPaused, mode) &&
            resumesNearby(recent, fix, since, wasPaused, mode, drift)) {
            fixes.forEach((reading, i) => take(reading, i === 0));
            take(fix);
          }
          // Poor readings that agree with the settled one are part of the new track; ones it
          // contradicts, or that it does not follow, were stray.
          else begin(continues ? [...fixes, fix] : [fix]);
          return;
        }
        begin(fixes); // never settled in time: not joined
      }
      if (!segment) begin([fix]);
      else if (!continues) {
        if (!settled) held = { fixes: [fix], gap: { seenAt, paused } };
        else if (resumesNearby(recent, fix, seenAt, paused, mode)) take(fix, true);
        else begin([fix]);
      } else take(fix);
    },
    /**
     * What is captured so far and why anything else is not. While recording it holds only ground that no later step
     * can take back, so the phone never promises more than the server grants; `final` reads the finished drawing too.
     */
    snapshot(final = false): CaptureSnapshot {
      if (final) settle();
      const rejected = { ...refused };
      refuse(rejected);
      if (breaks && !kept.loops && !Object.keys(rejected).length) rejected.interrupted = breaks;
      return { loops: kept.loops, cells: [...kept.cells].sort(), rejected };
    },
    closable: (reachM: number) => segment?.closable(reachM) ?? null,
  };
}

export type CaptureEvaluation = CaptureSnapshot;

/** One adventure's samples in recording order, for the preview and the server alike. */
export function createCaptureFeed(mode: ActivityMode) {
  const scanner = createLoopScanner(mode);
  const read = createFixReader(RULES_VERSION_BY_MODE[mode]);
  return {
    ...scanner,
    /** False when the sample adds nothing to the drawing, such as a stationary reading. */
    push(sample: Sample): boolean {
      const fix: AcceptedFix | null = read(sample);
      if (fix) scanner.add(fix, fix.continues, fix.seenAt, fix.paused);
      return fix !== null;
    },
  };
}

/** Authoritative evaluation of a whole expedition's samples (the server, at commit). */
export function evaluateCapture(mode: ActivityMode, samples: Iterable<Sample>): CaptureEvaluation {
  // The mode only decides which fixes count as movement; what they enclose is judged the same way.
  const feed = createCaptureFeed(mode);
  for (const sample of samples) feed.push(sample);
  return feed.snapshot(true);
}
