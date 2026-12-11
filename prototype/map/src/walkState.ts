import { cellKey, Coordinate, distance, Fix } from "./geo";
import { follows, MODE_RULES, stationarySampleMs, validFix, type ModeRules } from "./rules/modeRules.ts";

export { validWalkFix } from "./rules/walkFix.ts";

type Walk = {
  running: boolean;
  ended: boolean;
  meters: number;
  elapsed: number;
  path: Coordinate[];
  cells: string[];
  last: Fix | null;
  position: Fix | null;
  lastTimestamp: number | null;
  /** The latest reliable fix, moving or not: what continuity is measured from. */
  seen: Fix | null;
  /** A reliable fix that did not fit the track. It counts only if the next one confirms it. */
  suspect: Fix | null;
  /** A rejected fix arrived since `seen`. */
  weak: boolean;
  /** The fix to record from the latest action, and whether it opens a new segment. */
  record: { fix: Fix; starts: boolean } | null;
  recordedAt: number;
};
export type WalkAction =
  | { type: "fix"; fix: Fix }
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
  position: null,
  lastTimestamp: null,
  seen: null,
  suspect: null,
  weak: false,
  record: null,
  recordedAt: 0,
};
/** Nothing connects across a pause or an interruption. */
const broken = { last: null, seen: null, suspect: null, weak: false, record: null } as const;
/** `rules` defaults to walking (D05); running and cycling pass their own rules (D20). */
export function walkReducer(
  state: Walk,
  action: WalkAction,
  demoCells = true,
  rules: ModeRules = MODE_RULES.walk,
): Walk {
  if (action.type === "reset") return { ...initial };
  if (state.ended) return state;
  if (action.type === "interrupt") return { ...state, ...broken, path: [] };
  if (action.type === "pause")
    return { ...state, ...broken, running: !state.running };
  if (action.type === "end")
    return { ...state, ...broken, running: false, ended: true };
  if (action.type === "tick")
    return state.running &&
      Number.isFinite(action.seconds) &&
      action.seconds > 0
      ? { ...state, elapsed: state.elapsed + action.seconds }
      : state;
  const fix = action.fix;
  if (!state.running) return state;
  if (!Number.isFinite(fix.timestamp) || fix.timestamp < 0)
    return { ...state, record: null, weak: true };
  if (state.lastTimestamp !== null && fix.timestamp <= state.lastTimestamp)
    return state;
  const observed: Walk = { ...state, lastTimestamp: fix.timestamp, record: null };
  // A rejected fix counts for nothing and is treated like a fix that never arrived: only the gap
  // between reliable fixes ends a segment (D05 amendment).
  if (!validFix(fix, rules))
    return { ...observed, weak: true };
  const { last, seen, suspect } = state;
  let from: Fix | null = null;
  if (last && seen && fix.timestamp - (suspect ?? seen).timestamp <= rules.maxGapMs) {
    if (follows(last, seen, fix, rules)) from = last;
    // An isolated jump is set aside. It is real, and starts a new segment, when the next fix agrees
    // with it, or at once after a spell of weak reception long enough to have moved (D18 recovery).
    else if (!(state.weak && fix.timestamp - seen.timestamp > stationarySampleMs(rules)) &&
      !(suspect && follows(suspect, suspect, fix, rules)))
      return { ...observed, suspect: fix };
  }
  const reliable = { ...observed, seen: fix, suspect: null, weak: false };
  const meters = from ? distance(from, fix) : 0;
  if (from && meters < rules.jitterM) {
    // Standing still: the track stays alive, nothing is walked, and now and then it is recorded.
    return fix.timestamp - state.recordedAt < stationarySampleMs(rules)
      ? reliable
      : { ...reliable, record: { fix, starts: false }, recordedAt: fix.timestamp };
  }
  const key = demoCells ? cellKey(fix) : null;
  return {
    ...reliable,
    last: fix,
    position: fix,
    record: { fix, starts: !from },
    recordedAt: fix.timestamp,
    meters: state.meters + meters,
    path: !from ? [fix] : [...state.path.slice(-1999), fix],
    cells: key === null || state.cells.includes(key) ? state.cells : [...state.cells, key],
  };
}
