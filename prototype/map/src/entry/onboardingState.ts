// Onboarding after sign-in (AUTH-11, SPECIALIZATION-04). Pure, so Node tests can load it.
//
// The flow is Username, Specialization, Location, Area (where you play, SCOREBOARD-20) and Intro. Specialization is asked only of
// new players: anyone who already got further never goes back to it. The stored
// version stays 1, so an M2 app keeps reading progress written here.
//
// Progress belongs to the account: it is stored in the account's Supabase user
// metadata, so a player who finished onboarding never sees it again on another
// device. It records only which explanations were finished. Location permission is
// a per-device operating-system setting and is never stored here: the location step
// being finished says nothing about whether this phone allows location.

export type OnboardingStep = "username" | "specialization" | "location" | "area" | "intro";

export type OnboardingState = {
  version: 1;
  username?: "done";
  specialization?: "done";
  location?: "done";
  area?: "done";
  intro?: "done";
};

export const ONBOARDING_STEPS: readonly OnboardingStep[] = ["username", "specialization", "location", "area", "intro"];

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
  for (const step of ONBOARDING_STEPS) if (record[step] === "done") state[step] = "done";
  return state;
}

export function nextOnboardingStep(state: OnboardingState): OnboardingStep | null {
  // A player who already passed the location step or the intro is not new (they onboarded before M3).
  // Existing players are asked for a username on the Map and in Settings instead (D22).
  const passed = state.location === "done" || state.intro === "done";
  // Players who already entered the world choose their area in Frontier or Settings instead, never in onboarding again.
  return ONBOARDING_STEPS.find((step) => state[step] !== "done" && !((step === "specialization" || step === "username") && passed) && !(step === "username" && state.specialization === "done") && !(step === "area" && state.intro === "done")) ?? null;
}

export function recordStep(state: OnboardingState, step: OnboardingStep): OnboardingState {
  return { ...state, [step]: "done" };
}

/** Finished steps from both copies: progress is never lost by merging. */
export function mergeOnboarding(a: OnboardingState, b: OnboardingState): OnboardingState {
  const merged: OnboardingState = { version: 1 };
  for (const step of ONBOARDING_STEPS) if (a[step] === "done" || b[step] === "done") merged[step] = "done";
  return merged;
}

/** True when the device knows of finished steps the account does not have yet. */
export function accountIsBehind(account: OnboardingState, device: OnboardingState) {
  return ONBOARDING_STEPS.some((step) => device[step] === "done" && account[step] !== "done");
}

/** Device cache key per account. SecureStore keys allow letters, digits, ".", "-" and "_". */
export function onboardingKey(accountId: string) {
  return `wayborn.onboarding.v1.${accountId.replace(/[^A-Za-z0-9._-]/g, "_")}`;
}

/**
 * One upload at a time per account, always of the newest merged progress.
 *
 * Two `updateUser` calls in flight at once can land in either order, and the account
 * keeps whichever arrives last, so an older state could erase a finished step. Calls
 * made while an upload runs join it; the loop then sends their merged progress once.
 * Progress is never merged across accounts.
 */
export function createOnboardingUploader(
  send: (accountId: string, state: OnboardingState) => Promise<boolean>,
) {
  type Lane = { sent: OnboardingState; wanted: OnboardingState; running: Promise<boolean> | null };
  const lanes = new Map<string, Lane>();
  async function drain(accountId: string, lane: Lane) {
    try {
      while (accountIsBehind(lane.sent, lane.wanted)) {
        const next = lane.wanted;
        if (!(await send(accountId, next))) return false;
        lane.sent = mergeOnboarding(lane.sent, next);
      }
      return true;
    } finally {
      lane.running = null;
    }
  }
  return (accountId: string, state: OnboardingState): Promise<boolean> => {
    let lane = lanes.get(accountId);
    if (!lane) lanes.set(accountId, (lane = { sent: { version: 1 }, wanted: { version: 1 }, running: null }));
    lane.wanted = mergeOnboarding(lane.wanted, state);
    if (!lane.running) lane.running = drain(accountId, lane);
    return lane.running;
  };
}
