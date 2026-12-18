// The device cache and account copy of the specialization, shared by the signed-in app
// (SpecializationProvider) and onboarding (ENT-05), which runs before that provider is mounted.
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { inMetadataOrder } from "../auth/accountMetadata";
import type { Specialization } from "../activityMode";
import { accounts } from "../auth/auth";
import { readAccountSpecialization, uploadAccountSpecialization } from "./account";
import { parseSpecialization, specializationKey, type SavedSpecialization } from "./state";

export async function readDeviceSpecialization(accountId: string): Promise<SavedSpecialization | null> {
  const key = specializationKey(accountId);
  try {
    const raw = Platform.OS === "web" ? (globalThis.localStorage?.getItem(key) ?? null) : await SecureStore.getItemAsync(key);
    return parseSpecialization(raw);
  } catch {
    return null;
  }
}

export async function writeDeviceSpecialization(accountId: string, saved: SavedSpecialization) {
  const key = specializationKey(accountId);
  const raw = JSON.stringify(saved);
  try {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(key, raw);
    else await SecureStore.setItemAsync(key, raw);
  } catch {
    // The account copy still records the choice when the device cache cannot.
  }
}

export const readSpecializationFromAccount = (accountId: string) => readAccountSpecialization(accounts, accountId);

export const uploadSpecialization = (accountId: string, saved: SavedSpecialization) =>
  inMetadataOrder(() => uploadAccountSpecialization(accounts, accountId, saved));

/** ENT-05: saved on the device before onboarding moves on; the account copy follows. */
export async function saveFirstSpecialization(accountId: string, value: Specialization) {
  const saved: SavedSpecialization = { value, updatedAt: Date.now() };
  await writeDeviceSpecialization(accountId, saved);
  void uploadSpecialization(accountId, saved);
}
