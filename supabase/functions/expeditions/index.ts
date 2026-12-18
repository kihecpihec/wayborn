import {
  ERROR_CODES,
  LIMITS,
  RULES_VERSION_BY_MODE,
  type ErrorCode,
  type ExpeditionResult,
  type Sample,
} from "../../../prototype/map/src/contracts/expedition.ts";
import {
  canonicalText,
  checkSampleBudget,
  checkTimePolicy,
  errorBody,
  validateChunk,
  validateCommitShape,
  verifyContentHash,
} from "../../../prototype/map/src/contracts/validate.ts";
import {
  evaluateChunk,
  summarize,
  type EvaluatorState,
} from "../../../prototype/map/src/rules/evaluator.ts";
import {
  CAPTURE_RULES_VERSION,
  evaluateCapture,
} from "../../../prototype/map/src/rules/capture.ts";
import { cellToLatLng } from "h3-js";

const base = Deno.env.get("SUPABASE_URL")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, PUT, POST, OPTIONS",
};
class Failure extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
  }
}
function fail(code: ErrorCode): never {
  throw new Failure(code);
}
const json = (body: unknown, status = 200, headers = {}) =>
  Response.json(body, { status, headers: { ...cors, ...headers } });
const sha = async (text: string) =>
  [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
    ),
  ]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
async function mapCells(cells: string[]) {
  try {
    const centres = cells.map((cell) => cellToLatLng(cell));
    await rpc("scoreboard_map_cells", {
      p_cells: cells,
      p_lng: centres.map(([, lng]) => lng),
      p_lat: centres.map(([lat]) => lat),
    });
  } catch (error) {
    console.warn("scoreboard_map_cells failed", error instanceof Failure ? error.code : "error");
  }
}
async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const response = await fetch(`${base}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: {
      apikey: service,
      Authorization: `Bearer ${service}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok)
    fail(
      typeof data?.message === "string" &&
        Object.hasOwn(ERROR_CODES, data.message)
        ? (data.message as ErrorCode)
        : "server_error",
    );
  return data as T;
}
async function body(request: Request) {
  if (Number(request.headers.get("Content-Length")) > LIMITS.chunkBytes)
    fail("payload_too_large");
  const reader = request.body?.getReader();
  if (!reader) fail("invalid_payload");
  let bytes = 0;
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > LIMITS.chunkBytes) {
      await reader.cancel();
      fail("payload_too_large");
    }
    chunks.push(value);
  }
  const joined = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.length;
  }
  try {
    return JSON.parse(new TextDecoder().decode(joined));
  } catch {
    fail("invalid_payload");
  }
}
type Staged =
  | null
  | { status: "accepted"; result: ExpeditionResult }
  | {
      status: "open";
      nextIndex: number;
      nextSequence: number;
      lastState: EvaluatorState;
      chunks: { index: number; sha256: string; sampleCount: number }[];
    };
