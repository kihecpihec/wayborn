// Pure request validation for the M2 submission endpoints (docs/m2-submission-contract.md).
// No react-native, expo or Node imports, explicit .ts extensions: the Deno edge runtime imports
// this file directly. Hashing is injected because the phone and the server hash differently.
import {
  ERROR_CODES, EXPEDITION_SCHEMA, LIMITS, RULES_VERSION_BY_MODE, SAMPLE_PRECISION, isActivityMode, isCaptureRulesId,
  type ChunkUpload, type CommitRequest, type ErrorBody, type ErrorCode, type Sample,
} from "./expedition.ts";

export type Verdict<T> = { ok: true; value: T } | { ok: false; code: ErrorCode };
export type Sha256Hex = (text: string) => Promise<string>;

const fail = (code: ErrorCode): { ok: false; code: ErrorCode } => ({ ok: false, code });
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isInteger = (value: unknown): value is number => Number.isSafeInteger(value);
const isCount = (value: unknown): value is number => isInteger(value) && value >= 0;
const isFinite_ = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const HEX64 = /^[0-9a-f]{64}$/;
const hasExactly = (value: Record<string, unknown>, keys: string[]) =>
  Object.keys(value).length === keys.length && keys.every((key) => key in value);
const isRounded = (value: number, decimals: number) => Number(value.toFixed(decimals)) === value;

function fixed(value: number, decimals: number): string {
  const text = value.toFixed(decimals);
  return text.startsWith("-") && Number(text) === 0 ? text.slice(1) : text;
}

/** One canonical line: contract section 2. */
export function canonicalLine(sample: Sample): string {
  const [sequence, segment, latitude, longitude, accuracyM, recordedAt] = sample;
  const { coordinateDecimals, accuracyDecimals } = SAMPLE_PRECISION;
  return `${sequence},${segment},${fixed(latitude, coordinateDecimals)},${fixed(longitude, coordinateDecimals)},${fixed(accuracyM, accuracyDecimals)},${recordedAt}\n`;
}
export const canonicalText = (samples: readonly Sample[]): string => samples.map(canonicalLine).join("");

function validSample(value: unknown): value is Sample {
  if (!Array.isArray(value) || value.length !== 6) return false;
  const [sequence, segment, latitude, longitude, accuracyM, recordedAt] = value;
  return (
    isCount(sequence) && isCount(segment) && isCount(recordedAt) &&
    isFinite_(latitude) && Math.abs(latitude) <= 90 && isRounded(latitude, SAMPLE_PRECISION.coordinateDecimals) &&
    isFinite_(longitude) && Math.abs(longitude) <= 180 && isRounded(longitude, SAMPLE_PRECISION.coordinateDecimals) &&
    isFinite_(accuracyM) && accuracyM >= 0 && isRounded(accuracyM, SAMPLE_PRECISION.accuracyDecimals)
  );
}

/** Chunk body checks in contract order: shape, size, values, ordering, then the hash. */
export async function validateChunk(body: unknown, sha256Hex: Sha256Hex): Promise<Verdict<ChunkUpload>> {
  if (!isObject(body)) return fail("invalid_payload");
  if (body.schema !== EXPEDITION_SCHEMA) return fail(typeof body.schema === "string" ? "unsupported_schema" : "invalid_payload");
  // `mode` is optional so a chunk from an M2 client (walking only) stays valid; every other key is required.
  const base = ["schema", "index", "firstSequence", "samples", "sha256"];
  if (!hasExactly(body, "mode" in body ? [...base, "mode"] : base)) return fail("invalid_payload");
  const { index, firstSequence, samples, sha256 } = body;
  if ("mode" in body && !isActivityMode(body.mode)) {
    return fail(typeof body.mode === "string" ? "unsupported_mode" : "invalid_payload");
  }
  if (!isCount(index) || !isCount(firstSequence) || !Array.isArray(samples)) return fail("invalid_payload");
  if (typeof sha256 !== "string" || !HEX64.test(sha256)) return fail("invalid_payload");
  if (samples.length === 0) return fail("invalid_payload");
  if (samples.length > LIMITS.chunkSamples) return fail("too_many_samples");
  if (!samples.every(validSample)) return fail("invalid_payload");
  const typed = samples as Sample[];
  if (typed[0][0] !== firstSequence) return fail("invalid_payload");
  for (let i = 0; i < typed.length; i++) {
    if (typed[i][0] !== firstSequence + i) return fail("out_of_order");
    if (i > 0 && (typed[i][1] < typed[i - 1][1] || typed[i][5] <= typed[i - 1][5])) return fail("out_of_order");
  }
  if ((await sha256Hex(canonicalText(typed))) !== sha256) return fail("content_hash_mismatch");
  const value: ChunkUpload = { schema: EXPEDITION_SCHEMA, index, firstSequence, samples: typed, sha256 };
  if ("mode" in body) value.mode = body.mode as ChunkUpload["mode"];
  return { ok: true, value };
}

