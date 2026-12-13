import assert from "node:assert/strict";
import type { Sample } from "../src/contracts/expedition.ts";

export async function exerciseChunkEvaluation() {
  const { evaluateChunk, summarize } = await import("../src/rules/evaluator.ts");
  const version = "h3-walk-segments-v1";
  const start = Date.UTC(2026, 11, 6);
  const track: readonly Sample[] = [
    [0, 0, 0, -0.00025, 5, start],
    [1, 0, 0, 0.00025, 5, start + 15000],
    [2, 1, 0, 0.00065, 5, start + 30000],
    [3, 1, 0, 0.00115, 5, start + 45001],
  ];
  // The GEO-05 crossing includes the middle cell at (0, 0). The two
  // interruptions contribute only the independently indexed endpoint cells.
  const expectedCells = [
    "8b754e649928fff", "8b754e649929fff", "8b754e64992dfff",
    "8b754e64d2c3fff", "8b754e64d2defff",
  ];
  const onePass = evaluateChunk(version, null, track);
  assert.ok("state" in onePass);
  assert.deepEqual(onePass.cells, expectedCells);
  const expectedSummary = summarize(onePass.state);
  // A 0.0005° arc at the equator is approximately 55.6 m.
  assert.ok(expectedSummary.distanceM > 55.5 && expectedSummary.distanceM < 55.7);
  assert.deepEqual(expectedSummary, {
    rulesVersion: version,
    distanceM: expectedSummary.distanceM,
    acceptedSamples: 4,
    rejected: {},
  });

  for (let split = 1; split < track.length; split++) {
    const first = evaluateChunk(version, null, track.slice(0, split));
    assert.ok("state" in first, `first chunk at split ${split}`);
    const restored: typeof first.state = JSON.parse(JSON.stringify(first.state));
    const second = evaluateChunk(version, restored, track.slice(split));
    assert.ok("state" in second, `second chunk at split ${split}`);
    assert.deepEqual([...new Set([...first.cells, ...second.cells])].sort(), expectedCells, `cells at split ${split}`);
    assert.deepEqual(summarize(second.state), expectedSummary, `summary at split ${split}`);
    if (split === 1) {
      assert.deepEqual(second.cells, expectedCells, "the second chunk evaluates the crossing");
    } else {
      const newEndpoints = split === 2 ? expectedCells.slice(3) : [expectedCells[3]];
      assert.deepEqual(second.cells, newEndpoints, `endpoints at split ${split}`);
    }
  }
}
