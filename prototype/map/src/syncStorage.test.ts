import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { openSqlite } from "../acceptance/sqliteFixture";
import walk from "../fixtures/m2/expedition-walk.json";
import type { ExpeditionResult, ProgressPage, Sample } from "./contracts/expedition.ts";
import { planExpedition, type StoredSample } from "./sync/expeditionPlan.ts";
import { syncStorage } from "./storage/syncStorage.ts";
import { migrateWalkStorage, walkStorage } from "./storage/walkStorage";

// Real SQLite through the same boundary the app uses. Expected values are written from the
// contract and the plan, not read back from the code under test.
const sha = async (text: string) => createHash("sha256").update(text).digest("hex");
const fixtureSamples: StoredSample[] = (walk.samples as unknown as Sample[]).map(
  ([sequence, segment, latitude, longitude, accuracy, timestamp]) => ({ sequence, segment, latitude, longitude, accuracy, timestamp }));

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "wayborn-sync-"));
  const path = join(dir, "walks.sqlite");
  let opened = openSqlite(path);
  return {
    get sqlite() { return opened.sqlite; },
    get db() { return opened.db; },
    reopen() { opened.sqlite.close(); opened = openSqlite(path); return opened.db; },
    close() { opened.sqlite.close(); rmSync(dir, { recursive: true, force: true }); },
  };
}
async function finishedWalk(db: ReturnType<typeof openSqlite>["db"], account: string, id: string, finishedAt = walk.expedition.finishedAt) {
  const store = walkStorage(db, account);
  await store.start(id, fixtureSamples[0].timestamp);
  for (const sample of fixtureSamples) assert.equal(await store.append(id, sample), true);
  assert.equal(await store.finish(id, finishedAt), true);
}
async function plannedWalk(db: ReturnType<typeof openSqlite>["db"], account: string, id: string, chunkSize = 4) {
  await finishedWalk(db, account, id);
  const result = await planExpedition({ id, startedAt: walk.expedition.startedAt, finishedAt: walk.expedition.finishedAt }, fixtureSamples, sha, chunkSize);
  assert.ok(result.ok);
  return result.plan;
}

test("a new database is created at the current version 4 and reopening it changes nothing", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const version = () => (f.sqlite.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
    assert.equal(version(), 4);
    const tables = () => (f.sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all() as { name: string }[]).map((t) => t.name);
    assert.deepEqual(tables(), [
      "confirmed_capture", "confirmed_cell", "confirmed_result", "revealed_cell", "sync_progress", "territory_cache",
      "walk", "walk_chunk", "walk_meta", "walk_outbox", "walk_plan", "walk_sample", "walk_sync",
    ]);
    await migrateWalkStorage(f.db);
    assert.equal(version(), 4);
  } finally { f.close(); }
});

test("a walk keeps the mode and rules version it started with (D13)", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await walkStorage(f.db, "account-a").start("walk-1", 1000);
    const row = f.sqlite.prepare("SELECT account_id, walk_id, mode, rules_version FROM walk_meta").all().map((r) => ({ ...r }));
    assert.deepEqual(row, [{ account_id: "account-a", walk_id: "walk-1", mode: "walk", rules_version: "h3-walk-segments-v1" }]);
    // The walk and its metadata are written together or not at all.
    await assert.rejects(walkStorage(f.db, "account-a").start("walk-1", 2000));
    assert.equal((f.sqlite.prepare("SELECT COUNT(*) AS n FROM walk_meta").get() as { n: number }).n, 1);
  } finally { f.close(); }
});

test("a plan is stored once and is immutable; acknowledgements survive a restart", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const plan = await plannedWalk(f.db, "account-a", "walk-1", 4);
    let sync = syncStorage(f.db, "account-a");
    assert.equal(await sync.plan("walk-1"), null, "nothing stored before the plan is saved");
    assert.deepEqual(await sync.savePlan(plan), plan);
    // A later, different plan for the same walk (a retry that chunked differently) cannot replace it.
    const other = await planExpedition({ id: "walk-1", startedAt: plan.startedAt, finishedAt: plan.finishedAt }, fixtureSamples, sha, 6);
    assert.ok(other.ok);
    assert.deepEqual(await sync.savePlan(other.plan), plan);
    assert.deepEqual(await sync.plan("walk-1"), plan);

    assert.deepEqual(await sync.state("walk-1"), { state: "pending" });
    await sync.chunkAcknowledged("walk-1", 0);
    await sync.chunkAcknowledged("walk-1", 1);
    assert.deepEqual(await sync.state("walk-1"), { state: "uploading", chunksAcknowledged: 2 });
    await sync.chunkAcknowledged("walk-1", 1); // repeating an acknowledgement changes nothing
    assert.deepEqual(await sync.state("walk-1"), { state: "uploading", chunksAcknowledged: 2 });

    sync = syncStorage(f.reopen(), "account-a");
    assert.deepEqual(await sync.plan("walk-1"), plan);
    assert.deepEqual(await sync.state("walk-1"), { state: "uploading", chunksAcknowledged: 2 });
  } finally { f.close(); }
});

