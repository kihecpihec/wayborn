// Account-scoped sync state on the phone (docs/m2-submission-contract.md, section 5): the persisted
// chunk plan, each finished walk's sync state, and the confirmed cache built from progress pages.
// No state and no error here deletes a recorded sample (D16): only discardRejected, which the
// player must ask for, removes a walk, and only a rejected one.
import { ERROR_CODES, type ErrorCode, type ExpeditionResult, type LocalSyncState, type ProgressPage, type TerritoryCell, type TerritoryOwners } from "../contracts/expedition.ts";
import type { ExpeditionPlan } from "../sync/expeditionPlan.ts";
import { inWriteOrder, type WalkDatabase } from "./walkStorage";

/** `season` is the ownership season the projection belongs to (M8); absent for a projection from an older server. */
export type Territory = { asOf: number; cells: TerritoryCell[]; owners?: TerritoryOwners; season?: number; seasonEndsAt?: number | null };
export type SyncEntry = { id: string; finishedAt: number; attempts: number; state: LocalSyncState };
export type SyncProgress = { cursor: number; xp: number; level: number; discoveredCells: number };

type EntryRow = {
  id: string; finishedAt: number; state: string; code: string | null; attempts: number;
  nextAttemptAt: number; cursor: number | null; acknowledged: number;
};
const ENTRIES = `
  SELECT o.walk_id AS id, o.finished_at AS finishedAt, COALESCE(s.state, 'pending') AS state, s.code AS code,
    COALESCE(s.attempts, 0) AS attempts, COALESCE(s.next_attempt_at, 0) AS nextAttemptAt, s.cursor AS cursor,
    (SELECT COUNT(*) FROM walk_chunk c
       WHERE c.account_id = o.account_id AND c.walk_id = o.walk_id AND c.acknowledged = 1) AS acknowledged
  FROM walk_outbox o
  LEFT JOIN walk_sync s ON s.account_id = o.account_id AND s.walk_id = o.walk_id
  WHERE o.account_id = ?`;

function toEntry(row: EntryRow): SyncEntry {
  let state: LocalSyncState;
  switch (row.state) {
    case "uploading": state = { state: "uploading", chunksAcknowledged: row.acknowledged }; break;
    case "confirmed": state = { state: "confirmed", cursor: row.cursor ?? 0 }; break;
    case "held": state = { state: "held", code: row.code as ErrorCode, nextAttemptAt: row.nextAttemptAt }; break;
    case "rejected": state = { state: "rejected", code: row.code as ErrorCode }; break;
    default: state = { state: "pending" };
  }
  return { id: row.id, finishedAt: row.finishedAt, attempts: row.attempts, state };
}

const WORKING = ["pending", "uploading", "held"];

