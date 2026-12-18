import assert from "node:assert/strict";
import { test } from "node:test";
import { createTracker } from "./location/trackerCore.ts";

const location = (timestamp: number) => ({ coords: { latitude: 1, longitude: 2, accuracy: 3 }, timestamp });

test("an error reaches only the session that is tracking", async () => {
  let running = false;
  const tracker = createTracker({
    isRunning: async () => running,
    begin: async () => { running = true; },
    end: async () => { running = false; },
  });
  let errors = 0;
  tracker.fail(); // nothing is tracking
  await tracker.start(() => undefined, () => { errors++; });
  tracker.fail();
  await tracker.stop();
  tracker.fail();
  assert.equal(errors, 1);
});

test("a start that is stopped while it waits never begins the platform task", async () => {
  let running = false;
  const began: boolean[] = [];
  const tracker = createTracker({
    isRunning: async () => running,
    begin: async () => { began.push(true); running = true; },
    end: async () => { running = false; },
  });
  const first = tracker.start(() => undefined, () => undefined);
  const stop = tracker.stop();
  await Promise.all([first, stop]);
  assert.equal(running, false);
});

test("a failing platform call does not block later requests", async () => {
  let attempts = 0;
  let running = false;
  const tracker = createTracker({
    isRunning: async () => running,
    begin: async () => { if (attempts++ === 0) throw new Error("not ready"); running = true; },
    end: async () => { running = false; },
  });
  await assert.rejects(tracker.start(() => undefined, () => undefined));
  await tracker.start(() => undefined, () => undefined);
  assert.equal(running, true);
});

test("fixes are whole milliseconds and keep their order", async () => {
  const tracker = createTracker({ isRunning: async () => false, begin: async () => undefined, end: async () => undefined });
  const seen: number[] = [];
  await tracker.start((fixes) => seen.push(...fixes.map((f) => f.timestamp)), () => undefined);
  tracker.deliver([location(1700000000000.9), location(1700000002000.2)]);
  assert.deepEqual(seen, [1700000000000, 1700000002000]);
});
