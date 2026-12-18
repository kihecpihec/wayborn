// LIFE-06..09 (D18 automatic GPS recovery) through the production lifecycle reducer.
// Expected values are written from the scenarios: 0.0001 degrees of latitude is about
// 11.1 m, a 100 m accuracy sample is rejected by the D05 rules, 15 s and 60 s are the
// D18 thresholds. Nothing here recomputes distance or cells with production helpers.
import assert from "node:assert/strict";
import { foregroundWalk, idleWalk } from "../src/adventure/foregroundWalk";

type Walk = typeof idleWalk;
const fix = (latitude: number, timestamp: number, accuracy = 5) =>
  ({ type: "fix", fix: { latitude, longitude: 0, timestamp, accuracy } }) as const;
const tick = (walk: Walk, seconds: number, times = 1) => {
  for (let i = 0; i < times; i++) walk = foregroundWalk(walk, { type: "tick", seconds });
  return walk;
};
const near = (actual: number, expected: number, tolerance = 0.3) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not about ${expected}`);

/** An adventure that has walked about 11 m in 10 s of active time. */
function walking(): Walk {
  let walk = foregroundWalk(idleWalk, { type: "start" });
  walk = foregroundWalk(walk, fix(0, 1000));
  walk = tick(walk, 1, 10);
  walk = foregroundWalk(walk, fix(0.0001, 11000));
  assert.equal(walk.phase, "active");
  assert.equal(walk.signal.state, "good");
  near(walk.track.meters, 11.1);
  assert.equal(walk.track.elapsed, 10);
  return walk;
}

export function exerciseAutomaticRecovery() {
  let walk = walking();
  const cells = walk.discovery.cells.size;
  // Ten seconds of inaccurate readings, one every 2 s.
  for (let i = 1; i <= 5; i++) {
    walk = tick(walk, 2);
    walk = foregroundWalk(walk, fix(0.0001 + i * 0.0001, 11000 + i * 2000, 100));
  }
  assert.equal(walk.phase, "active", "a weak signal never stops the adventure");
  assert.equal(walk.signal.state, "weak");
  assert.equal(walk.signal.alert, false);
  near(walk.track.meters, 11.1);
  assert.equal(walk.track.path.length, 2, "the next reliable fix decides whether the track continues");
  assert.equal(walk.discovery.cells.size, cells, "rejected samples discover nothing");
  assert.equal(walk.track.elapsed, 20, "within 15 s of the last valid fix active time still counts");
  const segment = walk.lastSample!.segment;
  // A valid fix 1.1 km away: tracking resumes on a new segment, nothing spans the gap.
  walk = tick(walk, 2);
  walk = foregroundWalk(walk, fix(0.01, 23000));
  assert.equal(walk.phase, "active");
  assert.equal(walk.signal.state, "good");
  near(walk.track.meters, 11.1);
  assert.equal(walk.track.path.length, 1);
  assert.equal(walk.lastSample!.segment, segment + 1);
  assert.equal(walk.discovery.cells.size, cells + 1, "only the recovered sample's own cell, no bridge");
  // Counting resumes from the recovered fix.
  walk = tick(walk, 1, 10);
  walk = foregroundWalk(walk, fix(0.0101, 33000));
  near(walk.track.meters, 22.2);
  assert.equal(walk.track.elapsed, 32);
}

export function exerciseProlongedSignalLoss() {
  let walk = walking();
  walk = tick(walk, 1, 14);
  assert.equal(walk.signal.state, "good", "no status change before 15 s");
  assert.equal(walk.track.elapsed, 24);
  walk = tick(walk, 1);
  assert.equal(walk.phase, "active");
  assert.equal(walk.signal.state, "lost", "15 s without a fix shows signal lost");
  assert.equal(walk.track.path.length, 0, "and breaks the segment");
  assert.equal(walk.signal.alert, false);
  assert.equal(walk.track.elapsed, 25);
  walk = tick(walk, 1, 44);
  assert.equal(walk.signal.alert, false);
  walk = tick(walk, 1);
  assert.equal(walk.signal.alert, true, "60 s of unreliable reception notifies the player");
  assert.equal(walk.phase, "active", "and the search continues");
  assert.equal(walk.track.elapsed, 25, "lost time is not active time");
  const segment = walk.lastSample!.segment;
  walk = foregroundWalk(walk, fix(0.005, 71000));
  assert.equal(walk.signal.state, "good");
  assert.equal(walk.signal.alert, false);
  near(walk.track.meters, 11.1);
  assert.equal(walk.lastSample!.segment, segment + 1);
  walk = tick(walk, 1);
  assert.equal(walk.track.elapsed, 26);
}

export function exerciseRepeatedInaccurateSamples() {
  let walk = walking();
  const cells = walk.discovery.cells.size;
  for (let i = 1; i <= 35; i++) {
    walk = tick(walk, 2);
    walk = foregroundWalk(walk, fix(0.0001 + i * 0.0001, 11000 + i * 2000, 100));
    if (i === 29) assert.equal(walk.signal.alert, false);
    if (i === 30) assert.equal(walk.signal.alert, true, "notified after 60 s");
  }
  assert.equal(walk.phase, "active");
  assert.equal(walk.signal.state, "weak", "samples keep arriving, so the signal is weak, not lost");
  near(walk.track.meters, 11.1);
  assert.equal(walk.discovery.cells.size, cells);
  assert.equal(walk.track.elapsed, 25, "active time stops 15 s after the last valid fix");
}

export function exercisePauseDuringWeakSignal() {
  let walk = walking();
  walk = foregroundWalk(walk, fix(0.0002, 13000, 100));
  assert.equal(walk.signal.state, "weak");
  walk = foregroundWalk(walk, { type: "pause" });
  assert.equal(walk.phase, "paused", "manual pause is unchanged");
  const paused = tick(foregroundWalk(walk, fix(0.0003, 15000)), 1, 30);
  assert.equal(paused.track.elapsed, walk.track.elapsed);
  near(paused.track.meters, 11.1);
  walk = foregroundWalk(paused, { type: "start" });
  assert.equal(walk.phase, "waiting", "resuming waits for a valid fix");
  assert.equal(walk.signal.state, "searching");
  const segment = walk.lastSample!.segment;
  walk = foregroundWalk(walk, fix(0.02, 60000));
  assert.equal(walk.phase, "active");
  near(walk.track.meters, 11.1);
  assert.equal(walk.lastSample!.segment, segment + 2, "a new segment, marked as a manual pause");
  // Backgrounding still interrupts (LIFE-02 foreground alpha).
  assert.equal(foregroundWalk(walk, { type: "interrupt" }).phase, "interrupted");
  // A search with no fix keeps searching: lost at 15 s, notified at 60 s, no active time.
  let search = foregroundWalk(idleWalk, { type: "start" });
  search = tick(search, 1, 15);
  assert.equal(search.phase, "waiting");
  assert.equal(search.signal.state, "lost");
  search = tick(search, 1, 44);
  assert.equal(search.signal.alert, false);
  search = tick(search, 1);
  assert.equal(search.signal.alert, true);
  assert.equal(search.phase, "waiting");
  assert.equal(search.track.elapsed, 0);
  assert.equal(foregroundWalk(search, fix(0, 80000, 100)).phase, "waiting");
  assert.equal(foregroundWalk(search, fix(0, 80000)).phase, "active");
}
