// The server's clock for goal windows, and the places of an adventure that still waits to sync.
import { useEffect, useState } from "react";
import { useWalkSession } from "../WalkSession";
import type { GoalWindow } from "./types";

/** The server's clock, ticking: its time at the last answer plus the time since. */
export function useServerNow(serverNow: number, receivedAt: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return serverNow + Math.max(0, now - receivedAt);
}

/** New places of adventures waiting to sync, when every one of them finished inside this window. */
export function usePendingPlaces(window: GoalWindow): number {
  const { walks } = useWalkSession();
  const waiting = walks.entries.filter((e) => ["pending", "uploading", "held"].includes(e.state.state));
  if (!waiting.length || walks.discoveryIncomplete) return 0;
  if (!waiting.every((e) => e.finishedAt >= window.start && e.finishedAt < window.end)) return 0;
  return [...walks.waitingCells].filter((cell) => !walks.confirmed.has(cell)).length;
}
