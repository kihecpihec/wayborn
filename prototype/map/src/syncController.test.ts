import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { openSqlite } from "../acceptance/sqliteFixture";
import walk from "../fixtures/m2/expedition-walk.json";
import type { ExpeditionResult, Sample } from "./contracts/expedition.ts";
import type { StoredSample } from "./sync/expeditionPlan.ts";
import { createSyncController } from "./sync/syncController.ts";
import { syncStorage } from "./storage/syncStorage.ts";
import { TransportError, type SyncTransport } from "./sync/syncWorker.ts";
import { migrateWalkStorage, walkStorage } from "./storage/walkStorage";

// The transports here are minimal test doubles: they check the controller's decisions (when to run,
// when to retry, what to report), not that any real endpoint works.
const sha = async (text: string) => createHash("sha256").update(text).digest("hex");
const samples: StoredSample[] = (walk.samples as unknown as Sample[]).map(
  ([sequence, segment, latitude, longitude, accuracy, timestamp]) => ({ sequence, segment, latitude, longitude, accuracy, timestamp }));
const T0 = walk.expedition.finishedAt + 60_000;

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "wayborn-controller-"));
  const { sqlite, db } = openSqlite(join(dir, "walks.sqlite"));
  return { db, close() { sqlite.close(); rmSync(dir, { recursive: true, force: true }); } };
}
async function finished(db: ReturnType<typeof openSqlite>["db"], id: string, account = "account-a") {
  const store = walkStorage(db, account);
  await store.start(id, samples[0].timestamp);
  for (const sample of samples) await store.append(id, sample);
  await store.finish(id, walk.expedition.finishedAt);
}
function transport(behavior: { failChunks?: () => Error | null } = {}): SyncTransport & { calls: string[] } {
  const calls: string[] = [];
  let cursor = 0;
  return {
    calls,
    async putChunk(id, body) {
      calls.push(`chunk:${id}:${body.index}`);
      const error = behavior.failChunks?.();
      if (error) throw error;
      return { index: body.index, sampleCount: body.samples.length, nextIndex: body.index + 1 };
    },
    async commit(id, body) {
      calls.push(`commit:${id}`);
      cursor += 1;
      return { id, status: "accepted", schema: body.schema, mode: "walk", rulesVersion: body.rulesVersion, xpRulesVersion: "xp-rules-v1",
        distanceM: 1, acceptedSamples: body.sampleCount, rejectedSamples: {}, newCellCount: 0, revisitedCellCount: 0, xpAwarded: 0,
        totals: { xp: 0, level: 1, discoveredCells: 0 }, startedAt: body.startedAt, finishedAt: body.finishedAt, receivedAt: T0,
        finalizedAt: T0, cursor } as ExpeditionResult;
    },
    async result() { throw new TransportError("not_found"); },
    async progressChanges(after) { calls.push(`changes:${after}`); return { changes: [], nextCursor: after, hasMore: false, totals: { xp: 0, level: 1, discoveredCells: 0 } }; },
  };
}
type Timer = { fn: () => void; ms: number; cleared: boolean };
function timers() {
  const list: Timer[] = [];
  return {
    list,
    setTimer: (fn: () => void, ms: number) => { const t = { fn, ms, cleared: false }; list.push(t); return t; },
    clearTimer: (handle: unknown) => { (handle as Timer).cleared = true; },
    active: () => list.filter((t) => !t.cleared),
  };
}
function controller(f: ReturnType<typeof fixture>, over: Partial<Parameters<typeof createSyncController>[0]> = {}) {
  const clock = { now: T0 };
  const t = timers();
  const c = createSyncController({
    accountId: "account-a", openDatabase: async () => f.db, getTransport: () => null, sha256Hex: sha,
    isCurrent: () => true, now: () => clock.now, setTimer: t.setTimer, clearTimer: t.clearTimer, ...over,
  });
  return { c, clock, t };
}

