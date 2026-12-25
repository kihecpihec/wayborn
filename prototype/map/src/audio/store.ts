// The two switches and the heard results live on this phone only, in the key store the app already uses (settings/MapStyle.tsx).
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

export async function readKey(key: string): Promise<string | null> {
  try {
    return Platform.OS === "web" ? (globalThis.localStorage?.getItem(key) ?? null) : await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}
export async function writeKey(key: string, value: string): Promise<void> {
  try {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(key, value);
    else await SecureStore.setItemAsync(key, value);
  } catch {
    // The choice lasts until the app closes.
  }
}
