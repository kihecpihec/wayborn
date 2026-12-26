import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import walk from "../fixtures/m2/expedition-walk.json";
import { LIMITS, type Sample } from "./contracts/expedition.ts";
import { validateChunk, validateCommitShape } from "./contracts/validate.ts";
import { chunkBody, commitBody, planExpedition, type StoredSample } from "./sync/expeditionPlan.ts";

// Expected hashes and chunk plans come from fixtures/m2/expedition-walk.json, computed by Python's
// hashlib over the canonical form in the contract. Stored samples are made deliberately unrounded
// (GPS gives more digits than the contract allows), so the rounding rule is exercised too.
const sha = async (text: string) => createHash("sha256").update(text).digest("hex");
const fixture = walk.samples as unknown as Sample[];
const stored: StoredSample[] = fixture.map(([sequence, segment, latitude, longitude, accuracy, timestamp], i) => ({
  sequence, segment, timestamp,
  latitude: latitude + (i % 2 ? 3e-8 : -3e-8), // below half of the 1e-7 rounding step
  longitude: longitude + (i % 2 ? -2e-8 : 4e-8),
  accuracy: accuracy + (i % 2 ? 0.03 : -0.03), // below half of the 0.1 step
}));
const walkInfo = { id: walk.expedition.id, startedAt: walk.expedition.startedAt, finishedAt: walk.expedition.finishedAt };
const plans = { A: 6, B: 4, C: 12 } as const;

for (const [name, size] of Object.entries(plans)) {
  test(`chunks of ${size} samples reproduce the fixture's plan ${name} hashes`, async () => {
    const result = await planExpedition(walkInfo, stored, sha, size);
    assert.ok(result.ok, result.ok ? "" : result.code);
    const plan = result.plan;
    assert.equal(plan.contentHash, walk.expedition.contentHash);
    assert.equal(plan.sampleCount, 12);
    assert.deepEqual(
      plan.chunks,
      walk.chunkPlans[name as keyof typeof walk.chunkPlans].map(({ index, firstSequence, sampleCount, sha256 }) =>
        ({ index, firstSequence, sampleCount, sha256 })),
    );
  });
}

test("the same track gives one content hash however it is chunked", async () => {
  const hashes = new Set<string>();
  for (const size of [1, 3, 5, 7, 12, 1000]) {
    const result = await planExpedition(walkInfo, stored, sha, size);
    assert.ok(result.ok);
    hashes.add(result.plan.contentHash);
  }
  assert.deepEqual([...hashes], [walk.expedition.contentHash]);
});

test("the commit and chunk bodies are exactly what the server's validation accepts", async () => {
  const result = await planExpedition(walkInfo, stored, sha, 4);
  assert.ok(result.ok);
  const { plan, samples } = result;
  const commit = validateCommitShape(commitBody(plan));
  assert.ok(commit.ok, commit.ok ? "" : commit.code);
  assert.deepEqual(commitBody(plan), {
    schema: walk.expedition.schema, mode: "walk", rulesVersion: walk.expedition.rulesVersion,
    startedAt: walk.expedition.startedAt, finishedAt: walk.expedition.finishedAt,
    sampleCount: 12, chunkCount: 3, contentHash: walk.expedition.contentHash,
  });
  for (const chunk of plan.chunks) {
    const body = chunkBody(plan, samples, chunk.index);
    const verdict = await validateChunk(body, sha);
    assert.ok(verdict.ok, verdict.ok ? "" : verdict.code);
    assert.equal(body.index, chunk.index);
    assert.equal(body.sha256, chunk.sha256);
  }
});

test("planning is deterministic, so a retry after a restart sends identical chunks", async () => {
  const first = await planExpedition(walkInfo, stored, sha, 5);
  const second = await planExpedition(walkInfo, [...stored], sha, 5);
  assert.deepEqual(second, first);
});

