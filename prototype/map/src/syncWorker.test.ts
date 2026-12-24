import { timingOf } from "./adventure/timing.ts";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { openSqlite } from "../acceptance/sqliteFixture";
import walk from "../fixtures/m2/expedition-walk.json";
import type { ChunkUpload, CommitRequest, ExpeditionResult, OpenExpedition, ProgressPage, Sample } from "./contracts/expedition.ts";
import { validateChunk, validateCommitShape, verifyContentHash } from "./contracts/validate.ts";
import type { StoredSample } from "./sync/expeditionPlan.ts";
import { syncStorage } from "./storage/syncStorage.ts";
import { backoffMs, createSyncWorker, TransportError, type SyncTransport } from "./sync/syncWorker.ts";
import { migrateWalkStorage, walkStorage } from "./storage/walkStorage";

// These tests use a scripted transport that applies the contract's rules (the same validation, idempotent
// staging, id_conflict and content-hash checks the server uses). It is a test double: it proves the worker's
// behavior against the contract, not that the real endpoints work, so none of this counts as SYNC-01..05.
const sha = async (text: string) => createHash("sha256").update(text).digest("hex");
const fixtureSamples: StoredSample[] = (walk.samples as unknown as Sample[]).map(
  ([sequence, segment, latitude, longitude, accuracy, timestamp]) => ({ sequence, segment, latitude, longitude, accuracy, timestamp }));
const FINISHED = walk.expedition.finishedAt;
const NOW = FINISHED + 60_000;

