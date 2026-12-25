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

test("a platform error never stops tracking that is still running", async () => {
  const calls: string[] = [];
  let running = false;
  const tracker = createTracker({
    isRunning: async () => running,
    begin: async () => { calls.push("begin"); running = true; },
    end: async () => { calls.push("end"); running = false; },
  });
  const seen: number[] = [];
  await tracker.start((fixes) => seen.push(...fixes.map((f) => f.timestamp)), () => undefined);
  // iOS without a fix for a moment: it reports an error, keeps trying, and goes on by itself.
  tracker.fail();
  await tracker.resume();
  tracker.deliver([location(5000)]);
  assert.deepEqual(calls, ["begin"], "a locked iPhone could not start it again");
  assert.deepEqual(seen, [5000]);
  // Really ended by the platform: begun again, for the same session.
  running = false;
  await tracker.resume();
  tracker.deliver([location(9000)]);
  assert.deepEqual(calls, ["begin", "begin"]);
  assert.deepEqual(seen, [5000, 9000]);
  // Paused meanwhile: nothing may begin.
  await tracker.stop();
  await tracker.resume();
  assert.equal(running, false);
});

test("a remembered position is not where the adventure starts", async () => {
  let clock = 1_800_000_000_000;
  const start = clock;
  const tracker = createTracker({ isRunning: async () => false, begin: async () => undefined, end: async () => undefined, now: () => clock });
  const seen: number[] = [];
  await tracker.start((fixes) => seen.push(...fixes.map((f) => f.timestamp)), () => undefined);
  // iOS hands over its last known position first: here from ten minutes ago, in one batch with a new one.
  tracker.deliver([location(start - 600_000)]);
  tracker.deliver([location(start - 600_000), location(start + 1000)]);
  assert.deepEqual(seen, [start + 1000]);
  // A phone whose clock runs an hour ahead sees every reading as old. It still records after a moment.
  clock += 11_000;
  tracker.deliver([location(start - 3_589_000)]);
  assert.equal(seen.length, 2);
});
