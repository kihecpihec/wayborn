import { initial, validWalkFix, walkReducer, type WalkAction } from "./walkState";
import { initialDiscovery, previewFix } from "./discovery.ts";
import type { RecordedFix } from "./discovery.ts";

type Phase = "idle" | "waiting" | "active" | "paused" | "interrupted" | "finished";
type Summary = { number: number; meters: number; elapsed: number };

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
/** D05: a gap of more than 15 s is a new segment; D18 shows it as signal lost. */
export const SIGNAL_LOST_SECONDS = 15;
/** D18: active time counts only within this many seconds of the last valid fix. */
export const ACTIVE_TIME_GRACE_SECONDS = 15;
/** D18: unreliable reception this long notifies the player. */
export const SIGNAL_ALERT_SECONDS = 60;
const searching: Signal = { state: "searching", alert: false, sinceFix: 0, sinceValid: 0 };

type Session = {
  phase: Phase;
  track: typeof initial;
  completed: Summary[];
  discovery: typeof initialDiscovery;
  lastSample: RecordedFix | null;
  signal: Signal;
};
type Action = Extract<WalkAction, { type: "fix" | "tick" | "interrupt" }> |
  { type: "start" | "pause" | "finish" | "cancel" };

export const idleWalk: Session = {
  phase: "idle", track: initial, completed: [], discovery: initialDiscovery, lastSample: null, signal: searching,
};

export function foregroundWalk(state: Session, action: Action): Session {
  const { phase, track, completed } = state;
  switch (action.type) {
    case "start":
      if (phase === "waiting" || phase === "active") return state;
      return phase === "finished"
        ? { ...idleWalk, phase: "waiting", completed }
        : { ...state, phase: "waiting", signal: searching };
    case "cancel":
      if (phase !== "waiting") return state;
      return { ...state, phase: track.position ? "interrupted" : "idle" };
    case "pause":
    case "interrupt":
      if (phase !== "active" && phase !== "waiting") return state;
      return {
        ...state,
        phase: action.type === "pause" ? "paused" : "interrupted",
        track: walkReducer(track, { type: "interrupt" }),
        signal: searching,
      };
    case "finish":
      // Finishing twice must not list the same walk twice.
      if (phase === "finished" || !track.position) return phase === "finished" ? state : { ...state, phase: "idle" };
      return {
        ...state,
        phase: "finished",
        completed: [...completed, { number: completed.length + 1, meters: track.meters, elapsed: track.elapsed }],
      };
    case "fix": {
      if (phase !== "waiting" && phase !== "active") return state;
      if (!validWalkFix(action.fix)) {
        // D18: a rejected sample never stops the adventure. It counts for nothing and the
        // walking rules break the segment (walkReducer clears the baseline and path).
        const signal: Signal = { ...state.signal, state: "weak", sinceFix: 0 };
        return phase === "waiting"
          ? { ...state, signal }
          : { ...state, signal, track: walkReducer(track, action, false) };
      }
      if (phase === "waiting" && track.lastTimestamp !== null && action.fix.timestamp <= track.lastTimestamp) {
        return state;
      }
      // A valid fix: reception is good again and tracking resumes. After weak or lost
      // reception the baseline is gone, so this fix starts a new segment (no bridging).
      state = { ...state, signal: { state: "good", alert: false, sinceFix: 0, sinceValid: 0 } };
      const next = walkReducer(track, action, false);
      const fix = next.last;
      if (!fix || fix !== next.position || fix === track.last || fix.accuracy === null) {
        return { ...state, phase: "active", track: next };
      }
      const lastSample = {
        ...fix,
        accuracy: fix.accuracy,
        sequence: (state.lastSample?.sequence ?? -1) + 1,
        segment: state.lastSample ? state.lastSample.segment + Number(next.path.length === 1) : 0,
      };
      return {
        ...state, phase: "active", track: next, lastSample,
        discovery: previewFix(state.discovery, lastSample),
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
      if (signal.sinceFix >= SIGNAL_LOST_SECONDS && before.state !== "lost") {
        signal.state = "lost";
        // D05/D18: silence breaks the segment explicitly.
        if (phase === "active") next = walkReducer(next, { type: "interrupt" });
      }
      signal.alert = signal.state !== "good" && signal.sinceValid >= SIGNAL_ALERT_SECONDS;
      if (phase === "active") {
        // D18: active time counts only within the grace period after the last valid fix.
        const counted = Math.min(seconds, Math.max(0, ACTIVE_TIME_GRACE_SECONDS - before.sinceValid));
        if (counted > 0) next = walkReducer(next, { type: "tick", seconds: counted });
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
