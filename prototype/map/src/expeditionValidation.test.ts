import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import walk from "../fixtures/m2/expedition-walk.json";
import errorCases from "../fixtures/m2/error-cases.json";
import { ERROR_CODES, LIMITS, type CommitRequest, type Sample } from "./contracts/expedition.ts";
import {
  canonicalLine, canonicalText, checkBodyBytes, checkSampleBudget, checkTimePolicy,
  errorBody, validateChunk, validateCommitShape, verifyContentHash,
} from "./contracts/validate.ts";

// Expected outcomes come from fixtures/m2/error-cases.json and the contract document. The hashes
// in expedition-walk.json were computed by Python's hashlib, so matching them proves this
// implementation follows the canonical form independently of how it is written here.
const sha = async (text: string) => createHash("sha256").update(text).digest("hex");
const base = walk.samples as unknown as Sample[];
const first = walk.expedition;
const planned = (name: "A" | "B" | "C") => walk.chunkPlans[name];

type Case = {
  name: string; at: "chunk" | "commit"; plan?: "A" | "B" | "C"; serverNowMs?: number;
  patch?: { commit?: Record<string, unknown>; samples?: { index: number; field: number; value: number }[] };
  generate?: { count: number; intervalMs: number; durationSeconds: number };
  expect: { code?: string; accepted?: boolean };
};
const cases = errorCases.cases as Case[];

// Cases the staging database layer and the evaluator answer, not this module.
const elsewhere = new Set([
  "latitude_beyond_85", // evaluator (unsupported_region)
  "chunk_index_skipped", "commit_with_missing_chunk", "changed_content_for_accepted_id", // staging
]);

function samplesFor(c: Case): Sample[] {
  if (c.generate) {
    return Array.from({ length: c.generate.count }, (_, i) =>
      [i, 0, Math.round((46.05 + i * 0.00001) * 1e7) / 1e7, 14.5, 5, first.startedAt + i * c.generate!.intervalMs] as Sample);
  }
  const samples = base.map((s) => [...s]) as unknown as number[][];
  for (const edit of c.patch?.samples ?? []) samples[edit.index][edit.field] = edit.value;
  return samples as unknown as Sample[];
}
function commitFor(c: Case, samples: Sample[], contentHash: string): Record<string, unknown> {
  const chunkCount = c.generate ? 1 : planned(c.plan ?? "A").length;
  const startedAt = first.startedAt;
  const finishedAt = c.generate ? startedAt + c.generate.durationSeconds * 1000 : first.finishedAt;
  return {
    schema: first.schema, mode: first.mode, rulesVersion: first.rulesVersion, startedAt, finishedAt,
    sampleCount: samples.length, chunkCount, contentHash, ...c.patch?.commit,
  };
}

// The first rejecting step of the commit order in the contract (sections 3 and 4).
async function runCommit(c: Case): Promise<string | null> {
  const samples = samplesFor(c);
  // The phone hashes honestly what it sends; only an explicit patch makes the hash wrong.
  const body = commitFor(c, samples, await sha(canonicalText(samples)));
  const shape = validateCommitShape(body);
  if (!shape.ok) return shape.code;
  const commit = shape.value;
  const hash = await verifyContentHash(commit, samples, sha);
  if (hash) return hash;
  const budget = checkSampleBudget(commit.sampleCount, commit.startedAt, commit.finishedAt);
  if (budget) return budget;
  return checkTimePolicy(commit, samples[0][5], samples.at(-1)![5], c.serverNowMs ?? walk.serverNowMs);
}
async function runChunk(c: Case): Promise<string | null> {
  const samples = samplesFor(c);
  const text = canonicalText(samples);
  const result = await validateChunk(
    { schema: first.schema, index: 0, firstSequence: 0, samples, sha256: await sha(text) }, sha);
  return result.ok ? null : result.code;
}

for (const c of cases.filter((c) => !elsewhere.has(c.name))) {
  test(`contract case ${c.name}`, async () => {
    // A chunk case is answered by chunk validation; a commit case by the ordered commit checks.
    const actual = c.at === "chunk" ? await runChunk(c) : await runCommit(c);
    if (c.expect.accepted) assert.equal(actual, null);
    else assert.equal(actual, c.expect.code);
  });
}

test("every contract case is either covered here or listed as answered elsewhere", () => {
  const known = new Set(cases.map((c) => c.name));
  for (const name of elsewhere) assert.ok(known.has(name), `${name} no longer exists in the fixtures`);
});

