import type { Span } from "../adventure/timing.ts";
import { CAPTURE_RULES_ID, RULES_VERSION_BY_MODE, isActivityMode, isCaptureRulesId, type ActivityMode, type CaptureRulesId } from "../contracts/expedition.ts";

type Value = string | number;
export interface WalkDatabase {
  exec(sql: string): Promise<void>;
  run(sql: string, ...values: Value[]): Promise<{ changes: number }>;
  all<T>(sql: string, ...values: Value[]): Promise<T[]>;
}

type WalkSample = {
  sequence: number;
  segment: number;
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
};

// Version 1 as shipped (frozen copy: acceptance/walkStorageV1.sql). Never edit these statements.
const V1_SCHEMA = `
  CREATE TABLE walk (
    account_id TEXT NOT NULL,
    id TEXT NOT NULL,
    started_at INTEGER NOT NULL,
    PRIMARY KEY (account_id, id)
  );
  CREATE TABLE walk_sample (
    account_id TEXT NOT NULL,
    walk_id TEXT NOT NULL,
    sequence INTEGER NOT NULL CHECK (sequence >= 0),
    segment INTEGER NOT NULL CHECK (segment >= 0),
    latitude REAL NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude REAL NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    accuracy REAL NOT NULL CHECK (accuracy >= 0),
    recorded_at INTEGER NOT NULL,
    PRIMARY KEY (account_id, walk_id, sequence),
    FOREIGN KEY (account_id, walk_id) REFERENCES walk(account_id, id)
  );
  CREATE TABLE walk_outbox (
    account_id TEXT NOT NULL,
    walk_id TEXT NOT NULL,
    finished_at INTEGER NOT NULL,
    PRIMARY KEY (account_id, walk_id),
    FOREIGN KEY (account_id, walk_id) REFERENCES walk(account_id, id)
  );
`;

// Version 2 (M2): per-walk mode and rules version (D13), the persisted chunk plan, sync state and
// the confirmed cache. The version 1 tables are not touched. Walks recorded before this version
// are treated as walking under the version 1 rules (decision 6).
const V2_SCHEMA = `
  CREATE TABLE walk_meta (
    account_id TEXT NOT NULL,
    walk_id TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode = 'walk'),
    rules_version TEXT NOT NULL CHECK (rules_version <> ''),
    PRIMARY KEY (account_id, walk_id),
    FOREIGN KEY (account_id, walk_id) REFERENCES walk(account_id, id)
  );
  INSERT INTO walk_meta SELECT account_id, id, 'walk', 'h3-walk-segments-v1' FROM walk;
  CREATE TABLE walk_plan (
    account_id TEXT NOT NULL,
    walk_id TEXT NOT NULL,
    content_hash TEXT NOT NULL CHECK (length(content_hash) = 64),
    sample_count INTEGER NOT NULL CHECK (sample_count > 0),
    started_at INTEGER NOT NULL,
    finished_at INTEGER NOT NULL,
    PRIMARY KEY (account_id, walk_id),
    FOREIGN KEY (account_id, walk_id) REFERENCES walk_outbox(account_id, walk_id)
  );
  CREATE TABLE walk_chunk (
    account_id TEXT NOT NULL,
    walk_id TEXT NOT NULL,
    chunk_index INTEGER NOT NULL CHECK (chunk_index >= 0),
    first_sequence INTEGER NOT NULL CHECK (first_sequence >= 0),
    sample_count INTEGER NOT NULL CHECK (sample_count > 0),
    sha256 TEXT NOT NULL CHECK (length(sha256) = 64),
    acknowledged INTEGER NOT NULL DEFAULT 0 CHECK (acknowledged IN (0, 1)),
    PRIMARY KEY (account_id, walk_id, chunk_index),
    FOREIGN KEY (account_id, walk_id) REFERENCES walk_plan(account_id, walk_id)
  );
  CREATE TABLE walk_sync (
    account_id TEXT NOT NULL,
    walk_id TEXT NOT NULL,
    state TEXT NOT NULL CHECK (state IN ('uploading', 'confirmed', 'held', 'rejected')),
    code TEXT,
    attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    next_attempt_at INTEGER NOT NULL DEFAULT 0,
    cursor INTEGER,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (account_id, walk_id),
    FOREIGN KEY (account_id, walk_id) REFERENCES walk_outbox(account_id, walk_id)
  );
  CREATE TABLE confirmed_cell (
    account_id TEXT NOT NULL,
    cell TEXT NOT NULL,
    PRIMARY KEY (account_id, cell)
  );
  CREATE TABLE sync_progress (
    account_id TEXT PRIMARY KEY,
    cursor INTEGER NOT NULL DEFAULT 0 CHECK (cursor >= 0),
    xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
    level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
    discovered_cells INTEGER NOT NULL DEFAULT 0 CHECK (discovered_cells >= 0)
  );
  CREATE TABLE confirmed_result (
    account_id TEXT NOT NULL,
    walk_id TEXT NOT NULL,
    cursor INTEGER NOT NULL,
    result_json TEXT NOT NULL,
    PRIMARY KEY (account_id, walk_id)
  );
`;

