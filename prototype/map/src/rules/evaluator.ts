import { cellToBoundary, gridDisk, latLngToCell } from "h3-js";
import type { Sample } from "../contracts/expedition.ts";
import { distance } from "../geo.ts";
import type { Coordinate, Fix } from "../geo.ts";
import { follows, rulesForVersion, validFix, type ModeRules } from "./modeRules.ts";

/** Walking's version, kept under its M2 name. Running and cycling versions come from modeRules. */
export const SEGMENT_RULES_VERSION = "h3-walk-segments-v1";
export type SegmentFix = Fix & { segment: string };
type Result = { cells: string[]; reason: null } |
  { cells: []; reason: "unsupported_version" | CoverageFailure };
type CoverageFailure = "unsupported_region" | "coverage_limit";
type SampleRejection = "invalid_fix" | "out_of_order" | "jump" | "jitter";

type Summary = {
  rulesVersion: string;
  distanceM: number;
  acceptedSamples: number;
  rejected: Record<string, number>;
};

type SegmentState<Segment> = Summary & {
  /** Only present on checkpoints whose entire track has been timed. */
  activeMs?: number;
  lastFix: Readonly<Fix> | null;
  lastSegment: Segment | null;
  lastTimestamp: number | null;
  /** The latest reliable fix, moving or not. Absent in checkpoints written before it existed. */
  seen?: Readonly<Fix> | null;
};

/** JSON checkpoint for one expedition. Pass it back when evaluating the next chunk. */
export type EvaluatorState = SegmentState<number>;

// Work in a local longitude interval so a short dateline crossing remains short.
function unwrap(longitude: number, origin: number) {
  return origin + ((longitude - origin + 540) % 360) - 180;
}

type Point = [number, number];

function orientation(a: Point, b: Point, c: Point) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function intersects(a: Point, b: Point, c: Point, d: Point) {
  if (Math.max(a[0], b[0]) < Math.min(c[0], d[0]) ||
      Math.max(c[0], d[0]) < Math.min(a[0], b[0]) ||
      Math.max(a[1], b[1]) < Math.min(c[1], d[1]) ||
      Math.max(c[1], d[1]) < Math.min(a[1], b[1])) return false;
  return orientation(a, b, c) * orientation(a, b, d) <= 0 &&
    orientation(c, d, a) * orientation(c, d, b) <= 0;
}

export function crossedCells(start: Coordinate, end: Coordinate): string[] | null {
  const first = latLngToCell(start.latitude, start.longitude, 11);
  const last = latLngToCell(end.latitude, end.longitude, 11);
  const a: Point = [start.longitude, start.latitude];
  const b: Point = [unwrap(end.longitude, start.longitude), end.latitude];
  const queue = [first];
  const seen = new Set<string>();
  const crossed: string[] = [];
  // A reliable pair spans at most 60 metres on foot (D05) and 150 metres cycling (D20). This bound is a guard
  // against malformed geometry, not an activity-length limit.
  for (let index = 0; index < queue.length; index++) {
    const cell = queue[index];
    if (seen.has(cell)) continue;
    seen.add(cell);
    if (seen.size > 256) return null;
    const boundary: Point[] = cellToBoundary(cell).map(([lat, lng]) => [unwrap(lng, start.longitude), lat]);
    const touches = cell === first || cell === last ||
      boundary.some((point, i) => intersects(a, b, point, boundary[(i + 1) % boundary.length]));
    if (!touches) continue;
    crossed.push(cell);
    for (const neighbor of gridDisk(cell, 1)) {
      if (!seen.has(neighbor)) queue.push(neighbor);
    }
  }
  return crossed;
}

