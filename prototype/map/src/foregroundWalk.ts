import { initial, validWalkFix, walkReducer, type WalkAction } from "./walkState";
import { initialDiscovery, previewFix } from "./discovery.ts";
import type { RecordedFix } from "./discovery.ts";

type Phase = "idle" | "waiting" | "active" | "paused" | "interrupted" | "finished";
type Summary = { number: number; meters: number; elapsed: number };
type Session = {
  phase: Phase;
  track: typeof initial;
  completed: Summary[];
  discovery: typeof initialDiscovery;
  lastSample: RecordedFix | null;
};
type Action = Extract<WalkAction, { type: "fix" | "tick" | "interrupt" }> |
  { type: "start" | "pause" | "finish" | "cancel" };

export const idleWalk: Session = {
  phase: "idle", track: initial, completed: [], discovery: initialDiscovery, lastSample: null,
};

export function foregroundWalk(state: Session, action: Action): Session {
  const { phase, track, completed } = state;
  switch (action.type) {
    case "start":
      if (phase === "waiting" || phase === "active") return state;
      return phase === "finished"
        ? { ...idleWalk, phase: "waiting", completed }
        : { ...state, phase: "waiting" };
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
        return phase === "waiting" ? state : foregroundWalk(state, { type: "interrupt" });
      }
      if (phase === "waiting" && track.lastTimestamp !== null && action.fix.timestamp <= track.lastTimestamp) {
        return state;
      }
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
    case "tick":
      return phase === "active" ? { ...state, track: walkReducer(track, action) } : state;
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
