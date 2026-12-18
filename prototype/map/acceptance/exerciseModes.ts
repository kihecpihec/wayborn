// M3 acceptance: Walk, Run and Cycle (MODE-01..09, CYCLING-01) and the saved specialization
// (SPECIALIZATION-01..03). Expected values are the scenarios' own and independent geometry: a point
// 0.00005 degrees of longitude from the previous one on the equator is 5.56 m away (one degree is
// 111.19 km), so one such step per second is 5.56 m/s, above walking's 4 m/s limit and below
// running's 8 m/s; 0.00009 degrees per second is 10.0 m/s, above running's limit and below cycling's 15.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { ActivityMode, ExpeditionResult, Sample } from "../src/contracts/expedition.ts";
import { fixture } from "./exerciseSubmission.ts";
import { chunkBody, planExpedition } from "../src/sync/expeditionPlan.ts";
import { TransportError, createSyncWorker } from "../src/sync/syncWorker.ts";
import { createSubmissionTransport } from "../src/sync/submissionTransport.ts";
import { migrateWalkStorage, walkStorage } from "../src/storage/walkStorage.ts";
import { syncStorage } from "../src/storage/syncStorage.ts";
import { openSqlite } from "./sqliteFixture.ts";
import { foregroundWalk, idleWalk } from "../src/adventure/foregroundWalk.ts";
import { defaultModeFor, modeStat } from "../src/activityMode.ts";
import { readAccountSpecialization, uploadAccountSpecialization } from "../src/specialization/account.ts";
import { effectiveSpecialization, newestSpecialization } from "../src/specialization/state.ts";
import { nextOnboardingStep } from "../src/entry/onboardingState.ts";

const sha = async (text: string) => createHash("sha256").update(text).digest("hex");
const at = Date.UTC(2026, 11, 4, 10);

/** Straight equatorial trace, one fix per second, `step` degrees of longitude apart. */
function trace(count: number, step: number, start = at): Sample[] {
  return Array.from({ length: count }, (_, k): Sample => [k, 0, 0, Number((k * step).toFixed(7)), 5, start + k * 1000]);
}
/** 5.56 m/s: faster than walking allows, within running. */
const running = trace(8, 0.00005);
/** 10.0 m/s: faster than running allows, within cycling. */
const cycling = trace(10, 0.00009);

async function rejects(call: Promise<unknown>, code: string) {
  await assert.rejects(call, (error: unknown) => error instanceof TransportError && error.code === code);
}

type Fixture = Awaited<ReturnType<typeof fixture>>;
const fresh = () => crypto.randomUUID();

/** Submits a whole trace as one chunk and commits it under `mode`; returns the stored result. */
async function submit(f: Fixture, points: Sample[], mode: ActivityMode, id = fresh()) {
  await f.chunk(0, points, id, mode);
  const rulesVersion = { walk: "h3-walk-segments-v1", run: "h3-run-segments-v1", cycle: "h3-cycle-segments-v1" }[mode] as never;
  return f.commit({ mode, rulesVersion }, id, points);
}

async function totalXp(f: Fixture) {
  return (await f.transport.progressChanges(0, 1000)).totals.xp;
}

