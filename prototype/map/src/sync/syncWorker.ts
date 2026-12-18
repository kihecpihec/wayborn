// The sync worker (docs/m2-submission-contract.md, section 5): uploads each finished walk of one
// account as its stored chunk plan, commits it, and pulls the confirmed progress. It is pure logic over
// a transport port, so it can be tested without a network and wired to the real endpoints later.
//
// Rules it keeps: a walk is only ever sent under the account that recorded it; retryable errors hold
// a walk with bounded backoff, terminal errors reject it with its reason, and neither deletes a sample;
// an expired session or an offline phone pauses the whole pass without touching the rest of the queue;
// a walk that had an earlier attempt is looked up before anything is sent again, which recovers a lost
// response without a second commit.
import {
  ERROR_CODES, RULES_VERSION_BY_MODE, type ChunkAck, type ChunkUpload, type CommitRequest, type ErrorCode, type ExpeditionResult,
  type OpenExpedition, type ProgressPage, type TerritoryCell, type TerritoryOwners, type TerritoryPage,
} from "../contracts/expedition.ts";
import { validateChunk, type Sha256Hex } from "../contracts/validate.ts";
import { chunkBody, commitBody, planExpedition, toContractSamples, type ExpeditionPlan } from "./expeditionPlan.ts";
import { syncStorage, type SyncEntry } from "../storage/syncStorage.ts";
import { walkStorage, type WalkDatabase } from "../storage/walkStorage";

/** An answer of the server in the contract's error table. Anything else the transport throws counts as server_error. */
export class TransportError extends Error {
  constructor(readonly code: ErrorCode, readonly retryAfterMs?: number) {
    super(code);
    this.name = "TransportError";
  }
}
export type SyncTransport = {
  putChunk(walkId: string, body: ChunkUpload): Promise<ChunkAck>;
  commit(walkId: string, body: CommitRequest): Promise<ExpeditionResult>;
  /** The stored result, or the staged chunks of an open upload; throws TransportError("not_found") otherwise. */
  result(walkId: string): Promise<ExpeditionResult | OpenExpedition>;
  progressChanges(afterCursor: number, pageSize: number): Promise<ProgressPage>;
  /** Territory inside the player's revealed map, one page after the given cell. */
  territory?(after: string): Promise<TerritoryPage>;
};
export type SyncReport = {
  confirmed: string[];
  held: { id: string; code: ErrorCode }[];
  rejected: { id: string; code: ErrorCode }[];
  paused: ErrorCode | "account_changed" | null;
  pulled: number;
  /** Server-imposed minimum delay before the next pass. */
  retryAfterMs?: number;
};

// Trial values (D06): 5 s, doubling, capped at 15 minutes.
const BACKOFF_BASE_MS = 5_000;
const BACKOFF_MAX_MS = 15 * 60_000;
export function backoffMs(attempts: number): number {
  return Math.min(BACKOFF_BASE_MS * 2 ** (Math.max(1, attempts) - 1), BACKOFF_MAX_MS);
}

class Stop extends Error {
  constructor(readonly reason: SyncReport["paused"]) {
    super(String(reason));
  }
}

