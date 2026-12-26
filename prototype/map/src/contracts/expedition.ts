// M2 expedition submission contract. Types and constants only: no behavior, no imports from
// react-native or expo, so the app, tests and the server can all import this file.
// The normative text is docs/m2-submission-contract.md; keep the two in step.

export const EXPEDITION_SCHEMA = "wayborn.expedition.v1";
/** The three movement modes of full v1 (D13). A mode is chosen per expedition and never changes. */
export const ACTIVITY_MODES = ["walk", "run", "cycle"] as const;
export type ActivityMode = (typeof ACTIVITY_MODES)[number];
/** One independently versioned rule set per mode (D05, D20). Walking's version is unchanged since M2. */
export const RULES_VERSION_BY_MODE = {
  walk: "h3-walk-segments-v1", // provisional, D02/D05
  run: "h3-run-segments-v1", // trial, D20
  cycle: "h3-cycle-segments-v1", // trial, D20
} as const satisfies Record<ActivityMode, string>;
export const RULES_VERSION = RULES_VERSION_BY_MODE.walk;
export const isActivityMode = (value: unknown): value is ActivityMode =>
  typeof value === "string" && (ACTIVITY_MODES as readonly string[]).includes(value);
/**
 * Territory capture rules (D22). Named by the commit of an adventure that was started with capture.
 * v2 (D22 amendment 2) lets a poor first reading after a GPS break wait for a settled fix; v3 (amendment 3)
 * joins a break after which the player went on up to 60 m walking or 100 m running and cycling; v4 (amendment 4)
 * keeps what a loop captured, whatever is walked next. The server evaluates every capture with the current rules; earlier ids are still accepted so that walks recorded
 * (and queued offline) before a change keep the id they were started with and commit unchanged.
 */
export const CAPTURE_RULES_ID = "capture-rules-v4";
export const CAPTURE_RULES_IDS = ["capture-rules-v1", "capture-rules-v2", "capture-rules-v3", CAPTURE_RULES_ID] as const;
export type CaptureRulesId = (typeof CAPTURE_RULES_IDS)[number];
export const isCaptureRulesId = (value: unknown): value is CaptureRulesId =>
  typeof value === "string" && (CAPTURE_RULES_IDS as readonly string[]).includes(value);
export const XP_RULES_VERSION = "xp-rules-v1"; // trial, D07

/** All limits are trial values (D06, D16) until CPU and finalization are measured. */
export const LIMITS = {
  clientChunkSamples: 1000,
  chunkSamples: 2000,
  chunkBytes: 256 * 1024,
  expeditionSamples: 100000,
  maxSamplesPerSecond: 2,
  densitySlackSamples: 100,
  openUploadsPerUser: 5,
  chunkRequestsPerMinute: 60,
  stagedChunkExpiryDays: 7,
  clockSkewMs: 10 * 60 * 1000,
  earliestStartMs: Date.UTC(2026, 0, 1),
  changesDefaultPageSize: 500,
  changesMaxPageSize: 1000,
} as const;

/** Decimal places written into the canonical form and used for evaluation on both sides. */
export const SAMPLE_PRECISION = { coordinateDecimals: 7, accuracyDecimals: 1 } as const;

/**
 * sequence: contiguous from 0 over the whole expedition. segment: integer, never decreasing.
 * accuracyM and coordinates are already rounded to SAMPLE_PRECISION. recordedAt: UTC epoch ms,
 * strictly increasing over the whole expedition.
 */
export type Sample = readonly [
  sequence: number,
  segment: number,
  latitude: number,
  longitude: number,
  accuracyM: number,
  recordedAt: number,
];

/** HTTP status and whether the client should keep the walk queued and retry. */
export const ERROR_CODES = {
  invalid_payload: { http: 400, retryable: false },
  unsupported_schema: { http: 400, retryable: false },
  unsupported_mode: { http: 422, retryable: false },
  unsupported_rules_version: { http: 422, retryable: false },
  payload_too_large: { http: 413, retryable: false },
  too_many_samples: { http: 422, retryable: false },
  sample_density_exceeded: { http: 422, retryable: false },
  invalid_time: { http: 422, retryable: false },
  sample_outside_activity: { http: 422, retryable: false },
  out_of_order: { http: 422, retryable: false },
  unsupported_region: { http: 422, retryable: false },
  coverage_limit: { http: 422, retryable: false },
  content_hash_mismatch: { http: 422, retryable: false },
  id_conflict: { http: 409, retryable: false },
  not_found: { http: 404, retryable: false },
  chunk_missing: { http: 409, retryable: true },
  clock_ahead: { http: 422, retryable: true },
  session_expired: { http: 401, retryable: true },
  rate_limited: { http: 429, retryable: true },
  server_error: { http: 500, retryable: true },
} as const;
export type ErrorCode = keyof typeof ERROR_CODES;

