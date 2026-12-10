// What the World Map shows for each adventure state (M2-01, M2-03, M2-04, M2-11, M2-11b,
// M2-12, M2-13, M2-14). Pure: no react-native imports, so Node unit tests load it.
// It reads the session; it never changes it.
import type { AdventurePhase } from "./navigation/adventureBanner";
import { modeLabel, type ActivityMode } from "./activityMode.ts";
import type { SignalState } from "./foregroundWalk";
import type { WalkNotice } from "./useForegroundWalk";
import type { GpsStatusState, MapNoticeKind } from "./ui/statusAppearance";

export type MapMode =
  | "idle" // M2-01, M2-11b
  | "searching" // M2-11
  | "recording" // M2-03, M2-13
  | "paused" // M2-04
  | "interrupted" // M2-12 pattern: stopped in this session, Resume or Finish
  | "recovery" // M2-14: a draft left by an earlier app run
  | "finished"; // M2-06 behind the completion sheet

export type MapNoticeModel = {
  kind: MapNoticeKind;
  title: string;
  body: string;
  action?: { label: string; id: "settings" | "retry-storage" | "retry-save" | "retry-discovery" };
};

export type MapScreenInput = {
  phase: AdventurePhase;
  notice: WalkNotice | null;
  saving: boolean;
  saveError: string;
  storage: "loading" | "unavailable" | "failed" | "ready";
  online: boolean;
  discoveryIncomplete: boolean;
  recoveryDraft: boolean;
  /** At least one GPS fix was accepted in this adventure. */
  hasFix: boolean;
  /** GPS reception while searching or recording (D18); ignored otherwise. */
  signal?: SignalState;
  /** Unreliable reception for 60 s: the player is told and the search continues. */
  signalAlert?: boolean;
};

export type MapScreenModel = {
  mode: MapMode;
  /** Player chip (idle states) or live HUD (an adventure is under way). */
  top: "player" | "hud";
  /** HUD trailing chip: the activity type while recording, Paused, or Stopped. */
  hudStatus: "walk" | "paused" | "stopped";
  gps: { state: GpsStatusState; label: string } | null;
  notice: MapNoticeModel | null;
};


const interruption: Record<WalkNotice, MapNoticeModel | null> = {
  "permission-denied": {
    kind: "permission",
    title: "Location access was not allowed",
    body: "Allow location while using the app to start an adventure. The map stays available.",
  },
  "permission-blocked": {
    kind: "permission",
    title: "Location is off for Wayborn",
    body: "Allow location while using the app to start an adventure. The map stays available.",
    action: { label: "Settings", id: "settings" },
  },
  // The background case uses the interrupted panel instead of a notice.
  background: null,
};

/**
 * D18 reception notices while recording (M2-12) or searching (M2-11). Weak or lost GPS
 * never stops the adventure; tracking resumes by itself with the next valid fix.
 */
function signalNotice(mode: MapMode, signal: SignalState | undefined, alert: boolean): MapNoticeModel | null {
  if (mode === "searching")
    return alert
      ? {
          kind: "gps-lost",
          title: "Still searching for GPS",
          body: "Nothing is recorded until a valid fix. Try where your phone can see the open sky, or cancel the search.",
        }
      : null;
  if (mode !== "recording") return null;
  if (alert)
    return {
      kind: "gps-lost",
      title: "Still no reliable GPS",
      body: "Wayborn keeps searching and resumes by itself. Nothing is counted meanwhile; you can pause or finish.",
    };
  if (signal === "lost")
    return {
      kind: "gps-lost",
      title: "GPS signal lost",
      body: "Searching for a signal. Nothing is counted until it returns, and the gap is never filled in.",
    };
  if (signal === "weak")
    return {
      kind: "weak-gps",
      title: "Weak GPS signal",
      body: "Movement isn't counted until the signal improves. The gap is never filled in.",
    };
  return null;
}

export function mapScreen(input: MapScreenInput): MapScreenModel {
  const mode: MapMode =
    input.phase === "waiting"
      ? "searching"
      : input.phase === "active"
        ? "recording"
        : input.phase === "paused"
          ? "paused"
          : input.phase === "interrupted" && input.hasFix
            ? "interrupted"
            : input.phase === "finished"
              ? "finished"
              : input.recoveryDraft
                ? "recovery"
                : "idle";
  const underway = mode === "recording" || mode === "paused" || mode === "interrupted" || mode === "recovery";
  return {
    mode,
    top: underway ? "hud" : "player",
    hudStatus: mode === "paused" ? "paused" : mode === "interrupted" || mode === "recovery" ? "stopped" : "walk",
    gps: gpsChip(mode, input.signal),
    notice: notice(mode, input),
  };
}

function gpsChip(mode: MapMode, signal: SignalState | undefined): MapScreenModel["gps"] {
  switch (mode) {
    case "searching":
      return signal === "weak"
        ? { state: "weak", label: "Weak GPS · waiting for a valid fix…" }
        : signal === "lost"
          ? { state: "lost", label: "No GPS fix yet · still searching…" }
          : { state: "acquiring", label: "Waiting for a valid GPS fix…" };
    case "recording":
      return signal === "weak"
        ? { state: "weak", label: "Weak GPS · not counting" }
        : signal === "lost"
          ? { state: "lost", label: "GPS signal lost · searching…" }
          : { state: "good", label: "GPS good · Recording" };
    default:
      return null;
  }
}

function notice(mode: MapMode, input: MapScreenInput): MapNoticeModel | null {
  if (input.saveError)
    return {
      kind: "storage",
      title: "Adventure not fully saved",
      body: "Retry saving before leaving this session. Your recorded data is kept.",
      action: { label: "Retry", id: "retry-save" },
    };
  if (input.storage === "failed")
    return {
      kind: "storage",
      title: "Storage unavailable",
      body: "Saved adventures could not be opened on this device. Retry before starting an adventure.",
      action: { label: "Retry", id: "retry-storage" },
    };
  // The search was interrupted (the app went to the background) before any accepted fix:
  // nothing was recorded, so nothing can be finished.
  if (mode === "idle" && input.phase === "interrupted")
    return {
      kind: "gps-lost",
      title: "No GPS fix yet",
      body: "Nothing was recorded. Start the adventure again when you're ready.",
    };
  if ((mode === "idle" || mode === "interrupted") && input.notice) {
    const message = interruption[input.notice];
    if (message) return message;
  }
  const reception = signalNotice(mode, input.signal, input.signalAlert ?? false);
  if (reception) return reception;
  if (!input.online)
    return {
      kind: "offline",
      title: "You're offline",
      body:
        mode === "recording" || mode === "paused" || mode === "searching"
          ? "Recording continues on this device. Map areas you haven't loaded may be blank."
          : "Adventures are saved on this device and sync later. Map areas you haven't loaded may be blank.",
    };
  if (input.discoveryIncomplete && mode === "idle")
    return {
      kind: "tiles",
      title: "Discovery preview incomplete",
      body: "Some saved adventures couldn't be shown on the map. Nothing is lost.",
      action: { label: "Retry", id: "retry-discovery" },
    };
  return null;
}

/** HUD trailing chip label. */
export function hudStatusLabel(status: MapScreenModel["hudStatus"], mode: ActivityMode = "walk") {
  return status === "paused" ? "Paused" : status === "stopped" ? "Stopped" : modeLabel(mode);
}
