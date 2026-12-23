// The private journal's adventures (design/places activity 01 to 09): what is stored on this phone and what the server
// confirmed. The Journal shows one of them, All adventures lists them; both read them here.
import { useEffect, useMemo, useState } from "react";
import type { ActivityMode } from "../activityMode";
import type { Trail } from "../adventure/trail";
import { segmentsFromSamples } from "../adventure/trail";
import { useStoredAdventures } from "../adventure/useStoredAdventure";
import { journalTitle } from "../journalTitle";
import { summaryDistance, summaryDuration } from "../progressDisplay";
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
  const { walks, session, lastFinished, finishedAt, capturePreview } = useWalkSession();
  const sync = useSync();
  const online = useOnline();
  const available = sync.snapshot.availability !== "unavailable";
  const { store, results } = walks;
  const confirmedIds = ids.filter((id) => results[id]).join("|");
  const [durations, setDurations] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!store || !confirmedIds) return;
    let live = true;
    void store.durations(confirmedIds.split("|")).then(
      (values) => live && setDurations((all) => ({ ...all, ...values })),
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
      const at = finishedAt[walk.number] ?? 0;
      const cells = lastFinished?.number === walk.number && session.phase === "finished" ? [...capturePreview.cells] : [];
      return [{
        id, title: journalTitle(walk.mode, at), mode: walk.mode, at,
        distance: summaryDistance(walk.meters), duration: summaryDuration(walk.elapsed * 1000),
        status: { state: "browser" as const, label: `${cells.length ? "Capture pending" : "Not synced"} · this browser only`, value: "–", note: "Not synced", tone: "textSecondary" as const },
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
    const seconds = confirmed ? (durations[id] ?? null) : (summary?.activeSeconds ?? null);
    const meters = confirmed ? confirmed.distanceM : (summary?.meters ?? null);
    // A confirmed result carries the mode the server recorded; otherwise the one stored on this device.
    const mode = (confirmed ? confirmed.mode : walks.modes[id]) ?? "walk";
    const at = result?.startedAt ?? summary?.startedAt ?? entry.finishedAt;
    const refused = entry.state.state === "rejected";
    return [{
      id, title: journalTitle(mode, at), mode, at,
      distance: meters === null ? null : summaryDistance(meters),
      duration: seconds === null ? null : summaryDuration(seconds * 1000),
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