test("saving a plan for a walk that is not finished is refused", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const plan = await plannedWalk(f.db, "account-a", "walk-1");
    await walkStorage(f.db, "account-a").start("draft", 5);
    await assert.rejects(syncStorage(f.db, "account-a").savePlan({ ...plan, id: "draft" }), /not finished/);
    await assert.rejects(syncStorage(f.db, "account-a").savePlan({ ...plan, id: "unknown" }), /not finished/);
  } finally { f.close(); }
});

test("sync states move only along the contract's transitions", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await plannedWalk(f.db, "account-a", "w");
    const sync = syncStorage(f.db, "account-a");
    const now = 1_000_000;
    assert.equal(await sync.begin("w", now), true);
    assert.deepEqual(await sync.state("w"), { state: "uploading", chunksAcknowledged: 0 });
    // A retryable code holds the walk; a terminal code cannot be used to hold it.
    await assert.rejects(sync.hold("w", "invalid_time", now + 5000, now), /retryable/);
    await sync.hold("w", "clock_ahead", now + 5000, now);
    assert.deepEqual(await sync.state("w"), { state: "held", code: "clock_ahead", nextAttemptAt: now + 5000 });
    assert.equal(await sync.begin("w", now + 4999), false, "not due yet");
    assert.equal(await sync.begin("w", now + 5000), true, "due");
    await assert.rejects(sync.reject("w", "session_expired", now), /terminal/);
    await sync.reject("w", "invalid_time", now);
    assert.deepEqual(await sync.state("w"), { state: "rejected", code: "invalid_time" });
    assert.equal(await sync.begin("w", now + 10_000), false, "a rejected walk is not retried");
    await assert.rejects(sync.confirm("w", 7, now), /illegal/i);
    await assert.rejects(sync.hold("w", "rate_limited", now, now), /illegal/i);

    await plannedWalk(f.db, "account-a", "ok");
    assert.equal(await sync.begin("ok", now), true);
    await sync.confirm("ok", 7, now);
    assert.deepEqual(await sync.state("ok"), { state: "confirmed", cursor: 7 });
    assert.equal(await sync.begin("ok", now), false);
    await assert.rejects(sync.reject("ok", "invalid_time", now), /illegal/i);
    assert.equal(await sync.state("unknown"), null);
  } finally { f.close(); }
});

test("the queue lists due work oldest first and a rejected walk never blocks the others", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const sync = syncStorage(f.db, "account-a");
    const store = walkStorage(f.db, "account-a");
    for (const [id, finishedAt] of [["third", 3000], ["first", 1000], ["second", 2000], ["rejected", 500], ["done", 600], ["held", 700]] as [string, number][]) {
      await store.start(id, 1);
      await store.append(id, { ...fixtureSamples[0], timestamp: 1 });
      await store.finish(id, finishedAt);
    }
    const now = 10_000;
    await sync.reject("rejected", "invalid_payload", now);
    await sync.confirm("done", 3, now);
    await sync.hold("held", "rate_limited", now + 500, now);
    assert.deepEqual((await sync.queue(now)).map((e) => e.id), ["first", "second", "third"]);
    assert.deepEqual((await sync.queue(now + 500)).map((e) => e.id), ["held", "first", "second", "third"], "a held walk returns once due, in finish order");
    assert.deepEqual((await sync.entries()).map((e) => [e.id, e.state.state]), [
      ["rejected", "rejected"], ["done", "confirmed"], ["held", "held"], ["first", "pending"], ["second", "pending"], ["third", "pending"],
    ]);
    assert.equal((await sync.entries()).find((e) => e.id === "held")!.attempts, 0);
    await sync.begin("first", now);
    await sync.hold("first", "server_error", now + 1, now);
    await sync.begin("first", now + 1);
    assert.equal((await sync.entries()).find((e) => e.id === "first")!.attempts, 2);
  } finally { f.close(); }
});

