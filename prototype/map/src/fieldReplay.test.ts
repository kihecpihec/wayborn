import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";

function replay(input: unknown) {
  return spawnSync(process.execPath, ["--import", "tsx", "tools/replayGeography.ts"], {
    cwd: new URL("..", import.meta.url), input: JSON.stringify(input), encoding: "utf8",
  });
}

test("GEO-06 replay compares the same trace at each accuracy cutoff", () => {
  const result = replay({ samples: [
    [0, 0, 0, -0.00025, 5, 1000],
    [1, 0, 0, 0, 25, 8500],
    [2, 0, 0, 0.00025, 40, 16000],
    [3, 1, 0, 0.00065, 5, 31000],
    [4, 1, 0, 0.00115, 5, 46001],
  ] });
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.deepEqual(report.accuracyBands, { upTo20M: 3, over20To30M: 1, over30To50M: 1, over50M: 0, unknown: 0 });
  assert.deepEqual(report.interruptions, { segmentChanges: 1, gapsOver15s: 1 });
  assert.deepEqual(report.thresholds.map((row: Record<string, unknown>) => [
    row.limitM, row.cells, row.onlyAt50M, row.acceptedSamples, row.rejected,
  ]), [
    [20, 3, 2, 3, { invalid_fix: 2 }],
    [30, 4, 1, 4, { invalid_fix: 1 }],
    [50, 5, 0, 5, {}],
  ]);
  assert.equal(report.thresholds[0].cellsPer100M, null);
  assert.ok(report.thresholds[1].distanceM > 27.7 && report.thresholds[1].distanceM < 27.9);
  assert.ok(report.thresholds[2].distanceM > 55.5 && report.thresholds[2].distanceM < 55.7);
  assert.ok(report.thresholds[2].cellsPer100M > 8.9 && report.thresholds[2].cellsPer100M < 9.1);
  assert.doesNotMatch(result.stdout, /8b754e|0\.00115/);
});

test("stationary replay emits a cell count and no rate, and malformed input stays private", () => {
  const result = replay({ samples: [
    [0, 0, 0, 0, 20, 1000],
    [1, 0, 0, 0.00001, 20, 3000],
    [2, 0, 0, 0.00001, null, 5000],
  ] });
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.accuracyBands.unknown, 1);
  for (const row of report.thresholds) {
    assert.equal(row.cells, 1);
    assert.equal(row.distanceM, 0);
    assert.equal(row.cellsPer100M, null);
    assert.deepEqual(row.rejected, { jitter: 1, invalid_fix: 1 });
  }

  const invalid = replay({ samples: [[0, 0, "private input", 0, 20, 1000]] });
  assert.equal(invalid.status, 1);
  assert.equal(invalid.stdout, "");
  assert.match(invalid.stderr, /Invalid sample at index 0/);
  assert.doesNotMatch(invalid.stderr, /private input/);
});

test("raw fixes just over each cutoff stay outside that accuracy band", () => {
  for (const [index, cutoff] of [20, 30, 50].entries()) {
    const result = replay({ samples: [
      [0, 0, 0, -0.00025, 5, 1000],
      [1, 0, 0, 0, cutoff + 0.04, 8500],
      [2, 0, 0, 0.00025, 5, 16000],
    ] });
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    const higherBand = ["over20To30M", "over30To50M", "over50M"][index];
    assert.equal(report.accuracyBands[higherBand], 1);
    const row = report.thresholds[index];
    assert.equal(row.cells, 2);
    assert.equal(row.distanceM, 0);
    assert.deepEqual(row.rejected, { invalid_fix: 1 });
  }
});
