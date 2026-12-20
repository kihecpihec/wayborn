// Visual appearance of the M2 status variant sets on page 03 (board CHaN0).
// Copy is NOT defined here: callers pass the text (sync copy lives in syncCopy.ts),
// so the design system cannot drift from the product strings.
// No react-native imports: loaded by Node unit tests.
import type { IconName } from "./icons";
import type { ColorRole } from "./tokens";

export type ChipSurface = "glass" | "gold" | "green" | "outline";

export type StatusAppearance = {
  icon: IconName;
  iconTone: ColorRole;
  surface: ChipSurface;
};

/** `M2 / Sync status` (mTyTe). */
export const syncStatusAppearance = {
  waiting: { icon: "cloudUpload", iconTone: "accent", surface: "glass" },
  saving: { icon: "saving", iconTone: "accent", surface: "glass" },
  uploading: { icon: "uploading", iconTone: "accent", surface: "glass" },
  retrying: { icon: "retrying", iconTone: "accent", surface: "glass" },
  clock: { icon: "clock", iconTone: "accent", surface: "glass" },
  signin: { icon: "signIn", iconTone: "accent", surface: "glass" },
  offline: { icon: "offline", iconTone: "textSecondary", surface: "glass" },
  confirmed: { icon: "confirmed", iconTone: "textOnGreen", surface: "green" },
  rejected: { icon: "alert", iconTone: "danger", surface: "glass" },
} as const satisfies Record<string, StatusAppearance>;

export type SyncStatusState = keyof typeof syncStatusAppearance;

/** `M2 / GPS status` (s47vwe). */
export const gpsStatusAppearance = {
  good: { icon: "gpsGood", iconTone: "success", surface: "glass" },
  acquiring: { icon: "gpsAcquiring", iconTone: "accent", surface: "glass" },
  weak: { icon: "gpsWeak", iconTone: "accent", surface: "glass" },
  lost: { icon: "gpsLost", iconTone: "danger", surface: "glass" },
  offline: { icon: "offline", iconTone: "textSecondary", surface: "glass" },
  paused: { icon: "pause", iconTone: "accent", surface: "glass" },
} as const satisfies Record<string, StatusAppearance>;

export type GpsStatusState = keyof typeof gpsStatusAppearance;

export type NoticeTone = "accent" | "danger" | "neutral";

/** `M2 / Map notice` (BFOjU). */
export const mapNoticeAppearance = {
  "weak-gps": { icon: "gpsWeak", tone: "accent" },
  "gps-lost": { icon: "gpsLost", tone: "danger" },
  "gps-unavailable": { icon: "gpsUnavailable", tone: "danger" },
  permission: { icon: "locationOff", tone: "danger" },
  offline: { icon: "offline", tone: "neutral" },
  tiles: { icon: "map", tone: "neutral" },
  storage: { icon: "storage", tone: "danger" },
  "sample-cap": { icon: "split", tone: "accent" },
} as const satisfies Record<string, { icon: IconName; tone: NoticeTone }>;

export type MapNoticeKind = keyof typeof mapNoticeAppearance;

/** `M2 / Active adventure banner` (GgEO1). */
export const bannerAppearance = {
  recording: { icon: "activity", tone: "accent", titleTone: "textPrimary" }, // design/journeys 58
  paused: { icon: "pause", tone: "accent", titleTone: "textSecondary" },
  attention: { icon: "satellite", tone: "danger", titleTone: "textDanger" },
} as const satisfies Record<
  string,
  { icon: IconName; tone: NoticeTone; titleTone: ColorRole }
>;

export type BannerState = keyof typeof bannerAppearance;
