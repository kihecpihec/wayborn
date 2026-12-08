// M2 onboarding after sign-in (AUTH-11). Pure, so Node tests can load it.
//
// The canonical flow (design/AUTH-ONBOARDING.md) is Username > Specialization >
// Location > Intro. Display names are not part of M2 (m2-work-plan, D15) and
// specialization is M3, so M2 runs only Location (ENT-06) and the intro (ENT-07 and
// ENT-11; ENT-10 explains territory capture, which is M4). New steps are added here
// in their milestone; finished steps are kept so a returning player only sees what
// is new.
//
// Progress belongs to the account: it is stored in the account's Supabase user
// metadata, so a player who finished onboarding never sees it again on another
// device. It records only which explanations were finished. Location permission is
// a per-device operating-system setting and is never stored here: the location step
// being finished says nothing about whether this phone allows location.

export type OnboardingStep = "location" | "intro";

export type OnboardingState = {
  version: 1;
  location?: "done";
  intro?: "done";
};

export const M2_ONBOARDING_STEPS: readonly OnboardingStep[] = ["location", "intro"];

/** Key in the account's user metadata. */
export const ONBOARDING_METADATA_KEY = "wayborn_onboarding";

/** Accepts stored JSON text or the metadata object; anything unknown starts afresh. */
export function parseOnboarding(raw: unknown): OnboardingState {
  let value = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      return { version: 1 };
    }
  }
  const record = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  if (record.version !== 1) return { version: 1 };
  const state: OnboardingState = { version: 1 };
  for (const step of M2_ONBOARDING_STEPS) if (record[step] === "done") state[step] = "done";
  return state;
}

export function nextOnboardingStep(state: OnboardingState): OnboardingStep | null {
  return M2_ONBOARDING_STEPS.find((step) => state[step] !== "done") ?? null;
}

export function recordStep(state: OnboardingState, step: OnboardingStep): OnboardingState {
  return { ...state, [step]: "done" };
}

/** Finished steps from both copies: progress is never lost by merging. */
export function mergeOnboarding(a: OnboardingState, b: OnboardingState): OnboardingState {
  const merged: OnboardingState = { version: 1 };
  for (const step of M2_ONBOARDING_STEPS) if (a[step] === "done" || b[step] === "done") merged[step] = "done";
  return merged;
}

/** True when the device knows of finished steps the account does not have yet. */
export function accountIsBehind(account: OnboardingState, device: OnboardingState) {
  return M2_ONBOARDING_STEPS.some((step) => device[step] === "done" && account[step] !== "done");
}

/** Device cache key per account. SecureStore keys allow letters, digits, ".", "-" and "_". */
export function onboardingKey(accountId: string) {
  return `wayborn.onboarding.v1.${accountId.replace(/[^A-Za-z0-9._-]/g, "_")}`;
}
