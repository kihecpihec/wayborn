// Turns a finished walk's stored samples into the chunk plan and request bodies of the M2
// submission contract (docs/m2-submission-contract.md). Pure: hashing is injected, so the phone
// uses expo-crypto (src/sha256.ts) and tests use Node. Nothing here changes or deletes samples.
import {
  CAPTURE_RULES_ID, EXPEDITION_SCHEMA, LIMITS, RULES_VERSION_BY_MODE, SAMPLE_PRECISION,
  type ActivityMode, type CaptureRulesId, type ChunkUpload, type CommitRequest, type ErrorCode, type Sample,
} from "../contracts/expedition.ts";
import { canonicalText, validateChunk, type Sha256Hex } from "../contracts/validate.ts";

/** A sample as walkStorage keeps it: unrounded GPS values. */
export type StoredSample = {
  sequence: number; segment: number; latitude: number; longitude: number; accuracy: number; timestamp: number;
};
export type ChunkPlan = { index: number; firstSequence: number; sampleCount: number; sha256: string };
export type ExpeditionPlan = {
  id: string; startedAt: number; finishedAt: number; sampleCount: number; contentHash: string; chunks: ChunkPlan[];
};
export type PlanResult =
  | { ok: true; plan: ExpeditionPlan; samples: Sample[] }
  | { ok: false; code: ErrorCode };

const round = (value: number, decimals: number) => Number(value.toFixed(decimals)) + 0; // + 0 turns -0 into 0

/** Rounds to the contract's precision, so the phone and the server evaluate and hash the same values. */
export function toContractSamples(stored: readonly StoredSample[]): Sample[] {
  const { coordinateDecimals, accuracyDecimals } = SAMPLE_PRECISION;
  return stored.map((s) => [
    s.sequence, s.segment, round(s.latitude, coordinateDecimals), round(s.longitude, coordinateDecimals),
    round(s.accuracy, accuracyDecimals), s.timestamp,
  ]);
}

/** Time, segment and sequence order over the whole walk, including across chunk boundaries. */
function ordered(samples: readonly Sample[]): boolean {
  return samples.every((s, i) =>
    s[0] === i && (i === 0 || (s[1] >= samples[i - 1][1] && s[5] > samples[i - 1][5])));
}

/**
 * Plans the upload of one walk. A walk the server would refuse is refused here with the server's
 * own code, and stays stored on the phone: planning never alters or drops a sample.
 */
export async function planExpedition(
  walk: { id: string; startedAt: number; finishedAt: number },
  stored: readonly StoredSample[],
  sha256Hex: Sha256Hex,
  chunkSize: number = LIMITS.clientChunkSamples,
): Promise<PlanResult> {
  if (!Number.isInteger(chunkSize) || chunkSize < 1 || chunkSize > LIMITS.chunkSamples) {
    throw new RangeError(`Chunk size must be a whole number from 1 to ${LIMITS.chunkSamples}`);
  }
  if (stored.length === 0) return { ok: false, code: "invalid_payload" };
  if (stored.length > LIMITS.expeditionSamples) return { ok: false, code: "too_many_samples" };
  const samples = toContractSamples(stored);
  if (!ordered(samples)) return { ok: false, code: "out_of_order" };

  // Each text is hashed once even though validateChunk checks the hash again.
  const memo = new Map<string, string>();
  const hash: Sha256Hex = async (text) => {
    const known = memo.get(text);
    if (known !== undefined) return known;
    const digest = await sha256Hex(text);
    memo.set(text, digest);
    return digest;
  };
  const chunks: ChunkPlan[] = [];
  for (let start = 0; start < samples.length; start += chunkSize) {
    const part = samples.slice(start, start + chunkSize);
    const chunk: ChunkPlan = {
      index: chunks.length, firstSequence: start, sampleCount: part.length, sha256: await hash(canonicalText(part)),
    };
    const verdict = await validateChunk(
      { schema: EXPEDITION_SCHEMA, index: chunk.index, firstSequence: start, samples: part, sha256: chunk.sha256 }, hash);
    if (!verdict.ok) return { ok: false, code: verdict.code };
    chunks.push(chunk);
    memo.clear();
  }
  const contentHash = await sha256Hex(canonicalText(samples));
  return {
    ok: true, samples,
    plan: { id: walk.id, startedAt: walk.startedAt, finishedAt: walk.finishedAt, sampleCount: samples.length, contentHash, chunks },
  };
}

/** The PUT body of one planned chunk. */
export function chunkBody(
  plan: ExpeditionPlan, samples: readonly Sample[], index: number, mode: ActivityMode = "walk",
): ChunkUpload {
  const chunk = plan.chunks[index];
  if (!Number.isInteger(index) || !chunk) throw new RangeError(`The plan has no chunk ${index}`);
  return {
    schema: EXPEDITION_SCHEMA, index, firstSequence: chunk.firstSequence,
    samples: samples.slice(chunk.firstSequence, chunk.firstSequence + chunk.sampleCount), sha256: chunk.sha256,
    mode,
  };
}

/** The POST body of the commit: the mode the walk was recorded in and that mode's rules version (D13). */
export function commitBody(
  plan: ExpeditionPlan, mode: ActivityMode = "walk", capture: boolean | CaptureRulesId = false,
): CommitRequest {
  return {
    ...(capture && { captureRules: capture === true ? CAPTURE_RULES_ID : capture }),
    schema: EXPEDITION_SCHEMA, mode, rulesVersion: RULES_VERSION_BY_MODE[mode], startedAt: plan.startedAt,
    finishedAt: plan.finishedAt, sampleCount: plan.sampleCount, chunkCount: plan.chunks.length, contentHash: plan.contentHash,
  };
}
