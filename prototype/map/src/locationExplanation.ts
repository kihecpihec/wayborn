// The location and safety explanation (ACCESS rules, decided by Ismar on 8 December 2026).
// Onboarding's location step (ENT-06) and its intro (ENT-11) carry it; the Map repeats it in
// context only before a location request that onboarding did not settle. No react-native.

export const locationUse = {
  title: "See yourself on the map",
  detail: "Shown while open. Routes record only during adventures.",
} as const;

/** Onboarding (ENT-11): short enough to keep the screen fixed on small iPhones. */
export const safetyLine = "Stay aware. Routes aren't checked for safety or access.";

const explanation =
  "While Wayborn is open, your location shows you on the map; that position is not recorded. Your route is recorded only during an adventure you start, even when your screen is locked or another app is open. Stay aware of your surroundings and respect private land. Wayborn doesn't check whether a route is safe or open to the public.";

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
  message: "Allow location while using the app in your phone's Settings to see yourself on the map.",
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
    notificationBody: "Open Wayborn to pause or finish. Location is used only until you finish.",
  },
} as const;
