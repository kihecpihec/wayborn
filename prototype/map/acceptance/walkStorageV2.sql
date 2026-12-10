-- Version 2 as the M2 app shipped it. Applied after walkStorageV1.sql. Frozen: never edit.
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

PRAGMA user_version = 2;
