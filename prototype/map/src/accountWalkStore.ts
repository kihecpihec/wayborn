import type { ActivityMode, ExpeditionResult } from "./contracts/expedition.ts";
import {
  syncStorage,
  type SyncEntry,
  type SyncProgress,
} from "./syncStorage.ts";
import { walkStorage, type WalkDatabase } from "./walkStorage";
import { replayDiscovery } from "./discovery.ts";

type Entry = { id: string; at: number };
type Snapshot = {
  status: "loading" | "unavailable" | "failed" | "ready";
  canStart: boolean;
  store: ReturnType<typeof walkStorage> | null;
  drafts: Entry[];
  pending: Entry[];
  /** Every finished walk with its sync state, oldest first. */
  entries: SyncEntry[];
  /** Confirmed results by walk id, including walks recorded on another device. */
  results: Record<string, ExpeditionResult>;
  progress: SyncProgress;
  /** The recorded mode of every stored walk by id (walk where nothing is recorded, decision 6). */
  modes: Readonly<Record<string, ActivityMode>>;
  confirmed: ReadonlySet<string>;
  provisional: ReadonlySet<string>;
  /** Cells of finished adventures that are not settled yet (no drafts): the Profile estimate. */
  waitingCells: ReadonlySet<string>;
  discoveryIncomplete: boolean;
  error: string;
  busy: boolean;
  refreshFailed: boolean;
};

// React and tests use the same account-scoped initialization/recovery boundary.
export function createAccountWalkStore(
  accountId: string,
  open: () => Promise<WalkDatabase | null>,
) {
  let snapshot: Snapshot = {
    status: "loading",
    canStart: false,
    store: null,
    drafts: [],
    pending: [],
    entries: [],
    results: {},
    progress: { cursor: 0, xp: 0, level: 1, discoveredCells: 0 },
    modes: {},
    confirmed: new Set(),
    provisional: new Set(),
    waitingCells: new Set(),
    discoveryIncomplete: false,
    error: "",
    busy: false,
    refreshFailed: false,
  };
  let sync: ReturnType<typeof syncStorage> | null = null;
  let generation = 0;
  const listeners = new Set<() => void>();
  function update(patch: Partial<Snapshot>) {
    snapshot = { ...snapshot, ...patch };
    listeners.forEach((listener) => listener());
  }
  async function read(
    store: ReturnType<typeof walkStorage>,
    syncStore: ReturnType<typeof syncStorage>,
  ) {
    const [drafts, pending, entries, results, progress, confirmed, modes] =
      await Promise.all([
        store.drafts(),
        store.pending(),
        syncStore.entries(),
        syncStore.results(),
        syncStore.progress(),
        syncStore.confirmedCells(),
        store.modes(),
      ]);
    const provisional = new Set<string>();
    const waitingCells = new Set<string>();
    let discoveryIncomplete = false;
    const settled = new Set(
      entries
        .filter(
          ({ state }) =>
            state.state === "rejected" ||
            (state.state === "confirmed" && state.cursor <= progress.cursor),
        )
        .map(({ id }) => id),
    );
    // A commit may succeed while its progress page is lost. Keep the preview until
    // the corresponding confirmed cells have been durably reconciled.
    const draftIds = new Set(drafts.map((d) => d.id));
    for (const { id } of [
      ...drafts,
      ...pending.filter((w) => !settled.has(w.id)),
    ]) {
      try {
        const cells = replayDiscovery(await store.samples(id), modes[id] ?? "walk");
        if (cells) {
          for (const cell of cells) {
            provisional.add(cell);
            if (!draftIds.has(id)) waitingCells.add(cell);
          }
        } else discoveryIncomplete = true;
      } catch {
        discoveryIncomplete = true;
      }
    }
    return {
      drafts: drafts.map((w) => ({ id: w.id, at: w.startedAt })),
      pending: pending.map((w) => ({ id: w.id, at: w.finishedAt })),
      entries,
      results: Object.fromEntries(results.map((result) => [result.id, result])),
      progress,
      modes,
      confirmed: new Set(confirmed),
      provisional,
      waitingCells,
      discoveryIncomplete,
    };
  }
  async function refresh() {
    const store = snapshot.store;
    if (!store || !sync) return;
    const current = ++generation;
    try {
      const entries = await read(store, sync);
      if (current === generation)
        update({ ...entries, error: "", refreshFailed: false });
    } catch {
      if (current === generation)
        update({
          error:
            "Saved adventures could not be refreshed. Retry the list. Your recorded data is kept.",
          refreshFailed: true,
        });
    }
  }
  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose() {
      generation++;
    },
    async load() {
      const current = ++generation;
      update({
        status: "loading",
        canStart: false,
        store: null,
        error: "",
        refreshFailed: false,
      });
      try {
        const db = await open();
        if (current !== generation) return;
        if (!db) return update({ status: "unavailable", canStart: true });
        const store = walkStorage(db, accountId);
        const syncStore = syncStorage(db, accountId);
        const entries = await read(store, syncStore);
        if (current === generation) {
          sync = syncStore;
          update({ ...entries, store, status: "ready", canStart: true });
        }
      } catch {
        if (current === generation)
          update({
            status: "failed",
            canStart: false,
            error:
              "Saved adventures could not be opened on this device. Retry storage to continue.",
          });
      }
    },
    refresh,
    /** The player's own action: removes one rejected walk. False when that walk is not rejected. */
    async discardRejected(id: string) {
      if (!sync || snapshot.busy) return false;
      update({ busy: true, error: "" });
      try {
        const removed = await sync.discardRejected(id);
        await refresh();
        return removed;
      } catch {
        update({
          error:
            "This adventure could not be discarded. Try again. Your recorded data is kept.",
        });
        return false;
      } finally {
        update({ busy: false });
      }
    },
    async settle(action: "recover" | "discard", id: string) {
      if (!snapshot.store || snapshot.busy) return false;
      update({ busy: true, error: "" });
      try {
        if (!(await snapshot.store[action](id)))
          throw new Error("Draft is unavailable");
        await refresh();
        return true;
      } catch {
        update({
          error:
            "This saved adventure could not be updated. Retry the action. Your recorded data is kept.",
        });
        return false;
      } finally {
        update({ busy: false });
      }
    },
  };
}