export function syncStorage(db: WalkDatabase, accountId: string) {
  if (!accountId.trim()) throw new Error("An account is required for sync storage");

  async function transaction<T>(work: () => Promise<T>): Promise<T> {
    await db.exec("BEGIN IMMEDIATE");
    try {
      const result = await work();
      await db.exec("COMMIT");
      return result;
    } catch (error) {
      await db.exec("ROLLBACK");
      throw error;
    }
  }
  async function entry(walkId: string): Promise<SyncEntry | null> {
    const rows = await db.all<EntryRow>(`${ENTRIES} AND o.walk_id = ?`, accountId, walkId);
    return rows[0] ? toEntry(rows[0]) : null;
  }
  async function storedPlan(walkId: string): Promise<ExpeditionPlan | null> {
    const [header] = await db.all<{ contentHash: string; sampleCount: number; startedAt: number; finishedAt: number }>(
      `SELECT content_hash AS contentHash, sample_count AS sampleCount, started_at AS startedAt, finished_at AS finishedAt
       FROM walk_plan WHERE account_id = ? AND walk_id = ?`, accountId, walkId);
    if (!header) return null;
    const chunks = await db.all<{ index: number; firstSequence: number; sampleCount: number; sha256: string }>(
      `SELECT chunk_index AS "index", first_sequence AS firstSequence, sample_count AS sampleCount, sha256
       FROM walk_chunk WHERE account_id = ? AND walk_id = ? ORDER BY chunk_index`, accountId, walkId);
    return { id: walkId, ...header, chunks };
  }
  /** Moves a working walk to a new state. Anything else is a programming error, not a quiet no-op. */
  async function move(walkId: string, to: "uploading" | "held" | "rejected" | "confirmed", fields: {
    code?: string; nextAttemptAt?: number; cursor?: number; now: number; countAttempt?: boolean;
  }): Promise<void> {
    const current = await entry(walkId);
    if (!current || !WORKING.includes(current.state.state)) {
      throw new Error(`Illegal sync transition to ${to} for walk ${walkId}`);
    }
    await db.run(
      `INSERT INTO walk_sync (account_id, walk_id, state, code, attempts, next_attempt_at, cursor, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (account_id, walk_id) DO UPDATE SET state = excluded.state, code = excluded.code,
         attempts = excluded.attempts, next_attempt_at = excluded.next_attempt_at, cursor = excluded.cursor,
         updated_at = excluded.updated_at`,
      accountId, walkId, to, fields.code ?? null as never, current.attempts + (fields.countAttempt ? 1 : 0),
      fields.nextAttemptAt ?? 0, fields.cursor ?? null as never, fields.now);
  }

  const store = {
    /** Stores the plan once. A later, different plan for the same walk cannot replace it. */
    savePlan(plan: ExpeditionPlan): Promise<ExpeditionPlan> {
      return inWriteOrder(db, () => transaction(async () => {
        const finished = await db.all(
          "SELECT 1 FROM walk_outbox WHERE account_id = ? AND walk_id = ?", accountId, plan.id);
        if (!finished.length) throw new Error(`Walk ${plan.id} is not finished`);
        const existing = await storedPlan(plan.id);
        if (existing) return existing;
        await db.run(
          `INSERT INTO walk_plan (account_id, walk_id, content_hash, sample_count, started_at, finished_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          accountId, plan.id, plan.contentHash, plan.sampleCount, plan.startedAt, plan.finishedAt);
        for (const chunk of plan.chunks) {
          await db.run(
            `INSERT INTO walk_chunk (account_id, walk_id, chunk_index, first_sequence, sample_count, sha256)
             VALUES (?, ?, ?, ?, ?, ?)`,
            accountId, plan.id, chunk.index, chunk.firstSequence, chunk.sampleCount, chunk.sha256);
        }
        return (await storedPlan(plan.id)) as ExpeditionPlan;
      }));
    },
    plan: storedPlan,
    async state(walkId: string): Promise<LocalSyncState | null> {
      return (await entry(walkId))?.state ?? null;
    },
    /** Walks that still need work, oldest finish first: pending, uploading, and held ones that are due. */
    async queue(now: number): Promise<SyncEntry[]> {
      return (await store.entries()).filter(({ state }) =>
        state.state === "pending" || state.state === "uploading" || (state.state === "held" && state.nextAttemptAt <= now));
    },
    /** Every finished walk of this account with its state, oldest finish first. */
    async entries(): Promise<SyncEntry[]> {
      return (await db.all<EntryRow>(`${ENTRIES} ORDER BY o.finished_at, o.walk_id`, accountId)).map(toEntry);
    },
    /** A corrected clock may move backwards. Release only this account's chosen clock hold. */
    retryClock(walkId: string, now: number) {
      return inWriteOrder(db, () => db.run(
        "UPDATE walk_sync SET next_attempt_at = ? WHERE account_id = ? AND walk_id = ? AND state = 'held' AND code = 'clock_ahead'",
        now, accountId, walkId));
    },
    /** Starts or resumes an upload attempt. False when the walk is not due or not eligible. */
    begin(walkId: string, now: number): Promise<boolean> {
      return inWriteOrder(db, () => transaction(async () => {
        const current = await entry(walkId);
        if (!current) return false;
        const { state } = current;
        const due = state.state === "pending" || state.state === "uploading" || (state.state === "held" && state.nextAttemptAt <= now);
        if (!due) return false;
        await move(walkId, "uploading", { now, countAttempt: true });
        return true;
      }));
    },
    /** The server acknowledged a chunk. Safe to repeat. */
    chunkAcknowledged(walkId: string, index: number): Promise<void> {
      return inWriteOrder(db, () => transaction(async () => {
        const plan = await storedPlan(walkId);
        if (!plan || !plan.chunks[index]) throw new Error(`Walk ${walkId} has no planned chunk ${index}`);
        await db.run(
          "UPDATE walk_chunk SET acknowledged = 1 WHERE account_id = ? AND walk_id = ? AND chunk_index = ?",
          accountId, walkId, index);
        const current = await entry(walkId);
        if (current?.state.state === "pending" || current?.state.state === "held") {
          await move(walkId, "uploading", { now: Date.now() });
        }
      }));
    },
    /** Indices of the chunks the server has acknowledged for this walk. */
    async acknowledged(walkId: string): Promise<number[]> {
      return (await db.all<{ index: number }>(
        `SELECT chunk_index AS "index" FROM walk_chunk WHERE account_id = ? AND walk_id = ? AND acknowledged = 1
         ORDER BY chunk_index`, accountId, walkId)).map((row) => row.index);
    },
    /** The server no longer has the staged chunks: forget the acknowledgements so all are sent again. */
    resetChunks(walkId: string): Promise<void> {
      return inWriteOrder(db, async () => {
        await db.run("UPDATE walk_chunk SET acknowledged = 0 WHERE account_id = ? AND walk_id = ?", accountId, walkId);
      });
    },
    /** Keeps the walk queued for a later attempt after a retryable error. */
    async hold(walkId: string, code: ErrorCode, nextAttemptAt: number, now: number): Promise<void> {
      if (!ERROR_CODES[code].retryable) throw new Error(`${code} is not a retryable code`);
      return await inWriteOrder(db, () => transaction(() => move(walkId, "held", { code, nextAttemptAt, now })));
    },
    /** A terminal error: the walk stays stored with its reason and is not retried. */
    async reject(walkId: string, code: ErrorCode, now: number): Promise<void> {
      if (ERROR_CODES[code].retryable) throw new Error(`${code} is not a terminal code`);
      return await inWriteOrder(db, () => transaction(() => move(walkId, "rejected", { code, now })));
    },
    confirm(walkId: string, cursor: number, now: number): Promise<void> {
      return inWriteOrder(db, () => transaction(() => move(walkId, "confirmed", { cursor, now })));
    },

    /**
     * Applies one progress page. Pages are repeatable and any split of the changes gives the same
     * state. A page older than what is stored is ignored; discoveries are never removed; a
     * confirmed expedition settles the matching local walk, which also recovers a lost response.
     */
    applyChanges(page: ProgressPage): Promise<{ applied: boolean }> {
      return inWriteOrder(db, () => transaction(async () => {
        const stored = await store.progress();
        if (page.nextCursor < stored.cursor) return { applied: false };
        for (const change of page.changes) {
          if (change.type === "capture") {
            for (const cell of change.cells) {
              await db.run("INSERT OR IGNORE INTO revealed_cell (account_id, cell) VALUES (?, ?)", accountId, cell);
            }
            await db.run(
              "INSERT OR REPLACE INTO confirmed_capture (account_id, walk_id, cells_json) VALUES (?, ?, ?)",
              accountId, change.expeditionId, JSON.stringify(change.cells));
          } else if (change.type === "discovery") {
            await db.run("INSERT OR IGNORE INTO confirmed_cell (account_id, cell) VALUES (?, ?)", accountId, change.cell);
          } else if (change.type === "expedition") {
            await db.run(
              `INSERT INTO confirmed_result (account_id, walk_id, cursor, result_json) VALUES (?, ?, ?, ?)
               ON CONFLICT (account_id, walk_id) DO UPDATE SET cursor = excluded.cursor, result_json = excluded.result_json`,
              accountId, change.result.id, change.cursor, JSON.stringify(change.result));
            // The server's answer wins: a local walk it accepted is confirmed whatever state it was in.
            await db.run(
              `INSERT INTO walk_sync (account_id, walk_id, state, code, attempts, next_attempt_at, cursor, updated_at)
               SELECT o.account_id, o.walk_id, 'confirmed', NULL, 0, 0, ?, ? FROM walk_outbox o
               WHERE o.account_id = ? AND o.walk_id = ?
               ON CONFLICT (account_id, walk_id) DO UPDATE SET state = 'confirmed', code = NULL,
                 next_attempt_at = 0, cursor = excluded.cursor, updated_at = excluded.updated_at
               WHERE walk_sync.state <> 'confirmed'`,
              change.cursor, Date.now(), accountId, change.result.id);
          }
        }
        await db.run(
          `INSERT INTO sync_progress (account_id, cursor, xp, level, discovered_cells) VALUES (?, ?, ?, ?, ?)
           ON CONFLICT (account_id) DO UPDATE SET cursor = excluded.cursor, xp = excluded.xp,
             level = excluded.level, discovered_cells = excluded.discovered_cells`,
          accountId, page.nextCursor, Math.max(stored.xp, page.totals.xp),
          Math.max(stored.level, page.totals.level), Math.max(stored.discoveredCells, page.totals.discoveredCells));
        return { applied: true };
      }));
    },
    async progress(): Promise<SyncProgress> {
      const [row] = await db.all<SyncProgress>(
        `SELECT cursor, xp, level, discovered_cells AS discoveredCells FROM sync_progress WHERE account_id = ?`, accountId);
      return row ?? { cursor: 0, xp: 0, level: 1, discoveredCells: 0 };
    },
    async confirmedCells(): Promise<string[]> {
      return (await db.all<{ cell: string }>(
        "SELECT cell FROM confirmed_cell WHERE account_id = ? ORDER BY cell", accountId)).map((row) => row.cell);
    },
    /** Ground revealed by captures. Fog shows it like discovered ground; it is never counted as discovery. */
    async revealedCells(): Promise<string[]> {
      return (await db.all<{ cell: string }>(
        "SELECT cell FROM revealed_cell WHERE account_id = ? ORDER BY cell", accountId)).map((row) => row.cell);
    },
    /** What each adventure captured, as confirmed then; later takeovers never change it. */
    async captures(): Promise<Record<string, string[]>> {
      const rows = await db.all<{ id: string; json: string }>(
        "SELECT walk_id AS id, cells_json AS json FROM confirmed_capture WHERE account_id = ?", accountId);
      return Object.fromEntries(rows.map((row) => [row.id, JSON.parse(row.json) as string[]]));
    },
    /** Replaces the cached territory unless a newer projection is already stored (TERRITORY-02). */
    saveTerritory(territory: Territory): Promise<boolean> {
      return inWriteOrder(db, () => transaction(async () => {
        if (territory.asOf < (await store.territory()).asOf) return false;
        await db.run("INSERT OR REPLACE INTO territory_cache (account_id, as_of, cells_json) VALUES (?, ?, ?)",
          accountId, territory.asOf,
          // The cells alone (as before) unless there are owner appearances or a season to keep with them.
          JSON.stringify(territory.owners && Object.keys(territory.owners).length || territory.season !== undefined
            ? { cells: territory.cells, ...(territory.owners && Object.keys(territory.owners).length ? { owners: territory.owners } : {}),
                ...(territory.season !== undefined ? { season: territory.season, seasonEndsAt: territory.seasonEndsAt ?? null } : {}) }
            : territory.cells));
        return true;
      }));
    },
    /** The last territory seen inside the player's revealed map (shown offline too). */
    async territory(): Promise<Territory> {
      const [row] = await db.all<{ asOf: number; json: string }>(
        "SELECT as_of AS asOf, cells_json AS json FROM territory_cache WHERE account_id = ?", accountId);
      if (!row) return { asOf: 0, cells: [] };
      const value = JSON.parse(row.json) as TerritoryCell[] | { cells: TerritoryCell[]; owners?: TerritoryOwners; season?: number; seasonEndsAt?: number | null };
      return Array.isArray(value) ? { asOf: row.asOf, cells: value } : {
        asOf: row.asOf, cells: value.cells, ...(value.owners ? { owners: value.owners } : {}),
        ...(typeof value.season === "number" ? { season: value.season, seasonEndsAt: value.seasonEndsAt ?? null } : {}),
      };
    },

    /** Confirmed results, oldest first. Includes walks recorded on another device. */
    async results(): Promise<ExpeditionResult[]> {
      return (await db.all<{ json: string }>(
        "SELECT result_json AS json FROM confirmed_result WHERE account_id = ? ORDER BY cursor", accountId))
        .map((row) => JSON.parse(row.json) as ExpeditionResult);
    },

    /** The player's own action: removes one rejected walk and everything stored for it. */
    discardRejected(walkId: string): Promise<boolean> {
      return inWriteOrder(db, () => transaction(async () => {
        const current = await entry(walkId);
        if (current?.state.state !== "rejected") return false;
        for (const table of ["walk_chunk", "walk_plan", "walk_sync", "walk_meta", "walk_outbox", "walk_sample"]) {
          await db.run(`DELETE FROM ${table} WHERE account_id = ? AND walk_id = ?`, accountId, walkId);
        }
        await db.run("DELETE FROM walk WHERE account_id = ? AND id = ?", accountId, walkId);
        return true;
      }));
    },
  };
  return store;
}
