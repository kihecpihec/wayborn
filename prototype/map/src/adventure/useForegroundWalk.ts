import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { createWalkDispatcher, idleWalk } from "./foregroundWalk";
import type { ActivityMode } from "../contracts/expedition.ts";
import {
  backgroundTracking,
  discardStaleTracking,
  ensureLocationAccess,
  startTracking,
  stopTracking,
} from "../location/locationTracker";

/**
 * Why the last adventure stopped or could not start. Presentation only: the lifecycle
 * reducer decides what happens; this tells the Map which notice to show (M2-11b).
 * Weak or missing GPS is not here: it never stops an adventure (D18) and is the
 * session's `signal` state instead.
 */
export type WalkNotice =
  | "permission-denied" // the system prompt was refused; it can be asked again
  | "permission-blocked" // location is off for Wayborn; only Settings can change it
  | "background"; // the browser page was hidden; native builds keep recording (D19)

/** Delay before the location watcher is started again after an error (D18). */
const WATCH_RETRY_MS = 3000;

export function useForegroundWalk(observe: Parameters<typeof createWalkDispatcher>[1]) {
  const [session, setSession] = useState(idleWalk);
  const [dispatch] = useState(() => createWalkDispatcher(setSession, observe));
  const [notice, setNotice] = useState<WalkNotice | null>(null);
  const watching = session.phase === "waiting" || session.phase === "active";
  const recording = session.phase === "active";

  // A tracking task left by an earlier process (force-quit, crash) must not outlive its
  // adventure: stop it before this session can record anything (D19). The unfinished draft
  // is offered for recovery by the Map as before.
  useEffect(() => {
    void discardStaleTracking().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!watching) return;
    let stopped = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    function stop() {
      stopped = true;
      clearTimeout(retry);
      void stopTracking().catch(() => undefined);
    }
    // The browser cannot record in the background, so hiding the page still interrupts. Native
    // builds keep recording with the screen locked or another app open (D19).
    const listener = backgroundTracking
      ? null
      : AppState.addEventListener("change", (state) => {
          if (state !== "background" || stopped) return;
          stop();
          setNotice("background");
          dispatch({ type: "interrupt" });
        });

    // D18: weak or temporarily unavailable GPS never stops tracking. An error or a failed
    // start only restarts it; the session shows weak or lost reception meanwhile.
    function restartSoon() {
      if (stopped) return;
      void stopTracking().catch(() => undefined);
      clearTimeout(retry);
      retry = setTimeout(() => void watch(), WATCH_RETRY_MS);
    }

    async function watch() {
      try {
        // Settled without prompting when already granted, so resume after pause never asks
        // again. Access revoked meanwhile ends tracking visibly instead of retrying silently.
        const access = await ensureLocationAccess();
        if (stopped) return;
        if (access !== "granted") {
          stop();
          setNotice(access === "denied" ? "permission-denied" : "permission-blocked");
          // A search that never got a fix is cancelled; a recording is interrupted at its
          // last accepted point. Only one of the two applies to any phase.
          dispatch({ type: "cancel" });
          dispatch({ type: "interrupt" });
          return;
        }
        await startTracking(
          (fixes) => {
            if (stopped) return;
            // The walking rules decide whether a fix counts; a rejected one is weak GPS.
            for (const fix of fixes) dispatch({ type: "fix", fix });
          },
          () => restartSoon(),
        );
      } catch {
        restartSoon();
      }
    }
    void watch();
    return () => {
      stop();
      listener?.remove();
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
    /** `mode` applies to a new adventure only; resuming a paused one keeps its recorded mode (D13). */
    start(mode?: ActivityMode) {
      setNotice(null);
      dispatch({ type: "start", mode });
    },
  };
}
