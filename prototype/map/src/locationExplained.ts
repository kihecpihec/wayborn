// Remembers on this phone that Wayborn already explained its location use (ACCESS-04), so the
// explanation is not repeated before later system prompts. Per phone, like the permission itself;
// holds no location, account or permission state.
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const KEY = "wayborn.location-explained.v1";

export async function wasLocationExplained(): Promise<boolean> {
  try {
    if (Platform.OS === "web") return globalThis.localStorage?.getItem(KEY) === "1";
    return (await SecureStore.getItemAsync(KEY)) === "1";
  } catch {
    return false;
  }
}

export async function markLocationExplained(): Promise<void> {
  try {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(KEY, "1");
    else await SecureStore.setItemAsync(KEY, "1");
  } catch {
    // The explanation may be shown again; nothing else depends on this.
  }
}
