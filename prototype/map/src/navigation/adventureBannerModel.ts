// What the active-adventure banner shows (M2 / Active adventure banner, M2-09, M2-15).
// Pure: no react-native imports, so Node unit tests load it. The banner only reads the
// session; it never pauses, finishes or discards anything (NAV rules, D17 decision 10).
import { modeLabel, type ActivityMode } from "../activityMode.ts";
import type { IconName } from "../ui/icons";
import type { BannerState } from "../ui/statusAppearance";

export type AdventurePhase =
  | "idle"
  | "waiting"
  | "active"
  | "paused"
  | "interrupted"
  | "finished";

export type AdventureBannerModel = {
  state: BannerState;
  /** Overrides the variant icon for states page 03 does not draw (GPS search). */
  icon?: IconName;
  title: string;
  detail: string;
};


/** Active time as m:ss, or h:mm:ss from one hour ("18:42", "1:02:05"). */
export function formatActiveTime(seconds: number): string {
  const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** Distance in kilometres with two decimals, as on the banner and cards ("0.96 km"). */
export function formatDistance(meters: number): string {
  const value = Number.isFinite(meters) && meters > 0 ? meters : 0;
  return `${(value / 1000).toFixed(2)} km`;
}

/**
 * The banner for the current adventure, or null when there is none to return to.
 * Shown while the adventure waits for a fix, records, is paused or was interrupted
 * and awaits the player's choice; hidden when idle or finished.
 */
export function adventureBanner(session: {
  phase: AdventurePhase;
  /** The activity of the current adventure; Walk when omitted (D13). */
  mode?: ActivityMode;
  /** The activity of an adventure waiting for recovery. */
  recoveryMode?: ActivityMode;
  elapsed: number;
  meters: number;
  hasFix: boolean;
  /** GPS reception while recording (D18): weak or lost shows the attention variant. */
  signal?: "searching" | "good" | "weak" | "lost";
  /** An adventure left by an earlier app run waits for the player's choice (M2-14). */
  recovery?: boolean;
  /** It can still be continued (STORE-06). */
  canContinue?: boolean;
}): AdventureBannerModel | null {
  const ACTIVITY_TYPE = modeLabel(session.mode ?? "walk");
  // design/journeys 58: distance, then active time ("2.10 km | 24:08").
  const detail = `${formatDistance(session.meters)} · ${formatActiveTime(session.elapsed)}`;
  switch (session.phase) {
    case "waiting":
      // Permission is not a fix (M2-11): no timer or distance until the first sample.
      return {
        state: "paused",
        icon: "gpsAcquiring",
        title: `Waiting for GPS · ${ACTIVITY_TYPE}`,
        detail: "Not recording yet",
      };
    case "active":
      // Weak or lost GPS keeps recording (D18); the attention variant as drawn on page 03.
      return session.signal === "weak"
        ? { state: "attention", title: "Recording · weak GPS", detail }
        : session.signal === "lost"
          ? { state: "attention", icon: "gpsLost", title: "Recording · GPS lost", detail }
          : { state: "recording", title: `Recording · ${ACTIVITY_TYPE}`, detail };
    case "paused":
      return { state: "paused", title: `Paused · ${ACTIVITY_TYPE}`, detail };
    case "interrupted":
      // The app went to the background (LIFE-02): nothing counts until Resume.
      return session.hasFix
        ? { state: "attention", title: `Interrupted · ${ACTIVITY_TYPE}`, detail }
        : null;
    default:
      return session.recovery
        ? { state: "attention", icon: "stopped", title: `Interrupted · ${modeLabel(session.recoveryMode ?? "walk")}`, detail: `${session.canContinue ? "Continue" : "Save or discard"} it on the Map` }
        : null;
  }
}
