// The location and safety explanation (ACCESS rules, decided by Ismar on 8 December 2026).
// Onboarding's location step (ENT-06) and its intro (ENT-11) carry it; the Map repeats it in
// context only before a location request that onboarding did not settle. No react-native.

export const locationUse = {
  title: "Only while you adventure",
  detail: "Only while an adventure records, even when locked. Never to browse.",
} as const;

/** Onboarding (ENT-11): short enough to keep the screen fixed on small iPhones. */
export const safetyLine = "Stay aware. Routes aren't checked for safety or access.";

/** Shown before the system location request when the permission is still undecided. */
export const contextualLocationRequest = {
  title: "Use your location for this adventure?",
  message:
    "Wayborn uses your location only while an adventure you started is recording, even when your screen is locked or another app is open, never while you browse. Stay aware of your surroundings and respect private land. Wayborn doesn't check whether a route is safe or open to the public.",
  confirmLabel: "Continue",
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