test("without a transport nothing runs and the controller says syncing is not available", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finished(f.db, "w1");
    const { c } = controller(f);
    for (const reason of ["signed-in", "finished", "manual", "foreground"] as const) assert.equal(await c.trigger(reason), null, reason);
    assert.equal(c.getSnapshot().availability, "unavailable");
    assert.equal(c.getSnapshot().running, false);
    assert.deepEqual(await syncStorage(f.db, "account-a").state("w1"), { state: "pending" }, "the walk is untouched");
  } finally { f.close(); }
});

test("without durable storage (the browser) syncing is not available", async () => {
  const { c } = controller({ db: null as never, close() {} }, { openDatabase: async () => null, getTransport: () => transport() });
  assert.equal(await c.trigger("manual"), null);
  assert.equal(c.getSnapshot().availability, "unavailable");
});

test("a trigger runs the worker once and reports the result to subscribers", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finished(f.db, "w1");
    const server = transport();
    const { c } = controller(f, { getTransport: () => server });
    const seen: boolean[] = [];
    c.subscribe(() => seen.push(c.getSnapshot().running));
    const report = await c.trigger("finished");
    assert.deepEqual(report?.confirmed, ["w1"]);
    assert.equal(c.getSnapshot().availability, "available");
    assert.equal(c.getSnapshot().running, false);
    assert.equal(c.getSnapshot().lastRunAt, T0);
    assert.deepEqual(c.getSnapshot().lastReport?.confirmed, ["w1"]);
    assert.deepEqual(seen.slice(0, 1), [true], "subscribers see the run start");
    assert.equal(seen.at(-1), false, "and finish");
    assert.deepEqual(await syncStorage(f.db, "account-a").state("w1"), { state: "confirmed", cursor: 1 });
    // Simultaneous triggers share one pass.
    await finished(f.db, "w2");
    server.calls.length = 0;
    const [one, two] = await Promise.all([c.trigger("manual"), c.trigger("finished")]);
    assert.equal(one, two);
    assert.equal(server.calls.filter((call) => call.startsWith("commit")).length, 1);
  } finally { f.close(); }
});

test("foreground triggers are throttled; finishing, signing in and a manual sync always run", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const server = transport();
    const { c, clock } = controller(f, { getTransport: () => server });
    assert.notEqual(await c.trigger("foreground"), null, "the first foreground run happens");
    clock.now += 29_999;
    assert.equal(await c.trigger("foreground"), null, "too soon after the last run");
    assert.notEqual(await c.trigger("manual"), null);
    assert.notEqual(await c.trigger("finished"), null);
    assert.notEqual(await c.trigger("signed-in"), null);
    clock.now += 30_000;
    assert.notEqual(await c.trigger("foreground"), null, "after 30 seconds it runs again");
  } finally { f.close(); }
});

test("a held walk is retried when it is due, and an expired session is left for the next sign-in", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finished(f.db, "w1");
    let failing: Error | null = new TypeError("offline");
    const server = transport({ failChunks: () => failing });
    const { c, clock, t } = controller(f, { getTransport: () => server });
    const first = await c.trigger("finished");
    assert.equal(first?.paused, "server_error");
    assert.equal(t.active().length, 1, "one retry is scheduled");
    assert.equal(t.active()[0].ms, 5000, "after the walk's own backoff");

    failing = null;
    clock.now += 5000;
    const due = t.active()[0];
    due.cleared = true; // a timer that has fired is gone
    due.fn();
    await new Promise((resolve) => setImmediate(resolve));
    await c.trigger("manual"); // joins or follows the retry run
    assert.deepEqual(await syncStorage(f.db, "account-a").state("w1"), { state: "confirmed", cursor: 1 });
    assert.equal(t.active().length, 0, "nothing left to retry");

    // An expired session is not retried by a timer: it waits for the next sign-in.
    await finished(f.db, "w2");
    failing = new TransportError("session_expired");
    const expired = await c.trigger("manual");
    assert.equal(expired?.paused, "session_expired");
    assert.equal(t.active().length, 0);
  } finally { f.close(); }
});