// Version 3 (M3): walk_meta may hold walk, run or cycle (D13, D20). SQLite cannot alter a CHECK, so the
// table is rebuilt with every row copied unchanged: existing walks keep their mode and rules version.
const V3_SCHEMA = `
  CREATE TABLE walk_meta_v3 (
    account_id TEXT NOT NULL,
    walk_id TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('walk', 'run', 'cycle')),
    rules_version TEXT NOT NULL CHECK (rules_version <> ''),
    PRIMARY KEY (account_id, walk_id),
    FOREIGN KEY (account_id, walk_id) REFERENCES walk(account_id, id)
  );
  INSERT INTO walk_meta_v3 SELECT account_id, walk_id, mode, rules_version FROM walk_meta;
  DROP TABLE walk_meta;
  ALTER TABLE walk_meta_v3 RENAME TO walk_meta;
`;

// Version 4 (M4): whether a walk was started with territory capture (D22; walks recorded before never
// capture), ground revealed by captures (separate from discovery), each adventure's confirmed capture and
// the last territory seen. The progress cursor restarts so captures confirmed elsewhere are fetched too;
// re-reading pages is idempotent.
const V4_SCHEMA = `
  ALTER TABLE walk_meta ADD COLUMN capture_rules TEXT;
  CREATE TABLE revealed_cell (
    account_id TEXT NOT NULL,
    cell TEXT NOT NULL,
    PRIMARY KEY (account_id, cell)
  );
  CREATE TABLE confirmed_capture (
    account_id TEXT NOT NULL,
    walk_id TEXT NOT NULL,
    cells_json TEXT NOT NULL,
    PRIMARY KEY (account_id, walk_id)
  );
  CREATE TABLE territory_cache (
    account_id TEXT PRIMARY KEY,
    as_of INTEGER NOT NULL,
    cells_json TEXT NOT NULL
  );
  UPDATE sync_progress SET cursor = 0;
`;

export async function migrateWalkStorage(db: WalkDatabase) {
  await db.exec("PRAGMA foreign_keys = ON");
  await db.exec("BEGIN IMMEDIATE");
  try {
    const [{ user_version: version }] = await db.all<{ user_version: number }>("PRAGMA user_version");
    if (version === 4) {
      await db.exec("COMMIT");
      return;
    }
    if (version < 0 || version > 3) throw new Error("Unsupported walk database version");
    // One transaction from whatever version is found to version 4: no partial upgrade.
    if (version === 0) await db.exec(V1_SCHEMA);
    if (version < 2) await db.exec(V2_SCHEMA);
    if (version < 3) await db.exec(V3_SCHEMA);
    await db.exec(V4_SCHEMA);
    await db.exec("PRAGMA user_version = 4");
    await db.exec("COMMIT");
  } catch (error) {
    await db.exec("ROLLBACK");
    throw error;
  }
}