export async function exerciseModeSubmission(scenario: { id: string }) {
  const f = await fixture();
  try {
    switch (scenario.id) {
      case "MODE-01": {
        // The same 5.56 m/s trace: walking rejects the movement, running counts all of it.
        const walked = await submit(f, running, "walk");
        assert.equal(walked.mode, "walk");
        assert.equal(walked.distanceM, 0);
        assert.ok((walked.rejectedSamples.jump ?? 0) >= 1, "walking rejects the disallowed movement");
        assert.ok(walked.acceptedSamples < running.length);
        const ran = await submit(f, running, "run");
        assert.equal(ran.mode, "run");
        assert.equal(ran.rulesVersion, "h3-run-segments-v1");
        assert.equal(ran.acceptedSamples, running.length);
        assert.deepEqual(ran.rejectedSamples, {});
        assert.ok(ran.distanceM > 38.5 && ran.distanceM < 39.5, `7 steps of 5.56 m, got ${ran.distanceM}`);
        break;
      }
      case "CYCLING-01": {
        for (const mode of ["walk", "run"] as const) {
          const result = await submit(f, cycling, mode);
          assert.equal(result.distanceM, 0, `${mode} rejects 10 m/s`);
          assert.ok((result.rejectedSamples.jump ?? 0) >= 1);
        }
        const rode = await submit(f, cycling, "cycle");
        assert.equal(rode.mode, "cycle");
        assert.equal(rode.rulesVersion, "h3-cycle-segments-v1");
        assert.equal(rode.acceptedSamples, cycling.length);
        assert.ok(rode.distanceM > 89.5 && rode.distanceM < 90.7, `9 steps of 10.0 m, got ${rode.distanceM}`);
        break;
      }
      case "MODE-02": {
        const before = await totalXp(f);
        const id = fresh();
        const body = (mode: string) => ({
          schema: "wayborn.expedition.v1", index: 0, firstSequence: 0, samples: running, sha256: "a".repeat(64), mode,
        });
        // An unknown mode is refused at the chunk and at the commit, and nothing is rewarded.
        const chunk = await f.raw(`${id}/chunks/0`, "PUT", body("hover"));
        assert.equal(chunk.status, 422);
        assert.equal((await chunk.json()).error.code, "unsupported_mode");
        const commit = await f.raw(`${id}/commit`, "POST", {
          schema: "wayborn.expedition.v1", mode: "hover", rulesVersion: "h3-walk-segments-v1", startedAt: at,
          finishedAt: at + 7000, sampleCount: 8, chunkCount: 1, contentHash: "a".repeat(64),
        });
        assert.equal(commit.status, 422);
        assert.equal((await commit.json()).error.code, "unsupported_mode");
        await rejects(f.transport.result(id), "not_found");
        assert.equal(await totalXp(f), before);
        break;
      }
      case "MODE-04": {
        const id = fresh();
        await f.chunk(0, running, id, "run");
        // A conflicting commit under the same id changes nothing: not the mode, not the staged chunks.
        await rejects(f.commit({ mode: "walk", rulesVersion: "h3-walk-segments-v1" }, id, running), "id_conflict");
        await rejects(f.chunk(0, running, id, "walk"), "id_conflict");
        const accepted = await f.commit({ mode: "run", rulesVersion: "h3-run-segments-v1" }, id, running);
        assert.equal(accepted.mode, "run");
        const xp = await totalXp(f);
        // After acceptance a retry in another mode is refused and the stored result is unchanged.
        await rejects(f.commit({ mode: "cycle", rulesVersion: "h3-cycle-segments-v1" }, id, running), "id_conflict");
        await rejects(f.commit({ mode: "walk", rulesVersion: "h3-walk-segments-v1" }, id, running), "id_conflict");
        const stored = (await f.transport.result(id)) as ExpeditionResult;
        assert.equal(stored.mode, "run");
        assert.deepEqual(stored, accepted);
        assert.equal(await totalXp(f), xp);
        // The same retry in the recorded mode returns the identical result.
        assert.deepEqual(await f.commit({ mode: "run", rulesVersion: "h3-run-segments-v1" }, id, running), accepted);
        break;
      }
      case "MODE-06": {
        // A mode is never paired with another mode's rules version, and an old chunk without a mode is a walk.
        const id = fresh();
        await rejects(f.commit({ mode: "run", rulesVersion: "h3-walk-segments-v1" }, id, running), "unsupported_rules_version");
        await rejects(f.commit({ mode: "walk", rulesVersion: "h3-cycle-segments-v1" }, id, running), "unsupported_rules_version");
        const legacy = fresh();
        await f.chunk(0, running, legacy); // no mode, as an M2 client sends
        const result = await f.commit({}, legacy, running);
        assert.equal(result.mode, "walk");
        assert.equal(result.distanceM, 0);
        break;
      }
      default:
        throw new Error(`No handler for ${scenario.id}`);
    }
  } finally {
    await f.close();
  }
}

