// Territory capture geometry (D22, capture-rules-v3, trial). Shared by the server (authoritative) and
// the phone (provisional preview), so the two can never disagree about what is enclosed. The same rules
// apply to Walk, Run and Cycle, except how far a player may have moved during a signal interruption.
//
// Capture is every area the adventure's track encloses, anywhere along it, not only loops back to the
// start. Each continuous accepted segment is drawn as a stroke half the closing tolerance wide on each
// side, so passes within the tolerance join; the holes left in that stroke are the enclosed areas.
// Because holes are read from the whole drawing, any number of loops, shared sides, crossings and
// overshoots work. Two passes only join across the tolerance when both are accurate enough to say they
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
/** Cell sampling spacing in grid squares (12 m), well inside a resolution-11 cell. */
const SAMPLE_STEP = 3;

type Fix = Coordinate & { accuracy: number; timestamp: number };
type Point = { x: number; y: number; accurate: boolean };
type Run = [number, number]; // first and last covered column
type Gap = { row: number; from: number; to: number; parent: number; outside: boolean };
type Region = { gaps: Gap[]; areaM2: number; key: string };

/** One continuous segment drawn on a grid: rows of covered column runs. */
function createStroke() {
  const rows = new Map<number, Run[]>();
  let minRow = Infinity;
  let maxRow = -Infinity;

  function cover(row: number, from: number, to: number) {
    const runs = rows.get(row);
    if (!runs) {
      rows.set(row, [[from, to]]);
      minRow = Math.min(minRow, row);
      maxRow = Math.max(maxRow, row);
      return;
    }
    let i = 0;
    while (i < runs.length && runs[i][1] < from - 1) i++;
    let j = i;
    while (j < runs.length && runs[j][0] <= to + 1) {
      from = Math.min(from, runs[j][0]);
      to = Math.max(to, runs[j][1]);
      j++;
    }
    runs.splice(i, j - i, [from, to]);
  }

  /** Everything within `radius` of the segment a-b: one span per row, because the shape is convex. */
  function line(a: Point, b: Point, radius: number) {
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
      if (from <= to) cover(row, from, to);
    }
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
    const regions = new Map<number, Gap[]>();
    for (let i = 0; i < gaps.length; i++) {
      const root = find(i);
      if (gaps[root].outside) continue;
      const list = regions.get(root);
      if (list) list.push(gaps[i]);
      else regions.set(root, [gaps[i]]);
    }
    return [...regions.values()].map((list) => {
      let squares = 0;
      let overlap = 0;
      const byRow = new Map<number, Gap[]>();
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
    });
  }

  return { line, holes, empty: () => rows.size === 0 };
}

