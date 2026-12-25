// The adventure location tracker, independent of the platform (no react-native or expo).
// It owns three guarantees (D19):
//   1. Location is delivered only between start and stop of an adventure. Anything that
//      arrives with no listener (a task that outlived its session, a late batch after a
//      pause) is dropped and never recorded.
//   2. Start and stop requests run one after another, so a quick pause and resume cannot
//      leave the platform task running after the adventure stopped.
//   3. A platform task left over from a previous process (force-quit, crash) is stopped
//      before anything is recorded; the draft is then offered for recovery as before.
// A platform error is not the end of tracking. iOS reports "location unknown" whenever it has no
// fix for a moment (an underpass, a metro) and keeps trying by itself. Stopping there would be fatal:
// with while-using access iOS does not let a locked phone start location updates again, so everything
// after the first bad moment would be lost. `resume` therefore begins only what is not running.
import type { Fix } from "../geo";
import { fixFromLocation } from "./locationFix.ts";

export type PlatformLocation = {
  coords: Omit<Fix, "timestamp">;
  timestamp: number;
};
export type TrackerPlatform = {
  begin: () => Promise<void>;
  end: () => Promise<void>;
  isRunning: () => Promise<boolean>;
  /** The phone's clock; without it no reading is judged by its age. */
  now?: () => number;
};

/** A reading this much older than the start is a remembered position, not where the player is. */
const REMEMBERED_MS = 10_000;
/**
 * Remembered readings are refused only this long after a start. They arrive at once, and a phone whose
 * clock is wrong must still be able to record.
 */
const REFUSE_REMEMBERED_MS = 10_000;

export function createTracker(platform: TrackerPlatform) {
  let listener: ((fixes: Fix[]) => void) | null = null;
  let onError: (() => void) | null = null;
  let startedAt = 0;
  let queue: Promise<unknown> = Promise.resolve();
  const enqueue = <T>(job: () => Promise<T>): Promise<T> => {
    const result = queue.then(job, job);
    queue = result.catch(() => undefined);
    return result;
  };

  const stop = () => {
    listener = null;
    onError = null;
    return enqueue(async () => {
      if (await platform.isRunning()) await platform.end();
    });
  };

  return {
    /** Called by the platform task for every batch of readings. */
    deliver(locations: PlatformLocation[]) {
      if (!listener) return;
      const now = platform.now?.();
      if (now !== undefined && now - startedAt < REFUSE_REMEMBERED_MS)
        locations = locations.filter((location) => location.timestamp >= startedAt - REMEMBERED_MS);
      if (locations.length) listener(locations.map((location) => fixFromLocation(location.coords, location.timestamp)));
    },
    /** Called by the platform task on a location error; the session checks access and calls `resume`. */
    fail() {
      onError?.();
    },
    start(fixes: (fixes: Fix[]) => void, error: () => void) {
      listener = fixes;
      onError = error;
      startedAt = platform.now?.() ?? 0;
      return enqueue(async () => {
        if (await platform.isRunning()) await platform.end();
        if (listener !== fixes) return; // stopped while waiting: nothing may begin
        await platform.begin();
      });
    },
    /** After an error: begins tracking again only if the platform stopped it. */
    resume() {
      const current = listener;
      return enqueue(async () => {
        if (!current || listener !== current || (await platform.isRunning())) return;
        if (listener === current) await platform.begin();
      });
    },
    /** Takes effect immediately for delivery; the platform task is stopped right after. */
    stop,
    /** At launch, before any adventure exists: no task from an earlier process may keep running. */
    discardStale: stop,
  };
}