/** MODE-05, MODE-03 and SPECIALIZATION-02 through the production session reducer. */
export function exerciseModeSession(scenario: { id: string }) {
  const fix = (k: number) => ({ latitude: 0, longitude: k * 0.00005, accuracy: 5, timestamp: at + k * 1000 });
  const record = (mode: ActivityMode, fixes: number) => {
    let s = foregroundWalk(idleWalk, { type: "start", mode });
    for (let k = 0; k < fixes; k++) s = foregroundWalk(s, { type: "fix", fix: fix(k) });
    return s;
  };
  switch (scenario.id) {
    case "MODE-03": {
      // A Walker chooses Cycle for this adventure only: it records as cycling, the preference stays Walker.
      const saved = { value: "walker" as const, updatedAt: 1 };
      assert.equal(defaultModeFor(effectiveSpecialization(saved)), "walk");
      const session = record("cycle", 2);
      assert.equal(session.mode, "cycle");
      assert.equal(session.phase, "active");
      assert.equal(effectiveSpecialization(saved), "walker");
      break;
    }
    case "MODE-05": {
      let session = record("run", 3);
      assert.equal(session.mode, "run");
      session = foregroundWalk(session, { type: "pause" });
      assert.equal(session.phase, "paused");
      // Resuming (even when another mode is offered) continues the Run; the mode is not relabelled.
      session = foregroundWalk(session, { type: "start", mode: "cycle" });
      assert.equal(session.phase, "waiting");
      assert.equal(session.mode, "run");
      session = foregroundWalk(session, { type: "interrupt" });
      session = foregroundWalk(session, { type: "start", mode: "walk" });
      assert.equal(session.mode, "run");
      // Only finishing and starting a new expedition switches.
      session = foregroundWalk(foregroundWalk(session, { type: "fix", fix: fix(10) }), { type: "finish" });
      assert.equal(session.phase, "finished");
      assert.equal(session.completed[0].mode, "run");
      assert.equal(foregroundWalk(session, { type: "start", mode: "cycle" }).mode, "cycle");
      break;
    }
    case "SPECIALIZATION-02": {
      let session = record("run", 3);
      // The player changes the saved preference from Runner to Cyclist during the run.
      const saved = { value: "cyclist" as const, updatedAt: 2 };
      const kept = foregroundWalk(session, { type: "tick", seconds: 1 });
      assert.equal(kept.mode, "run", "the current expedition keeps its mode");
      assert.equal(defaultModeFor(effectiveSpecialization(saved)), "cycle", "the next one defaults to Cycle");
      session = foregroundWalk(session, { type: "finish" });
      assert.equal(session.completed[0].mode, "run");
      break;
    }
    case "SPECIALIZATION-03": {
      assert.equal(effectiveSpecialization(null), "walker");
      assert.equal(defaultModeFor(effectiveSpecialization(null)), "walk");
      // Nothing forces the choice: onboarding finishes without it.
      assert.equal(nextOnboardingStep({ version: 1, location: "done", intro: "done" }), null);
      // The default mode is editable: any supported mode starts.
      for (const mode of ["walk", "run", "cycle"] as const) assert.equal(record(mode, 1).mode, mode);
      assert.equal(newestSpecialization(null, null), null);
      break;
    }
    default:
      throw new Error(`No handler for ${scenario.id}`);
  }
}

