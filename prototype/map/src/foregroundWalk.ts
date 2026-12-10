import { initial, walkReducer, type WalkAction } from "./walkState";
import { initialDiscovery, previewFix } from "./discovery.ts";
import { isActivityMode, type ActivityMode } from "./contracts/expedition.ts";
import { rulesForMode, validFix } from "./rules/modeRules.ts";
import type { RecordedFix } from "./discovery.ts";

type Phase = "idle" | "waiting" | "active" | "paused" | "interrupted" | "finished";
type Summary = { number: number; meters: number; elapsed: number; mode: ActivityMode };

/**
 * GPS reception while the watcher runs (D18 automatic recovery). Lifecycle only: which
 * samples count is still decided by the D05 rules in `validWalkFix` and `walkReducer`.
 *   searching: waiting for the first valid fix of this start or resume
 *   good: the last fix was valid
 *   weak: the last fix was rejected (the segment is broken; nothing counts)
 *   lost: no fix at all for SIGNAL_LOST_SECONDS (the segment is broken)
 */
export type SignalState = "searching" | "good" | "weak" | "lost";
export type Signal = {
  state: SignalState;
  /** Unreliable reception for SIGNAL_ALERT_SECONDS: the player is told; the search goes on. */
  alert: boolean;
  /** Seconds since any fix, valid or not (or since the search started). */
  sinceFix: number;
  /** Seconds since the last valid fix (or since the search started). */
  sinceValid: number;
};
/**
 * D05: a gap of more than 15 s is a new segment; D18 shows it as signal lost. These are walking's
 * values; each mode has its own gap in its rules (D20: 15 s walking and running, 10 s cycling), which
 * is also the signal-lost threshold and the active-time grace period of that mode.
 */
export const SIGNAL_LOST_SECONDS = 15;
/** D18: active time counts only within this many seconds of the last valid fix (walking). */
export const ACTIVE_TIME_GRACE_SECONDS = 15;
/** D18: unreliable reception this long notifies the player. */
export const SIGNAL_ALERT_SECONDS = 60;
const searching: Signal = { state: "searching", alert: false, sinceFix: 0, sinceValid: 0 };

type Session = {
  phase: Phase;
  /** Fixed at the start of an adventure and kept through pause, interruption and resume (D13, MODE-05). */
  mode: ActivityMode;
  track: typeof initial;
  completed: Summary[];
  discovery: typeof initialDiscovery;
  lastSample: RecordedFix | null;
  signal: Signal;
  /** The player paused since the last recorded sample. */
  pausedSince: boolean;
};
type Action = Extract<WalkAction, { type: "fix" | "tick" | "interrupt" }> |
  { type: "pause" | "finish" | "cancel" } |
  /** `mode` chooses the activity of a new adventure only; resuming never changes it. */
  { type: "start"; mode?: ActivityMode };

export const idleWalk: Session = {
  phase: "idle", mode: "walk", track: initial, completed: [], discovery: initialDiscovery, lastSample: null, signal: searching,
  pausedSince: false,
};

