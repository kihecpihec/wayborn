// M2 onboarding after sign-in (AUTH-11). Pure, so Node tests can load it.
//
// The canonical flow (design/AUTH-ONBOARDING.md) is Username > Specialization >
// Location > Intro. Display names are not part of M2 (m2-work-plan, D15) and
// specialization is M3, so M2 runs only Location (ENT-06) and the intro (ENT-07 and
// ENT-11; ENT-10 explains territory capture, which is M4). New steps are added here
// in their milestone; the stored state keeps finished steps so a returning player
// only sees what is new.
//
// Onboarding state is kept per account on this device. D17 leaves "onboarding state
// across devices" open, so nothing is sent to the server.

export type OnboardingStep = "location" | "intro";
export type LocationChoice = "allowed" | "declined" | "postponed";

export type OnboardingState = {
  version: 1;
  location?: LocationChoice;
  intro?: "done";
};

export const M2_ONBOARDING_STEPS: readonly OnboardingStep[] = ["location", "intro"];

export function parseOnboarding(raw: string | null): OnboardingState {
  if (!raw) return { version: 1 };
  try {
    const value = JSON.parse(raw);
    if (value?.version !== 1) return { version: 1 };
    const state: OnboardingState = { version: 1 };
    if (["allowed", "declined", "postponed"].includes(value.location)) state.location = value.location;
    if (value.intro === "done") state.intro = "done";
    return state;
  } catch {
    return { version: 1 };
  }
}

export function nextOnboardingStep(state: OnboardingState): OnboardingStep | null {
  return M2_ONBOARDING_STEPS.find((step) => !state[step]) ?? null;
}

export function recordStep(
  state: OnboardingState,
  step: OnboardingStep,
  result: LocationChoice | "done",
): OnboardingState {
  if (step === "location" && result !== "done") return { ...state, location: result };
  if (step === "intro") return { ...state, intro: "done" };
  return state;
}

/** Storage key per account. SecureStore keys allow letters, digits, ".", "-" and "_". */
export function onboardingKey(accountId: string) {
  return `wayborn.onboarding.v1.${accountId.replace(/[^A-Za-z0-9._-]/g, "_")}`;
}
