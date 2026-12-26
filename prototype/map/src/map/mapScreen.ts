// What the World Map shows for each adventure state (M2-01, M2-03, M2-04, M2-11, M2-11b,
// M2-12, M2-13, M2-14). Pure: no react-native imports, so Node unit tests load it.
// It reads the session; it never changes it.
import type { AdventurePhase } from "../navigation/adventureBannerModel";
import { modeLabel, type ActivityMode } from "../activityMode.ts";
import type { SignalState } from "../adventure/foregroundWalk";
import type { WalkNotice } from "../adventure/useForegroundWalk";
import type { GpsStatusState, MapNoticeKind } from "../ui/statusAppearance";
import { formatCells } from "../progressDisplay.ts";

/** Said while paused. 15 m is `CAPTURE_RULES.pausedResumeM`; a loop only joins across a pause when resumed that close. */
export const PAUSE_NOTE = "Go on within 15 m of here and your loop stays connected.";

export type MapMode =
  | "idle" // M2-01, M2-11b
  | "searching" // M2-11
  | "recording" // M2-03, M2-13
  | "paused" // M2-04
  | "interrupted" // stopped in this session: continue, save or discard
  | "recovery" // the same choice for a draft left by an earlier app run
  | "finished"; // M2-06 behind the completion sheet

