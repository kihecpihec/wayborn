// What the World Map shows for each adventure state (M2-01, M2-03, M2-04, M2-11, M2-11b,
// M2-12, M2-13, M2-14). Pure: no react-native imports, so Node unit tests load it.
// It reads the session; it never changes it.
import type { AdventurePhase } from "../navigation/adventureBannerModel";
import { modeLabel, type ActivityMode } from "../activityMode.ts";
import type { SignalState } from "../adventure/foregroundWalk";
import type { WalkNotice } from "../adventure/useForegroundWalk";
import type { GpsStatusState, MapNoticeKind } from "../ui/statusAppearance";

/** Shown on the paused sheet. 15 m is `CAPTURE_RULES.pausedResumeM`; a loop only joins across a pause when resumed that close. */
export const PAUSE_NOTE = "Movement won’t count. Resume within 15 m of this spot to keep your loop joined.";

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
  /** "player": the idle Map, with only the season countdown on top. "hud": an adventure is under way. */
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
    body: "Allow location to start an adventure. The map still works.",
  },
  "permission-blocked": {
    kind: "permission",
    title: "Location is off for Wayborn",
    body: "Allow location to start an adventure. The map still works.",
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
          body: "Nothing is recorded yet. Try open sky, or cancel.",
        }
      : null;
  if (mode !== "recording") return null;
  if (alert)
    return {
      kind: "gps-lost",
      title: "Still no reliable GPS",
      body: "Nothing counts until it returns. You can pause or finish.",
    };
  if (signal === "lost")
    return {
      kind: "gps-lost",
      title: "GPS signal lost",
      body: "Nothing counts until it returns.",
    };
  if (signal === "weak")
    return {
      kind: "weak-gps",
      title: "Weak GPS · Recording",
      body: "Missing distance won’t count. Move to open sky to recover your signal.",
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
        ? { state: "weak", label: "Weak GPS. Recording hasn’t started." }
        : signal === "lost"
          ? { state: "lost", label: "No GPS fix yet. Recording hasn’t started." }
          : { state: "acquiring", label: "Recording hasn’t started." };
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
