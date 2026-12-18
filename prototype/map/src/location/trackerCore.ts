// The adventure location tracker, independent of the platform (no react-native or expo).
// It owns three guarantees (D19):
//   1. Location is delivered only between start and stop of an adventure. Anything that
//      arrives with no listener (a task that outlived its session, a late batch after a
//      pause) is dropped and never recorded.
//   2. Start and stop requests run one after another, so a quick pause and resume cannot
//      leave the platform task running after the adventure stopped.
//   3. A platform task left over from a previous process (force-quit, crash) is stopped
//      before anything is recorded; the draft is then offered for recovery as before.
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
};

export function createTracker(platform: TrackerPlatform) {
  let listener: ((fixes: Fix[]) => void) | null = null;
  let onError: (() => void) | null = null;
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
      listener(locations.map((location) => fixFromLocation(location.coords, location.timestamp)));
    },
    /** Called by the platform task on a location error; the session restarts the tracker. */
    fail() {
      onError?.();
    },
    start(fixes: (fixes: Fix[]) => void, error: () => void) {
      listener = fixes;
      onError = error;
      return enqueue(async () => {
        if (await platform.isRunning()) await platform.end();
        if (listener !== fixes) return; // stopped while waiting: nothing may begin
        await platform.begin();
      });
    },
    /** Takes effect immediately for delivery; the platform task is stopped right after. */
    stop,
    /** At launch, before any adventure exists: no task from an earlier process may keep running. */
    discardStale: stop,
  };
}