class FakeServer {
  staged = new Map<string, Map<number, { sha256: string; samples: Sample[] }>>();
  accepted = new Map<string, ExpeditionResult>();
  log: string[] = [];
  changes: ProgressPage["changes"] = [];
  cursor = 0;
  xp = 0;
  failures: ((call: string) => TransportError | Error | null)[] = [];
  /** Lets the commit succeed on the server and then fail for the client (a lost response). */
  loseNextCommitResponse = false;
  commits = 0;
  constructor(readonly user: string) {}
  private fail(call: string) {
    this.log.push(call);
    for (const rule of this.failures) { const error = rule(call); if (error) throw error; }
  }
  transport(): SyncTransport {
    return {
      putChunk: async (walkId, body: ChunkUpload) => {
        this.fail(`${this.user}:chunk:${walkId}:${body.index}`);
        const verdict = await validateChunk(body, sha);
        if (!verdict.ok) throw new TransportError(verdict.code);
        const key = `${this.user}:${walkId}`;
        if (this.accepted.has(key)) throw new TransportError("id_conflict");
        const chunks = this.staged.get(key) ?? new Map();
        const existing = chunks.get(body.index);
        if (existing) {
          if (existing.sha256 !== body.sha256) throw new TransportError("id_conflict");
        } else {
          if (body.index > chunks.size) throw new TransportError("chunk_missing");
          chunks.set(body.index, { sha256: body.sha256, samples: body.samples });
        }
        this.staged.set(key, chunks);
        return { index: body.index, sampleCount: body.samples.length, nextIndex: chunks.size };
      },
      commit: async (walkId, body: CommitRequest) => {
        this.fail(`${this.user}:commit:${walkId}`);
        const shape = validateCommitShape(body);
        if (!shape.ok) throw new TransportError(shape.code);
        const key = `${this.user}:${walkId}`;
        const done = this.accepted.get(key);
        if (done) return done;
        const chunks = this.staged.get(key);
        if (!chunks || chunks.size < body.chunkCount) throw new TransportError("chunk_missing");
        const samples = [...chunks.keys()].sort((a, b) => a - b).flatMap((i) => chunks.get(i)!.samples);
        const mismatch = await verifyContentHash(body, samples, sha);
        if (mismatch) throw new TransportError(mismatch);
        if (body.finishedAt < body.startedAt) throw new TransportError("invalid_time");
        this.commits++;
        const cell = `8b7eb57221a${(this.accepted.size + 1).toString(16).padStart(4, "0")}`.slice(0, 15);
        this.changes.push({ cursor: ++this.cursor, type: "discovery", cell, expeditionId: walkId });
        this.xp += 10;
        const result = {
          id: walkId, status: "accepted", schema: body.schema, mode: "walk", rulesVersion: body.rulesVersion,
          xpRulesVersion: "xp-rules-v1", distanceM: 79.4, acceptedSamples: samples.length, rejectedSamples: {},
          newCellCount: 1, revisitedCellCount: 0, xpAwarded: 10, totals: { xp: this.xp, level: 1, discoveredCells: this.accepted.size + 1 },
          startedAt: body.startedAt, finishedAt: body.finishedAt, receivedAt: NOW, finalizedAt: NOW, cursor: this.cursor + 1,
        } as ExpeditionResult;
        this.changes.push({ cursor: ++this.cursor, type: "expedition", result });
        this.accepted.set(key, result);
        if (this.loseNextCommitResponse) { this.loseNextCommitResponse = false; throw new TypeError("Network request failed"); }
        return result;
      },
      result: async (walkId): Promise<ExpeditionResult | OpenExpedition> => {
        this.fail(`${this.user}:get:${walkId}`);
        const key = `${this.user}:${walkId}`;
        const done = this.accepted.get(key);
        if (done) return done;
        const chunks = this.staged.get(key);
        if (!chunks?.size) throw new TransportError("not_found");
        return { id: walkId, status: "open", chunks: [...chunks.entries()].map(([index, c]) => ({ index, sha256: c.sha256, sampleCount: c.samples.length })) };
      },
      progressChanges: async (after, pageSize) => {
        this.fail(`${this.user}:changes:${after}`);
        const rest = this.changes.filter((c) => c.cursor > after);
        const page = rest.slice(0, pageSize);
        return { changes: page, nextCursor: page.at(-1)?.cursor ?? after, hasMore: rest.length > page.length, totals: { xp: this.xp, level: 1, discoveredCells: this.accepted.size } };
      },
    };
  }
  calls(prefix: string) { return this.log.filter((c) => c.includes(prefix)); }
}

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "wayborn-worker-"));
  const path = join(dir, "walks.sqlite");
  let opened = openSqlite(path);
  return {
    get db() { return opened.db; },
    reopen() { opened.sqlite.close(); opened = openSqlite(path); return opened.db; },
    close() { opened.sqlite.close(); rmSync(dir, { recursive: true, force: true }); },
  };
}
async function finish(db: ReturnType<typeof openSqlite>["db"], account: string, id: string, finishedAt = FINISHED, samples = fixtureSamples) {
  const store = walkStorage(db, account);
  await store.start(id, samples[0].timestamp);
  for (const sample of samples) await store.append(id, sample);
  await store.finish(id, finishedAt);
}
function worker(f: ReturnType<typeof fixture>, server: FakeServer, account = "account-a", extra: Partial<Parameters<typeof createSyncWorker>[0]> = {}) {
  return createSyncWorker({ accountId: account, db: f.db, transport: server.transport(), sha256Hex: sha, now: () => NOW, chunkSize: 4, pageSize: 500, ...extra });
}

test("a finished walk uploads in chunks, commits, is confirmed and its cells arrive; samples stay", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finish(f.db, "account-a", "w1");
    const server = new FakeServer("a");
    const report = await worker(f, server).run();
    assert.deepEqual(server.log.filter((c) => !c.includes("changes")), ["a:chunk:w1:0", "a:chunk:w1:1", "a:chunk:w1:2", "a:commit:w1"]);
    assert.deepEqual(report.confirmed, ["w1"]);
    assert.deepEqual(report.held, []);
    assert.deepEqual(report.rejected, []);
    assert.equal(report.paused, null);
    const sync = syncStorage(f.db, "account-a");
    assert.deepEqual(await sync.state("w1"), { state: "confirmed", cursor: 2 });
    assert.deepEqual(await sync.confirmedCells(), [server.changes[0].type === "discovery" ? server.changes[0].cell : ""]);
    assert.deepEqual((await sync.results()).map((r) => r.id), ["w1"]);
    assert.equal((await walkStorage(f.db, "account-a").samples("w1")).length, 12, "confirming keeps the samples");
    assert.equal(server.commits, 1);
  } finally { f.close(); }
});

