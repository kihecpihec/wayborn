import { useCallback, useMemo, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import { useAccountId } from "../AccountContext";
import { competitionApi } from "./api";
import type { CompetitionState } from "./types";

// Only refresh on focus, foreground and the published boundary. No background timer.
export function useSeason() {
  const account = useAccountId();
  const api = useMemo(() => competitionApi(account), [account]);
  const [state, set] = useState<CompetitionState | null>(null);
  useFocusEffect(
    useCallback(() => {
      let live = true,
        request = 0;
      let timer: ReturnType<typeof setTimeout>;
      async function read() {
        const seq = ++request;
        const value = await api.state();
        if (!live || seq !== request || !value) return;
        set(value);
        clearTimeout(timer);
        const end = value.season?.endsAt;
        if (end) timer = setTimeout(read, Math.min(86400000, Math.max(30000, end - value.now)));
      }
      void read();
      const sub = AppState.addEventListener("change", (s) => {
        if (s === "active") void read();
      });
      return () => {
        live = false;
        clearTimeout(timer);
        sub.remove();
      };
    }, [api]),
  );
  return state;
}