test("no sync state or error ever deletes recorded samples (D16)", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await plannedWalk(f.db, "account-a", "w");
    const sync = syncStorage(f.db, "account-a");
    const store = walkStorage(f.db, "account-a");
    const samples = async () => (await store.samples("w")).length;
    assert.equal(await samples(), 12);
    await sync.begin("w", 1);
    await sync.hold("w", "clock_ahead", 2, 1);
    assert.equal(await samples(), 12);
    await sync.begin("w", 2);
    await sync.reject("w", "invalid_time", 3);
    assert.equal(await samples(), 12);
    assert.equal(await store.discard("w"), false, "the ordinary discard still refuses a queued walk");
    assert.equal(await samples(), 12);
    assert.deepEqual((await store.pending()).map((p) => p.id), ["w"]);
  } finally { f.close(); }
});

test("only the player can discard a rejected walk, and only that walk goes", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const badPlan = await plannedWalk(f.db, "account-a", "bad");
    await plannedWalk(f.db, "account-a", "good");
    await plannedWalk(f.db, "account-b", "bad");
    const a = syncStorage(f.db, "account-a");
    const b = syncStorage(f.db, "account-b");
    await a.savePlan(badPlan);
    assert.notEqual(await a.plan("bad"), null);
    assert.equal(await a.discardRejected("good"), false, "a walk that is not rejected stays");
    await a.reject("bad", "invalid_time", 1);
    assert.equal(await b.discardRejected("bad"), false, "another account's walk is not rejected here");
    assert.equal(await a.discardRejected("bad"), true);
    const store = walkStorage(f.db, "account-a");
    assert.deepEqual(await store.samples("bad"), []);
    assert.deepEqual((await store.pending()).map((p) => p.id), ["good"]);
    assert.equal(await a.plan("bad"), null);
    assert.equal(await a.state("bad"), null);
    assert.equal((await walkStorage(f.db, "account-b").samples("bad")).length, 12, "account B keeps its own walk with the same id");
    assert.equal(await a.discardRejected("bad"), false, "nothing left to discard");
  } finally { f.close(); }
});

test("one account cannot see or change another account's sync state", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const planA = await plannedWalk(f.db, "account-a", "shared-id");
    const a = syncStorage(f.db, "account-a");
    const b = syncStorage(f.db, "account-b");
    await a.savePlan(planA);
    await a.begin("shared-id", 1);
    assert.equal(await b.state("shared-id"), null);
    assert.equal(await b.plan("shared-id"), null);
    assert.equal(await b.begin("shared-id", 1), false);
    await assert.rejects(b.savePlan(planA), /not finished/);
    assert.deepEqual(await b.queue(10), []);
    assert.deepEqual(await b.entries(), []);
    assert.deepEqual((await a.queue(10)).map((e) => e.id), ["shared-id"]);
  } finally { f.close(); }
});

const result = (id: string, cursor: number, xp: number): ExpeditionResult => ({
  id, status: "accepted", schema: "wayborn.expedition.v1", mode: "walk", rulesVersion: "h3-walk-segments-v1",
  xpRulesVersion: "xp-rules-v1", distanceM: 79.4, acceptedSamples: 12, rejectedSamples: {}, newCellCount: xp / 10,
  revisitedCellCount: 0, xpAwarded: xp, totals: { xp, level: 1, discoveredCells: xp / 10 }, startedAt: 1, finishedAt: 2,
  receivedAt: 3, finalizedAt: 3, cursor,
});
const page = (changes: ProgressPage["changes"], nextCursor: number, xp: number, hasMore = false): ProgressPage =>
  ({ changes, nextCursor, hasMore, totals: { xp, level: xp >= 100 ? 2 : 1, discoveredCells: xp / 10 } });
const CELL = (n: number) => `8b7eb57221a2${n.toString(16).padStart(3, "0")}`.slice(0, 15);

