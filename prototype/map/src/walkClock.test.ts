import assert from "node:assert/strict";
import { test } from "node:test";
import { createWalkClock, createWalkDispatcher, idleWalk } from "./adventure/foregroundWalk.ts";

/** A walk north at 1.5 m/s with a reading every 2 s, on a phone whose timers can be held back. */
function phone() {
  let state = idleWalk;
  let now = 0;
  let metres = 0;
  const segments = new Set<number>();
  const dispatch = createWalkDispatcher((next) => { state = next; }, (_, next) => {
    if (next.lastSample) segments.add(next.lastSample.segment);
  });
  const clock = createWalkClock(dispatch, () => now);
  dispatch({ type: "start", mode: "walk" });
  clock.reset();
  const reading = () => ({ latitude: 46 + metres / 111_195, longitude: 14, accuracy: 5, timestamp: 1_800_000_000_000 + now });
  return {
    get state() { return state; },
    segments,
    tick: clock.tick,
    walk(seconds: number, { timers = true, delivered = true } = {}) {
      const waiting: ReturnType<typeof reading>[] = [];
      for (let i = 1; i <= seconds; i++) {
        now += 1000;
        metres += 1.5;
        if (timers) clock.tick();
        if (i % 2 === 0) {
          if (delivered) clock.readings([reading()]);
          else waiting.push(reading());
        }
      }
      return waiting;
    },
    deliver: clock.readings,
  };
}

test("ten minutes locked with stopped timers and steady readings stay one segment with all their time", () => {
  const walk = phone();
  walk.walk(60);
  walk.walk(600, { timers: false });
  walk.tick(); // the first timer after the phone is unlocked
  walk.walk(60);
  assert.deepEqual([...walk.segments], [0]);
  assert.equal(walk.state.signal.state, "good");
  assert.ok(walk.state.track.elapsed > 715 && walk.state.track.elapsed <= 720, String(walk.state.track.elapsed));
  assert.ok(Math.abs(walk.state.track.meters - 1077) < 10, String(walk.state.track.meters));
});

test("readings held back with the app arrive as one track, also when the timer fires first", () => {
  const walk = phone();
  walk.walk(20);
  const waiting = walk.walk(40, { timers: false, delivered: false });
  walk.tick();
  walk.deliver(waiting);
  walk.walk(20);
  assert.deepEqual([...walk.segments], [0]);
});

test("a real gap still ends the segment, whether or not the timers ran", () => {
  for (const timers of [true, false]) {
    const walk = phone();
    walk.walk(20);
    const before = walk.state.track.meters;
    walk.walk(30, { timers, delivered: false }); // these readings are lost
    if (timers) assert.equal(walk.state.signal.state, "lost");
    walk.walk(20);
    assert.deepEqual([...walk.segments], [0, 1], `timers ${timers}`);
    assert.ok(walk.state.track.meters < before + 31, "the 45 m without readings do not count");
  }
});
