// STORE-05 and STORE-06: an adventure whose app was closed goes on as the same adventure, for 3 hours (real SQLite).
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openSqlite } from "./sqliteFixture";
import { foregroundWalk, idleWalk } from "../src/adventure/foregroundWalk";
import { canContinue, restoreSession } from "../src/adventure/interrupted";
import { summarizeSamples } from "../src/adventure/adventureSummary";
import { createWalkRecorder } from "../src/adventure/walkRecorder";
import { createAccountWalkStore } from "../src/storage/accountWalkStore";
import { migrateWalkStorage, walkStorage } from "../src/storage/walkStorage";

const HOUR = 3_600_000;
const START = Date.UTC(2026, 11, 25, 9);
const fix = (latitude: number, seconds: number) =>
  ({ type: "fix", fix: { latitude, longitude: 14, accuracy: 5, timestamp: START + seconds * 1000 } }) as const;
const inMetres = (meters: number, low: number, high: number) => assert.ok(meters > low && meters < high, `${meters} m`);

function player(db: Parameters<typeof walkStorage>[0], now: () => number, ids: string[]) {
  const recorder = createWalkRecorder(walkStorage(db, "account-a"), { newId: () => ids.shift()!, now, capture: () => true });
  let state = idleWalk;
  return {
    recorder,
    get state() { return state; },
    do(...actions: Parameters<typeof foregroundWalk>[1][]) {
      for (const action of actions) {
        const next = foregroundWalk(state, action);
        recorder.observe(state, next);
        state = next;
      }
    },
  };
}

export async function exerciseContinuedAdventure() {
  const dir = mkdtempSync(join(tmpdir(), "wayborn-continue-"));
  const path = join(dir, "walks.sqlite");
  let { sqlite, db } = openSqlite(path);
  try {
    await migrateWalkStorage(db);
    const first = player(db, () => START, ["run-1"]);
    // About 22 m of a run in 10 s, then the process is killed.
    first.do({ type: "start", mode: "run" }, fix(46, 0), fix(46.0001, 5), fix(46.0002, 10));
    await first.recorder.settled();
    sqlite.close();

    ({ sqlite, db } = openSqlite(path));
    await migrateWalkStorage(db);
    const store = walkStorage(db, "account-a");
    const second = player(db, () => START + 2 * HOUR + 20_000, ["never-used"]);
    const samples = await store.samples("run-1");
    const { mode } = await store.meta("run-1");
    const restored = restoreSession(samples, mode)!;
    second.do({ type: "restore", session: restored });
    assert.equal(second.state.phase, "interrupted");
    assert.equal(second.state.mode, "run");
    assert.equal(second.state.track.elapsed, 10);
    inMetres(second.state.track.meters, 22, 23);
    const before = second.state.discovery.cells;
    assert.equal(second.recorder.adopt("run-1", samples.at(-1)!.timestamp), true);
    assert.equal(second.recorder.adopt("other", 0), false); // one adventure at a time

    // Two hours later and about 1.1 km further on: a fresh segment, nothing in between.
    second.do({ type: "start", mode: "cycle" });
    assert.equal(second.state.phase, "waiting");
    second.do(fix(46.01, 2 * 3600), fix(46.0101, 2 * 3600 + 5));
    assert.equal(second.state.mode, "run");
    inMetres(second.state.track.meters, 33, 34);
    assert.ok([...before].every((cell) => second.state.discovery.cells.has(cell)));
    assert.ok(second.state.discovery.cells.size <= before.size + 2, "no cell between the two places");
    await second.recorder.finish();
    second.do({ type: "finish" });

    assert.deepEqual(await store.drafts(), []);
    assert.deepEqual(await store.pending(), [{ id: "run-1", finishedAt: START + 2 * HOUR + 20_000 }]);
    const all = await store.samples("run-1");
    assert.deepEqual(all.map((s) => [s.sequence, s.segment]), [[0, 0], [1, 0], [2, 0], [3, 1], [4, 1]]);
    assert.deepEqual(await store.meta("run-1"), { mode: "run", rulesVersion: "h3-run-segments-v1" });
    assert.equal(await store.captureRules("run-1"), "capture-rules-v4");
    // What the server and every list compute from the stored samples agrees with the screen.
    const summary = summarizeSamples(all, "run")!;
    assert.equal(summary.activeSeconds, 15);
    inMetres(summary.meters, 33, 34);
    assert.deepEqual([...second.state.discovery.cells].sort(), summary.cells);
  } finally {
    sqlite.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

export async function exerciseContinueLimit() {
  const now = START;
  assert.equal(canContinue(now, now), true);
  assert.equal(canContinue(now - 3 * HOUR, now), true);
  assert.equal(canContinue(now - 3 * HOUR - 1000, now), false);
  // GPS time may run a little ahead of the phone's clock; a clock set back can never catch up with the recording.
  assert.equal(canContinue(now + 30_000, now), true);
  assert.equal(canContinue(now + 10 * 60_000, now), false);
  assert.equal(canContinue(null, now), false);
  assert.equal(restoreSession([], "walk"), null);

  const dir = mkdtempSync(join(tmpdir(), "wayborn-continue-limit-"));
  const { sqlite, db } = openSqlite(join(dir, "walks.sqlite"));
  try {
    await migrateWalkStorage(db);
    const store = walkStorage(db, "account-a");
    const sample = (sequence: number, timestamp: number) => ({ sequence, segment: 0, latitude: 46 + sequence * 0.0001, longitude: 14, accuracy: 5, timestamp });
    const yesterday = now - 24 * HOUR;
    await store.start("old", yesterday, "walk");
    await store.append("old", sample(0, yesterday));
    await store.append("old", sample(1, yesterday + 10_000));
    await store.start("empty", now, "walk");
    await store.start("other-rules", now, "walk");
    await store.append("other-rules", sample(0, now));
    sqlite.exec("UPDATE walk_meta SET rules_version = 'h3-walk-segments-v0' WHERE walk_id = 'other-rules'");
    const account = createAccountWalkStore("account-a", async () => db);
    await account.load();
    const ended = Object.fromEntries(account.getSnapshot().drafts.map((d) => [d.id, d.endedAt]));
    // What cannot be replayed has no time to continue from, so it can only be saved or discarded.
    assert.deepEqual(ended, { old: yesterday + 10_000, empty: null, "other-rules": null });
    assert.equal(await account.settle("recover", "old"), true);
    assert.deepEqual(await store.pending(), [{ id: "old", finishedAt: yesterday + 10_000 }]);
  } finally {
    sqlite.close();
    rmSync(dir, { recursive: true, force: true });
  }
}
