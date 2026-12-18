import { test } from "node:test";
import assert from "node:assert/strict";
import { foregroundWalk, idleWalk } from "./adventure/foregroundWalk";
import { distance, Fix } from "./geo";
import { validWalkFix, initial, walkReducer } from "./adventure/walkState";
const fix = (latitude: number, timestamp: number, accuracy = 5): Fix => ({
  latitude,
  longitude: 14.506,
  timestamp,
  accuracy,
});
test("coordinates reject empty, nonfinite, or out-of-range input", () => {
  for (const pair of [
    ["", "0"],
    ["91", "0"],
    ["0", "-181"],
    ["NaN", "0"],
    ["Infinity", "0"],
  ])
    assert.equal(validWalkFix({...fix(Number.parseFloat(pair[0]), 1), longitude:Number.parseFloat(pair[1])}), false);
  assert.equal(validWalkFix({...fix(0, 1), longitude:0}),true);
});
test("GPS walking counts ground distance and discards jitter and weak fixes", () => {
  const a = fix(46.0514, 1000),
    b = fix(46.0515, 11000);
  let state = walkReducer(initial, { type: "fix", fix: a });
  state = walkReducer(state, { type: "fix", fix: b });
  assert.ok(Math.abs(state.meters - distance(a, b)) < 0.01);
  assert.equal(state.path.length, 2);
  const weak = walkReducer(state, {
    type: "fix",
    fix: fix(46.052, 21000, 100),
  });
  // One weak reading leaves the track as it was; reliable silence beyond the gap still ends it.
  assert.deepEqual(weak.last, b);
  assert.equal(weak.meters, state.meters);
  assert.deepEqual(weak.path, state.path);
  const late = walkReducer(weak, { type: "fix", fix: fix(46.0516, 27000) });
  assert.equal(late.meters, state.meters);
  assert.equal(late.path.length, 1);
  const jitter = walkReducer(state, {
    type: "fix",
    fix: fix(46.051501, 12000),
  });
  assert.equal(jitter.meters, state.meters);
  assert.deepEqual(jitter.path, state.path);
});
test("teleports reset the trail baseline without adding distance", () => {
  const start = walkReducer(initial, { type: "fix", fix: fix(46, 1000) });
  const teleported = walkReducer(start, { type: "fix", fix: fix(47, 2000) });
  assert.equal(teleported.meters, 0);
  assert.equal(teleported.position, start.position);
  assert.deepEqual(teleported.path, start.path);
  // Once the next reading agrees with the jump, the track restarts there; nothing joins the two places.
  const confirmed = walkReducer(teleported, { type: "fix", fix: fix(47, 3000) });
  assert.equal(confirmed.meters, 0);
  assert.equal(confirmed.path.length, 1);
  assert.equal(confirmed.position?.latitude, 47);
});
test("pause and end exclude movement; resume establishes a fresh baseline", () => {
  let state = foregroundWalk(idleWalk, { type: "start" });
  state = foregroundWalk(state, { type: "fix", fix: fix(46, 1000) });
  state = foregroundWalk(state, { type: "pause" });
  assert.equal(foregroundWalk(state, { type: "fix", fix: fix(46.001, 10000) }), state);
  assert.equal(foregroundWalk(state, { type: "tick", seconds: 10 }), state);
  state = foregroundWalk(state, { type: "start" });
  state = foregroundWalk(state, { type: "fix", fix: fix(46.001, 11000) });
  assert.equal(state.track.meters, 0);
  assert.equal(state.phase, "active");
  assert.equal(state.track.path.length, 1);
});

test("weak GPS breaks continuity and stale fixes cannot restore it", () => {
  const start = walkReducer(initial, { type: "fix", fix: fix(46, 1000) });
  const weak = walkReducer(start, {
    type: "fix",
    fix: fix(46.001, 20000, 100),
  });
  assert.equal(
    walkReducer(weak, { type: "fix", fix: fix(46.0001, 10000) }),
    weak,
  );
  const recovered = walkReducer(weak, { type: "fix", fix: fix(46.001, 30000) });
  assert.equal(recovered.meters, 0);
  assert.equal(recovered.path.length, 1);
});

test("invalid GPS cannot corrupt distance or discover a cell", () => {
  const start = walkReducer(initial, { type: "fix", fix: fix(46, 1000) });
  for (const patch of [
    { latitude: NaN },
    { longitude: Infinity },
    { latitude: 91 },
    { longitude: -181 },
    { accuracy: null },
    { accuracy: -1 },
    { accuracy: NaN },
    { timestamp: NaN },
  ]) {
    const next = walkReducer(start, {
      type: "fix",
      fix: { ...fix(46.001, 20000), ...patch },
    });
    assert.equal(next.meters, start.meters);
    assert.deepEqual(next.path, start.path);
    // The invalid reading changes neither the position nor the baseline.
    assert.equal(next.last, start.last);
  }
});

test("finished walks ignore pause and movement until explicit reset", () => {
  const waiting = foregroundWalk(idleWalk, { type: "start" });
  const active = foregroundWalk(waiting, { type: "fix", fix: fix(46, 1000) });
  const ended = foregroundWalk(active, { type: "finish" });
  assert.equal(ended.phase, "finished");
  assert.equal(foregroundWalk(ended, { type: "pause" }), ended);
  assert.equal(foregroundWalk(ended, { type: "fix", fix: fix(46.001, 11000) }), ended);
  assert.equal(foregroundWalk(ended, { type: "tick", seconds: 10 }), ended);
  const next = foregroundWalk(ended, { type: "start" });
  assert.equal(next.phase, "waiting");
  assert.deepEqual(next.track, initial);
  assert.equal(next.completed.length, 1);
});

test("elapsed time rejects invalid or negative timer deltas", () => {
  for (const seconds of [-1, NaN, Infinity, 0])
    assert.equal(walkReducer(initial, { type: "tick", seconds }), initial);
  assert.equal(walkReducer(initial, { type: "tick", seconds: 2 }).elapsed, 2);
});