test("the canonical form reproduces the independently computed hashes", async () => {
  assert.equal(await sha(canonicalText(base)), first.contentHash);
  for (const [name, chunks] of Object.entries(walk.chunkPlans)) {
    let position = 0;
    for (const chunk of chunks) {
      const part = base.slice(position, position + chunk.sampleCount);
      assert.equal(await sha(canonicalText(part)), chunk.sha256, `plan ${name} chunk ${chunk.index}`);
      position += chunk.sampleCount;
    }
  }
});

test("canonical lines use fixed decimals and never write a minus sign for zero", () => {
  assert.equal(canonicalLine([0, 0, 46.05, 14.5, 5, 1796551200000]), "0,0,46.0500000,14.5000000,5.0,1796551200000\n");
  assert.equal(canonicalLine([7, 2, -0, -0, 8.5, 12]), "7,2,0.0000000,0.0000000,8.5,12\n");
  assert.equal(canonicalLine([1, 0, -33.8688197, 151.2092955, 12, 3]), "1,0,-33.8688197,151.2092955,12.0,3\n");
});

test("valid fixture chunks in every plan are accepted", async () => {
  for (const name of ["A", "B", "C"] as const) {
    let position = 0;
    for (const chunk of planned(name)) {
      const samples = base.slice(position, position + chunk.sampleCount);
      const result = await validateChunk(
        { schema: first.schema, index: chunk.index, firstSequence: chunk.firstSequence, samples, sha256: chunk.sha256 }, sha);
      assert.deepEqual(result.ok, true, `plan ${name} chunk ${chunk.index}`);
      position += chunk.sampleCount;
    }
  }
});

test("chunk bodies with unknown fields, bad shapes or bad values are refused with a stable code", async () => {
  const good = { schema: first.schema, index: 0, firstSequence: 0, samples: base.slice(0, 3), sha256: planned("A")[0].sha256 };
  const withHash = async (samples: unknown[], extra = {}) =>
    ({ ...good, samples, sha256: await sha(canonicalText(samples as Sample[])), ...extra });
  const refused: [string, unknown, string][] = [
    ["not an object", null, "invalid_payload"],
    ["unknown field", { ...good, userId: "x" }, "invalid_payload"],
    ["missing samples", { ...good, samples: undefined }, "invalid_payload"],
    ["other schema", { ...good, schema: "wayborn.expedition.v0" }, "unsupported_schema"],
    ["negative index", { ...good, index: -1 }, "invalid_payload"],
    ["fractional index", { ...good, index: 0.5 }, "invalid_payload"],
    ["empty chunk", await withHash([]), "invalid_payload"],
    ["bad hash format", { ...good, sha256: "XYZ" }, "invalid_payload"],
    ["hash of other content", { ...good, sha256: "0".repeat(64) }, "content_hash_mismatch"],
    ["first sequence disagrees", await withHash(base.slice(0, 3), { firstSequence: 1 }), "invalid_payload"],
    ["latitude 91", await withHash([[0, 0, 91, 14.5, 5, 1796551200000]]), "invalid_payload"],
    ["longitude 181", await withHash([[0, 0, 46, 181, 5, 1796551200000]]), "invalid_payload"],
    ["negative accuracy", await withHash([[0, 0, 46, 14.5, -1, 1796551200000]]), "invalid_payload"],
    ["not rounded to 7 decimals", await withHash([[0, 0, 46.05000001, 14.5, 5, 1796551200000]]), "invalid_payload"],
    ["accuracy beyond 1 decimal", await withHash([[0, 0, 46.05, 14.5, 5.25, 1796551200000]]), "invalid_payload"],
    ["fractional timestamp", await withHash([[0, 0, 46.05, 14.5, 5, 1796551200000.5]]), "invalid_payload"],
    ["five fields only", await withHash([[0, 0, 46.05, 14.5, 5]]), "invalid_payload"],
    ["segment goes back", await withHash([[0, 1, 46.05, 14.5, 5, 1796551200000], [1, 0, 46.05, 14.5, 5, 1796551201000]]), "out_of_order"],
    ["time goes back", await withHash([[0, 0, 46.05, 14.5, 5, 1796551201000], [1, 0, 46.05, 14.5, 5, 1796551200000]]), "out_of_order"],
  ];
  for (const [name, body, code] of refused) {
    const result = await validateChunk(body, sha);
    assert.equal(result.ok ? "accepted" : result.code, code, name);
  }
});