test("a walk the server would reject is refused locally with the server's code and nothing is lost", async () => {
  const code = async (samples: StoredSample[]) => {
    const result = await planExpedition(walkInfo, samples, sha);
    return result.ok ? "planned" : result.code;
  };
  assert.equal(await code([]), "invalid_payload", "an empty walk has nothing to send");
  const back = stored.map((s) => ({ ...s }));
  back[3].timestamp = back[2].timestamp;
  assert.equal(await code(back), "out_of_order");
  const gap = stored.map((s) => ({ ...s }));
  gap[5].sequence = 9;
  assert.equal(await code(gap), "out_of_order");
  const segment = stored.map((s) => ({ ...s }));
  segment[7].segment = 0;
  assert.equal(await code(segment), "out_of_order");
  const polar = stored.map((s) => ({ ...s }));
  polar[1].latitude = 91;
  assert.equal(await code(polar), "invalid_payload");
});

test("order is checked across chunk boundaries too, where per-chunk validation cannot see it", async () => {
  for (const [name, edit] of [
    ["time goes back at the boundary", (s: StoredSample[]) => { s[4].timestamp = s[3].timestamp - 1; }],
    ["segment goes back at the boundary", (s: StoredSample[]) => { s[3].segment = 1; s[4].segment = 0; }],
    ["a sequence is missing at the boundary", (s: StoredSample[]) => { s.splice(4, 1); }],
  ] as [string, (s: StoredSample[]) => void][]) {
    const copy = stored.map((s) => ({ ...s }));
    edit(copy);
    const result = await planExpedition(walkInfo, copy, sha, 4); // chunks 0-3, 4-7, 8-11
    assert.deepEqual(result.ok ? "planned" : result.code, "out_of_order", name);
  }
});

test("an expedition over the submission cap is refused locally, never truncated", async () => {
  const many: StoredSample[] = Array.from({ length: LIMITS.expeditionSamples + 1 }, (_, i) => ({
    sequence: i, segment: 0, latitude: 46.05, longitude: 14.5, accuracy: 5, timestamp: walk.expedition.startedAt + i * 1000,
  }));
  const result = await planExpedition({ ...walkInfo, finishedAt: walkInfo.startedAt + many.length * 1000 }, many, sha);
  assert.deepEqual(result.ok ? "planned" : result.code, "too_many_samples");
  assert.equal(many.length, LIMITS.expeditionSamples + 1, "the input is not modified");
});

test("chunk sizes outside the server's limits are programming errors", async () => {
  for (const size of [0, -1, 1.5, LIMITS.chunkSamples + 1]) {
    await assert.rejects(() => planExpedition(walkInfo, stored, sha, size), RangeError, String(size));
  }
});

test("a chunk body can only be built for a chunk of the plan", async () => {
  const result = await planExpedition(walkInfo, stored, sha, 6);
  assert.ok(result.ok);
  assert.throws(() => chunkBody(result.plan, result.samples, 2), RangeError);
  assert.throws(() => chunkBody(result.plan, result.samples, -1), RangeError);
});

test("capture rules: a queued v1 commit stays v1, new walks send v3, unknown ids are refused", async () => {
  const result = await planExpedition(walkInfo, stored, sha, 4);
  assert.ok(result.ok);
  const { plan } = result;
  assert.equal(commitBody(plan, "walk", true).captureRules, "capture-rules-v4");
  assert.equal(commitBody(plan, "walk", "capture-rules-v1").captureRules, "capture-rules-v1");
  assert.ok(!("captureRules" in commitBody(plan, "walk", false)));
  for (const id of ["capture-rules-v1", "capture-rules-v2", "capture-rules-v3", "capture-rules-v4"] as const) {
    const verdict = validateCommitShape(commitBody(plan, "walk", id));
    assert.ok(verdict.ok && verdict.value.captureRules === id, id);
  }
  const unknown = validateCommitShape({ ...commitBody(plan), captureRules: "capture-rules-v5" });
  assert.deepEqual(unknown, { ok: false, code: "unsupported_rules_version" });
  assert.deepEqual(validateCommitShape({ ...commitBody(plan), captureRules: 2 }), { ok: false, code: "invalid_payload" });
});
