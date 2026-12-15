import assert from "node:assert/strict";
import { test } from "node:test";
import type { Sample } from "./contracts/expedition.ts";
import { evaluateChunk, summarize } from "./rules/evaluator.ts";

const version = "h3-walk-segments-v1";
const start: Sample = [0, 0, 0, -0.00025, 5, 1000];
const end: Sample = [2, 0, 0, 0.00025, 5, 16000];
const endCell = "8b754e64992dfff";

test("filtering carries through a checkpoint without changing the prior result", () => {
  const first = evaluateChunk(version, null, [start]);
  assert.ok("state" in first);
  const snapshot = JSON.stringify(first.state);
  const cases: { sample: Sample; reason: string; cells: string[] }[] = [
    { sample: [1, 0, 0, -0.00024, 5, 2000], reason: "jitter",
      cells: ["8b754e649928fff", "8b754e649929fff", endCell] },
    { sample: [1, 0, 0, 0, 51, 2000], reason: "invalid_fix", cells: [endCell] },
    { sample: [1, 0, 0, 0, 5, 2000], reason: "jump", cells: [endCell] },
  ];
  for (const { sample, reason, cells } of cases) {
    const skipped = evaluateChunk(version, first.state, [sample]);
    assert.ok("state" in skipped);
    assert.deepEqual(skipped.cells, []);
    const resumed = evaluateChunk(version, skipped.state, [end]);
    assert.ok("state" in resumed);
    assert.deepEqual(resumed.cells, cells);
    const summary = summarize(resumed.state);
    assert.equal(summary.acceptedSamples, 2);
    assert.deepEqual(summary.rejected, { [reason]: 1 });
    if (reason === "jitter") {
      assert.ok(summary.distanceM > 55.5 && summary.distanceM < 55.7);
    } else {
      assert.equal(summary.distanceM, 0);
    }
  }
  assert.equal(JSON.stringify(first.state), snapshot);
});

test("terminal evaluation failures return only the contract reason", () => {
  assert.deepEqual(evaluateChunk("unknown", null, []), { reason: "unsupported_rules_version" });
  const unsupported: Sample = [1, 1, 86, 0, 5, 2000];
  assert.deepEqual(evaluateChunk(version, null, [start, unsupported]), { reason: "unsupported_region" });
});

test("active time carries across chunks and jitter, excluding gaps and paused segments", () => {
  const first = evaluateChunk(version, null, [start, [1, 0, 0, -0.00025, 5, 3000]]);
  assert.ok("state" in first);
  const resumed = evaluateChunk(version, first.state, [
    [2, 0, 0, -0.00025, 5, 5000],
    [3, 0, 0, -0.00025, 5, 95000],
    [4, 1, 0, -0.00025, 5, 96000],
    [5, 1, 0, -0.00025, 5, 99000],
  ]);
  assert.ok("state" in resumed);
  assert.equal(first.state.activeMs, 2000);
  assert.equal(resumed.state.activeMs, 7000);
});