type Chunk = {
  index: number;
  sha256: string;
  samples: Sample[];
  state: EvaluatorState;
  cells: string[];
};

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: cors });
  try {
    // Always validate the token remotely. Never decode a user ID without signature/revocation checks.
    const authorization = request.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) fail("session_expired");
    const auth = await fetch(`${base}/auth/v1/user`, {
      headers: { apikey: service, Authorization: authorization },
    });
    if (!auth.ok) fail(auth.status >= 500 ? "server_error" : "session_expired");
    const user = await auth.json();
    if (typeof user.id !== "string") fail("session_expired");
    const path = new URL(request.url).pathname;
    const match = path.match(
      /\/expeditions\/([0-9a-f-]{36})(?:\/(chunks)\/(\d+)|\/(commit))?\/?$/i,
    );
    if (
      !match ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        match[1],
      )
    )
      fail("invalid_payload");
    const id = match[1];
    const who = { p_user: user.id, p_expedition: id };
    if (request.method === "GET" && !match[2] && !match[4]) {
      const staged = await rpc<Staged>("staged_expedition", who);
      if (!staged) fail("not_found");
      return json(
        staged.status === "accepted"
          ? staged.result
          : { id, status: "open", chunks: staged.chunks },
      );
    }
    if (request.method === "PUT" && match[2]) {
      if (!(await rpc<boolean>("take_submission_slot", { p_user: user.id })))
        fail("rate_limited");
      const verdict = await validateChunk(await body(request), sha);
      if (!verdict.ok) fail(verdict.code);
      const chunk = verdict.value;
      if (chunk.index !== Number(match[3])) fail("invalid_payload");
      const staged = await rpc<Staged>("staged_expedition", who);
      // D13/D20: the mode is fixed by the first chunk. A different mode under the same id never
      // changes the stored expedition or its rewards, and never discards what was staged.
      const mode = chunk.mode ?? "walk";
      const rulesVersion = RULES_VERSION_BY_MODE[mode];
      if (
        (staged?.status === "accepted" && staged.result.mode !== mode) ||
        (staged?.status === "open" && staged.lastState.rulesVersion !== rulesVersion)
      )
        fail("id_conflict");
      // Let the locked staging function decide duplicate/conflict cases. It never uses the
      // supplied evaluator output for a duplicate and never appends to a committed expedition.
      if (
        staged?.status === "accepted" ||
        (staged?.status === "open" && chunk.index < staged.nextIndex)
      ) {
        return json(
          await rpc("stage_chunk", {
            ...who,
            p_index: chunk.index,
            p_sha256: chunk.sha256,
            p_first_sequence: chunk.firstSequence,
            p_samples: chunk.samples,
            p_state: null,
            p_cells: [],
          }),
        );
      }
      if (chunk.index !== (staged?.status === "open" ? staged.nextIndex : 0))
        fail("chunk_missing");
      if (
        chunk.firstSequence !==
        (staged?.status === "open" ? staged.nextSequence : 0)
      )
        fail("out_of_order");
      const previous = staged?.status === "open" ? staged.lastState : null;
      const evaluated = evaluateChunk(rulesVersion, previous, chunk.samples);
      if ("reason" in evaluated) {
        await rpc("reject_submission", { p_user: user.id, p_id: id });
        fail(evaluated.reason);
      }
      return json(
        await rpc("stage_chunk", {
          ...who,
          p_index: chunk.index,
          p_sha256: chunk.sha256,
          p_first_sequence: chunk.firstSequence,
          p_samples: chunk.samples,
          p_state: evaluated.state,
          p_cells: evaluated.cells,
        }),
      );
    }
    if (request.method === "POST" && match[4]) {
      const verdict = validateCommitShape(await body(request));
      if (!verdict.ok) fail(verdict.code);
      const commit = verdict.value;
      const staged = await rpc<Staged>("staged_expedition", who);
      if (staged?.status === "accepted") {
        // DB finalization owns conflict detection, including concurrent result lookup races.
        return json(
          await rpc("finalize_expedition", {
            p_user: user.id,
            p_id: id,
            p_content_hash: commit.contentHash,
            p_mode: commit.mode,
            p_rules_version: commit.rulesVersion,
            p_started_at: commit.startedAt,
            p_finished_at: commit.finishedAt,
            p_distance_m: 0,
            p_accepted_samples: 0,
            p_rejected_samples: {},
            p_cells: [],
          }),
        );
      }
      if (
        staged?.status !== "open" ||
        staged.chunks.length !== commit.chunkCount ||
        staged.chunks.some((chunk, index) => chunk.index !== index)
      )
        fail("chunk_missing");
      // The commit must name the mode the chunks were evaluated under (MODE-04).
      if (staged.lastState.rulesVersion !== commit.rulesVersion) fail("id_conflict");
      if (
        staged.chunks.reduce((count, chunk) => count + chunk.sampleCount, 0) !==
        commit.sampleCount
      )
        fail("content_hash_mismatch");
      const chunks = await rpc<Chunk[]>("submission_chunks", {
        p_user: user.id,
        p_id: id,
      });
      if (
        chunks.length !== commit.chunkCount ||
        chunks.some((chunk, index) => chunk.index !== index)
      )
        fail("chunk_missing");
      const samples = chunks.flatMap((chunk) => chunk.samples);
      const hashError = await verifyContentHash(commit, samples, sha);
      if (hashError) fail(hashError);
      const budgetError = checkSampleBudget(
        samples.length,
        commit.startedAt,
        commit.finishedAt,
      );
      if (budgetError) fail(budgetError);
      const timeError = checkTimePolicy(
        commit,
        samples[0][5],
        samples[samples.length - 1][5],
        Date.now(),
      );
      if (timeError) fail(timeError);
      const summary = summarize(chunks[chunks.length - 1].state);
      // D22: capture is evaluated here from the staged samples, never from anything the phone claims.
      const capture = commit.captureRules
        ? {
            rules: CAPTURE_RULES_VERSION,
            claimedAt: samples[samples.length - 1][5],
            ...evaluateCapture(commit.mode, samples),
          }
        : null;
      // Frontier: attribute captured cells to municipalities before scoring sees them. Centres come from the cell ids
      // here, never from the phone. A backend without boundaries, or a mapping error, never blocks the adventure.
      if (capture?.cells.length) await mapCells(capture.cells);
      return json(
        await rpc("commit_submission", {
          p_user: user.id,
          p_id: id,
          p_hashes: chunks.map((chunk) => chunk.sha256),
          p_commit: commit,
          p_distance_m: summary.distanceM,
          p_accepted_samples: summary.acceptedSamples,
          p_rejected_samples: summary.rejected,
          p_cells: [...new Set(chunks.flatMap((chunk) => chunk.cells))].sort(),
          p_received_at: Date.now(),
          // Omitted without capture, so this function also works before the M4 migration.
          ...(capture && { p_capture: capture }),
        }),
      );
    }
    fail("invalid_payload");
  } catch (error) {
    const code = error instanceof Failure ? error.code : "server_error";
    return json(
      errorBody(code),
      ERROR_CODES[code].http,
      code === "rate_limited" ? { "Retry-After": "60" } : {},
    );
  }
});
