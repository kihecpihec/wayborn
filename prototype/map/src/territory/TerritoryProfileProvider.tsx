// Provides the player's display name (required to capture, D22) and the one-time capture explanation
// state to the signed-in app. Mounted above the walk session, which reads them at the start of a walk.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAccountId } from "../AccountContext";
import type { DisplayNameStatus } from "./displayName";
import {
  fetchDisplayName,
  readCaptureExplained,
  readDeviceName,
  saveDisplayName,
  writeCaptureExplained,
} from "./profileStorage";

type Value = {
  /** null: no name chosen yet. undefined: not known yet (loading, or never read and offline). */
  displayName: string | null | undefined;
  save: (name: string) => Promise<{ status: DisplayNameStatus; nextChangeAt?: number }>;
  /** True until the player has seen the first-capture explanation (MAP-24). */
  needsExplanation: boolean;
  markExplained: () => void;
};
const Context = createContext<Value | null>(null);

export function TerritoryProfileProvider({ children }: { children: ReactNode }) {
  const accountId = useAccountId();
  const [displayName, setName] = useState<string | null | undefined>(undefined);
  const [explained, setExplained] = useState(true); // never flash the sheet before the answer is known

  useEffect(() => {
    let live = true;
    void (async () => {
      const cached = await readDeviceName(accountId);
      if (live && cached) setName(cached);
      const current = await fetchDisplayName(accountId);
      if (live && current !== undefined) setName(current);
    })();
    void readCaptureExplained(accountId).then((value) => live && setExplained(value));
    return () => {
      live = false;
    };
  }, [accountId]);

  const save = useCallback(
    async (name: string) => {
      const result = await saveDisplayName(accountId, name);
      if (result.status === "ok") setName(name);
      return result;
    },
    [accountId],
  );
  const markExplained = useCallback(() => {
    setExplained(true);
    void writeCaptureExplained(accountId);
  }, [accountId]);

  const value = useMemo(
    () => ({ displayName, save, needsExplanation: !explained, markExplained }),
    [displayName, save, explained, markExplained],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useTerritoryProfile() {
  const value = useContext(Context);
  if (!value) throw new Error("TerritoryProfileProvider is required");
  return value;
}