test("disposing stops timers and ignores later triggers", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finished(f.db, "w1");
    const server = transport({ failChunks: () => new TypeError("offline") });
    const { c, t } = controller(f, { getTransport: () => server });
    await c.trigger("finished");
    assert.equal(t.active().length, 1);
    c.dispose();
    assert.equal(t.active().length, 0);
    server.calls.length = 0;
    assert.equal(await c.trigger("manual"), null);
    assert.deepEqual(server.calls, []);
  } finally { f.close(); }
});

test("a controller whose account is no longer current does nothing", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finished(f.db, "w1");
    const server = transport();
    let current = false;
    const { c } = controller(f, { getTransport: () => server, isCurrent: () => current });
    assert.equal(await c.trigger("manual"), null);
    assert.deepEqual(server.calls, []);
    current = true;
    assert.notEqual(await c.trigger("manual"), null);
  } finally { f.close(); }
});

test("an unexpected failure is reported without crashing and the controller stays usable", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    let broken = true;
    const { c } = controller(f, {
      getTransport: () => transport(),
      openDatabase: async () => {
        if (broken) throw new Error("disk full");
        return f.db;
      },
    });
    assert.equal(await c.trigger("manual"), null);
    assert.match(c.getSnapshot().error, /adventures are safe on this device/i);
    assert.equal(c.getSnapshot().running, false);
    broken = false;
    assert.notEqual(await c.trigger("manual"), null);
    assert.equal(c.getSnapshot().error, "");
  } finally { f.close(); }
});

test("a failed progress download with an empty queue retries automatically with bounded backoff", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const server = transport();
    let offline = true;
    server.progressChanges = async (after) => {
      if (offline) throw new TypeError("offline");
      return { changes: [], nextCursor: after, hasMore: false, totals: { xp: 0, level: 1, discoveredCells: 0 } };
    };
    const { c, clock, t } = controller(f, { getTransport: () => server });
    await c.trigger("signed-in");
    assert.equal(t.active().length, 1, "a second device without local walks still needs progress retries");
    assert.equal(t.active()[0].ms, 5000);
    clock.now += 5000;
    await c.trigger("manual");
    assert.equal(t.active().length, 1);
    assert.equal(t.active()[0].ms, 10000);
    offline = false;
    const due = t.active()[0]; due.cleared = true; due.fn();
    await c.trigger("manual");
    assert.equal(c.getSnapshot().lastReport?.paused, null);
    assert.equal(t.active().length, 0);
    c.dispose();
  } finally { f.close(); }
});

test("finishing a walk during a progress pass schedules a subsequent upload without another user action", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const server = transport();
    const original = server.progressChanges;
    let release!: () => void;
    let entered!: () => void;
    const waiting = new Promise<void>(resolve => { entered = resolve; });
    const gate = new Promise<void>(resolve => { release = resolve; });
    let first = true;
    server.progressChanges = async (...args) => {
      if (first) { first = false; entered(); await gate; }
      return original(...args);
    };
    const { c } = controller(f, { getTransport: () => server });
    const opening = c.trigger("signed-in");
    await waiting;
    await finished(f.db, "late-walk");
    const finishing = c.trigger("finished");
    release();
    await Promise.all([opening, finishing]);
    const state = await syncStorage(f.db, "account-a").state("late-walk");
    assert.ok(state);
    assert.equal(state.state, "confirmed");
    assert.equal(server.calls.filter(call => call === "commit:late-walk").length, 1);
    c.dispose();
  } finally { f.close(); }
});

test("a restored sign-in during an expired-session pass is not lost", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const server = transport();
    const original = server.progressChanges;
    let release!: () => void; let entered!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    const waiting = new Promise<void>(resolve => { entered = resolve; });
    let first = true;
    server.progressChanges = async (...args) => {
      if (first) { first = false; entered(); await gate; throw new TransportError("session_expired"); }
      return original(...args);
    };
    const { c } = controller(f, { getTransport: () => server });
    const initial = c.trigger("signed-in"); await waiting;
    const resumed = c.trigger("signed-in"); release();
    await Promise.all([initial, resumed]);
    assert.equal(c.getSnapshot().lastReport?.paused, null);
    c.dispose();
  } finally { f.close(); }
});
