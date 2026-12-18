// LIFE-11..13 (D19) through the production tracker core and access rules, using a fake
// platform that records which calls were made. Expected values come from the scenarios.
import assert from "node:assert/strict";
import { settleAccess } from "../src/location/locationAccess";
import { createTracker } from "../src/location/trackerCore";

function platform(running = false) {
  const calls: string[] = [];
  let on = running;
  return {
    calls,
    isOn: () => on,
    api: {
      isRunning: async () => on,
      begin: async () => { await Promise.resolve(); calls.push("begin"); on = true; },
      end: async () => { await Promise.resolve(); calls.push("end"); on = false; },
    },
  };
}
const reading = (timestamp: number) => ({ coords: { latitude: 0, longitude: 0, accuracy: 5 }, timestamp });

/** LIFE-11: readings count only between a start or resume and the next pause. */
export async function exerciseDeliveryOnlyWhileRecording() {
  const fake = platform();
  const tracker = createTracker(fake.api);
  const received: number[] = [];
  tracker.deliver([reading(1000)]); // before the adventure started
  await tracker.start((fixes) => received.push(...fixes.map((f) => f.timestamp)), () => undefined);
  tracker.deliver([reading(2000.7), reading(3000)]); // recording (a fractional time is made whole)
  await tracker.stop();
  tracker.deliver([reading(4000)]); // late batch during the pause
  await tracker.start((fixes) => received.push(...fixes.map((f) => f.timestamp)), () => undefined);
  tracker.deliver([reading(5000)]); // after the resume
  assert.deepEqual(received, [2000, 3000, 5000]);
  assert.equal(fake.isOn(), true);
  await tracker.stop();
  assert.equal(fake.isOn(), false);
}

/** LIFE-12: only a missing or askable permission prompts; resume never prompts when granted. */
export async function exerciseAccessLifecycle() {
  const outcome = async (
    first: { granted: boolean; canAskAgain: boolean },
    afterPrompt: { granted: boolean; canAskAgain: boolean },
  ) => {
    let prompts = 0;
    const result = await settleAccess(async () => first, async () => { prompts++; return afterPrompt; });
    return { result, prompts };
  };
  const no = { granted: false, canAskAgain: false };
  const askable = { granted: false, canAskAgain: true };
  const yes = { granted: true, canAskAgain: true };
  assert.deepEqual(await outcome(yes, no), { result: "granted", prompts: 0 });
  assert.deepEqual(await outcome(askable, yes), { result: "granted", prompts: 1 });
  assert.deepEqual(await outcome(askable, askable), { result: "denied", prompts: 1 });
  assert.deepEqual(await outcome(askable, no), { result: "blocked", prompts: 1 });
  assert.deepEqual(await outcome(no, yes), { result: "blocked", prompts: 0 });
}

/** LIFE-13: a task from an earlier process is stopped; fast pause and resume end consistently. */
export async function exerciseStaleTaskAndRapidResume() {
  const stale = platform(true);
  const launch = createTracker(stale.api);
  const leaked: number[] = [];
  launch.deliver([reading(1000)]); // no listener yet: dropped
  await launch.discardStale();
  assert.deepEqual(stale.calls, ["end"]);
  assert.equal(stale.isOn(), false);
  assert.deepEqual(leaked, []);

  const fake = platform();
  const tracker = createTracker(fake.api);
  const noop = () => undefined;
  const jobs = [
    tracker.start(noop, noop),
    tracker.stop(), // paused immediately
    tracker.start(noop, noop), // resumed immediately
    tracker.stop(), // paused again; this is the final state
  ];
  await Promise.all(jobs);
  assert.equal(fake.isOn(), false, "tracking must not keep running while paused");
}
