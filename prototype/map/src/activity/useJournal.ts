// The private journal's adventures (design/places activity 01 to 09): what is stored on this phone and what the server
// confirmed. The Journal shows one of them, All adventures lists them; both read them here.
import { useEffect, useMemo, useState } from "react";
import type { ActivityMode } from "../activityMode";
import type { Trail } from "../adventure/trail";
import { segmentsFromSamples } from "../adventure/trail";
import { groundFigure, rateFigure, timingOf, timingSeconds, type Span, type Timing } from "../adventure/timing";
import { newPlaces } from "../adventure/adventureSummary";
import { useStoredAdventures } from "../adventure/useStoredAdventure";
import { journalTitle } from "../journalTitle";
import { summaryDistance, summaryDuration } from "../progressDisplay";
import { estimatedTaken } from "../territory/captureSummary";
import type { walkStorage } from "../storage/walkStorage";
import { syncChip } from "../sync/syncCopy";
import { useSync } from "../SyncProvider";
import { useOnline } from "../useOnline";
import { useWalkSession } from "../WalkSession";
import type { RouteLook } from "./constellation";
import { journalStatus, type JournalStatus } from "./journalStatus";

const time = (at: number) => new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export type JournalEntry = {
  id: string;
  title: string;
  mode: ActivityMode;
  at: number;
  distance: string | null;
  duration: string | null;
  /** When it began and ended, and where it rested. */
  timing: Timing | null;
  /** The average pace or speed, and the ground it brought. */
  rate: { value: string; label: string };
  ground: { value: string; label: string };
  status: JournalStatus;
  look: RouteLook;
  /** Still waiting for the server (not confirmed or refused). */
  pending: boolean;
  /** The ground it took, once confirmed. */
  captured: readonly string[];
};

const browserId = (number: number) => `session-${number}`;

/** Every adventure's id, newest first. */
export function useJournalIds(): string[] {
  const { walks, session } = useWalkSession();
  return useMemo(
    () => (walks.status === "unavailable" ? session.completed.map((walk) => browserId(walk.number)) : walks.entries.map((entry) => entry.id)).reverse(),
    [walks.status, walks.entries, session.completed],
  );
}

/** The adventures with these ids, in the same order. */
export function useJournal(ids: readonly string[]): JournalEntry[] {
  const { walks, session, lastFinished, timings, capturePreview } = useWalkSession();
  const sync = useSync();
  const online = useOnline();
  const available = sync.snapshot.availability !== "unavailable";
  const { store, results } = walks;
  const confirmedIds = ids.filter((id) => results[id]).join("|");
  const [spans, setSpans] = useState<Record<string, Span[]>>({});
  useEffect(() => {
    if (!store || !confirmedIds) return;
    let live = true;
    void store.spans(confirmedIds.split("|")).then(
      (values) => live && setSpans((all) => ({ ...all, ...values })),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [store, confirmedIds]);
  const stored = useStoredAdventures(store, ids.filter((id) => !results[id]));

  if (walks.status === "unavailable")
    // A browser keeps this session's adventures in memory only.
    return ids.flatMap((id) => {
      const walk = session.completed.find(({ number }) => browserId(number) === id);
      if (!walk) return [];
      const timing = timings[walk.number] ?? null;
      const at = timing?.endedAt ?? 0;
      const cells = lastFinished?.number === walk.number && session.phase === "finished" ? [...capturePreview.cells] : [];
      return [{
        id, title: journalTitle(walk.mode, at), mode: walk.mode, at,
        distance: summaryDistance(walk.meters), duration: summaryDuration(walk.elapsed * 1000), timing,
        rate: rateFigure(walk.mode, walk.meters, walk.elapsed), ground: groundFigure({ cells: cells.length, places: null, confirmed: false }),
        status: { state: "browser" as const, label: `${cells.length ? "Capture pending" : "Not synced"} · this browser only`, tone: "textSecondary" as const },
        look: "pending" as const, pending: false, captured: cells,
      }];
    });

  const byId = new Map(walks.entries.map((entry) => [entry.id, entry]));
  return ids.flatMap((id) => {
    const entry = byId.get(id);
    if (!entry) return [];
    const summary = stored[id]?.summary ?? null;
    const result = results[id];
    const confirmed = entry.state.state === "confirmed" && result ? result : null;
    const own = confirmed ? spans[id] : summary?.spans;
    // Another phone's adventure has only its start and end here.
    const timing = own ? timingOf(own) : confirmed ? { startedAt: confirmed.startedAt, endedAt: confirmed.finishedAt, activeSeconds: null, pauseAt: null } : null;
    const seconds = timing && timingSeconds(timing);
    const meters = confirmed ? confirmed.distanceM : (summary?.meters ?? null);
    // A confirmed result carries the mode the server recorded; otherwise the one stored on this device.
    const mode = (confirmed ? confirmed.mode : walks.modes[id]) ?? "walk";
    const at = result?.startedAt ?? summary?.startedAt ?? entry.finishedAt;
    const refused = entry.state.state === "rejected";
    return [{
      id, title: journalTitle(mode, at), mode, at,
      distance: meters === null ? null : summaryDistance(meters),
      duration: timing?.activeSeconds == null ? null : summaryDuration(timing.activeSeconds * 1000),
      timing,
      rate: rateFigure(mode, meters ?? 0, seconds),
      ground: confirmed
        ? groundFigure({ cells: confirmed.capture?.takenCells ?? 0, places: confirmed.newCellCount, confirmed: true })
        : groundFigure({
          cells: estimatedTaken(stored[id]?.capture?.cells ?? [], walks.territory.cells).length,
          places: summary && newPlaces(summary.cells, walks.confirmed), confirmed: false,
        }),
      status: journalStatus(entry.state.state, confirmed ? confirmed.xpAwarded : null, syncChip(entry, { available, online, formatTime: time }), Boolean(stored[id]?.capture?.cells.length)),
      look: confirmed ? "confirmed" as const : refused ? "refused" as const : "pending" as const,
      pending: !confirmed && !refused,
      captured: walks.captures[id] ?? [],
    }];
  });
}

type Store = Pick<ReturnType<typeof walkStorage>, "samples">;
// A finished adventure's samples never change. Kept per store, so another account never sees them.
const trails = new WeakMap<Store, Map<string, Promise<Trail>>>();
function loadTrail(store: Store, id: string): Promise<Trail> {
  let known = trails.get(store);
  if (!known) trails.set(store, (known = new Map()));
  let trail = known.get(id);
  if (!trail) {
    trail = store.samples(id).then(segmentsFromSamples);
    known.set(id, trail);
    trail.catch(() => known.delete(id));
  }
  return trail;
}

/**
 * The player's own route as this phone recorded it; empty when another phone did, undefined while it is read. It is
 * drawn for the player only and never leaves the phone from here.
 */
export function useOwnTrail(id: string): Trail | undefined {
  const { walks: { store } } = useWalkSession();
  const [read, setRead] = useState<{ id: string; trail: Trail } | null>(null);
  useEffect(() => {
    if (!store) return;
    let live = true;
    loadTrail(store, id).then(
      (trail) => live && setRead({ id, trail }),
      () => live && setRead({ id, trail: [] }),
    );
    return () => {
      live = false;
    };
  }, [store, id]);
  if (!store) return [];
  return read?.id === id ? read.trail : undefined;
}
