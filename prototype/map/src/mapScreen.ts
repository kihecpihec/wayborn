// What the World Map shows for each adventure state (M2-01, M2-03, M2-04, M2-11, M2-11b,
// M2-12, M2-13, M2-14). Pure: no react-native imports, so Node unit tests load it.
// It reads the session; it never changes it.
import type { AdventurePhase } from "./navigation/adventureBanner";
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

const WALK = "Walk";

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
  "signal-timeout": {
    kind: "gps-lost",
    title: "GPS signal lost",
    body: "Recording stopped at your last accepted point. Resume when the signal is back; the gap is never filled in.",
  },
  "gps-error": {
    kind: "gps-unavailable",
    title: "GPS unavailable",
    body: "Recording stopped at your last accepted point. Check that location is on, then resume.",
  },
  "location-error": {
    kind: "gps-unavailable",
    title: "Location unavailable",
    body: "Check your location settings and try again. The map stays available.",
  },
  "weak-signal": {
    kind: "weak-gps",
    title: "Weak GPS signal",
    body: "Recording stopped at your last accepted point. Resume when the signal improves; the gap is never filled in.",
  },
};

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
    gps: gpsChip(mode, input.notice),
    notice: notice(mode, input),
  };
}

function gpsChip(mode: MapMode, notice: WalkNotice | null): MapScreenModel["gps"] {
  switch (mode) {
    case "searching":
      return notice === "weak-signal"
        ? { state: "weak", label: "Weak GPS · waiting for a valid fix…" }
        : { state: "acquiring", label: "Waiting for a valid GPS fix…" };
    case "recording":
      return { state: "good", label: "GPS good · Recording" };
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
  // The search stopped before any accepted fix: nothing was recorded, so nothing can be finished.
  if (mode === "idle" && input.phase === "interrupted")
    return {
      kind: "gps-lost",
      title: "No GPS fix yet",
      body: "Nothing was recorded. Try again where your phone can see the open sky.",
    };
  if ((mode === "idle" || mode === "interrupted") && input.notice) {
    const message = interruption[input.notice];
    if (message && (mode === "interrupted" || input.notice.startsWith("permission") || input.notice === "location-error"))
      return message;
  }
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
export function hudStatusLabel(status: MapScreenModel["hudStatus"]) {
  return status === "paused" ? "Paused" : status === "stopped" ? "Stopped" : WALK;
}