test("commit bodies are checked for shape in the contract order", () => {
  const body = commitFor({ name: "x", at: "commit", expect: {} }, base, first.contentHash);
  const code = (patch: Record<string, unknown>) => {
    const result = validateCommitShape({ ...body, ...patch });
    return result.ok ? "accepted" : result.code;
  };
  assert.equal(code({}), "accepted");
  assert.equal(validateCommitShape(null).ok, false);
  assert.equal(code({ schema: "wayborn.expedition.v0", mode: "run" }), "unsupported_schema");
  assert.equal(code({ owner: "x" }), "invalid_payload");
  assert.equal(code({ startedAt: 1.5 }), "invalid_payload");
  assert.equal(code({ sampleCount: 0 }), "invalid_payload");
  assert.equal(code({ chunkCount: 0 }), "invalid_payload");
  assert.equal(code({ contentHash: "ABC" }), "invalid_payload");
  assert.equal(code({ mode: 5 }), "invalid_payload", "a mode that is not a string is malformed, not unsupported");
  assert.equal(code({ mode: null }), "invalid_payload");
  assert.equal(code({ rulesVersion: { v: 1 } }), "invalid_payload");
  assert.equal(code({ mode: "hover", rulesVersion: "other" }), "unsupported_mode");
  assert.equal(code({ mode: "cycle", rulesVersion: "other" }), "unsupported_rules_version");
  assert.equal(code({ mode: "run" }), "unsupported_rules_version", "a mode never borrows another mode's rules version");
  assert.equal(code({ rulesVersion: "other" }), "unsupported_rules_version");
});

test("sample budget: caps and density follow D06", () => {
  assert.equal(checkSampleBudget(LIMITS.expeditionSamples, 0, 1_000_000_000), null);
  assert.equal(checkSampleBudget(LIMITS.expeditionSamples + 1, 0, 1_000_000_000), "too_many_samples");
  // 2 samples per second on average, plus 100 of slack
  assert.equal(checkSampleBudget(2 * 30 + 100, 0, 30_000), null);
  assert.equal(checkSampleBudget(2 * 30 + 101, 0, 30_000), "sample_density_exceeded");
});

test("time policy: any age is accepted, 10 minutes of skew, implausible times are terminal", () => {
  const commit = { startedAt: 1796551200000, finishedAt: 1796551300000 } as CommitRequest;
  const check = (now: number, firstAt = commit.startedAt, lastAt = commit.finishedAt) =>
    checkTimePolicy(commit, firstAt, lastAt, now);
  assert.equal(check(commit.finishedAt), null);
  assert.equal(check(commit.finishedAt + 3 * 86400000), null, "a three day old walk is accepted");
  assert.equal(check(commit.finishedAt - 600000), null, "exactly 10 minutes ahead is allowed");
  assert.equal(check(commit.finishedAt - 600001), "clock_ahead");
  assert.equal(checkTimePolicy({ ...commit, finishedAt: commit.startedAt - 1 }, commit.startedAt, commit.startedAt, 1796558400000), "invalid_time");
  assert.equal(checkTimePolicy({ ...commit, startedAt: Date.UTC(2026, 0, 1) - 1 }, commit.startedAt, commit.finishedAt, 1796558400000), "invalid_time");
  assert.equal(check(1796558400000, commit.startedAt - 1), "sample_outside_activity");
  assert.equal(check(1796558400000, commit.startedAt, commit.finishedAt + 1), "sample_outside_activity");
  assert.equal(
    checkTimePolicy({ ...commit, finishedAt: commit.startedAt - 1 }, commit.startedAt - 5, commit.startedAt, 0),
    "invalid_time", "invalid time wins over a skew or containment complaint",
  );
});

test("body size limit and error bodies follow the contract", () => {
  assert.equal(checkBodyBytes(LIMITS.chunkBytes), null);
  assert.equal(checkBodyBytes(LIMITS.chunkBytes + 1), "payload_too_large");
  for (const code of Object.keys(ERROR_CODES) as (keyof typeof ERROR_CODES)[]) {
    const body = errorBody(code);
    assert.deepEqual(Object.keys(body), ["error"]);
    assert.equal(body.error.code, code);
    assert.equal(body.error.retryable, ERROR_CODES[code].retryable);
    assert.ok(body.error.message.length > 0 && !/\d{2}\.\d{4,}/.test(body.error.message), "no coordinates in messages");
  }
});