test("progress pages build the confirmed cache idempotently and in any split", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const sync = syncStorage(f.db, "account-a");
    assert.deepEqual(await sync.progress(), { cursor: 0, xp: 0, level: 1, discoveredCells: 0 });
    const changes: ProgressPage["changes"] = [
      { cursor: 1, type: "discovery", cell: CELL(1), expeditionId: "w1" },
      { cursor: 2, type: "discovery", cell: CELL(2), expeditionId: "w1" },
      { cursor: 3, type: "xp", reason: "first_discovery", key: CELL(1), amount: 10, xpRulesVersion: "xp-rules-v1", expeditionId: "w1" },
      { cursor: 4, type: "xp", reason: "first_discovery", key: CELL(2), amount: 10, xpRulesVersion: "xp-rules-v1", expeditionId: "w1" },
      { cursor: 5, type: "expedition", result: result("w1", 5, 20) },
    ];
    assert.deepEqual(await sync.applyChanges(page(changes, 5, 20)), { applied: true });
    const expected = { cursor: 5, xp: 20, level: 1, discoveredCells: 2 };
    assert.deepEqual(await sync.progress(), expected);
    assert.deepEqual(await sync.confirmedCells(), [CELL(1), CELL(2)]);
    assert.deepEqual((await sync.results()).map((r) => r.id), ["w1"]);

    // The same page again, and the same changes in two halves on a fresh account, give the same state.
    assert.deepEqual(await sync.applyChanges(page(changes, 5, 20)), { applied: true });
    assert.deepEqual(await sync.progress(), expected);
    const split = syncStorage(f.db, "account-b");
    await split.applyChanges(page(changes.slice(0, 3), 3, 10, true));
    await split.applyChanges(page(changes.slice(3), 5, 20));
    assert.deepEqual(await split.progress(), expected);
    assert.deepEqual(await split.confirmedCells(), [CELL(1), CELL(2)]);
    assert.equal((await split.results()).length, 1);

    // Everything survives a restart.
    const reopened = syncStorage(f.reopen(), "account-a");
    assert.deepEqual(await reopened.progress(), expected);
    assert.deepEqual(await reopened.confirmedCells(), [CELL(1), CELL(2)]);
  } finally { f.close(); }
});

test("an older response never overwrites newer progress and discoveries are never removed", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const sync = syncStorage(f.db, "account-a");
    const newer: ProgressPage["changes"] = [
      { cursor: 1, type: "discovery", cell: CELL(1), expeditionId: "w1" },
      { cursor: 2, type: "discovery", cell: CELL(2), expeditionId: "w1" },
      { cursor: 3, type: "expedition", result: result("w1", 3, 20) },
    ];
    await sync.applyChanges(page(newer, 3, 20));
    // A delayed response from before: fewer changes and smaller totals.
    assert.deepEqual(await sync.applyChanges(page(newer.slice(0, 1), 1, 10)), { applied: false });
    assert.deepEqual(await sync.progress(), { cursor: 3, xp: 20, level: 1, discoveredCells: 2 });
    assert.deepEqual(await sync.confirmedCells(), [CELL(1), CELL(2)]);
    // A later page that does not mention earlier cells keeps them.
    await sync.applyChanges(page([{ cursor: 4, type: "discovery", cell: CELL(3), expeditionId: "w2" }], 4, 30));
    assert.deepEqual(await sync.confirmedCells(), [CELL(1), CELL(2), CELL(3)]);
  } finally { f.close(); }
});

test("a confirmed result settles a matching local walk, even one that was held after a lost response", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await plannedWalk(f.db, "account-a", "w1");
    await plannedWalk(f.db, "account-a", "w2");
    const sync = syncStorage(f.db, "account-a");
    await sync.begin("w1", 1);
    await sync.hold("w1", "rate_limited", 99, 1); // the commit succeeded but its response was lost
    await sync.applyChanges(page([
      { cursor: 1, type: "expedition", result: result("w1", 1, 0) },
      { cursor: 2, type: "expedition", result: result("device-two-walk", 2, 0) },
    ], 2, 0));
    assert.deepEqual(await sync.state("w1"), { state: "confirmed", cursor: 1 });
    assert.deepEqual(await sync.state("w2"), { state: "pending" }, "an unrelated walk is untouched");
    assert.deepEqual((await sync.results()).map((r) => r.id), ["w1", "device-two-walk"], "a walk from another device is kept as history");
    assert.deepEqual((await sync.queue(1000)).map((e) => e.id), ["w2"]);
    assert.equal((await walkStorage(f.db, "account-a").samples("w1")).length, 12, "confirming keeps the samples until the player discards");
  } finally { f.close(); }
});

test("progress and results are account-scoped", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const a = syncStorage(f.db, "account-a");
    const b = syncStorage(f.db, "account-b");
    await a.applyChanges(page([{ cursor: 1, type: "discovery", cell: CELL(1), expeditionId: "w1" }, { cursor: 2, type: "expedition", result: result("w1", 2, 10) }], 2, 10));
    assert.deepEqual(await b.progress(), { cursor: 0, xp: 0, level: 1, discoveredCells: 0 });
    assert.deepEqual(await b.confirmedCells(), []);
    assert.deepEqual(await b.results(), []);
  } finally { f.close(); }
});

