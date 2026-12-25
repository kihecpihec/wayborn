import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { createWalkClock, createWalkDispatcher, idleWalk } from "./foregroundWalk";
import type { ActivityMode } from "../contracts/expedition.ts";
import {
  backgroundTracking,
  discardStaleTracking,
  ensureLocationAccess,
  resumeTracking,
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

/** Delay before location is checked again after an error (D18). */
const WATCH_RETRY_MS = 3000;

export function useForegroundWalk(observe: Parameters<typeof createWalkDispatcher>[1]) {
  const [session, setSession] = useState(idleWalk);
  const [dispatch] = useState(() => createWalkDispatcher(setSession, observe));
  const [clock] = useState(() => createWalkClock(dispatch, () => performance.now()));
  const [notice, setNotice] = useState<WalkNotice | null>(null);
  const watching = session.phase === "waiting" || session.phase === "active";

  // A tracking task left by an earlier process (force-quit, crash) must not outlive its
  // adventure: stop it before this session can record anything (D19). The unfinished draft
  // is offered for recovery by the Map as before.
  useEffect(() => {
    void discardStaleTracking().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!watching) return;
    let stopped = false;
    let started = false;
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

    // D18: weak or temporarily unavailable GPS never stops tracking. After an error the access is
    // checked, and tracking begins again only if the platform ended it; a failed start is tried again.
    // The session shows weak or lost reception meanwhile. A check already waiting is not put off.
    function checkSoon() {
      if (stopped || retry) return;
      retry = setTimeout(() => {
        retry = undefined;
        void watch();
      }, WATCH_RETRY_MS);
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
        if (started) return await resumeTracking();
        await startTracking(
          (fixes) => {
            // The walking rules decide whether a fix counts; a rejected one is weak GPS.
            if (!stopped) clock.readings(fixes);
          },
          checkSoon,
        );
        started = true;
      } catch {
        checkSoon();
      }
    }
    void watch();
    return () => {
      stop();
      listener?.remove();
    };
  }, [dispatch, clock, watching]);

  // Ticks drive active time and the signal-lost and alert timers (D18), so they also run
  // during the GPS search; the reducer counts active time only while recording.
  useEffect(() => {
    if (!watching) return;
    // The first reading also ticks, so no search time reaches the first active second.
    clock.reset();
    const timer = setInterval(clock.tick, 1000);
    return () => clearInterval(timer);
  }, [clock, watching]);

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