/** Every error response has this body. The message never contains coordinates or user text. */
export type ErrorBody = { error: { code: ErrorCode; retryable: boolean; message: string } };

/** PUT /expeditions/{id}/chunks/{index} */
export type ChunkUpload = {
  schema: typeof EXPEDITION_SCHEMA;
  index: number;
  firstSequence: number;
  samples: Sample[];
  sha256: string;
  /**
   * The mode whose rules evaluate this chunk (D13/D20). Chunks are evaluated as they arrive, before the
   * commit, so the mode travels with them. Absent means walk, which keeps M2 clients working. The server
   * rejects a later chunk or the commit that names another mode under the same expedition id.
   */
  mode?: ActivityMode;
};
export type ChunkAck = { index: number; sampleCount: number; nextIndex: number };

/** POST /expeditions/{id}/commit. No user, XP, owner or cell fields exist; extra fields are rejected. */
export type CommitRequest = {
  schema: typeof EXPEDITION_SCHEMA;
  mode: ActivityMode;
  rulesVersion: (typeof RULES_VERSION_BY_MODE)[ActivityMode];
  startedAt: number;
  finishedAt: number;
  sampleCount: number;
  chunkCount: number;
  contentHash: string;
  /** D22: present when this adventure may capture territory. Absent keeps discovery only. */
  captureRules?: CaptureRulesId;
};

/** What an adventure captured, as the server applied it. Present only when capture was requested. */
export type CaptureResult = {
  seasonEnded?: boolean;
  guildProtected?: number;
  rules: CaptureRulesId;
  status: "captured" | "none" | "no_display_name";
  loops: number;
  /** Cells inside this adventure's loops; all are revealed to the player for good. */
  cells: number;
  /** Cells newly transferred to the player. Ground already owned is not counted. */
  takenCells: number;
  fromRivals: { name: string; cells: number }[];
  rejected: Record<string, number>;
  xp: number;
};

export type Totals = { xp: number; level: number; discoveredCells: number };

/** The stored, immutable result. Counts only: cells arrive through progress changes. */
export type ExpeditionResult = {
  id: string;
  status: "accepted";
  schema: typeof EXPEDITION_SCHEMA;
  mode: ActivityMode;
  rulesVersion: string;
  xpRulesVersion: string;
  distanceM: number;
  acceptedSamples: number;
  rejectedSamples: Record<string, number>;
  newCellCount: number;
  revisitedCellCount: number;
  xpAwarded: number;
  totals: Totals;
  startedAt: number;
  finishedAt: number;
  receivedAt: number;
  finalizedAt: number;
  cursor: number;
  capture?: CaptureResult;
};

/** territory_view: [cell, owner display name, is mine, captured at (own cells only)]. */
export type TerritoryCell = [cell: string, owner: string, mine: boolean, since: number | null];
/** Owners' current appearance by display name (D24), for the owners of the cells on this page only. */
export type TerritoryOwners = Record<string, Record<string, unknown>>;
/** `season` and `seasonEndsAt` (M8, D27) name the ownership season of the projection; an older server omits them. */
export type TerritoryPage = {
  cells: TerritoryCell[]; owners?: TerritoryOwners; next: string | null; asOf: number;
  season?: number | null; seasonEndsAt?: number | null;
};

/** GET /expeditions/{id} before commit, so a client can resume after a lost response. */
export type OpenExpedition = {
  id: string;
  status: "open";
  chunks: { index: number; sha256: string; sampleCount: number }[];
};

/** progress_changes(after_cursor, page_size): owner-only, ordered by cursor. */
export type ProgressChange =
  | { cursor: number; type: "discovery"; cell: string; expeditionId: string }
  | { cursor: number; type: "xp"; reason: "first_discovery" | "capture_area"; key: string; amount: number; xpRulesVersion: string; expeditionId: string }
  | { cursor: number; type: "capture"; expeditionId: string; cells: string[]; takenCells: number }
  | { cursor: number; type: "expedition"; result: ExpeditionResult };
export type ProgressPage = {
  changes: ProgressChange[];
  nextCursor: number;
  hasMore: boolean;
  totals: Totals;
};

/**
 * Local state of a finished walk. Samples are never deleted by any state; only the player
 * can discard a rejected walk.
 *   pending -> uploading -> confirmed
 *                         \-> held (retryable error, queued again)
 *                         \-> rejected (terminal error, stays stored with its reason)
 */
export type LocalSyncState =
  | { state: "pending" }
  | { state: "uploading"; chunksAcknowledged: number }
  | { state: "confirmed"; cursor: number }
  | { state: "held"; code: ErrorCode; nextAttemptAt: number }
  | { state: "rejected"; code: ErrorCode };
