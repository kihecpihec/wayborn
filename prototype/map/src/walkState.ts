import { cellKey, Coordinate, distance, Fix } from "./geo";

// D05 trial thresholds.
const MIN_MOVE = 3;
const MAX_SPEED = 4;
// Share of the combined GPS uncertainty tolerated between two samples, so noise on a
// real walk does not keep discarding progress.
const STEP_NOISE = 0.15;
const MAX_GAP_MS = 15000;
const MAX_CLOCK_LEAD_MS = 60000;

type Walk = {
  running: boolean;
  ended: boolean;
  meters: number;
  elapsed: number;
  path: Coordinate[];
  cells: string[];
  /** Baseline: where counted movement continues from. */
  last: Fix | null;
  /** Previous valid sample, including ones too small to count as movement. */
  previous: Fix | null;
  position: Coordinate | null;
  lastTimestamp: number | null;
  /** The latest timestamp was implausibly far ahead of its receipt time. */
  clockAhead: boolean;
};
type Action =
  | { type: "fix"; fix: Fix }
  | { type: "place"; point: Coordinate }
  | { type: "tick"; seconds: number }
  | { type: "pause" }
  | { type: "end" }
  | { type: "interrupt" }
  | { type: "reset" };
export const initial: Walk = {
  running: true,
  ended: false,
  meters: 0,
  elapsed: 0,
  path: [],
  cells: [],
  last: null,
  previous: null,
  position: null,
  lastTimestamp: null,
  clockAhead: false,
};
const breakSegment = (state: Walk): Walk => ({
  ...state,
  last: null,
  previous: null,
  path: [],
});
function tooFast(from: Fix, to: Fix, noise = 0): boolean {
  const meters = distance(from, to) - noise;
  const seconds = (to.timestamp - from.timestamp) / 1000;
  return meters >= MIN_MOVE && meters / seconds > MAX_SPEED;
}
export function walkReducer(state: Walk, action: Action): Walk {
  if (action.type === "reset") return { ...initial };
  // Developer coordinates move the marker only; they never earn progress.
  if (action.type === "place") return { ...initial, position: action.point };
  if (state.ended) return state;
  if (action.type === "interrupt") return breakSegment(state);
  if (action.type === "pause")
    return { ...state, running: !state.running, last: null, previous: null };
  if (action.type === "end")
    return {
      ...state,
      running: false,
      ended: true,
      last: null,
      previous: null,
    };
  if (action.type === "tick")
    return state.running &&
      Number.isFinite(action.seconds) &&
      action.seconds > 0 &&
      // A longer update means the app was suspended, not active.
      action.seconds * 1000 <= MAX_GAP_MS
      ? { ...state, elapsed: state.elapsed + action.seconds }
      : state;
  const fix = action.fix;
  if (!state.running) return state;
  if (!Number.isFinite(fix.timestamp) || fix.timestamp < 0)
    return breakSegment(state);
  if (fix.mocked) return breakSegment(state);
  const clockAhead =
    fix.receivedAt !== undefined &&
    fix.timestamp - fix.receivedAt > MAX_CLOCK_LEAD_MS;
  if (state.lastTimestamp !== null && fix.timestamp <= state.lastTimestamp) {
    // Normally a stale sample, unless the stored time was itself the bad one.
    if (!state.clockAhead || clockAhead) return state;
    state = breakSegment(state);
  }
  const observed = { ...state, lastTimestamp: fix.timestamp, clockAhead };
  if (
    !Number.isFinite(fix.latitude) ||
    Math.abs(fix.latitude) > 90 ||
    !Number.isFinite(fix.longitude) ||
    Math.abs(fix.longitude) > 180 ||
    fix.accuracy === null ||
    !Number.isFinite(fix.accuracy) ||
    fix.accuracy < 0 ||
    fix.accuracy > 50
  )
    return breakSegment(observed);
  // Silence is an interruption even without an explicit error callback.
  const previous =
    state.previous && fix.timestamp - state.previous.timestamp <= MAX_GAP_MS
      ? state.previous
      : null;
  const baseline = previous ? state.last : null;
  const meters = baseline ? distance(baseline, fix) : 0;
  const uncertainty = (state.last?.accuracy ?? 0) + fix.accuracy;
  // Check the latest step as well as the average since the baseline, or time spent
  // stopped would hide a fast burst. Platforms report unknown speed as null or -1.
  const jump =
    (fix.speed ?? 0) > MAX_SPEED ||
    (baseline && tooFast(baseline, fix)) ||
    (previous && tooFast(previous, fix, uncertainty * STEP_NOISE));
  if (jump) return { ...observed, last: fix, previous: fix, path: [] };
  // Movement inside the combined GPS uncertainty may be drift. Keep the baseline so
  // slow walking still adds up, and only move the marker.
  if (baseline && meters < Math.max(MIN_MOVE, uncertainty))
    return { ...observed, previous: fix, position: fix };
  // Only the walk's first fix discovers immediately. Any later fresh baseline must
  // be confirmed by accepted movement, or resetting it in a vehicle (pause spam,
  // signal loss) would unlock land without ever passing the speed check.
  const discovered = baseline
    ? [cellKey(baseline), cellKey(fix)]
    : state.cells.length === 0
      ? [cellKey(fix)]
      : [];
  const added = [...new Set(discovered)].filter(
    (key) => !state.cells.includes(key),
  );
  return {
    ...observed,
    last: fix,
    previous: fix,
    position: fix,
    meters: state.meters + meters,
    path: !baseline ? [fix] : [...state.path.slice(-1999), fix],
    cells: added.length ? [...state.cells, ...added] : state.cells,
  };
}
