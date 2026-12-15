import { useCallback, useMemo, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import { useAccountId } from "../AccountContext";
import { competitionApi } from "./api";
import type { CompetitionState } from "./types";

// A server sample advances with monotonic time even if the user changes the phone clock.
const readClock = () => ({ elapsed: performance.now(), wall: Date.now() });
export function useSeason() {
  const account = useAccountId();
  const api = useMemo(() => competitionApi(account), [account]);
  const [sample, set] = useState<{ state: CompetitionState; at: number } | null>(null);
  const [clock, advance] = useState(readClock);
  useFocusEffect(
    useCallback(() => {
      let live = true,
        request = 0;
      let timer: ReturnType<typeof setTimeout>;
      async function read() {
        const seq = ++request;
        const value = await api.state();
        if (!live || seq !== request) return;
        clearTimeout(timer);
        if (!value) {
          timer = setTimeout(read, 60_000);
          return;
        }
        const next = readClock();
        set({ state: value, at: next.elapsed });
        advance(next);
        const end = value.current?.endsAt ?? value.upcoming[0]?.startsAt ?? value.season?.endsAt;
        if (end) timer = setTimeout(read, Math.min(86400000, Math.max(30000, end - value.now)));
      }
      const tick = setInterval(() => advance(readClock()), 30_000);
      void read();
      const sub = AppState.addEventListener("change", (s) => {
        if (s === "active") {
          advance(readClock());
          void read();
        }
      });
      return () => {
        live = false;
        clearInterval(tick);
        clearTimeout(timer);
        sub.remove();
      };
    }, [api]),
  );
  return useMemo(
    () => ({
      season: sample?.state.season,
      current: sample?.state.current,
      now: sample ? sample.state.now + Math.max(0, clock.elapsed - sample.at) : clock.wall,
    }),
    [sample, clock],
  );
}