/** Commit step 1: schema, forbidden fields, mode and rules version. */
export function validateCommitShape(body: unknown): Verdict<CommitRequest> {
  if (!isObject(body)) return fail("invalid_payload");
  if (body.schema !== EXPEDITION_SCHEMA) return fail(typeof body.schema === "string" ? "unsupported_schema" : "invalid_payload");
  const keys = ["schema", "mode", "rulesVersion", "startedAt", "finishedAt", "sampleCount", "chunkCount", "contentHash"];
  // `captureRules` is optional so a commit from a client without capture stays valid.
  if (!hasExactly(body, "captureRules" in body ? [...keys, "captureRules"] : keys)) return fail("invalid_payload");
  if ("captureRules" in body && !isCaptureRulesId(body.captureRules)) {
    return fail(typeof body.captureRules === "string" ? "unsupported_rules_version" : "invalid_payload");
  }
  const { mode, rulesVersion, startedAt, finishedAt, sampleCount, chunkCount, contentHash } = body;
  if (!isCount(startedAt) || !isCount(finishedAt)) return fail("invalid_payload");
  if (!isCount(sampleCount) || sampleCount < 1 || !isCount(chunkCount) || chunkCount < 1) return fail("invalid_payload");
  if (typeof contentHash !== "string" || !HEX64.test(contentHash)) return fail("invalid_payload");
  if (typeof mode !== "string" || typeof rulesVersion !== "string") return fail("invalid_payload");
  if (!isActivityMode(mode)) return fail("unsupported_mode");
  // The rules version must be the one this mode was recorded under: a mismatch is never reinterpreted.
  if (rulesVersion !== RULES_VERSION_BY_MODE[mode]) return fail("unsupported_rules_version");
  const value: CommitRequest = { schema: EXPEDITION_SCHEMA, mode, rulesVersion, startedAt, finishedAt, sampleCount, chunkCount, contentHash };
  if (isCaptureRulesId(body.captureRules)) value.captureRules = body.captureRules;
  return { ok: true, value };
}

/** Commit step 4: the staged samples must hash to the content hash the phone declared. */
export async function verifyContentHash(
  commit: Pick<CommitRequest, "sampleCount" | "contentHash">, samples: readonly Sample[], sha256Hex: Sha256Hex,
): Promise<ErrorCode | null> {
  if (commit.sampleCount !== samples.length) return "content_hash_mismatch";
  return (await sha256Hex(canonicalText(samples))) === commit.contentHash ? null : "content_hash_mismatch";
}

/** Commit step 5: the cap limits submission, density limits server work (D06). */
export function checkSampleBudget(sampleCount: number, startedAt: number, finishedAt: number): ErrorCode | null {
  if (sampleCount > LIMITS.expeditionSamples) return "too_many_samples";
  const seconds = Math.ceil(Math.max(0, finishedAt - startedAt) / 1000);
  return sampleCount > LIMITS.maxSamplesPerSecond * seconds + LIMITS.densitySlackSamples ? "sample_density_exceeded" : null;
}

/** Commit step 6, the D16 time policy. Any age is accepted; only a future finish is held. */
export function checkTimePolicy(
  commit: Pick<CommitRequest, "startedAt" | "finishedAt">, firstSampleAt: number, lastSampleAt: number, serverNowMs: number,
): ErrorCode | null {
  if (commit.finishedAt < commit.startedAt || commit.startedAt < LIMITS.earliestStartMs) return "invalid_time";
  if (firstSampleAt < commit.startedAt || lastSampleAt > commit.finishedAt) return "sample_outside_activity";
  if (commit.finishedAt > serverNowMs + LIMITS.clockSkewMs) return "clock_ahead";
  return null;
}

export const checkBodyBytes = (bytes: number): ErrorCode | null => (bytes > LIMITS.chunkBytes ? "payload_too_large" : null);

// Generic wording on purpose: never coordinates, emails, tokens or echoed input.
const MESSAGES: Record<ErrorCode, string> = {
  invalid_payload: "The request is malformed or contains fields that are not allowed.",
  unsupported_schema: "This schema version is not supported.",
  unsupported_mode: "This activity mode is not supported.",
  unsupported_rules_version: "This rules version is not supported.",
  payload_too_large: "The request body is too large.",
  too_many_samples: "There are too many samples in this upload.",
  sample_density_exceeded: "The samples are denser than the allowed rate.",
  invalid_time: "The activity times are not plausible.",
  sample_outside_activity: "A sample lies outside the activity's start and finish times.",
  out_of_order: "The samples are not in strictly increasing order.",
  unsupported_region: "This region is not supported by the current rules.",
  coverage_limit: "The route exceeded a geometry limit of the current rules.",
  content_hash_mismatch: "The content does not match its hash.",
  id_conflict: "This expedition id was already used with different content.",
  not_found: "This expedition was not found.",
  chunk_missing: "A chunk is missing. Send the missing chunk first.",
  clock_ahead: "The activity finish time is ahead of the server clock. Check the phone's date and time.",
  session_expired: "The session expired. Sign in again.",
  rate_limited: "Too many requests. Try again shortly.",
  server_error: "The server could not complete the request. It will be retried.",
};
export function errorBody(code: ErrorCode): ErrorBody {
  return { error: { code, retryable: ERROR_CODES[code].retryable, message: MESSAGES[code] } };
}