export function foregroundWalk(state: Session, action: Action): Session {
  const { phase, track, completed } = state;
  const rules = rulesForMode(state.mode);
  const gapSeconds = rules.maxGapMs / 1000;
  switch (action.type) {
    case "start": {
      if (phase === "waiting" || phase === "active") return state;
      if (phase === "finished") {
        return { ...idleWalk, mode: isActivityMode(action.mode) ? action.mode : "walk", phase: "waiting", completed };
      }
      // Paused or interrupted: this is a resume and keeps the recorded mode. Only an adventure that never
      // recorded a fix (idle, or a cancelled search) may pick its mode here.
      const fresh = !track.position;
      return { ...state, mode: fresh && isActivityMode(action.mode) ? action.mode : state.mode, phase: "waiting", signal: searching };
    }
    case "cancel":
      if (phase !== "waiting") return state;
      return { ...state, phase: track.position ? "interrupted" : "idle" };
    case "pause":
    case "interrupt":
      if (phase !== "active" && phase !== "waiting") return state;
      return {
        ...state,
        phase: action.type === "pause" ? "paused" : "interrupted",
        track: walkReducer(track, { type: "interrupt" }, false, rules),
        signal: searching,
        pausedSince: state.pausedSince || action.type === "pause",
      };
    case "finish":
      // Finishing twice must not list the same walk twice.
      if (phase === "finished" || !track.position) return phase === "finished" ? state : { ...state, phase: "idle" };
      return {
        ...state,
        phase: "finished",
        completed: [...completed, { number: completed.length + 1, meters: track.meters, elapsed: track.elapsed, mode: state.mode }],
      };
    case "fix": {
      if (phase !== "waiting" && phase !== "active") return state;
      if (!validFix(action.fix, rules)) {
        // D18: a rejected sample never stops the adventure and counts for nothing. The segment
        // ends only if reliable fixes stay away longer than the mode's gap.
        const signal: Signal = { ...state.signal, state: "weak", sinceFix: 0 };
        return phase === "waiting"
          ? { ...state, signal }
          : { ...state, signal, track: walkReducer(track, action, false, rules) };
      }
      if (phase === "waiting" && track.lastTimestamp !== null && action.fix.timestamp <= track.lastTimestamp) {
        return state;
      }
      // A valid fix: reception is good again and tracking resumes. After weak or lost
      // reception the baseline is gone, so this fix starts a new segment (no bridging).
      state = { ...state, signal: { state: "good", alert: false, sinceFix: 0, sinceValid: 0 } };
      const next = walkReducer(track, action, false, rules);
      // A movement point, or a stationary reading that keeps the track's continuity on record.
      const record = next === track ? null : next.record;
      if (!record || record.fix.accuracy === null) {
        return { ...state, phase: "active", track: next };
      }
      // The contract allows segment numbers to skip: a step of 2 says the player paused, which the
      // server never joins for capture. It can only make capture stricter, so it needs no trust.
      const step = record.starts ? (state.pausedSince ? 2 : 1) : 0;
      const lastSample = {
        ...record.fix,
        accuracy: record.fix.accuracy,
        sequence: (state.lastSample?.sequence ?? -1) + 1,
        segment: state.lastSample ? state.lastSample.segment + step : 0,
      };
      return {
        ...state, phase: "active", track: next, lastSample, pausedSince: false,
        discovery: previewFix(state.discovery, lastSample, state.mode),
      };
    }
    case "tick": {
      if (phase !== "active" && phase !== "waiting") return state;
      const seconds = Number.isFinite(action.seconds) && action.seconds > 0 ? action.seconds : 0;
      if (!seconds) return state;
      const before = state.signal;
      const signal: Signal = {
        ...before,
        sinceFix: before.sinceFix + seconds,
        sinceValid: before.sinceValid + seconds,
      };
      let next = track;
      if (signal.sinceFix >= gapSeconds && before.state !== "lost") {
        signal.state = "lost";
        // D05/D18: silence breaks the segment explicitly.
        if (phase === "active") next = walkReducer(next, { type: "interrupt" }, false, rules);
      }
      signal.alert = signal.state !== "good" && signal.sinceValid >= SIGNAL_ALERT_SECONDS;
      if (phase === "active") {
        // D18: active time counts only within the grace period after the last valid fix.
        const counted = Math.min(seconds, Math.max(0, gapSeconds - before.sinceValid));
        if (counted > 0) next = walkReducer(next, { type: "tick", seconds: counted }, false, rules);
      }
      return { ...state, track: next, signal };
    }
  }
}

/** Observe every domain transition before React can batch the rendered snapshots. */
export function createWalkDispatcher(
  publish: (state: Session) => void,
  observe: (previous: Session, next: Session) => void,
) {
  let state = idleWalk;
  return (action: Action) => {
    const previous = state;
    state = foregroundWalk(previous, action);
    if (state !== previous) {
      observe(previous, state);
      publish(state);
    }
  };
}