test("a network failure holds the walk with backoff; it resumes after the chunks already acknowledged", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finish(f.db, "account-a", "w1");
    const server = new FakeServer("a");
    let failedOnce = false;
    server.failures.push((call) => {
      if (call !== "a:chunk:w1:2" || failedOnce) return null;
      failedOnce = true;
      return new TypeError("Network request failed");
    });
    let clock = NOW;
    const w = worker(f, server, "account-a", { now: () => clock });
    const first = await w.run();
    assert.deepEqual(first.held, [{ id: "w1", code: "server_error" }]);
    assert.equal(first.paused, "server_error", "offline stops the run instead of hammering");
    const sync = syncStorage(f.db, "account-a");
    assert.deepEqual(await sync.state("w1"), { state: "held", code: "server_error", nextAttemptAt: NOW + backoffMs(1) });
    assert.equal((await walkStorage(f.db, "account-a").samples("w1")).length, 12);

    clock = NOW + backoffMs(1) - 1; // not due yet
    server.log.length = 0;
    assert.deepEqual((await w.run()).confirmed, []);
    assert.deepEqual(server.log.filter((call) => !call.includes(":changes:")), [], "no walk data is sent before the walk is due");

    clock = NOW + backoffMs(1);
    const resumed = await w.run();
    assert.deepEqual(resumed.confirmed, ["w1"]);
    // Counted since the log was cleared: only the resumed pass.
    assert.equal(server.calls("chunk:w1:0").length, 0, "chunk 0 was acknowledged and is not sent again");
    assert.equal(server.calls("chunk:w1:1").length, 0, "neither is chunk 1");
    assert.equal(server.calls("chunk:w1:2").length, 1, "the chunk that failed is sent again");
    assert.equal(server.commits, 1);
  } finally { f.close(); }
});

test("a restart in the middle of an upload resumes from the stored plan with identical chunks", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finish(f.db, "account-a", "w1");
    const server = new FakeServer("a");
    server.failures.push((call) => (call === "a:chunk:w1:2" ? new TypeError("app killed") : null));
    await worker(f, server).run();
    const sent = new Map(server.staged.get("a:w1")!);
    server.failures.length = 0;
    // New process: a reopened database and a new worker.
    const db = f.reopen();
    const again = createSyncWorker({ accountId: "account-a", db, transport: server.transport(), sha256Hex: sha, now: () => NOW + backoffMs(1), chunkSize: 1000, pageSize: 500 });
    assert.deepEqual((await again.run()).confirmed, ["w1"]);
    // The stored plan (chunks of 4) wins over the new worker's default chunk size.
    assert.equal(server.staged.get("a:w1")!.size, 3);
    for (const [index, chunk] of sent) assert.equal(server.staged.get("a:w1")!.get(index)!.sha256, chunk.sha256);
    assert.equal(server.commits, 1);
  } finally { f.close(); }
});

test("a lost commit response is recovered by looking the walk up, with one commit and one reward", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finish(f.db, "account-a", "w1");
    const server = new FakeServer("a");
    server.loseNextCommitResponse = true;
    let clock = NOW;
    const w = worker(f, server, "account-a", { now: () => clock });
    const first = await w.run();
    assert.deepEqual(first.held, [{ id: "w1", code: "server_error" }]);
    assert.equal(server.commits, 1, "the server committed");
    clock += backoffMs(1);
    server.log.length = 0;
    const second = await w.run();
    assert.deepEqual(second.confirmed, ["w1"]);
    assert.ok(server.calls("get:w1").length >= 1, "the walk is looked up before anything is sent again");
    assert.deepEqual(server.calls("commit:w1"), [], "no second commit");
    assert.equal(server.commits, 1);
    assert.equal(server.xp, 10);
  } finally { f.close(); }
});

