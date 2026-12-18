import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { openSqlite } from "../acceptance/sqliteFixture";
import type { ExpeditionResult } from "./contracts/expedition.ts";
import { createAccountWalkStore } from "./storage/accountWalkStore";
import { syncStorage } from "./storage/syncStorage.ts";
import { migrateWalkStorage, walkStorage } from "./storage/walkStorage";

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "wayborn-store-sync-"));
  const { sqlite, db } = openSqlite(join(dir, "walks.sqlite"));
  return { db, close() { sqlite.close(); rmSync(dir, { recursive: true, force: true }); } };
}
async function finished(db: ReturnType<typeof openSqlite>["db"], account: string, id: string, at: number) {
  const walks = walkStorage(db, account);
  await walks.start(id, at - 10);
  await walks.append(id, { sequence: 0, segment: 0, latitude: 46.05, longitude: 14.5, accuracy: 5, timestamp: at - 10 });
  await walks.finish(id, at);
}
const result = (id: string): ExpeditionResult => ({
  id, status: "accepted", schema: "wayborn.expedition.v1", mode: "walk", rulesVersion: "h3-walk-segments-v1",
  xpRulesVersion: "xp-rules-v1", distanceM: 1, acceptedSamples: 1, rejectedSamples: {}, newCellCount: 3, revisitedCellCount: 0,
  xpAwarded: 30, totals: { xp: 30, level: 1, discoveredCells: 3 }, startedAt: 1, finishedAt: 2, receivedAt: 3, finalizedAt: 3, cursor: 2,
});

test("the store lists every finished walk with its sync state, the confirmed results and the totals", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finished(f.db, "account-a", "pending", 1000);
    await finished(f.db, "account-a", "done", 2000);
    await finished(f.db, "account-b", "other", 3000);
    const store = createAccountWalkStore("account-a", async () => f.db);
    await store.load();
    const first = store.getSnapshot();
    assert.deepEqual(first.entries.map((e) => [e.id, e.state.state]), [["pending", "pending"], ["done", "pending"]]);
    assert.deepEqual(first.results, {});
    assert.deepEqual(first.progress, { cursor: 0, xp: 0, level: 1, discoveredCells: 0 });

    await syncStorage(f.db, "account-a").applyChanges({
      changes: [{ cursor: 1, type: "discovery", cell: "8b7eb57221a2fff", expeditionId: "done" }, { cursor: 2, type: "expedition", result: result("done") }],
      nextCursor: 2, hasMore: false, totals: { xp: 30, level: 1, discoveredCells: 3 },
    });
    await store.refresh();
    const after = store.getSnapshot();
    assert.deepEqual(after.entries.map((e) => [e.id, e.state.state]), [["pending", "pending"], ["done", "confirmed"]]);
    assert.equal(after.results.done.xpAwarded, 30);
    assert.deepEqual(after.progress, { cursor: 2, xp: 30, level: 1, discoveredCells: 3 });
    assert.equal(after.pending.length, 2, "the existing pending list is unchanged");
  } finally { f.close(); }
});

test("an account's store never lists another account's walks or results", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finished(f.db, "account-a", "mine", 1000);
    await finished(f.db, "account-b", "theirs", 2000);
    await syncStorage(f.db, "account-b").applyChanges({
      changes: [{ cursor: 1, type: "expedition", result: result("theirs") }], nextCursor: 1, hasMore: false, totals: { xp: 30, level: 1, discoveredCells: 3 },
    });
    const store = createAccountWalkStore("account-a", async () => f.db);
    await store.load();
    const snapshot = store.getSnapshot();
    assert.deepEqual(snapshot.entries.map((e) => e.id), ["mine"]);
    assert.deepEqual(snapshot.results, {});
    assert.equal(snapshot.progress.xp, 0);
  } finally { f.close(); }
});

test("only the player's discard removes a rejected walk, and the list follows", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finished(f.db, "account-a", "bad", 1000);
    await finished(f.db, "account-a", "good", 2000);
    const sync = syncStorage(f.db, "account-a");
    await sync.begin("bad", 5);
    await sync.reject("bad", "invalid_time", 5);
    const store = createAccountWalkStore("account-a", async () => f.db);
    await store.load();
    assert.equal(await store.discardRejected("good"), false, "a walk that is not rejected stays");
    assert.deepEqual(store.getSnapshot().entries.map((e) => e.id), ["bad", "good"]);
    assert.equal(store.getSnapshot().busy, false);
    assert.equal(await store.discardRejected("bad"), true);
    const after = store.getSnapshot();
    assert.deepEqual(after.entries.map((e) => e.id), ["good"]);
    assert.deepEqual(after.pending.map((p) => p.id), ["good"]);
    assert.equal(after.error, "");
    assert.equal(after.busy, false);
    assert.equal((await walkStorage(f.db, "account-a").samples("bad")).length, 0);
  } finally { f.close(); }
});

test("a commit whose progress pull was interrupted retains its preview until confirmed cells are durable", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finished(f.db, "account-a", "done", 2000);
    const store = createAccountWalkStore("account-a", async () => f.db);
    await store.load();
    const preview = [...store.getSnapshot().provisional];
    assert.ok(preview.length > 0);
    const sync = syncStorage(f.db, "account-a");
    await sync.begin("done", 3000);
    await sync.confirm("done", 2, 3001);
    await store.refresh();
    assert.deepEqual([...store.getSnapshot().provisional], preview);
    await sync.applyChanges({ changes: [
      { cursor: 1, type: "discovery", cell: "8b7eb57221a2fff", expeditionId: "done" },
      { cursor: 2, type: "expedition", result: result("done") },
    ], nextCursor: 2, hasMore: false, totals: { xp: 30, level: 1, discoveredCells: 3 } });
    await store.refresh();
    assert.equal(store.getSnapshot().provisional.size, 0);
    assert.deepEqual([...store.getSnapshot().confirmed], ["8b7eb57221a2fff"]);
  } finally { f.close(); }
});

test("a server-only adventure appears once without manufacturing a local upload", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const sync = syncStorage(f.db, "account-a");
    const remote = result("remote");
    await sync.applyChanges({changes:[{cursor:2,type:"expedition",result:remote}],nextCursor:2,hasMore:false,totals:remote.totals});
    const store = createAccountWalkStore("account-a", async () => f.db);
    await store.load();
    await store.refresh();
    assert.deepEqual(store.getSnapshot().entries,[{id:"remote", finishedAt:2, attempts:0,state:{state:"confirmed",cursor:2}}]);
    assert.deepEqual(await sync.entries(),[]);
  } finally { f.close(); }
});
