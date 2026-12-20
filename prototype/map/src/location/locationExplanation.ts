// The location and safety explanation (ACCESS rules, decided by Ismar on 8 December 2026).
// Onboarding's location step (ENT-06) and its intro (ENT-11) carry it; the Map repeats it in
// context only before a location request that onboarding did not settle. No react-native.

export const locationUse = {
  title: "Find yourself on the map", // design/journeys 43
  detail: "Shown while open. Adventures record your route even with the screen locked.",
} as const;

/** Onboarding (ENT-11): short enough to keep the screen fixed on small iPhones. */
export const safetyLine = "Stay aware and respect private land. Routes aren’t checked for safety or access.";

const explanation =
  "Shows you on the map while Wayborn is open, without recording. Your route is recorded only during an adventure you start, even with the screen locked or in another app. Stay aware and respect private land; routes aren't checked.";

/** Shown before the system location request when the permission is still undecided. */
export const contextualLocationRequest = {
  title: "Use your location for this adventure?",
  message: explanation,
  confirmLabel: "Continue",
  cancelLabel: "Not now",
} as const;

/** The same explanation when recenter asks, outside an adventure (MAP-10). */
export const contextualMapLocationRequest = {
  ...contextualLocationRequest,
  title: "Show where you are?",
} as const;

/** Recenter with a permission only the system settings can change. */
export const blockedMapLocation = {
  title: "Location is off for Wayborn",
  message: "Allow location in Settings to see yourself on the map.",
  confirmLabel: "Open Settings",
  cancelLabel: "Not now",
} as const;

/**
 * What the platform shows while an adventure records in the background (D19): the Android
 * foreground-service notification. iOS shows its own status-bar indicator instead.
 */
export const advertisedLocationUse = {
  notification: {
    notificationTitle: "Wayborn is recording your adventure",
    notificationBody: "Open Wayborn to pause or finish.",
  },
} as const;