/** MODE-07: what the phone previews equals what the server accepts, per mode. */
export function exerciseModeLimits() {
  // Final fix of a straight 1 s trace per mode: the limit is the largest speed that still counts.
  const metersFor = (mode: ActivityMode, step: number) => {
    let s = foregroundWalk(idleWalk, { type: "start", mode });
    for (let k = 0; k < 4; k++) {
      s = foregroundWalk(s, { type: "fix", fix: { latitude: 0, longitude: k * step, accuracy: 5, timestamp: at + k * 1000 } });
    }
    return s.track.meters;
  };
  // 3.6 m/s is walkable; 5.56 m/s is not walkable but runnable; 10.0 m/s is cyclable only.
  assert.ok(metersFor("walk", 0.000032) > 10);
  assert.equal(metersFor("walk", 0.00005), 0);
  assert.ok(metersFor("run", 0.00005) > 16);
  assert.equal(metersFor("run", 0.00009), 0);
  assert.ok(metersFor("cycle", 0.00009) > 29);
  assert.equal(metersFor("cycle", 0.00018), 0, "20 m/s is above cycling's limit");
  // A 12 s gap breaks a cycling segment (10 s) but not a running one (15 s).
  const gap = (mode: ActivityMode) => {
    let s = foregroundWalk(idleWalk, { type: "start", mode });
    s = foregroundWalk(s, { type: "fix", fix: { latitude: 0, longitude: 0, accuracy: 5, timestamp: at } });
    s = foregroundWalk(s, { type: "fix", fix: { latitude: 0, longitude: 0.00008, accuracy: 5, timestamp: at + 12000 } });
    return s.track.meters;
  };
  assert.ok(gap("run") > 8, "12 s is within the running gap");
  assert.equal(gap("cycle"), 0, "12 s is a new cycling segment, never bridged");
}