const writeQueues = new WeakMap<WalkDatabase, Promise<unknown>>();
function write<T>(db: WalkDatabase, operation: () => Promise<T>) {
  const result = (writeQueues.get(db) ?? Promise.resolve()).then(operation);
  writeQueues.set(db, result.catch(() => undefined));
  return result;
}
/** Every writer on this connection (walks and sync state) shares one queue, so transactions never interleave. */
export const inWriteOrder = write;

export function walkStorage(db: WalkDatabase, accountId: string) {
  if (!accountId.trim()) throw new Error("An account is required for walk storage");
  const store = {
    // The walk and the mode and rules version it starts with are fixed together (D13).
    async start(id: string, startedAt: number, mode: ActivityMode = "walk", capture = false) {
      if (!isActivityMode(mode)) throw new Error("Unsupported activity mode");
      await db.exec("BEGIN IMMEDIATE");
      try {
        await db.run("INSERT INTO walk (account_id, id, started_at) VALUES (?, ?, ?)", accountId, id, startedAt);
        await db.run(
          "INSERT INTO walk_meta (account_id, walk_id, mode, rules_version) VALUES (?, ?, ?, ?)",
          accountId, id, mode, RULES_VERSION_BY_MODE[mode]);
        if (capture) {
          await db.run("UPDATE walk_meta SET capture_rules = ? WHERE account_id = ? AND walk_id = ?",
            CAPTURE_RULES_ID, accountId, id);
        }
        await db.exec("COMMIT");
      } catch (error) {
        await db.exec("ROLLBACK");
        throw error;
      }
    },
    /** The mode and rules version a walk was started with. Walks without a row are walking (decision 6). */
    async meta(id: string): Promise<{ mode: ActivityMode; rulesVersion: string }> {
      const [row] = await db.all<{ mode: string; rulesVersion: string }>(
        "SELECT mode, rules_version AS rulesVersion FROM walk_meta WHERE account_id = ? AND walk_id = ?", accountId, id);
      return row && isActivityMode(row.mode)
        ? { mode: row.mode, rulesVersion: row.rulesVersion }
        : { mode: "walk", rulesVersion: RULES_VERSION_BY_MODE.walk };
    },
    /**
     * The capture rules id the walk was started with (fixed at the start, like its mode), or null when
     * it does not capture. A walk queued before a rules bump keeps its old id and commits unchanged.
     */
    async captureRules(id: string): Promise<CaptureRulesId | null> {
      const [row] = await db.all<{ rules: string | null }>(
        "SELECT capture_rules AS rules FROM walk_meta WHERE account_id = ? AND walk_id = ?", accountId, id);
      return isCaptureRulesId(row?.rules) ? row.rules : null;
    },
    /** True when the walk was started with territory capture. */
    async captures(id: string): Promise<boolean> {
      return (await store.captureRules(id)) !== null;
    },
    /** Every walk's mode for this account, for lists that show many adventures at once. */
    async modes(): Promise<Record<string, ActivityMode>> {
      const rows = await db.all<{ id: string; mode: string }>(
        "SELECT walk_id AS id, mode FROM walk_meta WHERE account_id = ?", accountId);
      return Object.fromEntries(rows.filter((r) => isActivityMode(r.mode)).map((r) => [r.id, r.mode as ActivityMode]));
    },
    async append(id: string, sample: WalkSample) {
      const result = await db.run(`
        INSERT INTO walk_sample
        SELECT account_id, id, ?, ?, ?, ?, ?, ? FROM walk
        WHERE account_id = ? AND id = ? AND NOT EXISTS (
          SELECT 1 FROM walk_outbox WHERE account_id = walk.account_id AND walk_id = walk.id
        )
      `, sample.sequence, sample.segment, sample.latitude, sample.longitude,
        sample.accuracy, sample.timestamp, accountId, id);
      return result.changes === 1;
    },
    drafts() {
      return db.all<{ id: string; startedAt: number }>(`
        SELECT id, started_at AS startedAt FROM walk
        WHERE account_id = ? AND NOT EXISTS (
          SELECT 1 FROM walk_outbox WHERE account_id = walk.account_id AND walk_id = walk.id
        )
        ORDER BY started_at, id
      `, accountId);
    },
    // A confirmed adventure's times need only its stretches, never the coordinates or H3 replay.
    async spans(ids: readonly string[]): Promise<Record<string, Span[]>> {
      if (!ids.length) return {};
      const rows = await db.all<Span & { id: string }>(`
        SELECT walk_id AS id, MIN(recorded_at) AS "from", MAX(recorded_at) AS "to"
        FROM walk_sample WHERE account_id = ? AND walk_id IN (${ids.map(() => "?").join(",")})
        GROUP BY walk_id, segment ORDER BY walk_id, segment
      `, accountId, ...ids);
      const byId: Record<string, Span[]> = {};
      for (const { id, from, to } of rows) (byId[id] ??= []).push({ from, to });
      return byId;
    },
    samples(id: string) {
      return db.all<WalkSample>(`
        SELECT sequence, segment, latitude, longitude, accuracy, recorded_at AS timestamp
        FROM walk_sample WHERE account_id = ? AND walk_id = ? ORDER BY sequence
      `, accountId, id);
    },
    // Outbox existence defines completion, so both transitions share one SQLite statement.
    async finish(id: string, finishedAt: number) {
      const result = await db.run(`
        INSERT INTO walk_outbox
        SELECT account_id, id, ? FROM walk
        WHERE account_id = ? AND id = ? AND started_at <= ?
        ON CONFLICT (account_id, walk_id) DO NOTHING
      `, finishedAt, accountId, id, finishedAt);
      return result.changes === 1;
    },
    // A draft that was never finished can be queued as recorded, or removed entirely.
    // Neither touches queued work, and neither can reach another account's rows.
    async recover(id: string) {
      const last = await db.all<{ at: number | null }>(
        "SELECT MAX(recorded_at) AS at FROM walk_sample WHERE account_id = ? AND walk_id = ?",
        accountId, id);
      const at = last[0]?.at;
      return at == null ? false : this.finish(id, at);
    },
    async discard(id: string) {
      await db.exec("BEGIN IMMEDIATE");
      try {
        const queued = await db.all(
          "SELECT 1 FROM walk_outbox WHERE account_id = ? AND walk_id = ?", accountId, id);
        if (queued.length) {
          await db.exec("COMMIT");
          return false;
        }
        await db.run("DELETE FROM walk_sample WHERE account_id = ? AND walk_id = ?", accountId, id);
        await db.run("DELETE FROM walk_meta WHERE account_id = ? AND walk_id = ?", accountId, id);
        const result = await db.run("DELETE FROM walk WHERE account_id = ? AND id = ?", accountId, id);
        await db.exec("COMMIT");
        return result.changes === 1;
      } catch (error) {
        await db.exec("ROLLBACK");
        throw error;
      }
    },
    pending() {
      return db.all<{ id: string; finishedAt: number }>(`
        SELECT walk_id AS id, finished_at AS finishedAt FROM walk_outbox
        WHERE account_id = ? ORDER BY finished_at, walk_id
      `, accountId);
    },
  };
  // Every account shares this connection. Keep complete write transactions in
  // order so a discard cannot commit or roll back another recorder's writes.
  return {
    ...store,
    start: (id: string, at: number, mode: ActivityMode = "walk", capture = false) =>
      write(db, () => store.start(id, at, mode, capture)),
    append: (id: string, sample: WalkSample) => write(db, () => store.append(id, sample)),
    finish: (id: string, at: number) => write(db, () => store.finish(id, at)),
    discard: (id: string) => write(db, () => store.discard(id)),
  };
}