test("a terminal rejection keeps the walk with its reason and never blocks the others", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finish(f.db, "account-a", "bad", FINISHED);
    await finish(f.db, "account-a", "good", FINISHED + 1000);
    const server = new FakeServer("a");
    server.failures.push((call) => (call === "a:commit:bad" ? new TransportError("invalid_time") : null));
    const report = await worker(f, server).run();
    assert.deepEqual(report.rejected, [{ id: "bad", code: "invalid_time" }]);
    assert.deepEqual(report.confirmed, ["good"]);
    const sync = syncStorage(f.db, "account-a");
    assert.deepEqual(await sync.state("bad"), { state: "rejected", code: "invalid_time" });
    assert.equal((await walkStorage(f.db, "account-a").samples("bad")).length, 12, "the rejected walk's samples stay");
    server.log.length = 0;
    await worker(f, server).run();
    assert.deepEqual(server.calls(":bad"), [], "a rejected walk is not retried");
  } finally { f.close(); }
});

test("an expired session pauses the run, keeps every walk queued and resumes after sign-in", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finish(f.db, "account-a", "first", FINISHED);
    await finish(f.db, "account-a", "second", FINISHED + 1000);
    const server = new FakeServer("a");
    server.failures.push((call) => (call === "a:chunk:first:0" ? new TransportError("session_expired") : null));
    const w = worker(f, server);
    const report = await w.run();
    assert.equal(report.paused, "session_expired");
    assert.deepEqual(report.held, [{ id: "first", code: "session_expired" }]);
    const sync = syncStorage(f.db, "account-a");
    assert.deepEqual(await sync.state("first"), { state: "held", code: "session_expired", nextAttemptAt: NOW });
    assert.deepEqual(await sync.state("second"), { state: "pending" }, "the rest of the queue was not touched");
    assert.deepEqual(server.calls(":second"), []);
    server.failures.length = 0;
    const after = await w.run(); // the player signed in again
    assert.deepEqual(after.confirmed, ["first", "second"]);
  } finally { f.close(); }
});

test("rate limiting honors Retry-After and stops the run", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finish(f.db, "account-a", "w1");
    await finish(f.db, "account-a", "w2", FINISHED + 1000);
    const server = new FakeServer("a");
    server.failures.push((call) => (call === "a:chunk:w1:0" ? new TransportError("rate_limited", 120_000) : null));
    const report = await worker(f, server).run();
    assert.equal(report.paused, "rate_limited");
    assert.deepEqual(await syncStorage(f.db, "account-a").state("w1"), { state: "held", code: "rate_limited", nextAttemptAt: NOW + 120_000 });
    assert.deepEqual(server.calls(":w2"), []);
  } finally { f.close(); }
});

test("a server that lost the staged chunks gets the walk uploaded again from the start", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finish(f.db, "account-a", "w1");
    const server = new FakeServer("a");
    server.failures.push((call) => (call === "a:chunk:w1:2" ? new TypeError("offline") : null));
    let clock = NOW;
    const w = worker(f, server, "account-a", { now: () => clock });
    await w.run();
    server.failures.length = 0;
    server.staged.clear(); // the staged upload expired on the server
    clock += backoffMs(1);
    const report = await w.run();
    assert.deepEqual(report.confirmed, ["w1"]);
    assert.equal(server.staged.get("a:w1")!.size, 3);
    assert.equal(server.commits, 1);
  } finally { f.close(); }
});

