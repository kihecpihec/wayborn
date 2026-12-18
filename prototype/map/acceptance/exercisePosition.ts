import assert from "node:assert/strict";
import { idleAllowed, shownPosition } from "../src/location/idlePosition.ts";
import type { MapMode } from "../src/map/mapScreen.ts";

const modes: MapMode[] = ["idle", "searching", "recording", "paused", "interrupted", "recovery", "finished"];

/** MAP-09: the idle position is read only for an open Map with no adventure under way (D21). */
export function exerciseIdlePositionGating() {
  for (const mode of modes)
    for (const granted of [true, false])
      for (const mapVisible of [true, false])
        for (const appActive of [true, false]) {
          // From the scenario: all three conditions, and no adventure under way.
          const expected = granted && mapVisible && appActive && (mode === "idle" || mode === "finished");
          assert.equal(idleAllowed({ mode, granted, mapVisible, appActive }), expected,
            JSON.stringify({ mode, granted, mapVisible, appActive }));
        }
  const accepted = { latitude: 46, longitude: 14 };
  const idle = { latitude: 47, longitude: 15 };
  for (const mode of ["recording", "paused", "interrupted", "recovery"] as const) {
    assert.deepEqual(shownPosition(mode, accepted, idle), accepted, mode);
    assert.equal(shownPosition(mode, null, idle), null, mode);
  }
  for (const mode of ["idle", "searching", "finished"] as const) {
    assert.deepEqual(shownPosition(mode, null, idle), idle, mode);
    assert.equal(shownPosition(mode, null, null), null, mode);
  }
  // After finishing, the live position replaces the end of the adventure.
  assert.deepEqual(shownPosition("finished", accepted, idle), idle);
}
