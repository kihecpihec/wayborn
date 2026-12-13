import { useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import * as Location from "expo-location";
import type { LocationAccess } from "./accountIdentity";

/**
 * The current location permission, read without asking for it (asking happens only in
 * onboarding or when an adventure starts, ACCESS-03). Read again when the app returns from
 * the system Settings.
 */
async function readAccess(): Promise<LocationAccess> {
  try {
    const p = await Location.getForegroundPermissionsAsync();
    if (p.status === Location.PermissionStatus.GRANTED)
      return {
        state: "granted",
        precise: Platform.OS === "ios" ? p.ios?.accuracy !== "reduced" : p.android?.accuracy !== "coarse",
        always: p.ios?.scope === "always",
      };
    if (p.status === Location.PermissionStatus.DENIED) return { state: "denied", canAskAgain: p.canAskAgain };
    return { state: "undetermined" };
  } catch {
    return { state: "unknown" };
  }
}

export function useLocationAccess(): LocationAccess {
  const [access, setAccess] = useState<LocationAccess>({ state: "checking" });
  useEffect(() => {
    let current = true;
    const check = () => void readAccess().then((next) => current && setAccess(next));
    check();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => {
      current = false;
      subscription.remove();
    };
  }, []);
  return access;
}
