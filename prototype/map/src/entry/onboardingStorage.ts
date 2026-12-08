import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { onboardingKey, parseOnboarding, type OnboardingState } from "./onboardingState";

// Per-account onboarding progress on this device (see onboardingState.ts). It holds
// no credentials or location, only which steps were finished.

export async function readOnboarding(accountId: string): Promise<OnboardingState> {
  const key = onboardingKey(accountId);
  try {
    const raw =
      Platform.OS === "web"
        ? (globalThis.localStorage?.getItem(key) ?? null)
        : await SecureStore.getItemAsync(key);
    return parseOnboarding(raw);
  } catch {
    return parseOnboarding(null);
  }
}

/** Persists before the next step is shown, so a restart resumes at the right step. */
export async function writeOnboarding(accountId: string, state: OnboardingState) {
  const key = onboardingKey(accountId);
  const raw = JSON.stringify(state);
  try {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(key, raw);
    else await SecureStore.setItemAsync(key, raw);
  } catch {
    // Storage failing must not trap the player in onboarding; it shows again next launch.
  }
}
