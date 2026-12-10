import assert from "node:assert/strict";
import { test } from "node:test";
import { RULES_VERSION_BY_MODE, type Sample } from "./contracts/expedition.ts";
import { evaluateChunk } from "./rules/evaluator.ts";
import { MODE_RULES, rulesForVersion, validFix } from "./rules/modeRules.ts";
import { validWalkFix } from "./rules/walkFix.ts";

const at = Date.UTC(2026, 11, 4, 10);

test("walking keeps exactly the M2 limits (D05); running and cycling never loosen them", () => {
  assert.deepEqual(MODE_RULES.walk, {
    mode: "walk", rulesVersion: "h3-walk-segments-v1", maxAccuracyM: 50, jitterM: 3, maxSpeedMps: 4, maxGapMs: 15000,
  });
  assert.equal(RULES_VERSION_BY_MODE.walk, "h3-walk-segments-v1");
  assert.equal(validWalkFix({ latitude: 0, longitude: 0, accuracy: 50, timestamp: 1 }), true);
  assert.equal(validWalkFix({ latitude: 0, longitude: 0, accuracy: 50.1, timestamp: 1 }), false);
  assert.equal(validFix({ latitude: 0, longitude: 0, accuracy: null, timestamp: 1 }, MODE_RULES.cycle), false, "no accuracy is no fix");
});

test("every mode has its own version and unknown versions have no rules", () => {
  const versions = Object.values(MODE_RULES).map((rules) => rules.rulesVersion);
  assert.equal(new Set(versions).size, 3);
  for (const rules of Object.values(MODE_RULES)) assert.equal(rulesForVersion(rules.rulesVersion), rules);
  assert.equal(rulesForVersion("h3-run-segments-v0"), null);
});

test("a longest allowed cycling pair (about 145 m in 10 s) stays inside the geometry bound at any bearing", () => {
  // 0.0013 degrees is about 145 m (14.5 m/s). East-west, north-south and diagonal pairs, near the equator and at 60 degrees.
  for (const latitude of [0, 46, 60]) {
    for (const [dLat, dLon] of [[0, 0.0013], [0.0013, 0], [0.00092, 0.00092 / Math.cos((latitude * Math.PI) / 180)]]) {
      const samples: Sample[] = [
        [0, 0, latitude, 14, 5, at],
        [1, 0, Number((latitude + dLat).toFixed(7)), Number((14 + dLon).toFixed(7)), 5, at + 10000],
      ];
      const result = evaluateChunk(RULES_VERSION_BY_MODE.cycle, null, samples);
      assert.ok("state" in result, `${latitude}/${dLat}/${dLon}: ${JSON.stringify(result)}`);
      assert.equal(result.state.acceptedSamples, 2);
      assert.ok(result.state.distanceM > 50 && result.state.distanceM < 150, `${result.state.distanceM} m, still under 15 m/s`);
      assert.ok(result.cells.length >= 3 && result.cells.length < 40, `${result.cells.length} cells`);
    }
  }
});

test("chunk boundaries do not change a run's evaluation", () => {
  const samples: Sample[] = Array.from({ length: 12 }, (_, k): Sample => [k, 0, 0, Number((k * 0.00005).toFixed(7)), 5, at + k * 1000]);
  const whole = evaluateChunk(RULES_VERSION_BY_MODE.run, null, samples);
  const first = evaluateChunk(RULES_VERSION_BY_MODE.run, null, samples.slice(0, 5));
  assert.ok("state" in whole && "state" in first);
  const second = evaluateChunk(RULES_VERSION_BY_MODE.run, first.state, samples.slice(5));
  assert.ok("state" in second);
  assert.equal(second.state.distanceM, whole.state.distanceM);
  assert.deepEqual([...new Set([...first.cells, ...second.cells])].sort(), whole.cells);
  // A checkpoint recorded under one mode cannot be continued under another.
  assert.deepEqual(evaluateChunk(RULES_VERSION_BY_MODE.walk, first.state, samples.slice(5)), { reason: "unsupported_rules_version" });
});
