import { useCallback, useSyncExternalStore } from "react";

const STEP_MS = 30_000;
const read = () => Math.floor(Date.now() / STEP_MS) * STEP_MS;

/** The phone's time in steps of 30 s. It is right on every render, and moves on by itself while `on`. */
export function useClock(on: boolean) {
  const subscribe = useCallback((changed: () => void) => {
    if (!on) return () => undefined;
    const timer = setInterval(changed, STEP_MS);
    return () => clearInterval(timer);
  }, [on]);
  return useSyncExternalStore(subscribe, read, read);
}
