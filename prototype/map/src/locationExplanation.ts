// The location and safety explanation (ACCESS rules, decided by Ismar on 8 December 2026).
// Onboarding's location step (ENT-06) and its intro (ENT-11) carry it; the Map repeats it in
// context only before a location request that onboarding did not settle. No react-native.

export const locationUse = {
  title: "Only while you adventure",
  detail: "Only while it records with the app open. Never to browse.",
} as const;

/** Onboarding (ENT-11): short enough to keep the screen fixed on small iPhones. */
export const safetyLine = "Stay aware. Routes aren't checked for safety or access.";

/** Shown before the system location request when the permission is still undecided. */
export const contextualLocationRequest = {
  title: "Use your location for this adventure?",
  message:
    "Wayborn uses your location only while an adventure you started is recording with the app open, never while you browse. Stay aware of your surroundings and respect private land. Wayborn doesn't check whether a route is safe or open to the public.",
  confirmLabel: "Continue",
  cancelLabel: "Not now",
} as const;