function evaluateSegments<Segment extends string | number>(
  rules: ModeRules,
  checkpoint: SegmentState<Segment> | null,
  samples: Iterable<Fix & { segment: Segment }>,
  // Called for every accepted fix; `continues` is false when it starts a new segment (capture, D22).
  onAccept?: (fix: Fix, continues: boolean) => void,
  // False when only the accepted fixes are wanted: cell coverage is by far the costliest step.
  cover = true,
): { state: SegmentState<Segment>; cells: string[] } | { reason: CoverageFailure } {
  const state: SegmentState<Segment> = checkpoint ? { ...checkpoint, rejected: { ...checkpoint.rejected } } : {
    rulesVersion: rules.rulesVersion,
    lastFix: null,
    lastSegment: null,
    lastTimestamp: null,
    activeMs: 0,
    distanceM: 0,
    acceptedSamples: 0,
    rejected: {},
  };
  const cells = new Set<string>();
  function reject(reason: SampleRejection) {
    state.rejected[reason] = (state.rejected[reason] ?? 0) + 1;
    if (reason !== "jitter") {
      state.lastFix = null;
      state.lastSegment = null;
      state.seen = null;
    }
  }

  for (const sample of samples) {
    if (!validFix(sample, rules) || sample.segment === "") {
      reject("invalid_fix");
      continue;
    }
    if (Math.abs(sample.latitude) > 85) return { reason: "unsupported_region" };
    if (state.lastTimestamp !== null && sample.timestamp <= state.lastTimestamp) {
      reject("out_of_order");
      continue;
    }
    // Jitter and jumps advance the ordering watermark even though they never
    // become the last accepted fix. Continuity and distance use that fix.
    state.lastTimestamp = sample.timestamp;
    const previous = state.lastFix;
    const seen = state.seen ?? previous;
    const { latitude, longitude, accuracy, timestamp } = sample;
    const reliable = { latitude, longitude, accuracy, timestamp };
    // Continuity is judged from the latest reliable fix, so a long stop is not a gap.
    if (previous && seen && sample.segment === state.lastSegment && timestamp - seen.timestamp <= rules.maxGapMs) {
      const metres = distance(previous, sample);
      if (!follows(previous, seen, sample, rules)) {
        reject("jump");
        continue;
      }
      if (state.activeMs !== undefined) state.activeMs += timestamp - seen.timestamp;
      if (metres < rules.jitterM) {
        state.seen = reliable;
        reject("jitter");
        continue;
      }
      const crossed = cover ? crossedCells(previous, sample) : [];
      if (!crossed) return { reason: "coverage_limit" };
      for (const cell of crossed) cells.add(cell);
      state.distanceM += metres;
      onAccept?.(sample, true);
    } else {
      onAccept?.(sample, false);
      if (cover) cells.add(latLngToCell(sample.latitude, sample.longitude, 11));
    }
    state.lastFix = reliable;
    state.seen = reliable;
    state.lastSegment = sample.segment;
    state.acceptedSamples++;
  }
  return { state, cells: [...cells].sort() };
}

function* sampleFixes(samples: Iterable<Sample>): Iterable<Fix & { segment: number }> {
  for (const [, segment, latitude, longitude, accuracy, timestamp] of samples) {
    yield { segment, latitude, longitude, accuracy, timestamp };
  }
}

/** Evaluate validated samples. Union the sorted, unique cells from each chunk. */
export function evaluateChunk(
  version: string,
  state: EvaluatorState | null,
  samples: readonly Sample[],
): { state: EvaluatorState; cells: string[] } | { reason: "unsupported_rules_version" | CoverageFailure } {
  const rules = rulesForVersion(version);
  if (!rules || (state && state.rulesVersion !== version)) return { reason: "unsupported_rules_version" };
  return evaluateSegments(rules, state, sampleFixes(samples));
}

export type AcceptedFix = Coordinate & {
  accuracy: number;
  timestamp: number;
  /** False when a gap separates this fix from the previous accepted one. */
  continues: boolean;
  /** When reception was last confirmed before this fix, and whether the player paused since. */
  seenAt: number;
  paused: boolean;
};

/**
 * Reads samples one at a time and returns the fix the movement rules accept, if any, with where the
 * track is continuous. Capture reads these, for the preview and the server alike.
 */
export function createFixReader(version: string): (sample: Sample) => AcceptedFix | null {
  const rules = rulesForVersion(version);
  let state: SegmentState<number> | null = null;
  let previous: Sample | null = null;
  let paused = false;
  return (sample) => {
    if (!rules) return null;
    let accepted: AcceptedFix | null = null;
    const seenAt = previous?.[5] ?? sample[5];
    // A segment step of 2 or more marks a manual pause (see foregroundWalk).
    paused ||= previous !== null && sample[1] - previous[1] >= 2;
    previous = sample;
    const result = evaluateSegments(rules, state, sampleFixes([sample]), (fix, continues) => {
      // An accepted fix always has an accuracy (validFix).
      accepted = { latitude: fix.latitude, longitude: fix.longitude, accuracy: fix.accuracy!,
        timestamp: fix.timestamp, continues, seenAt, paused };
      paused = false;
    }, false);
    if ("state" in result) state = result.state;
    return accepted;
  };
}

export function summarize(state: EvaluatorState): Summary {
  const { rulesVersion, distanceM, acceptedSamples, rejected } = state;
  return { rulesVersion, distanceM, acceptedSamples, rejected: { ...rejected } };
}

export function segmentCells(version: string, samples: readonly SegmentFix[]): Result {
  const rules = rulesForVersion(version);
  if (!rules) return { cells: [], reason: "unsupported_version" };
  const result = evaluateSegments(rules, null, samples);
  if ("reason" in result) return { cells: [], reason: result.reason };
  return { cells: result.cells, reason: null };
}
