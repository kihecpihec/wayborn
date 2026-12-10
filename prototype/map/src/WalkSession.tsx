import React, {
  createContext,
  useContext,
  useCallback,
  useLayoutEffect,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { randomUUID } from "expo-crypto";
import type { ActivityMode } from "./contracts/expedition.ts";
import { useAccountId } from "./AccountContext";
import { useSync } from "./SyncProvider";
import { useAccountWalks } from "./useAccountWalks";
import { useForegroundWalk } from "./useForegroundWalk";
import { createWalkRecorder } from "./walkRecorder";
import { nextTrail, type Trail } from "./trail";
import { haptics } from "./ui/haptics";

type Value = ReturnType<typeof useForegroundWalk> & {
  walks: ReturnType<typeof useAccountWalks>;
  saveError: string;
  saving: boolean;
  canStart: boolean;
  activeWalkId: string | null;
  finish: () => Promise<boolean>;
  /** Earlier trail segments of the current adventure (display only; never joined). */
  trail: Trail;
  /** Time spent paused or interrupted in this adventure; not counted as active time. */
  held: { since: number | null; totalMs: number };
  /** The adventure finished last in this session: its stored id (null where nothing is stored). */
  lastFinished: { id: string | null; number: number; at: number } | null;
  /** When each adventure of this session finished, by its number. */
  finishedAt: Record<number, number>;
};
const WalkSession = createContext<Value | null>(null);

export function WalkSessionProvider({ children }: { children: ReactNode }) {
  const accountId = useAccountId();
  const recorderRef = useRef<ReturnType<typeof createWalkRecorder> | null>(null);
  const [trail, setTrail] = useState<Trail>([]);
  const [held, setHeld] = useState<{ since: number | null; totalMs: number }>({ since: null, totalMs: 0 });
  const [lastFinished, setLastFinished] = useState<Value["lastFinished"]>(null);
  const [finishedAt, setFinishedAt] = useState<Record<number, number>>({});
  const observe = useCallback<Parameters<typeof useForegroundWalk>[0]>((previous, next) => {
    recorderRef.current?.observe(previous, next);
    // Display state for the Map; the domain session above stays the only source of totals.
    const fresh = next.phase === "waiting" && (previous.phase === "idle" || previous.phase === "finished");
    if (fresh) {
      setTrail([]);
      setHeld({ since: null, totalMs: 0 });
    } else if (next.track.path !== previous.track.path) {
      setTrail((trail) => nextTrail(trail, previous.track.path, next.track.path));
    }
    // D18: tell the player once when GPS has been unreliable for 60 s; the search goes on.
    if (next.signal.alert && !previous.signal.alert) haptics.attention();
    const wasHeld = previous.phase === "paused" || previous.phase === "interrupted";
    const isHeld = next.phase === "paused" || next.phase === "interrupted";
    if (!wasHeld && isHeld) setHeld((h) => ({ ...h, since: Date.now() }));
    if (wasHeld && !isHeld)
      setHeld((h) => ({ since: null, totalMs: h.totalMs + (h.since === null ? 0 : Date.now() - h.since) }));
  }, []);
  const walk = useForegroundWalk(observe);
  const { dispatch } = walk;
  const walks = useAccountWalks(accountId);
  const sync = useSync();
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const finishing = useRef(false);
  const { store, refresh } = walks;
  const recorder = useMemo(
    () =>
      store &&
      createWalkRecorder(store, {
        newId: randomUUID,
        now: Date.now,
        onError: () => {
          setSaveError(
            "This adventure could not be fully saved. Retry saving before leaving this session.",
          );
          dispatch({ type: "interrupt" });
        },
      }),
    [store, dispatch],
  );
  // A finished sync pass changed the stored states, so the lists are read again.
  const lastSyncAt = sync.snapshot.lastRunAt;
  useEffect(() => {
    if (lastSyncAt !== null) void refresh();
  }, [lastSyncAt, refresh]);
  useLayoutEffect(() => {
    recorderRef.current = recorder;
    return () => { recorderRef.current = null; };
  }, [recorder]);

  async function finish() {
    if (
      finishing.current ||
      !walks.canStart ||
      walk.session.phase === "finished"
    )
      return false;
    finishing.current = true;
    const id = recorder?.activeId ?? null;
    setSaving(true);
    setSaveError("");
    // Stop accepting fixes before waiting for outstanding disk operations.
    dispatch({ type: "pause" });
    try {
      await recorder?.finish();
      dispatch({ type: "finish" });
      const number = walk.session.completed.length + 1;
      const at = Date.now();
      setLastFinished({ id, number, at });
      setFinishedAt((all) => ({ ...all, [number]: at }));
      await refresh();
      sync.trigger("finished");
      return true;
    } catch {
      setSaveError(
        "This adventure could not be fully saved. Retry saving before leaving this session.",
      );
      return false;
    } finally {
      finishing.current = false;
      setSaving(false);
    }
  }
  return (
    <WalkSession.Provider
      value={{
        ...walk,
        walks,
        saveError,
        saving,
        finish,
        trail,
        held,
        lastFinished,
        finishedAt,
        canStart: walks.canStart && !saving && !saveError,
        activeWalkId: recorder?.activeId ?? null,
        start(mode?: ActivityMode) {
          if (walks.canStart && !finishing.current && !saveError) walk.start(mode);
        },
      }}
    >
      {children}
    </WalkSession.Provider>
  );
}

export function useWalkSession() {
  const walk = useContext(WalkSession);
  if (!walk) throw new Error("WalkSessionProvider is required");
  return walk;
}