export function createSyncWorker(options: {
  accountId: string;
  db: WalkDatabase;
  transport: SyncTransport;
  sha256Hex: Sha256Hex;
  /** False once the signed-in account is no longer this worker's account. */
  isCurrent?: () => boolean;
  now?: () => number;
  chunkSize?: number;
  pageSize?: number;
}) {
  const { accountId, db, transport, sha256Hex } = options;
  const isCurrent = options.isCurrent ?? (() => true);
  const now = options.now ?? Date.now;
  const pageSize = options.pageSize ?? 500;
  const storage = syncStorage(db, accountId);
  const walks = walkStorage(db, accountId);
  let inFlight: Promise<SyncReport> | null = null;

  async function pass(): Promise<SyncReport> {
    const report: SyncReport = { confirmed: [], held: [], rejected: [], paused: null, pulled: 0 };
    const guard = () => {
      if (!isCurrent()) throw new Stop("account_changed");
    };

    async function reject(id: string, code: ErrorCode) {
      await storage.reject(id, code, now());
      report.rejected.push({ id, code });
    }
    async function settle(id: string, result: ExpeditionResult) {
      if (result.id !== id) throw new TransportError("server_error");
      await storage.confirm(id, result.cursor, now());
      report.confirmed.push(id);
    }
    /** Looks the walk up after an earlier attempt. True when the server already accepted it. */
    async function resume(id: string, plan: ExpeditionPlan): Promise<boolean> {
      try {
        const found = await transport.result(id);
        if (found.status === "accepted") {
          await settle(id, found);
          return true;
        }
        const staged = new Map(found.chunks.map((chunk) => [chunk.index, chunk.sha256]));
        for (const chunk of plan.chunks) {
          if (staged.get(chunk.index) === chunk.sha256) await storage.chunkAcknowledged(id, chunk.index);
        }
      } catch (error) {
        if (error instanceof TransportError && error.code === "not_found") {
          await storage.resetChunks(id); // the staged upload expired: send everything again
          return false;
        }
        throw error;
      }
      return false;
    }

    async function upload(entry: SyncEntry, attempts: number) {
      const id = entry.id;
      const stored = await walks.samples(id);
      // The mode was fixed when the walk started and is sent unchanged on every retry (MODE-04).
      const { mode, rulesVersion } = await walks.meta(id);
      if (rulesVersion !== RULES_VERSION_BY_MODE[mode]) return reject(id, "unsupported_rules_version");
      const capture = (await walks.captureRules(id)) ?? false;
      let plan = await storage.plan(id);
      if (!plan) {
        const planned = await planExpedition(
          { id, startedAt: stored[0]?.timestamp ?? 0, finishedAt: entry.finishedAt }, stored, sha256Hex, options.chunkSize);
        if (!planned.ok) {
          await reject(id, planned.code); // the server would refuse it: keep it, say why, send nothing
          return;
        }
        plan = await storage.savePlan(planned.plan);
      }
      if (attempts > 1 && (await resume(id, plan))) return;
      const samples = toContractSamples(stored);
      const done = new Set(await storage.acknowledged(id));
      for (const chunk of plan.chunks) {
        guard();
        if (done.has(chunk.index)) continue;
        const body = chunkBody(plan, samples, chunk.index, mode);
        // The stored plan must still describe these samples; if not, sending would only be refused.
        const verdict = await validateChunk(body, sha256Hex);
        if (!verdict.ok || body.sha256 !== chunk.sha256) return reject(id, "content_hash_mismatch");
        const ack = await transport.putChunk(id, body);
        if (ack.index !== chunk.index) throw new TransportError("server_error");
        await storage.chunkAcknowledged(id, chunk.index);
      }
      guard();
      await settle(id, await transport.commit(id, commitBody(plan, mode, capture)));
    }

    async function processWalk(entry: SyncEntry) {
      if (!(await storage.begin(entry.id, now()))) return;
      const attempts = entry.attempts + 1;
      try {
        await upload(entry, attempts);
      } catch (error) {
        if (error instanceof Stop) throw error;
        const code = error instanceof TransportError ? error.code : "server_error";
        if (!ERROR_CODES[code].retryable) {
          await reject(entry.id, code);
          return; // a rejected walk never blocks the others
        }
        if (code === "chunk_missing") await storage.resetChunks(entry.id);
        const wait = Math.max(backoffMs(attempts), error instanceof TransportError ? (error.retryAfterMs ?? 0) : 0);
        // After sign-in the held walk is due at once; otherwise it waits.
        await storage.hold(entry.id, code, code === "session_expired" ? now() : now() + wait, now());
        report.held.push({ id: entry.id, code });
        if (error instanceof TransportError && error.retryAfterMs !== undefined) report.retryAfterMs = error.retryAfterMs;
        // These affect every walk the same way, so the pass stops instead of repeating them.
        if (code === "session_expired" || code === "rate_limited" || code === "server_error") throw new Stop(code);
      }
    }

    async function pull() {
      for (;;) {
        guard();
        const { cursor } = await storage.progress();
        const page = await transport.progressChanges(cursor, pageSize);
        const { applied } = await storage.applyChanges(page);
        report.pulled += page.changes.length;
        if (!page.hasMore || !applied) return;
      }
    }

    /** Replaces the cached territory with the current projection. A failure keeps the last one. */
    async function pullTerritory() {
      if (!transport.territory) return;
      try {
        const cells: TerritoryCell[] = [];
        const owners: TerritoryOwners = {};
        let after = "";
        let asOf = 0;
        let season: number | null | undefined;
        let seasonEndsAt: number | null | undefined;
        for (let page = 0; ; page++) {
          guard();
          const next = await transport.territory(after);
          if (page > 0 && season !== next.season) throw new Error("Season changed during territory refresh");
          cells.push(...next.cells);
          Object.assign(owners, next.owners ?? {});
          asOf ||= next.asOf;
          if (page === 0) ({ season, seasonEndsAt } = next);
          if (!next.next) break;
          if (next.next <= after) return;
          after = next.next;
        }
        guard();
        await storage.saveTerritory({
          asOf, cells, ...(Object.keys(owners).length ? { owners } : {}),
          ...(typeof season === "number" ? { season, seasonEndsAt: seasonEndsAt ?? null } : {}),
        });
      } catch (error) {
        if (error instanceof Stop) throw error;
        // Territory is a refreshable view: it never holds or fails an adventure.
      }
    }

    try {
      for (const entry of await storage.queue(now())) {
        guard();
        await processWalk(entry);
      }
      await pull();
      await pullTerritory();
    } catch (error) {
      if (error instanceof Stop) report.paused = error.reason;
      else if (error instanceof TransportError) {
        report.paused = error.code;
        if (error.retryAfterMs !== undefined) report.retryAfterMs = error.retryAfterMs;
      }
      else if (error instanceof TypeError) report.paused = "server_error"; // the phone is offline
      else throw error;
    }
    return report;
  }

  return {
    /** One pass over the queue and the progress pages. Simultaneous calls share the pass in progress. */
    run(): Promise<SyncReport> {
      inFlight ??= pass().finally(() => {
        inFlight = null;
      });
      return inFlight;
    },
  };
}
