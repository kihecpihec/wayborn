import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { inMetadataOrder } from "../auth/accountMetadata";
import { accounts } from "../auth/auth";
import {
  createOnboardingUploader,
  ONBOARDING_METADATA_KEY,
  onboardingKey,
  parseOnboarding,
  type OnboardingState,
} from "./onboardingState";

// Onboarding progress (see onboardingState.ts). The account copy in Supabase user
// metadata is the shared one. The device copy is only a cache so a step finished
// offline is not asked again and is uploaded later; it holds no credentials,
// location or permission state.

export async function readDeviceOnboarding(accountId: string): Promise<OnboardingState> {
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

export async function writeDeviceOnboarding(accountId: string, state: OnboardingState) {
  const key = onboardingKey(accountId);
  const raw = JSON.stringify(state);
  try {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(key, raw);
    else await SecureStore.setItemAsync(key, raw);
  } catch {
    // The account copy still records progress when the device cache cannot.
  }
}

export function accountOnboarding(metadata: Record<string, unknown> | undefined): OnboardingState {
  return parseOnboarding(metadata?.[ONBOARDING_METADATA_KEY]);
}

const uploader = createOnboardingUploader((accountId, state) => inMetadataOrder(async () => {
  if (!accounts) return false;
  try {
    // Never write one account's progress into another account's session.
    const { data } = await accounts.auth.getSession();
    if (data.session?.user.id !== accountId) return false;
    const { error } = await accounts.auth.updateUser({ data: { [ONBOARDING_METADATA_KEY]: state } });
    return !error;
  } catch {
    return false;
  }
}));

/**
 * Saves progress to the account. Supabase keeps the other metadata keys and stores
 * the updated user in the saved session, so the next start knows it without the
 * network. Uploads for one account run one at a time with the newest merged progress
 * (see createOnboardingUploader). Returns false when the account could not be updated
 * (offline, or another account is signed in); the device copy keeps the progress and
 * it is uploaded on a later start.
 */
export function uploadOnboarding(accountId: string, state: OnboardingState): Promise<boolean> {
  return uploader(accountId, state);
}