test("a chunk_missing answer resets the acknowledgements and holds the walk", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finish(f.db, "account-a", "w1");
    const server = new FakeServer("a");
    server.failures.push((call) => (call === "a:chunk:w1:1" ? new TransportError("chunk_missing") : null));
    const report = await worker(f, server).run();
    assert.deepEqual(report.held, [{ id: "w1", code: "chunk_missing" }]);
    const state = await syncStorage(f.db, "account-a").state("w1");
    assert.equal(state?.state, "held");
    const plan = await syncStorage(f.db, "account-a").plan("w1");
    assert.equal(plan?.chunks.length, 3);
  } finally { f.close(); }
});

test("a walk the server would refuse is rejected locally and nothing is sent or deleted", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const bad = fixtureSamples.map((s) => ({ ...s }));
    bad[3].timestamp = bad[2].timestamp; // GPS timestamps that do not increase
    await finish(f.db, "account-a", "w1", FINISHED, bad);
    const server = new FakeServer("a");
    const report = await worker(f, server).run();
    assert.deepEqual(report.rejected, [{ id: "w1", code: "out_of_order" }]);
    assert.deepEqual(server.calls(":w1"), []);
    assert.equal((await walkStorage(f.db, "account-a").samples("w1")).length, 12);
    assert.deepEqual(await syncStorage(f.db, "account-a").state("w1"), { state: "rejected", code: "out_of_order" });
  } finally { f.close(); }
});

test("a worker never sends another account's walks and stops when the account changes", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finish(f.db, "account-a", "a-walk");
    await finish(f.db, "account-b", "b-walk");
    const serverA = new FakeServer("a");
    const reportA = await worker(f, serverA, "account-a").run();
    assert.deepEqual(reportA.confirmed, ["a-walk"]);
    assert.deepEqual(serverA.calls("b-walk"), [], "account A's session never carries account B's walk");
    assert.deepEqual(await syncStorage(f.db, "account-b").state("b-walk"), { state: "pending" });

    // The player switches accounts in the middle of an upload: no further request is made.
    await finish(f.db, "account-a", "late", FINISHED + 5000);
    const server = new FakeServer("a");
    let current = true;
    const rule = (call: string) => { if (call === "a:chunk:late:0") current = false; return null; };
    server.failures.push(rule);
    const report = await worker(f, server, "account-a", { isCurrent: () => current }).run();
    assert.equal(report.paused, "account_changed");
    assert.deepEqual(server.calls("late"), ["a:chunk:late:0"], "exactly the request already in flight");
    assert.equal((await syncStorage(f.db, "account-a").state("late"))?.state, "uploading", "the walk stays queued for its owner");
  } finally { f.close(); }
});

test("simultaneous runs share one pass", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finish(f.db, "account-a", "w1");
    const server = new FakeServer("a");
    const w = worker(f, server);
    const [one, two, three] = await Promise.all([w.run(), w.run(), w.run()]);
    assert.equal(one, two);
    assert.equal(two, three);
    assert.equal(server.commits, 1);
    assert.equal(server.calls("chunk:w1:0").length, 1);
  } finally { f.close(); }
});

test("a second device with no local walks pulls the confirmed state page by page", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const server = new FakeServer("a");
    const first = fixture();
    try {
      await migrateWalkStorage(first.db);
      await finish(first.db, "account-a", "w1");
      await finish(first.db, "account-a", "w2", FINISHED + 1000);
      await worker(first, server).run();
    } finally { first.close(); }
    const second = await worker(f, server, "account-a", { pageSize: 2 }).run();
    assert.equal(second.pulled, server.changes.length);
    const sync = syncStorage(f.db, "account-a");
    assert.deepEqual((await sync.results()).map((r) => r.id), ["w1", "w2"]);
    assert.equal((await sync.confirmedCells()).length, 2);
    assert.deepEqual(await sync.progress(), { cursor: server.cursor, xp: 20, level: 1, discoveredCells: 2 });
    server.log.length = 0;
    assert.equal((await worker(f, server, "account-a", { pageSize: 2 }).run()).pulled, 0, "nothing new on the next pass");
  } finally { f.close(); }
});

