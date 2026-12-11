// Per-mode movement rules (D05 for walking, D20 for running and cycling). Pure data and one
// predicate, imported by the app reducer, the discovery preview and the server evaluator, so a
// threshold can never differ between what the phone shows and what the server accepts.
//
// Every value is a trial value until the field tests of D05/D10/D20 approve it. Walking's values are
// exactly those of M2 and must not change to accommodate running or cycling.
import { RULES_VERSION_BY_MODE, type ActivityMode } from "../contracts/expedition.ts";
import { distance, type Fix } from "../geo.ts";

export type ModeRules = {
  mode: ActivityMode;
  rulesVersion: string;
  /** A fix with a worse horizontal accuracy (metres) is rejected and breaks the segment. */
  maxAccuracyM: number;
  /** A pair of fixes closer than this (metres) is jitter: nothing counts and the segment continues. */
  jitterM: number;
  /** A pair faster than this (metres per second) is a jump: it breaks the segment. */
  maxSpeedMps: number;
  /** A gap longer than this (milliseconds) between valid fixes starts a new segment. */
  maxGapMs: number;
};

export const MODE_RULES: Readonly<Record<ActivityMode, ModeRules>> = {
  walk: { mode: "walk", rulesVersion: RULES_VERSION_BY_MODE.walk, maxAccuracyM: 50, jitterM: 3, maxSpeedMps: 4, maxGapMs: 15000 },
  // 8 m/s is 28.8 km/h, above any sustained human running pace; faster pairs are GPS jumps or vehicles.
  run: { mode: "run", rulesVersion: RULES_VERSION_BY_MODE.run, maxAccuracyM: 50, jitterM: 3, maxSpeedMps: 8, maxGapMs: 15000 },
  // 15 m/s is 54 km/h. The gap is shorter than on foot: at speed one pair already spans up to 150 m.
  cycle: { mode: "cycle", rulesVersion: RULES_VERSION_BY_MODE.cycle, maxAccuracyM: 50, jitterM: 3, maxSpeedMps: 15, maxGapMs: 10000 },
};

export function rulesForMode(mode: ActivityMode): ModeRules {
  return MODE_RULES[mode];
}

export function rulesForVersion(version: string): ModeRules | null {
  return Object.values(MODE_RULES).find((rules) => rules.rulesVersion === version) ?? null;
}

/** GPS permission is not a fix: a sample counts only with finite coordinates and a good accuracy. */
export function validFix(fix: Fix, rules: Pick<ModeRules, "maxAccuracyM">): boolean {
  return (
    Number.isFinite(fix.timestamp) &&
    fix.timestamp >= 0 &&
    Number.isFinite(fix.latitude) &&
    Math.abs(fix.latitude) <= 90 &&
    Number.isFinite(fix.longitude) &&
    Math.abs(fix.longitude) <= 180 &&
    fix.accuracy !== null &&
    Number.isFinite(fix.accuracy) &&
    fix.accuracy >= 0 &&
    fix.accuracy <= rules.maxAccuracyM
  );
}

/**
 * How often a stationary phone records a reading. Standing still is not a signal gap, and these readings
 * are what shows the server that reception continued. A third of the gap leaves room for slow delivery.
 */
export const stationarySampleMs = (rules: ModeRules) => rules.maxGapMs / 3;

/**
 * Whether `fix` continues the track. `anchor` is the last fix that counted as movement; `seen` is the
 * latest reliable fix, which may be a stationary one. Reception must be unbroken since `seen` (movement
 * can be old after a long stop), and the speed must be plausible from both, so a long stop never buys a
 * teleport. Used by the phone and the server alike.
 */
export function follows(anchor: Fix, seen: Fix, fix: Fix, rules: ModeRules): boolean {
  const reach = (from: Fix) => (rules.maxSpeedMps * (fix.timestamp - from.timestamp)) / 1000;
  return fix.timestamp - seen.timestamp <= rules.maxGapMs &&
    distance(anchor, fix) <= reach(anchor) &&
    // Two readings of one standing spot can differ by the jitter filter on each side.
    distance(seen, fix) <= reach(seen) + 2 * rules.jitterM;
}
