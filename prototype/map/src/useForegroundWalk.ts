import { useEffect, useState } from "react";
import { AppState } from "react-native";
import * as Location from "expo-location";
import { createWalkDispatcher, idleWalk } from "./foregroundWalk";
import { validWalkFix } from "./rules/walkFix.ts";
import { fixFromLocation } from "./locationFix";

/**
 * Why the last adventure stopped or could not start. Presentation only: the lifecycle
 * reducer decides what happens; this tells the Map which notice to show (M2-11b, M2-12).
 */
export type WalkNotice =
  | "permission-denied" // the system prompt was refused; it can be asked again
  | "permission-blocked" // location is off for Wayborn; only Settings can change it
  | "background" // the app went to the background (LIFE-02 foreground alpha)
  | "signal-timeout" // no fix for 15 s
  | "gps-error" // the location service reported an error
  | "location-error" // the location service could not start
  | "weak-signal"; // a fix arrived that the walking rules do not accept (accuracy or range)

export function useForegroundWalk(observe: Parameters<typeof createWalkDispatcher>[1]) {
  const [session, setSession] = useState(idleWalk);
  const [dispatch] = useState(() => createWalkDispatcher(setSession, observe));
  const [notice, setNotice] = useState<WalkNotice | null>(null);
  const watching = session.phase === "waiting" || session.phase === "active";

  useEffect(() => {
    if (!watching) return;
    let stopped = false;
    let signalDeadline: ReturnType<typeof setTimeout> | undefined;
    let subscription: Location.LocationSubscription | undefined;
    function stop() {
      stopped = true;
      clearTimeout(signalDeadline);
      subscription?.remove();
    }
    function fail(reason: WalkNotice) {
      if (stopped) return;
      stop();
      setNotice(reason);
      dispatch({ type: "interrupt" });
    }
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "background") fail("background");
    });

    function awaitSignal() {
      clearTimeout(signalDeadline);
      signalDeadline = setTimeout(() => fail("signal-timeout"), 15000);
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
        awaitSignal();
        const watcher = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, timeInterval: 2000 },
          ({ coords, timestamp }) => {
            if (stopped) return;
            awaitSignal();
            const fix = fixFromLocation(coords, timestamp);
            // A fix the rules reject means a weak signal; an accepted one clears that notice.
            setNotice((current) =>
              !validWalkFix(fix) ? "weak-signal" : current === "weak-signal" ? null : current,
            );
            dispatch({ type: "fix", fix });
          },
          () => fail("gps-error"),
        );
        if (stopped) watcher.remove();
        else subscription = watcher;
      } catch {
        fail("location-error");
      }
    }
    void watch();
    return () => {
      stop();
      listener.remove();
    };
  }, [dispatch, watching]);

  useEffect(() => {
    if (session.phase !== "active") return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      dispatch({ type: "tick", seconds: (now - last) / 1000 });
      last = now;
    }, 1000);
    return () => clearInterval(timer);
  }, [dispatch, session.phase]);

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
