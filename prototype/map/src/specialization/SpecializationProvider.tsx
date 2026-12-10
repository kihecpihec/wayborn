// Provides the saved specialization to the signed-in app. It is read when the app opens (device cache
// first, so it works offline, then the account's copy) and changed from Settings. Onboarding saves the first choice
// before this is mounted (specialization/storage.ts).
import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAccountId } from "../AccountContext";
import { defaultModeFor, type ActivityMode, type Specialization } from "../activityMode";
import {
  effectiveSpecialization,
  needsUpload,
  newestSpecialization,
  type SavedSpecialization,
} from "./state";
import {
  readDeviceSpecialization,
  readSpecializationFromAccount,
  uploadSpecialization,
  writeDeviceSpecialization,
} from "./storage";

type Value = {
  /** The saved preference (Walker when none was chosen). */
  specialization: Specialization;
  /** False until the device cache and account copy were read; the default applies meanwhile. */
  loaded: boolean;
  /** The mode preselected before the next adventure. A different choice there never changes this. */
  defaultMode: ActivityMode;
  /** Saves on the device at once and on the account when reachable (changes are free and unlimited). */
  setSpecialization: (value: Specialization) => void;
};
const SpecializationContext = createContext<Value | null>(null);

export function SpecializationProvider({ children }: { children: ReactNode }) {
  const accountId = useAccountId();
  const [saved, setSaved] = useState<SavedSpecialization | null>(null);
  const [loaded, setLoaded] = useState(false);
  const latest = useRef<SavedSpecialization | null>(null);
  useLayoutEffect(() => {
    latest.current = saved;
  }, [saved]);

  useEffect(() => {
    let live = true;
    void (async () => {
      const device = await readDeviceSpecialization(accountId);
      if (live && device) setSaved((current) => newestSpecialization(current, device));
      const account = await readSpecializationFromAccount(accountId);
      if (!live) return;
      const newest = newestSpecialization(latest.current, newestSpecialization(device, account ?? null));
      setSaved(newest);
      setLoaded(true);
      if (newest && account !== undefined) {
        // The account copy is newer: cache it. The device copy is newer: upload it (retried on a later start).
        if (needsUpload(account, newest)) void uploadSpecialization(accountId, newest);
        else if (!device || newest.updatedAt > device.updatedAt) void writeDeviceSpecialization(accountId, newest);
      }
    })();
    return () => {
      live = false;
    };
  }, [accountId]);

  const setSpecialization = useCallback(
    (value: Specialization) => {
      // Strictly increasing, so a quick second change always wins over the first.
      const next: SavedSpecialization = { value, updatedAt: Math.max(Date.now(), (latest.current?.updatedAt ?? 0) + 1) };
      setSaved(next);
      void writeDeviceSpecialization(accountId, next).then(() => uploadSpecialization(accountId, next));
    },
    [accountId],
  );

  const value = useMemo<Value>(() => {
    const specialization = effectiveSpecialization(saved);
    return { specialization, loaded, defaultMode: defaultModeFor(specialization), setSpecialization };
  }, [saved, loaded, setSpecialization]);
  return <SpecializationContext.Provider value={value}>{children}</SpecializationContext.Provider>;
}

export function useSpecialization() {
  const value = useContext(SpecializationContext);
  if (!value) throw new Error("SpecializationProvider is required");
  return value;
}
