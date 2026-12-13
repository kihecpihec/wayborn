// Decides when the sync worker runs for one account and reports honestly what it did. It never
// pretends: with no transport (no endpoint configured) or no durable storage (the browser) it says
// syncing is unavailable and touches nothing, so a walk simply stays saved on the device.
import type { Sha256Hex } from "./contracts/validate.ts";
import { syncStorage } from "./syncStorage.ts";
import { backoffMs, createSyncWorker, type SyncReport, type SyncTransport } from "./syncWorker.ts";
import type { WalkDatabase } from "./walkStorage";

export type SyncReason = "signed-in" | "foreground" | "finished" | "manual" | "retry";
export type SyncSnapshot = {
  availability: "unknown" | "available" | "unavailable";
  running: boolean;
  lastReport: SyncReport | null;
  lastRunAt: number | null;
  error: string;
};

// Trial value: coming back to the app within 30 s of the last pass does not start another one.
const FOREGROUND_MIN_MS = 30_000;
const MIN_RETRY_DELAY_MS = 1_000;
const UNEXPECTED = "Syncing hit a problem. Your adventures are safe on this device. It will be tried again.";

export function createSyncController(options: {
  accountId: string;
  openDatabase: () => Promise<WalkDatabase | null>;
  /** Null until the submission endpoints are configured. */
  getTransport: () => SyncTransport | null;
  sha256Hex: Sha256Hex;
  isCurrent: () => boolean;
  now?: () => number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
  foregroundMinMs?: number;
}) {
  const now = options.now ?? Date.now;
  const setTimer = options.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
  const clearTimer = options.clearTimer ?? ((handle) => clearTimeout(handle as ReturnType<typeof setTimeout>));
  const foregroundMinMs = options.foregroundMinMs ?? FOREGROUND_MIN_MS;
  let snapshot: SyncSnapshot = { availability: "unknown", running: false, lastReport: null, lastRunAt: null, error: "" };
  const listeners = new Set<() => void>();
  let inFlight: Promise<SyncReport | null> | null = null;
  let timer: unknown = null;
  let disposed = false;
  let rerunRequested = false;
  let resumeRequested = false;
  let failureAttempts = 0;
  let cached: { db: WalkDatabase; transport: SyncTransport; worker: ReturnType<typeof createSyncWorker> } | null = null;

  function update(patch: Partial<SyncSnapshot>) {
    snapshot = { ...snapshot, ...patch };
    listeners.forEach((listener) => listener());
  }
  function cancelTimer() {
    if (timer !== null) clearTimer(timer);
    timer = null;
  }
  function retryAt(due: number) {
    if (disposed || !options.isCurrent()) return;
    timer = setTimer(() => {
      timer = null;
      void controller.trigger("retry");
    }, Math.max(MIN_RETRY_DELAY_MS, due - now()));
  }
  /** Retry pulls as well as uploads; a second device may have no queued walks at all. */
  async function scheduleRetry(db: WalkDatabase, report: SyncReport) {
    cancelTimer();
    if (disposed || report.paused === "session_expired" || report.paused === "account_changed") return;
    const due = (await syncStorage(db, options.accountId).entries())
      .flatMap(({ state }) => (state.state === "held" && state.code !== "session_expired" ? [state.nextAttemptAt] : []));
    if (report.paused !== null) {
      due.push(now() + Math.max(backoffMs(++failureAttempts), report.retryAfterMs ?? 0));
    } else failureAttempts = 0;
    if (due.length) retryAt(Math.max(Math.min(...due), now() + (report.retryAfterMs ?? 0)));
  }

  async function execute(): Promise<SyncReport | null> {
    try {
      const transport = options.getTransport();
      const db = await options.openDatabase();
      if (!transport || !db) {
        update({ availability: "unavailable" });
        return null;
      }
      if (disposed || !options.isCurrent()) return null;
      if (!cached || cached.db !== db || cached.transport !== transport) {
        cached = {
          db, transport,
          worker: createSyncWorker({
            accountId: options.accountId, db, transport, sha256Hex: options.sha256Hex, isCurrent: () => !disposed && options.isCurrent(), now,
          }),
        };
      }
      update({ availability: "available", running: true, error: "" });
      const report = await cached.worker.run();
      update({ running: false, lastReport: report, lastRunAt: now() });
      if (report.paused !== "account_changed") await scheduleRetry(db, report);
      return report;
    } catch {
      update({ running: false, error: UNEXPECTED });
      cancelTimer();
      retryAt(now() + backoffMs(++failureAttempts));
      return null;
    }
  }

  const controller = {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /** Runs a pass unless this controller is disposed, belongs to another account, or a foreground pass is too soon. */
    trigger(reason: SyncReason): Promise<SyncReport | null> {
      if (disposed || !options.isCurrent()) return Promise.resolve(null);
      if (reason === "foreground" && snapshot.lastRunAt !== null && now() - snapshot.lastRunAt < foregroundMinMs) {
        return Promise.resolve(null);
      }
      if (inFlight) {
        // The worker already took a snapshot of its queue. A newly finished walk
        // must get another pass even when its finish trigger joins this one.
        if (reason === "finished" || reason === "signed-in") rerunRequested = true;
        if (reason === "signed-in") resumeRequested = true;
        return inFlight;
      }
      inFlight = (async () => {
        let report: SyncReport | null;
        do {
          rerunRequested = false;
          resumeRequested = false;
          report = await execute();
        } while (rerunRequested && !disposed && options.isCurrent() && (resumeRequested || report?.paused === null));
        return report;
      })().finally(() => { inFlight = null; });
      return inFlight;
    },
    dispose() {
      disposed = true;
      cancelTimer();
    },
  };
  return controller;
}