test("the upgrade from version 1 keeps every row, backfills metadata and is atomic", async () => {
  const v1 = readFileSync(new URL("../acceptance/walkStorageV1.sql", import.meta.url), "utf8");
  const seed = `
    INSERT INTO walk VALUES ('account-a', 'draft-a', 1000), ('account-a', 'queued-a', 500), ('account-b', 'queued-b', 700);
    INSERT INTO walk_sample VALUES ('account-a', 'draft-a', 0, 0, 46.05, 14.5, 5, 1000), ('account-a', 'queued-a', 0, 0, 46.04, 14.49, 4, 500), ('account-b', 'queued-b', 0, 0, 46.03, 14.48, 3, 700);
    INSERT INTO walk_outbox VALUES ('account-a', 'queued-a', 900), ('account-b', 'queued-b', 800);`;
  const snapshot = (sqlite: ReturnType<typeof openSqlite>["sqlite"]) =>
    ["walk", "walk_sample", "walk_outbox"].map((t) => sqlite.prepare(`SELECT * FROM ${t} ORDER BY 1, 2, 3`).all().map((r) => ({ ...r })));
  const dir = mkdtempSync(join(tmpdir(), "wayborn-v2-upgrade-"));
  try {
    const path = join(dir, "walks.sqlite");
    let { sqlite, db } = openSqlite(path);
    sqlite.exec(v1); sqlite.exec(seed);
    const before = snapshot(sqlite);
    sqlite.close();
    ({ sqlite, db } = openSqlite(path));
    await migrateWalkStorage(db);
    assert.equal((sqlite.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, 4);
    assert.deepEqual(snapshot(sqlite), before, "no stored walk row changes");
    // Walks recorded before version 2 are treated as walking under the version 1 rules (decision 6).
    assert.deepEqual(sqlite.prepare("SELECT account_id, walk_id, mode, rules_version FROM walk_meta ORDER BY 1, 2").all().map((r) => ({ ...r })), [
      { account_id: "account-a", walk_id: "draft-a", mode: "walk", rules_version: "h3-walk-segments-v1" },
      { account_id: "account-a", walk_id: "queued-a", mode: "walk", rules_version: "h3-walk-segments-v1" },
      { account_id: "account-b", walk_id: "queued-b", mode: "walk", rules_version: "h3-walk-segments-v1" },
    ]);
    for (const table of ["walk_plan", "walk_chunk", "walk_sync", "confirmed_cell", "confirmed_result", "sync_progress"]) {
      assert.equal((sqlite.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n, 0, table);
    }
    const a = syncStorage(db, "account-a");
    assert.deepEqual(await a.state("queued-a"), { state: "pending" });
    assert.deepEqual((await a.queue(1)).map((e) => e.id), ["queued-a"]);
    assert.deepEqual((await syncStorage(db, "account-b").queue(1)).map((e) => e.id), ["queued-b"]);
    sqlite.close();

    // A failing upgrade leaves the version-1 database exactly as it was.
    const broken = join(dir, "broken.sqlite");
    ({ sqlite, db } = openSqlite(broken));
    sqlite.exec(v1); sqlite.exec(seed);
    sqlite.exec("CREATE TABLE walk_chunk (unrelated TEXT)"); // makes one of the new tables impossible to create
    const brokenBefore = snapshot(sqlite);
    await assert.rejects(migrateWalkStorage(db));
    assert.equal((sqlite.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, 1);
    assert.deepEqual(snapshot(sqlite), brokenBefore);
    assert.equal(sqlite.prepare("SELECT name FROM sqlite_master WHERE name = 'walk_meta'").get(), undefined, "no partial upgrade");
    sqlite.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("an older response for the same cursor cannot lower permanent confirmed totals", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const sync = syncStorage(f.db, "account-a");
    await sync.applyChanges({ changes: [], nextCursor: 1, hasMore: true, totals: { xp: 100, level: 2, discoveredCells: 10 } });
    await sync.applyChanges({ changes: [], nextCursor: 1, hasMore: true, totals: { xp: 30, level: 1, discoveredCells: 3 } });
    assert.deepEqual(await sync.progress(), { cursor: 1, xp: 100, level: 2, discoveredCells: 10 });
  } finally { f.close(); }
});