export type MapNoticeModel = {
  kind: MapNoticeKind;
  title: string;
  body: string;
  action?: {
    label: string;
    id: "settings" | "retry-storage" | "retry-save" | "retry-discovery" | "play" | "cancel-search";
  };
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
  /** What the adventure is called in copy: "walk", "run" or "ride" (default "walk"). */
  outing?: string;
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


// design/journeys M04. After a plain denial the system can still ask, so Play is the way forward;
// once blocked, only Settings can turn location back on.
const interruption: Record<WalkNotice, MapNoticeModel | null> = {
  "permission-denied": {
    kind: "permission",
    title: "Location is off",
    body: "You can browse the map. Allow precise location to start an adventure.",
    action: { label: "Play", id: "play" },
  },
  "permission-blocked": {
    kind: "permission",
    title: "Location is off",
    body: "You can browse the map. Allow precise location to start an adventure.",
    action: { label: "Open Settings", id: "settings" },
  },
  // The background case uses the interrupted panel instead of a notice.
  background: null,
};

/**
 * D18 reception notices while recording (M2-12) or searching (M2-11). Weak or lost GPS
 * never stops the adventure; tracking resumes by itself with the next valid fix.
 */
function signalNotice(mode: MapMode, signal: SignalState | undefined, alert: boolean, goesOn: string | null): MapNoticeModel | null {
  if (mode === "searching")
    return alert
      ? {
          kind: "gps-lost",
          title: "Still searching for GPS",
          body: `Move to open sky. ${goesOn ?? "Recording will start"} once the signal is reliable.`,
          action: { label: "Cancel GPS search", id: "cancel-search" },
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
      title: "Signal lost while recording",
      body: "Distance is paused until GPS returns.",
    };
  if (signal === "weak")
    return {
      kind: "weak-gps",
      title: "Weak GPS. Find open sky.",
      body: "Missing distance won’t count.",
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
  // A search for GPS inside an adventure keeps its figures; before the first fix there are none.
  const goesOn = mode === "searching" && input.hasFix ? `Your ${input.outing ?? "walk"} goes on` : null;
  const underway = goesOn !== null || mode === "recording" || mode === "paused" || mode === "interrupted" || mode === "recovery";
  return {
    mode,
    top: underway ? "hud" : "player",
    hudStatus: mode === "paused" ? "paused" : mode === "interrupted" || mode === "recovery" ? "stopped" : "walk",
    gps: gpsChip(mode, input.signal, goesOn),
    notice: notice(mode, input, goesOn),
  };
}

function gpsChip(mode: MapMode, signal: SignalState | undefined, goesOn: string | null): MapScreenModel["gps"] {
  switch (mode) {
    case "searching":
      if (goesOn)
        return signal === "weak"
          ? { state: "weak", label: `Weak GPS. ${goesOn} once it is better.` }
          : signal === "lost"
            ? { state: "lost", label: `No GPS fix yet. ${goesOn} once GPS is ready.` }
            : { state: "acquiring", label: `${goesOn} once GPS is ready.` };
      return signal === "weak"
        ? { state: "weak", label: "Weak GPS. Recording hasn’t started." }
        : signal === "lost"
          ? { state: "lost", label: "No GPS fix yet. Recording hasn’t started." }
          : { state: "acquiring", label: "Recording hasn’t started." };
    case "recording":
      return signal === "weak"
        ? { state: "weak", label: "Weak GPS while recording" }
        : signal === "lost"
          ? { state: "lost", label: "Signal lost while recording" }
          : { state: "good", label: "Recording with good GPS" };
    default:
      return null;
  }
}

function notice(mode: MapMode, input: MapScreenInput, goesOn: string | null): MapNoticeModel | null {
  if (input.saveError)
    return {
      kind: "storage",
      title: `Couldn’t save your ${input.outing ?? "walk"}`,
      body: "Your recorded data is kept. Try again before you leave.",
      action: { label: "Try again", id: "retry-save" },
    };
  if (input.storage === "failed")
    return {
      kind: "storage",
      title: "Storage unavailable",
      body: "We couldn’t open your saved adventures. Try again before starting another.",
      action: { label: "Try again", id: "retry-storage" },
    };
  // The search was interrupted (the app went to the background) before any accepted fix:
  // nothing was recorded, so nothing can be finished.
  if (mode === "idle" && input.phase === "interrupted")
    return {
      kind: "gps-lost",
      title: "No GPS fix yet",
      body: "This is a map preview. Your position will appear when GPS is ready.",
      action: { label: "Play", id: "play" },
    };
  if ((mode === "idle" || mode === "interrupted") && input.notice) {
    const message = interruption[input.notice];
    if (message && mode === "interrupted") return { ...message, body: `Allow precise location to go on, or save your ${input.outing ?? "walk"}.` };
    if (message) return message;
  }
  const reception = signalNotice(mode, input.signal, input.signalAlert ?? false, goesOn);
  if (reception) return reception;
  // An interrupted adventure asks its own question; it needs no network.
  if (!input.online && mode !== "interrupted")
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
      title: "Discovery incomplete",
      body: "We couldn’t load your whole explored area. Your discoveries are saved.",
      action: { label: "Try again", id: "retry-discovery" },
    };
  return null;
}

/** HUD trailing chip label. */
export function hudStatusLabel(status: MapScreenModel["hudStatus"], mode: ActivityMode = "walk") {
  return status === "paused" ? "Paused" : status === "stopped" ? "Stopped" : modeLabel(mode);
}

export type RecordingGuidance = {
  /** close-loop: an open loop to join. places: new discoveries. */
  kind: "close-loop" | "places";
  headline: string;
  detail: string;
};

/**
 * What the player’s character says while recording (design/places map 05 and 06). Estimates only:
 * the server decides what is captured and confirms XP. An open loop's distance leads because closing
 * it is the next thing the player can do. What is captured already stands beside the flag at the top.
 */
export function recordingGuidance(input: {
  openLoop: { distanceM: number; cells: number } | null;
  places: number;
  /** "walk", "run" or "ride" (default "walk"). */
  outing?: string;
}): RecordingGuidance | null {
  if (input.openLoop)
    return {
      kind: "close-loop",
      headline: `${Math.round(input.openLoop.distanceM)} m to close your loop!`,
      detail: `About ${formatCells(input.openLoop.cells)} to capture`,
    };
  if (input.places > 0)
    return {
      kind: "places",
      headline: `${input.places} new ${input.places === 1 ? "place" : "places"} so far`,
      detail: `Estimated until your ${input.outing ?? "walk"} is confirmed.`,
    };
  return null;
}

/** "Finish adventure?" (design/places map 39, 40): what the player has, and a loop they could still close. */
export function finishWords(input: {
  /** "2.10 km walk in 24 min", said when there is nothing captured to say. */
  summary: string;
  captured: number;
  openLoop: { distanceM: number; cells: number } | null;
  outing: string;
  /** Said where nothing is stored. */
  keeps?: string;
}): { title: string; message: string } {
  const { captured, openLoop, outing } = input;
  const have = captured > 0 ? `You captured ${formatCells(captured)}.` : null;
  const say = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" ");
  if (openLoop)
    return {
      title: "Your loop is still open",
      message: say(have, input.keeps, `${outing[0].toUpperCase()}${outing.slice(1)} ${Math.round(openLoop.distanceM)} m more for about ${formatCells(openLoop.cells)}, or finish now without them?`),
    };
  return { title: "Finish adventure?", message: say(have ?? `${input.summary}.`, input.keeps, "You can’t resume after this.") };
}
