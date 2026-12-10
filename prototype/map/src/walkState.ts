import { cellKey, Coordinate, distance, Fix } from "./geo";
import { MODE_RULES, validFix, type ModeRules } from "./rules/modeRules.ts";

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
};
/** `rules` defaults to walking (D05); running and cycling pass their own rules (D20). */
export function walkReducer(
  state: Walk,
  action: WalkAction,
  demoCells = true,
  rules: ModeRules = MODE_RULES.walk,
): Walk {
  if (action.type === "reset") return { ...initial };
  if (state.ended) return state;
  if (action.type === "interrupt") return { ...state, last: null, path: [] };
  if (action.type === "pause")
    return { ...state, running: !state.running, last: null };
  if (action.type === "end")
    return { ...state, running: false, ended: true, last: null };
  if (action.type === "tick")
    return state.running &&
      Number.isFinite(action.seconds) &&
      action.seconds > 0
      ? { ...state, elapsed: state.elapsed + action.seconds }
      : state;
  const fix = action.fix;
  if (!state.running) return state;
  if (!Number.isFinite(fix.timestamp) || fix.timestamp < 0)
    return { ...state, last: null, path: [] };
  if (state.lastTimestamp !== null && fix.timestamp <= state.lastTimestamp)
    return state;
  const observed = { ...state, lastTimestamp: fix.timestamp };
  if (!validFix(fix, rules))
    return { ...observed, last: null, path: [] };
  // D05 trial: silence is an interruption even without an explicit error callback.
  const baseline =
    state.last && fix.timestamp - state.last.timestamp <= rules.maxGapMs
      ? state.last
      : null;
  const meters = baseline ? distance(baseline, fix) : 0;
  // Filter GPS jitter and impossible walking jumps. A teleport establishes a new baseline.
  const seconds = baseline ? (fix.timestamp - baseline.timestamp) / 1000 : 0;
  if (baseline && meters < rules.jitterM) return observed;
  const jump = baseline && meters / seconds > rules.maxSpeedMps;
  if (jump) return { ...observed, last: fix, path: [] };
  const key = demoCells ? cellKey(fix) : null;
  return {
    ...observed,
    last: fix,
    position: fix,
    meters: state.meters + meters,
    path: !baseline ? [fix] : [...state.path.slice(-1999), fix],
    cells: key === null || state.cells.includes(key) ? state.cells : [...state.cells, key],
  };
}