function createSegment(origin: Coordinate) {
  const stroke = createStroke();
  const track: Point[] = [];
  const twice: number[] = []; // running shoelace sum
  const travelled: number[] = [];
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

  const at = (index: number): Coordinate => {
    const [latitude, longitude] = unproject(track[index].x, track[index].y);
    return { latitude, longitude };
  };

  return {
    /** `unseen`: nothing was received on the way here from the last fix. */
    add(fix: Fix, unseen = false) {
      const point = { ...project(fix), accurate: fix.accuracy <= CAPTURE_RULES.closureAccuracyM };
      const last = track.at(-1) ?? point;
      const step = Math.hypot(point.x - last.x, point.y - last.y);
      // A long unseen step only connects its ends: nobody knows what it passed close to.
      const wide = point.accurate && last.accurate && !(unseen && step > CAPTURE_RULES.closureM);
      stroke.line(last, point, wide ? CAPTURE_RULES.closureM / 2 : THIN_M);
      travelled.push((travelled.at(-1) ?? 0) + step);
      twice.push((twice.at(-1) ?? 0) + last.x * point.y - point.x * last.y);
      track.push(point);
    },
    regions: () => (stroke.empty() ? [] : stroke.holes()),
    /**
     * The cells of one enclosed area: those centred inside the area as walked (so a small loop is
     * neither inflated nor shrunk by hexagon edges), plus when the loop was completed, which decides
     * the order the adventure limit is applied in.
     */
    cells(region: Region): { cells: string[]; closedAt: number } {
      const radius = CAPTURE_RULES.closureM / 2;
      const byRow = new Map<number, Gap[]>();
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
     * The nearest earlier point of this segment that, joined to the newest fix, would enclose an area:
     * what the "Close the loop" and "too large" hints show. Not a promise: the drawing decides.
     */
    closable(reachM: number): { start: Coordinate; distanceM: number; areaM2: number } | null {
      const j = track.length - 1;
      const end = track[j];
      let best: { index: number; distanceM: number; areaM2: number } | null = null;
      for (let i = 0; i < j; i++) {
        const point = track[i];
        const distanceM = Math.hypot(point.x - end.x, point.y - end.y);
        if (distanceM > reachM || distanceM <= CAPTURE_RULES.closureM || (best && distanceM >= best.distanceM)) continue;
        const areaM2 = Math.abs(twice[j] - twice[i] + end.x * point.y - point.x * end.y) / 2;
        const around = travelled[j] - travelled[i] + distanceM;
        if (areaM2 >= CAPTURE_RULES.minAreaM2 && (2 * areaM2) / around >= CAPTURE_RULES.minWidthM)
          best = { index: i, distanceM, areaM2 };
      }
      return best && { start: at(best.index), distanceM: best.distanceM, areaM2: best.areaM2 };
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
  type Total = { loops: number; cells: Set<string>; rejected: CaptureSnapshot["rejected"] };
  const done: Total = { loops: 0, cells: new Set(), rejected: {} };
  let segment: ReturnType<typeof createSegment> | null = null;
  // The latest fixes, from the newest one older than the speed window onwards.
  const recent: Fix[] = [];
  let breaks = 0;
  // Cells of the open segment's areas, so an unchanged area is not recomputed on every fix.
  const cache = new Map<string, { cells: string[]; closedAt: number }>();
  // Poor readings that follow a break, until a settled one decides whether it is joined.
  let held: { fixes: Fix[]; gap: { seenAt: number; paused: boolean } } | null = null;

  /** Draws a fix on the open segment. */
  function take(fix: Fix, unseen = false) {
    segment!.add(fix, unseen);
    recent.push(fix);
    while (recent.length > 2 && recent[1].timestamp <= fix.timestamp - CAPTURE_RULES.resumeSpeedWindowMs) recent.shift();
  }
  /** Ends the open segment, if any, and starts a new one with these fixes. */
  function begin(fixes: Fix[]) {
    if (segment) breaks++;
    evaluate(done);
    cache.clear();
    segment = createSegment({ latitude: fixes[0].latitude, longitude: fixes[0].longitude });
    for (const fix of fixes) take(fix);
  }

  function evaluate(into: Total) {
    if (!segment) return into;
    let small = false;
    let accepted = false;
    const fitting: { cells: string[]; closedAt: number; key: string }[] = [];
    for (const region of segment.regions()) {
      if (region.areaM2 < CAPTURE_RULES.minAreaM2) {
        small = true;
        continue;
      }
      if (region.areaM2 > CAPTURE_RULES.maxAreaM2) {
        into.rejected.too_large = (into.rejected.too_large ?? 0) + 1;
        continue;
      }
      let found = cache.get(region.key);
      if (!found) cache.set(region.key, (found = segment.cells(region)));
      fitting.push({ ...found, key: region.key });
    }
    // The adventure limit applies in the order the loops were completed, so reaching it only turns
    // away later loops and never takes back one that was already captured.
    fitting.sort((a, b) => a.closedAt - b.closedAt || (a.key < b.key ? -1 : 1));
    for (const { cells } of fitting) {
      const added = cells.filter((cell) => !into.cells.has(cell));
      if (into.cells.size + added.length > CAPTURE_RULES.maxCells) {
        into.rejected.limit_reached = (into.rejected.limit_reached ?? 0) + 1;
        continue;
      }
      for (const cell of added) into.cells.add(cell);
      into.loops++;
      accepted = true;
    }
    if (small && !accepted) into.rejected.too_small = (into.rejected.too_small ?? 0) + 1;
    return into;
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
    snapshot(): CaptureSnapshot {
      const total = evaluate({ loops: done.loops, cells: new Set(done.cells), rejected: { ...done.rejected } });
      if (breaks && !total.loops && !Object.keys(total.rejected).length) total.rejected.interrupted = breaks;
      return { loops: total.loops, cells: [...total.cells].sort(), rejected: total.rejected };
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
  return feed.snapshot();
}
