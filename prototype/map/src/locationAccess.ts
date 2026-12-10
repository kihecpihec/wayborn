// Location permission decisions for an adventure. Pure: the platform calls live in
// `settleAccess` below, which receives the platform readings.
// D19: Wayborn asks only for "while using" access. Background recording runs as a
// user-started task of that permission (iOS indicator, Android foreground service); it never
// asks for "Always" or background-location access.

export type PermissionReading = { granted: boolean; canAskAgain: boolean };
export type LocationAccessResult = "granted" | "denied" | "blocked";

/** What to do with a reading taken without prompting. */
export function nextStep(reading: PermissionReading): "proceed" | "ask" | "blocked" {
  if (reading.granted) return "proceed";
  return reading.canAskAgain ? "ask" : "blocked";
}

/**
 * Whether Wayborn's own explanation precedes the system prompt (ACCESS-03, ACCESS-04): only
 * while the permission is undecided and only once per phone. iOS returns an "Allow Once"
 * permission to undecided when the app closes; the system prompt alone is enough then.
 */
export function explanationNeeded(undecided: boolean, explained: boolean) {
  return undecided && !explained;
}

/** The outcome after the system prompt was shown (or could not be shown). */
export function afterPrompt(reading: PermissionReading): LocationAccessResult {
  if (reading.granted) return "granted";
  return reading.canAskAgain ? "denied" : "blocked";
}

/**
 * Settles access for starting or resuming. A permission that is already granted is never asked
 * for again (resume after pause must not prompt); only an undetermined or askable one prompts.
 */
export async function settleAccess(
  read: () => Promise<PermissionReading>,
  request: () => Promise<PermissionReading>,
): Promise<LocationAccessResult> {
  const step = nextStep(await read());
  if (step === "proceed") return "granted";
  if (step === "blocked") return "blocked";
  return afterPrompt(await request());
}
