import type { foregroundWalk } from "./foregroundWalk";
import type { walkStorage } from "../storage/walkStorage";

type Session = ReturnType<typeof foregroundWalk>;
type Store = Pick<
  ReturnType<typeof walkStorage>,
  "start" | "append" | "finish"
>;
type Recording = {
  id: string;
  jobs: (() => Promise<unknown>)[];
  next: number;
  error: unknown;
  finishing: boolean;
};

/** Account-bound serialized writes. Failed jobs stay in memory for an explicit retry. */
export function createWalkRecorder(
  store: Store,
  options: {
    newId: () => string;
    now: () => number;
    /** Whether an adventure starting now may capture territory (D22). */
    capture?: () => boolean;
    onError?: (error: unknown) => void;
  },
) {
  let recording: Recording | null = null;
  let lastTimestamp = 0;
  let queue: Promise<void> = Promise.resolve();
  function drain(walk: Recording) {
    queue = queue.then(async () => {
      if (walk.error) return;
      while (walk.next < walk.jobs.length) {
        try {
          if ((await walk.jobs[walk.next]()) === false)
            throw new Error("Walk storage refused the write");
          walk.next++;
        } catch (error) {
          walk.error = error;
          options.onError?.(error);
          return;
        }
      }
      walk.jobs = [];
      walk.next = 0;
    });
    return queue;
  }
  function enqueue(walk: Recording, job: () => Promise<unknown>) {
    walk.jobs.push(job);
    return drain(walk);
  }
  function finalize(walk: Recording, atLastSample = false) {
    if (!walk.finishing) {
      walk.finishing = true;
      const finishedAt = atLastSample ? lastTimestamp : Math.max(options.now(), lastTimestamp);
      enqueue(walk, () => store.finish(walk.id, finishedAt));
    }
    return queue.then(() => {
      if (walk.error) throw walk.error;
    });
  }
  return {
    get activeId() {
      return recording?.id ?? null;
    },
    observe(previous: Session, next: Session) {
      const sample = next.lastSample;
      if (sample && sample !== previous.lastSample && next.phase === "active") {
        if (!recording) {
          recording = {
            id: options.newId(),
            jobs: [],
            next: 0,
            error: null,
            finishing: false,
          };
          const walk = recording;
          const capture = options.capture?.() ?? false;
          enqueue(walk, () => store.start(walk.id, sample.timestamp, next.mode, capture));
        }
        const walk = recording;
        lastTimestamp = sample.timestamp;
        enqueue(walk, () => store.append(walk.id, sample));
      }
      // Domain adapters can finish through observe. UI awaits finish() first.
      if (
        next.phase === "finished" &&
        previous.phase !== "finished" &&
        recording
      ) {
        const walk = recording;
        recording = null;
        void finalize(walk).catch(() => undefined);
      }
    },
    /** Records on into an adventure stored by an earlier app run. False while another one is being recorded. */
    adopt(id: string, lastSampleAt: number) {
      if (recording) return false;
      recording = { id, jobs: [], next: 0, error: null, finishing: false };
      lastTimestamp = lastSampleAt;
      return true;
    },
    /** Lets go of an adventure whose stored rows are gone. */
    release() {
      recording = null;
    },
    /** `atLastSample`: an interrupted adventure ends where recording stopped, not when the player saves it. */
    async finish(atLastSample = false) {
      const walk = recording;
      if (!walk) return;
      if (walk.error) {
        walk.error = null;
        drain(walk);
      }
      await finalize(walk, atLastSample);
      if (recording === walk) recording = null;
    },
    settled: () => queue,
  };
}