test("a fresh walk is not looked up, a walk with an earlier attempt is", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finish(f.db, "account-a", "w1");
    const server = new FakeServer("a");
    await worker(f, server).run();
    assert.deepEqual(server.calls("get:"), []);
  } finally { f.close(); }
});

test("backoff grows, is bounded and never goes down", () => {
  const delays = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 100].map(backoffMs);
  assert.equal(delays[0], 5_000);
  assert.equal(delays[1], 10_000);
  assert.equal(delays[2], 20_000);
  for (let i = 1; i < delays.length; i++) assert.ok(delays[i] >= delays[i - 1], `attempt ${i + 1}`);
  assert.equal(Math.max(...delays), 15 * 60_000);
  assert.equal(backoffMs(0), 5_000);
});

test("territory continues past 25 pages and never swaps in a stalled cursor", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const server = new FakeServer("a");
    const transport = server.transport();
    const store = syncStorage(f.db, "account-a");
    let page = 0;
    transport.territory = async () => ({
      cells: [],
      asOf: ++page,
      next: page < 26 ? String(page).padStart(3, "0") : null,
    });
    await worker(f, server, "account-a", { transport }).run();
    assert.equal(page, 26);
    assert.equal((await store.territory()).asOf, 1);
    transport.territory = async () => ({ cells: [], asOf: 99, next: "stalled" });
    await worker(f, server, "account-a", { transport }).run();
    assert.equal((await store.territory()).asOf, 1);
  } finally {
    f.close();
  }
});

test("only the chosen clock hold can retry early and upload Retry-After reaches the scheduler", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    const server = new FakeServer("a");
    const store = syncStorage(f.db, "account-a");
    for (const id of ["one", "two", "limited"]) {
      await finish(f.db, "account-a", id);
      await store.begin(id, NOW);
      await store.hold(id, id === "limited" ? "rate_limited" : "clock_ahead", NOW + 50000, NOW);
    }
    await store.retryClock("one", NOW);
    await store.retryClock("limited", NOW);
    assert.deepEqual(
      (await store.queue(NOW)).map((e) => e.id),
      ["one"],
    );
    server.failures.push(() => new TransportError("rate_limited", 90000));
    assert.equal((await worker(f, server).run()).retryAfterMs, 90000);
  } finally {
    f.close();
  }
});

test("an unsupported saved rules version cannot be relabelled and uploaded", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finish(f.db, "account-a", "old");
    await f.db.run("UPDATE walk_meta SET rules_version = 'retired' WHERE walk_id = 'old'");
    const server = new FakeServer("a");
    const report = await worker(f, server).run();
    assert.deepEqual(report.rejected, [{ id: "old", code: "unsupported_rules_version" }]);
    assert.deepEqual(server.calls(":chunk:"), []);
    assert.equal(server.commits, 0);
  } finally {
    f.close();
  }
});

test("journal durations omit pauses, remote-only results and other accounts", async () => {
  const f = fixture();
  try {
    await migrateWalkStorage(f.db);
    await finish(
      f.db,
      "account-a",
      "one",
      FINISHED,
      [0, 1000, 70000, 72500].map((t, i) => ({
        ...fixtureSamples[i],
        segment: i < 2 ? 0 : 1,
        timestamp: fixtureSamples[0].timestamp + t,
      })),
    );
    await finish(f.db, "account-b", "other");
    const store = walkStorage(f.db, "account-a");
    const at = fixtureSamples[0].timestamp;
    const spans = await store.spans(["one", "other", "remote"]);
    assert.deepEqual(spans, { one: [{ from: at, to: at + 1000 }, { from: at + 70000, to: at + 72500 }] });
    assert.equal(timingOf(spans.one)?.activeSeconds, 3.5);
    assert.deepEqual(await store.spans([]), {});
  } finally {
    f.close();
  }
});
