import { test } from "node:test";
import assert from "node:assert/strict";
import walk from "../fixtures/m2/expedition-walk.json";
import errorCases from "../fixtures/m2/error-cases.json";
import { ERROR_CODES, LIMITS, type ErrorCode, type Sample } from "./contracts/expedition";

// Expected values are written here from the contract document, not derived from the constants.
test("limits keep the agreed trial values and stay consistent", () => {
  assert.equal(LIMITS.clientChunkSamples, 1000);
  assert.equal(LIMITS.chunkSamples, 2000);
  assert.equal(LIMITS.chunkBytes, 262144);
  assert.equal(LIMITS.expeditionSamples, 100000);
  assert.equal(LIMITS.clockSkewMs, 600000);
  assert.equal(LIMITS.earliestStartMs, 1767225600000); // 2026-01-01T00:00:00Z
  assert.ok(LIMITS.clientChunkSamples <= LIMITS.chunkSamples);
  assert.ok(LIMITS.changesDefaultPageSize <= LIMITS.changesMaxPageSize);
});

test("exactly the documented errors are retryable", () => {
  const retryable = Object.entries(ERROR_CODES)
    .filter(([, value]) => value.retryable)
    .map(([code]) => code)
    .sort();
  assert.deepEqual(retryable, ["chunk_missing", "clock_ahead", "rate_limited", "server_error", "session_expired"]);
});

test("fixture samples are valid contract samples inside the activity", () => {
  const samples = walk.samples as unknown as Sample[];
  assert.equal(samples.length, walk.expedition.sampleCount);
  assert.ok(walk.expedition.startedAt >= LIMITS.earliestStartMs);
  assert.ok(samples[0][5] >= walk.expedition.startedAt);
  assert.ok(samples.at(-1)![5] <= walk.expedition.finishedAt);
  for (const plan of Object.values(walk.chunkPlans))
    for (const chunk of plan) assert.ok(chunk.sampleCount <= LIMITS.clientChunkSamples);
});

test("every error case names a defined code and exactly one outcome", () => {
  for (const { name, expect } of errorCases.cases as { name: string; expect: { code?: string; accepted?: boolean } }[]) {
    assert.equal(Object.keys(expect).length, 1, name);
    if (expect.code) assert.ok(expect.code in ERROR_CODES, `${name}: ${expect.code}`);
  }
  const used = new Set((errorCases.cases as { expect: { code?: string } }[]).map((c) => c.expect.code));
  // Time policy (D16) and chunking (D06) must stay covered.
  for (const code of ["clock_ahead", "invalid_time", "chunk_missing", "id_conflict", "content_hash_mismatch"] as ErrorCode[])
    assert.ok(used.has(code), `no case for ${code}`);
});
