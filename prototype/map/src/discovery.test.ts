import assert from "node:assert/strict";
import { test } from "node:test";
import { discoveryOverlay, replayDiscovery } from "./discovery.ts";
import { createWalkDispatcher, foregroundWalk, idleWalk } from "./adventure/foregroundWalk";
import { createWalkRecorder } from "./adventure/walkRecorder";
import { createAccountWalkStore } from "./storage/accountWalkStore";
import { migrateWalkStorage, walkStorage } from "./storage/walkStorage";
import { openSqlite } from "../acceptance/sqliteFixture";

const startCell = "8b754e649928fff";
const middleCell = "8b754e649929fff";
const endCell = "8b754e64992dfff";

test("live discovery crosses continuous fixes and stops at pauses and new walks", () => {
  const start = { type: "fix", fix: { latitude: 0, longitude: -0.00025, accuracy: 5, timestamp: 1000 } } as const;
  const end = { type: "fix", fix: { latitude: 0, longitude: 0.00025, accuracy: 5, timestamp: 16000 } } as const;
  const walking = foregroundWalk(foregroundWalk(idleWalk, { type: "start" }), start);
  const continuous = foregroundWalk(walking, end);
  assert.deepEqual([...continuous.discovery.cells].sort(), [startCell, middleCell, endCell]);
  const paused = foregroundWalk(walking, { type: "pause" });
  const resumed = foregroundWalk(foregroundWalk(paused, { type: "start" }), end);
  assert.deepEqual([...resumed.discovery.cells].sort(), [startCell, endCell]);
  assert.deepEqual([...walking.discovery.cells], [startCell]);
  const finished = foregroundWalk(resumed, { type: "finish" });
  assert.equal(foregroundWalk(finished, { type: "start" }).discovery.cells.size, 0);
});

test("saved provisional cells deduplicate and confirmed treatment wins", () => {
  const start = { sequence: 0, segment: 0, latitude: 0, longitude: -0.00025, accuracy: 5, timestamp: 1000 };
  const end = { ...start, sequence: 1, segment: 1, longitude: 0.00025, timestamp: 16000 };
  const cells = replayDiscovery([start, end]);
  assert.deepEqual(cells, [startCell, endCell]);
  const overlay = discoveryOverlay({
    confirmed: new Set([endCell]),
    provisional: new Set([...cells, ...cells, "old:demo-key"]),
  });
  assert.equal(overlay.confirmed.length, 1);
  assert.equal(overlay.provisional.length, 1);
  assert.ok(overlay.confirmed[0].some(([, lng]) => lng > 0.0003));
  assert.ok(overlay.provisional[0].some(([, lng]) => lng < -0.0003));
});

test("batched fixes after resume record the same cells as the live preview", async () => {
  const saved: Parameters<Parameters<typeof createWalkRecorder>[0]["append"]>[1][] = [];
  const recorder = createWalkRecorder({
    async start() {},
    async append(_id, sample) { saved.push(sample); return true; },
    async finish() { return true; },
  }, { newId: () => "walk", now: () => 18000 });
  let visible = idleWalk;
  const dispatch = createWalkDispatcher((state) => { visible = state; }, recorder.observe);
  const fix = (longitude: number, timestamp: number) => dispatch({
    type: "fix", fix: { latitude: 0, longitude, accuracy: 5, timestamp },
  });
  dispatch({ type: "start" });
  fix(-0.00025, 1000);
  dispatch({ type: "pause" });
  dispatch({ type: "start" });
  fix(0.00023, 15000);
  fix(0.00027, 17000);
  await recorder.settled();
  // A step of 2 marks the manual pause.
  assert.deepEqual(saved.map(({ sequence, segment }) => [sequence, segment]), [[0, 0], [1, 2], [2, 2]]);
  assert.deepEqual(replayDiscovery(saved), [startCell, endCell]);
  assert.deepEqual([...visible.discovery.cells].sort(), [startCell, endCell]);
});

test("refresh retries unreadable saved samples and retains the other discoveries", async () => {
  const { db, sqlite } = openSqlite(":memory:");
  try {
    await migrateWalkStorage(db);
    const store = walkStorage(db, "account");
    const sample = { latitude: 0, longitude: -0.00025, accuracy: 5, timestamp: 1000, sequence: 0, segment: 0 };
    await store.start("readable", 1000);
    await store.append("readable", sample);
    await store.start("retry", 1000);
    await store.append("retry", { ...sample, longitude: 0.00025 });
    let fail = true;
    const preview = createAccountWalkStore("account", async () => ({
      ...db,
      async all<T>(sql: string, ...values: (string | number)[]) {
        if (fail && sql.includes("FROM walk_sample") && values[1] === "retry") throw new Error("read failed");
        return db.all<T>(sql, ...values);
      },
    }));
    await preview.load();
    assert.deepEqual([...preview.getSnapshot().provisional], [startCell]);
    assert.equal(preview.getSnapshot().discoveryIncomplete, true);
    fail = false;
    const refresh = preview.refresh();
    assert.deepEqual([...preview.getSnapshot().provisional], [startCell]);
    await refresh;
    assert.deepEqual([...preview.getSnapshot().provisional].sort(), [startCell, endCell]);
    assert.equal(preview.getSnapshot().discoveryIncomplete, false);
  } finally {
    sqlite.close();
  }
});

test("a stale refresh cannot restore a discarded draft or its discoveries", async () => {
  const { db, sqlite } = openSqlite(":memory:");
  try {
    await migrateWalkStorage(db);
    const store = walkStorage(db, "account");
    await store.start("discard", 1000);
    await store.append("discard", {
      latitude: 0, longitude: -0.00025, accuracy: 5, timestamp: 1000, sequence: 0, segment: 0,
    });
    const readStarted = Promise.withResolvers<void>();
    const releaseRead = Promise.withResolvers<void>();
    let holdRead = false;
    const preview = createAccountWalkStore("account", async () => ({
      ...db,
      async all<T>(sql: string, ...values: (string | number)[]) {
        const rows = await db.all<T>(sql, ...values);
        if (holdRead && sql.includes("FROM walk_sample") && values[1] === "discard") {
          readStarted.resolve();
          await releaseRead.promise;
        }
        return rows;
      },
    }));
    await preview.load();
    assert.deepEqual([...preview.getSnapshot().provisional], [startCell]);
    holdRead = true;
    const stale = preview.refresh();
    await readStarted.promise;
    try {
      assert.equal(await preview.settle("discard", "discard"), true);
    } finally {
      releaseRead.resolve();
      await stale;
    }
    assert.deepEqual(preview.getSnapshot().drafts, []);
    assert.deepEqual([...preview.getSnapshot().provisional], []);
  } finally {
    sqlite.close();
  }
});
