import {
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
import { useAccountWalks } from "./adventure/useAccountWalks";
import { useForegroundWalk } from "./adventure/useForegroundWalk";
import { createWalkRecorder } from "./adventure/walkRecorder";
import type { Timing } from "./adventure/timing";
import { nextTrail, segmentsFromSamples, type Trail } from "./adventure/trail";
import { canContinue, restoreSession } from "./adventure/interrupted";
import { forgetStoredAdventure } from "./adventure/useStoredAdventure";
import { RULES_VERSION_BY_MODE } from "./contracts/expedition";
import { audio } from "./audio/audio";
import { loopSound, walkSound } from "./audio/walk";
import { haptics } from "./ui/haptics";
import { useTerritoryProfile } from "./territory/TerritoryProfileProvider";
import { createPreviewScanner, noCapture, type CapturePreview } from "./territory/preview";

type Value = ReturnType<typeof useForegroundWalk> & {
  walks: ReturnType<typeof useAccountWalks>;
  saveError: string;
  saving: boolean;
  canStart: boolean;
  activeWalkId: string | null;
  finish: () => Promise<boolean>;
  /** Goes on with an adventure left by an earlier app run (STORE-05). False when that is not possible. */
  continueDraft: (id: string) => Promise<boolean>;
  /** Throws the held adventure away, also from storage. The player has been asked. */
  discard: () => Promise<boolean>;
  /** Earlier trail segments of the current adventure (display only; never joined). */
  trail: Trail;
  /** Whether this adventure captures: it was started with a username (D22). */
  capturing: boolean;
  /** Ground captured so far in this adventure (provisional). */
  capturePreview: CapturePreview;
  /** Time spent paused or interrupted in this adventure; not counted as active time. */
  held: { since: number | null; totalMs: number };
  /** The adventure finished last in this session: its stored id (null where nothing is stored). */
  lastFinished: { id: string | null; number: number; at: number; capture: boolean } | null;
  /** When each adventure of this session began and ended, by its number. */
  timings: Record<number, Timing>;
};
const WalkSession = createContext<Value | null>(null);

/** Whether the next adventure may capture, read by the recorder when a walk starts. */
function createGate() {
  let named = false;
  let allowed = false;
  return {
    update(value: boolean) { named = value; },
    start() { allowed = named; },
    /** A continued adventure keeps what it was started with. */
    restore(value: boolean) { allowed = value; },
    get: () => allowed,
  };
}

export function WalkSessionProvider({ children }: { children: ReactNode }) {
  const accountId = useAccountId();
  const recorderRef = useRef<ReturnType<typeof createWalkRecorder> | null>(null);
  const [trail, setTrail] = useState<Trail>([]);
  const [held, setHeld] = useState<{ since: number | null; totalMs: number }>({ since: null, totalMs: 0 });
  const [lastFinished, setLastFinished] = useState<Value["lastFinished"]>(null);
  const [timings, setTimings] = useState<Value["timings"]>({});
  const sync = useSync();
  // D22: capture is fixed at the start of an adventure and needs a username.
  const { displayName } = useTerritoryProfile();
  const [captureGate] = useState(createGate);
  useEffect(() => captureGate.update(!!displayName), [captureGate, displayName]);
  const [capturePreview, setCapturePreview] = useState<CapturePreview>(noCapture);
  const [scanner] = useState(createPreviewScanner);
  const [capturing, setCapturing] = useState(false);
  const seenCells = useRef(0);
  const seenOversized = useRef(false);
  const finishing = useRef(false);
  const observe = useCallback<Parameters<typeof useForegroundWalk>[0]>((previous, next) => {
    // Display state for the Map; the domain session above stays the only source of totals.
    const fresh = next.phase === "waiting" && (previous.phase === "idle" || previous.phase === "finished");
    if (fresh) {
      captureGate.start();
      setCapturing(captureGate.get());
      setTrail([]);
      setHeld({ since: null, totalMs: 0 });
      scanner.reset();
      seenCells.current = 0;
      seenOversized.current = false;
      setCapturePreview(noCapture);
    } else if (next.track.path !== previous.track.path) {
      setTrail((trail) => nextTrail(trail, previous.track.path, next.track.path));
    }
    recorderRef.current?.observe(previous, next);
    const moment = walkSound(previous, next, finishing.current);
    if (moment) audio.play(moment);
    const sample = next.lastSample;
    if (captureGate.get() && sample && sample !== previous.lastSample && next.phase === "active") {
      const preview = scanner.add(sample, next.mode);
      // Every new piece of ground answers, also one beside an earlier loop (design/places map 36, 38).
      if (preview.cells.size > seenCells.current) haptics.captured();
      const loop = loopSound(seenCells.current, preview.cells.size, sample.timestamp, Date.now());
      if (loop) audio.play(loop);
      // The player is told while there is still time to plan smaller loops.
      if (preview.oversized && !seenOversized.current) haptics.attention();
      seenOversized.current = preview.oversized;
      seenCells.current = preview.cells.size;
      setCapturePreview(preview);
    }
    // D18: tell the player once when GPS has been unreliable for 60 s; the search goes on.
    if (next.signal.alert && !previous.signal.alert) haptics.attention();
    const wasHeld = previous.phase === "paused" || previous.phase === "interrupted";
    const isHeld = next.phase === "paused" || next.phase === "interrupted";
    if (!wasHeld && isHeld) setHeld((h) => ({ ...h, since: Date.now() }));
    if (wasHeld && !isHeld)
      setHeld((h) => ({ since: null, totalMs: h.totalMs + (h.since === null ? 0 : Date.now() - h.since) }));
  }, [captureGate, scanner]);
  const walk = useForegroundWalk(observe);
  const { dispatch } = walk;
  // No music from looking for GPS until the adventure is finished or discarded (AUDIO).
  const underway = walk.session.phase !== "idle" && walk.session.phase !== "finished";
  useEffect(() => {
    audio.adventure(underway);
    return () => audio.adventure(false);
  }, [underway]);
  const walks = useAccountWalks(accountId);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const { store, refresh, settle } = walks;
  const recorder = useMemo(
    () =>
      store &&
      createWalkRecorder(store, {
        newId: randomUUID,
        now: Date.now,
        capture: captureGate.get,
        onError: () => {
          setSaveError(
            "This adventure could not be fully saved. Retry saving before leaving this session.",
          );
          dispatch({ type: "interrupt" });
        },
      }),
    [store, dispatch, captureGate],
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
    // An interrupted adventure ends at its last reading, like one saved after the app was closed.
    const stoppedAt = walk.session.phase === "interrupted" ? (walk.session.lastSample?.timestamp ?? null) : null;
    setSaving(true);
    setSaveError("");
    // Stop accepting fixes before waiting for outstanding disk operations.
    dispatch({ type: "pause" });
    try {
      await recorder?.finish(stoppedAt !== null);
      if (store && id) forgetStoredAdventure(store, id);
      dispatch({ type: "finish" });
      const number = walk.session.completed.length + 1;
      const at = Date.now();
      audio.play("finish");
      setLastFinished({ id, number, at, capture: captureGate.get() });
      const { elapsed } = walk.session.track;
      const rested = held.totalMs + (held.since === null ? 0 : at - held.since);
      setTimings((all) => ({ ...all, [number]: { startedAt: at - elapsed * 1000 - rested, endedAt: stoppedAt ?? at, activeSeconds: elapsed, pauseAt: null } }));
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

  async function continueDraft(id: string) {
    if (!store || !recorder || finishing.current || !walks.canStart || recorder.activeId) return false;
    finishing.current = true;
    try {
      const [samples, meta, captures] = await Promise.all([store.samples(id), store.meta(id), store.captures(id)]);
      const last = samples.at(-1);
      const restored = meta.rulesVersion === RULES_VERSION_BY_MODE[meta.mode] ? restoreSession(samples, meta.mode) : null;
      if (!last || !restored || !canContinue(last.timestamp, Date.now()) || !recorder.adopt(id, last.timestamp)) return false;
      forgetStoredAdventure(store, id);
      captureGate.restore(captures);
      setCapturing(captures);
      const preview = captures ? scanner.restore(samples, meta.mode) : noCapture;
      seenCells.current = preview.cells.size;
      seenOversized.current = preview.oversized;
      dispatch({ type: "restore", session: restored });
      setTrail(segmentsFromSamples(samples));
      setCapturePreview(preview);
      setHeld({ since: last.timestamp, totalMs: Math.max(0, last.timestamp - samples[0].timestamp - restored.track.elapsed * 1000) });
      walk.start();
      return true;
    } catch {
      return false;
    } finally {
      finishing.current = false;
    }
  }

  async function discard() {
    if (finishing.current) return false;
    finishing.current = true;
    setSaving(true);
    try {
      const id = recorder?.activeId;
      await recorder?.settled();
      if (id && !(await settle("discard", id))) return false;
      recorder?.release();
      setSaveError("");
      dispatch({ type: "discard" });
      setTrail([]);
      scanner.reset();
      setCapturePreview(noCapture);
      walk.dismissNotice();
      return true;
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
        continueDraft,
        discard,
        trail,
        capturing,
        capturePreview,
        held,
        lastFinished,
        timings,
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

/** Whether an adventure is waiting for a fix or recording; false where there is no session (sign-in screens). */
export function useRecording() {
  const phase = useContext(WalkSession)?.session.phase;
  return phase === "active" || phase === "waiting";
}

export function useWalkSession() {
  const walk = useContext(WalkSession);
  if (!walk) throw new Error("WalkSessionProvider is required");
  return walk;
}