/** MODE-08: the recorded mode is stored and sent unchanged on every upload attempt. */
export async function exerciseModePersistence() {
  const dir = mkdtempSync(join(tmpdir(), "wayborn-mode-"));
  try {
    const path = join(dir, "walks.sqlite");
    let local = openSqlite(path);
    await migrateWalkStorage(local.db);
    const walks = () => walkStorage(local.db, "account-a");
    await walks().start("ride", at, "cycle");
    for (const [sequence, segment, latitude, longitude, accuracy, timestamp] of cycling) {
      await walks().append("ride", { sequence, segment, latitude, longitude, accuracy, timestamp });
    }
    assert.equal(await walks().finish("ride", cycling.at(-1)![5]), true);
    local.sqlite.close();
    // After a restart the mode is still cycling.
    local = openSqlite(path);
    await migrateWalkStorage(local.db);
    assert.equal((await walks().meta("ride")).mode, "cycle");
    assert.equal((await walks().meta("ride")).rulesVersion, "h3-cycle-segments-v1");
    assert.deepEqual(await walks().modes(), { ride: "cycle" });
    // A second account does not see it.
    assert.deepEqual(await walkStorage(local.db, "account-b").modes(), {});
    const sent: { chunks: (string | undefined)[]; commits: string[] } = { chunks: [], commits: [] };
    let calls = 0;
    const result = (id: string): ExpeditionResult => ({
      id, status: "accepted", schema: "wayborn.expedition.v1", mode: "cycle", rulesVersion: "h3-cycle-segments-v1",
      xpRulesVersion: "xp-rules-v1", distanceM: 90, acceptedSamples: 10, rejectedSamples: {}, newCellCount: 0,
      revisitedCellCount: 0, xpAwarded: 0, totals: { xp: 0, level: 1, discoveredCells: 0 }, startedAt: at,
      finishedAt: at + 9000, receivedAt: at, finalizedAt: at, cursor: 1,
    });
    const worker = createSyncWorker({
      accountId: "account-a",
      db: local.db,
      sha256Hex: sha,
      now: () => at + 60000,
      transport: {
        async putChunk(_id, body) {
          sent.chunks.push(body.mode);
          return { index: body.index, sampleCount: body.samples.length, nextIndex: body.index + 1 };
        },
        async commit(id, body) {
          sent.commits.push(`${body.mode}/${body.rulesVersion}`);
          // The first response is lost after the server committed: the retry must carry the same mode.
          if (calls++ === 0) throw new TransportError("server_error");
          return result(id);
        },
        async result() {
          throw new TransportError("not_found");
        },
        async progressChanges() {
          return { changes: [], nextCursor: 0, hasMore: false, totals: { xp: 0, level: 1, discoveredCells: 0 } };
        },
      },
    });
    await worker.run();
    assert.equal((await syncStorage(local.db, "account-a").state("ride"))?.state, "held");
    await syncStorage(local.db, "account-a").hold("ride", "server_error", 0, at);
    await worker.run();
    assert.deepEqual(sent.commits, ["cycle/h3-cycle-segments-v1", "cycle/h3-cycle-segments-v1"]);
    assert.ok(sent.chunks.every((mode) => mode === "cycle"));
    assert.equal((await syncStorage(local.db, "account-a").state("ride"))?.state, "confirmed");
    local.sqlite.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** MODE-09: the live and summary statistics use the mode's own unit and never count gaps. */
export function exerciseModeStats() {
  assert.deepEqual(modeStat("run", 5000, 1500), { label: "Avg pace", value: "5:00 /km" });
  assert.deepEqual(modeStat("walk", 1000, 750), { label: "Avg pace", value: "12:30 /km" });
  assert.deepEqual(modeStat("cycle", 18000, 3600), { label: "Avg speed", value: "18.0 km/h" });
  assert.equal(modeStat("run", 20, 60), null, "too little movement to mean anything");
  assert.equal(modeStat("cycle", 1000, 0), null);
}

/** SPECIALIZATION-01: the preference follows the account to another device and touches no progress. */
export async function exerciseSpecializationAccount() {
  const f = await fixture();
  try {
    await submit(f, running, "run"); // earns progress before the change
    const progress = (await f.transport.progressChanges(0, 1000)).totals;
    const device = { value: "runner" as const, updatedAt: Date.now() };
    assert.equal(await uploadAccountSpecialization(f.client, f.accountId, device), true);
    // Another device signs in with the same account and no local state.
    const other = createClient(f.credentials.url, f.credentials.key, { auth: { persistSession: false, autoRefreshToken: false } });
    const signed = await other.auth.signInWithPassword({ email: f.credentials.email, password: f.credentials.password });
    assert.ifError(signed.error);
    assert.deepEqual(await readAccountSpecialization(other, f.accountId), device);
    // A session of another account is never read or written.
    assert.equal(await readAccountSpecialization(other, crypto.randomUUID()), undefined);
    assert.equal(await uploadAccountSpecialization(other, crypto.randomUUID(), device), false);
    const token = signed.data.session!.access_token;
    const second = createSubmissionTransport({
      url: f.credentials.url, key: f.credentials.key, accountId: f.accountId,
      session: async () => ({ accountId: f.accountId, accessToken: token }),
    });
    assert.deepEqual((await second.progressChanges(0, 1000)).totals, progress, "XP and discovery are untouched");
  } finally {
    await f.close();
  }
}

/**
 * MODE-10: an M2 install receives M3 (over the air) with adventures still on the phone. The database is
 * built from the frozen version 1 and 2 schemas, and the half-finished upload is sent to the real backend
 * in the M2 request shape, which names no mode.
 */
export async function exerciseM2Upgrade() {
  const read = (name: string) => readFileSync(new URL(name, import.meta.url), "utf8");
  const f = await fixture();
  const dir = mkdtempSync(join(tmpdir(), "wayborn-m2-upgrade-"));
  const path = join(dir, "walks.sqlite");
  const local = openSqlite(path);
  try {
    local.sqlite.exec(read("./walkStorageV1.sql"));
    local.sqlite.exec(read("./walkStorageV2.sql"));
    // Walking-pace points a few metres apart, as M2 stored them.
    const points = (longitude: number, start: number): Sample[] =>
      Array.from({ length: 4 }, (_, i) => [i, 0, 0.002, longitude + i * 0.00009, 5, start + i * 5000]);
    const walks = { half: points(0.001, at), unsent: points(0.01, at + 60000), draft: points(0.02, at + 120000) };
    const ids = { half: randomUUID(), unsent: randomUUID(), draft: randomUUID() };
    for (const name of ["half", "unsent", "draft"] as const) {
      await local.db.run("INSERT INTO walk VALUES (?, ?, ?)", f.accountId, ids[name], walks[name][0][5]);
      await local.db.run("INSERT INTO walk_meta VALUES (?, ?, 'walk', 'h3-walk-segments-v1')", f.accountId, ids[name]);
      for (const [sequence, segment, latitude, longitude, accuracy, timestamp] of walks[name]) {
        await local.db.run("INSERT INTO walk_sample VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          f.accountId, ids[name], sequence, segment, latitude, longitude, accuracy, timestamp);
      }
      if (name !== "draft")
        await local.db.run("INSERT INTO walk_outbox VALUES (?, ?, ?)", f.accountId, ids[name], walks[name][3][5]);
    }
    // M2 planned the first walk, uploaded its first chunk and lost the connection.
    const planned = await planExpedition(
      { id: ids.half, startedAt: at, finishedAt: walks.half[3][5] },
      walks.half.map(([sequence, segment, latitude, longitude, accuracy, timestamp]) =>
        ({ sequence, segment, latitude, longitude, accuracy, timestamp })), sha, 2);
    assert.ok(planned.ok);
    const { plan } = planned;
    await local.db.run("INSERT INTO walk_plan VALUES (?, ?, ?, ?, ?, ?)",
      f.accountId, ids.half, plan.contentHash, plan.sampleCount, plan.startedAt, plan.finishedAt);
    for (const chunk of plan.chunks) {
      await local.db.run("INSERT INTO walk_chunk VALUES (?, ?, ?, ?, ?, ?, ?)",
        f.accountId, ids.half, chunk.index, chunk.firstSequence, chunk.sampleCount, chunk.sha256, chunk.index === 0 ? 1 : 0);
    }
    await local.db.run("INSERT INTO walk_sync VALUES (?, ?, 'held', 'server_error', 1, 0, NULL, ?)", f.accountId, ids.half, at);
    const { mode: _omitted, ...m2Body } = chunkBody(plan, planned.samples, 0);
    await f.transport.putChunk(ids.half, m2Body);

    // An upgrade cut off at its last statement leaves the version 2 database exactly as it was.
    const dump = () => ["walk", "walk_sample", "walk_outbox", "walk_meta", "walk_plan", "walk_chunk", "walk_sync"].map(
      (table) => local.sqlite.prepare(`SELECT * FROM ${table} ORDER BY 1, 2, 3`).all().map((row) => ({ ...row })));
    const before = dump();
    await assert.rejects(migrateWalkStorage({
      ...local.db,
      exec: (sql) => (sql === "PRAGMA user_version = 4" ? Promise.reject(new Error("interrupted")) : local.db.exec(sql)),
    }), /interrupted/);
    assert.deepEqual(await local.db.all("PRAGMA user_version"), [{ user_version: 2 }]);
    assert.deepEqual(dump(), before);

    await migrateWalkStorage(local.db);
    const store = walkStorage(local.db, f.accountId);
    assert.deepEqual(await store.modes(), { [ids.half]: "walk", [ids.unsent]: "walk", [ids.draft]: "walk" });
    assert.equal(await store.finish(ids.draft, walks.draft[3][5]), true);
    const report = await createSyncWorker({
      accountId: f.accountId, db: local.db, transport: f.transport, sha256Hex: sha, now: () => at + 600000,
    }).run();
    assert.deepEqual([...report.confirmed].sort(), Object.values(ids).sort(), JSON.stringify(report));
    for (const [name, id] of Object.entries(ids)) {
      const result = await f.transport.result(id);
      assert.equal(result.status, "accepted");
      assert.ok("mode" in result && result.mode === "walk" && result.rulesVersion === "h3-walk-segments-v1", name);
      assert.ok("xpAwarded" in result && result.xpAwarded > 0, name);
      assert.equal((await store.samples(id)).length, 4, "no sample is dropped");
    }
  } finally {
    local.sqlite.close();
    rmSync(dir, { recursive: true, force: true });
    await f.close();
  }
}
