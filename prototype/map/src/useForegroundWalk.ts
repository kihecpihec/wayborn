import { useEffect, useState } from "react";
import { AppState } from "react-native";
import * as Location from "expo-location";
import { createWalkDispatcher, idleWalk } from "./foregroundWalk";
import { fixFromLocation } from "./locationFix";

/**
 * Why the last adventure stopped or could not start. Presentation only: the lifecycle
 * reducer decides what happens; this tells the Map which notice to show (M2-11b).
 * Weak or missing GPS is not here: it never stops an adventure (D18) and is the
 * session's `signal` state instead.
 */
export type WalkNotice =
  | "permission-denied" // the system prompt was refused; it can be asked again
  | "permission-blocked" // location is off for Wayborn; only Settings can change it
  | "background"; // the app went to the background (LIFE-02 foreground alpha)

/** Delay before the location watcher is started again after an error (D18). */
const WATCH_RETRY_MS = 3000;

export function useForegroundWalk(observe: Parameters<typeof createWalkDispatcher>[1]) {
  const [session, setSession] = useState(idleWalk);
  const [dispatch] = useState(() => createWalkDispatcher(setSession, observe));
  const [notice, setNotice] = useState<WalkNotice | null>(null);
  const watching = session.phase === "waiting" || session.phase === "active";
  const recording = session.phase === "active";

  useEffect(() => {
    if (!watching) return;
    let stopped = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let subscription: Location.LocationSubscription | undefined;
    function stop() {
      stopped = true;
      clearTimeout(retry);
      subscription?.remove();
      subscription = undefined;
    }
    const listener = AppState.addEventListener("change", (state) => {
      // LIFE-02 foreground alpha: backgrounding still interrupts the adventure.
      if (state !== "background" || stopped) return;
      stop();
      setNotice("background");
      dispatch({ type: "interrupt" });
    });

    // D18: weak or temporarily unavailable GPS never stops the watcher. An error or a
    // failed start only restarts it; the session shows weak or lost reception meanwhile.
    function restartSoon() {
      if (stopped) return;
      subscription?.remove();
      subscription = undefined;
      clearTimeout(retry);
      retry = setTimeout(() => void watch(), WATCH_RETRY_MS);
    }

    async function watch() {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (stopped) return;
        if (!permission.granted) {
          // Nothing was recorded, so leave the adventure as it was and keep the map browsable.
          stop();
          setNotice(permission.canAskAgain ? "permission-denied" : "permission-blocked");
          dispatch({ type: "cancel" });
          return;
        }
        const watcher = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, timeInterval: 2000 },
          ({ coords, timestamp }) => {
            if (stopped) return;
            // The walking rules decide whether the fix counts; a rejected one is weak GPS.
            dispatch({ type: "fix", fix: fixFromLocation(coords, timestamp) });
          },
          () => restartSoon(),
        );
        if (stopped) watcher.remove();
        else subscription = watcher;
      } catch {
        restartSoon();
      }
    }
    void watch();
    return () => {
      stop();
      listener.remove();
    };
  }, [dispatch, watching]);

  // Ticks drive active time and the signal-lost and alert timers (D18), so they also run
  // during the GPS search; the reducer counts active time only while recording.
  useEffect(() => {
    if (!watching) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      dispatch({ type: "tick", seconds: (now - last) / 1000 });
      last = now;
    }, 1000);
    return () => clearInterval(timer);
    // Restarted when recording begins, so no search time reaches the first active tick.
  }, [dispatch, watching, recording]);

  return {
    session,
    notice,
    dispatch,
    dismissNotice() {
      setNotice(null);
    },
    start() {
      setNotice(null);
      dispatch({ type: "start" });
    },
  };
}
