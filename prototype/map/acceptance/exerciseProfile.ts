// M2 Profile and sign-out (PROGRESS-04..06, ISOLATION-03/04). Adventures are recorded through
// the production reducer and recorder into a real SQLite file, progress pages are applied
// through the production sync storage, and the screens' models read the production account
// walk store. Expected values are the scenarios' own; the fixture only chooses which recorded
// cells the server has already confirmed.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createAccountWalkStore } from "../src/storage/accountWalkStore.ts";
import { EXPEDITION_SCHEMA, RULES_VERSION, XP_RULES_VERSION, type ExpeditionResult, type ProgressChange } from "../src/contracts/expedition.ts";
import { foregroundWalk, idleWalk } from "../src/adventure/foregroundWalk";
import { profileModel, type ProfileInput } from "../src/profile/profileModel";
import { signOutModel, type SignOutInput } from "../src/profile/signOutModel";
import { syncStorage } from "../src/storage/syncStorage.ts";
import { xpBarSegments } from "../src/ui/xpBar";
import { createWalkRecorder } from "../src/adventure/walkRecorder";
import { migrateWalkStorage, walkStorage, type WalkDatabase } from "../src/storage/walkStorage";
import { openSqlite } from "./sqliteFixture";

type Store = ReturnType<typeof createAccountWalkStore>;
type Action = Parameters<typeof foregroundWalk>[1];
const fix = (step: number, at: number): Action => ({
  type: "fix",
  fix: { latitude: 46.05 + step * 0.0001, longitude: 14.5, timestamp: at, accuracy: 5 },
});

/** A walking adventure of `steps` fixes, 10 s and about 11 m apart, finished or left interrupted. */
async function record(db: WalkDatabase, account: string, id: string, steps: number, end: "finish" | "interrupt", offset = 0) {
  const recorder = createWalkRecorder(walkStorage(db, account), { newId: () => id, now: () => 1_000_000 + offset });
  let state = idleWalk;
  const actions: Action[] = [{ type: "start" }];
  for (let i = 0; i < steps; i++) actions.push(fix(i + offset, 1000 + offset * 10_000 + i * 10_000));
  actions.push({ type: end });
  for (const action of actions) {
    const next = foregroundWalk(state, action);
    recorder.observe(state, next);
    state = next;
  }
  await recorder.settled();
}

async function loaded(db: WalkDatabase, account: string): Promise<Store> {
  const store = createAccountWalkStore(account, async () => db);
  await store.load();
  return store;
}

function result(id: string, distanceM: number, cursor: number): ExpeditionResult {
  return {
    id, status: "accepted", schema: EXPEDITION_SCHEMA, mode: "walk", rulesVersion: RULES_VERSION, xpRulesVersion: XP_RULES_VERSION,
    distanceM, acceptedSamples: 10, rejectedSamples: {}, newCellCount: 3, revisitedCellCount: 0, xpAwarded: 30,
    totals: { xp: 0, level: 1, discoveredCells: 0 }, startedAt: 1000, finishedAt: 2000, receivedAt: 2000, finalizedAt: 2000, cursor,
  };
}

function profileInput(store: Store, sync: Partial<ProfileInput["sync"]> = {}, online = true): ProfileInput {
  const s = store.getSnapshot();
  return {
    status: s.status, progress: s.progress, results: s.results, entries: s.entries, confirmed: s.confirmed,
    waitingCells: s.waitingCells, discoveryIncomplete: s.discoveryIncomplete,
    sync: { availability: "available", downloaded: true, ...sync }, online,
  };
}

function signOutInput(store: Store, patch: Partial<SignOutInput> = {}): SignOutInput {
  const s = store.getSnapshot();
  return { status: s.status, entries: s.entries, drafts: s.drafts, phase: "idle", sessionAdventures: 0, syncAvailable: true, online: true, ...patch };
}

async function withDatabase(run: (db: WalkDatabase, reopen: () => WalkDatabase) => Promise<void>) {
  const dir = mkdtempSync(join(tmpdir(), "wayborn-profile-"));
  const path = join(dir, "walks.sqlite");
  let { sqlite, db } = openSqlite(path);
  try {
    await migrateWalkStorage(db);
    await run(db, () => {
      sqlite.close();
      ({ sqlite, db } = openSqlite(path));
      return db;
    });
  } finally {
    sqlite.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Account A: confirmed progress of 7,480 XP and 10 places from three confirmed adventures, plus a
 * finished adventure waiting to sync of which exactly 6 places are not confirmed yet.
 */
async function confirmedPlayerWithWaitingAdventure(db: WalkDatabase) {
  await record(db, "account-a", "waiting-1", 30, "finish");
  const before = await loaded(db, "account-a");
  const cells = [...before.getSnapshot().waitingCells].sort();
  assert.ok(cells.length > 6, `fixture adventure reveals ${cells.length} places; needs more than 6`);
  const changes: ProgressChange[] = cells.slice(6).map((cell, i) => ({ cursor: i + 1, type: "discovery", cell, expeditionId: "earlier-1" }));
  let cursor = changes.length;
  for (const [id, distanceM] of [["earlier-1", 1000], ["earlier-2", 1500], ["earlier-3", 1710]] as const)
    changes.push({ cursor: ++cursor, type: "expedition", result: result(id, distanceM, cursor) });
  await syncStorage(db, "account-a").applyChanges({
    changes, nextCursor: cursor, hasMore: false, totals: { xp: 7480, level: 12, discoveredCells: 10 },
  });
  return loaded(db, "account-a");
}

export async function exerciseProfileProgress(scenario: { id: string }) {
  await withDatabase(async (db) => {
    const store = await confirmedPlayerWithWaitingAdventure(db);
    const model = profileModel(profileInput(store));
    assert.equal(model.kind, "ready");
    if (model.kind !== "ready") return;
    if (scenario.id === "PROGRESS-04") {
      // Level 12, the bar filled from confirmed XP only: 880 of 1,200 XP toward level 13.
      assert.equal(model.level, 12);
      const bar = xpBarSegments({
        levelStartXp: model.levelStartXp, levelEndXp: model.levelEndXp, confirmedXp: model.confirmedXp, estimatedXp: model.pending?.estimatedXp ?? 0,
      });
      assert.equal(model.levelEndXp - model.levelStartXp, 1200);
      assert.equal(model.confirmedXp - model.levelStartXp, 880);
      assert.equal(bar.confirmed, 880 / 1200);
      // The 60 XP estimate is separate.
      assert.equal(model.pending?.estimatedXp, 60);
      assert.equal(bar.estimate, 60 / 1200);
      assert.equal(model.confirmedXp, 7480);
      return;
    }
    assert.equal(model.level, 12);
    assert.equal(model.xpLabel, "7,480 / 7,800 XP");
    assert.equal(model.remainingLabel, "320 XP to level 13");
    assert.equal(model.area, "10 cells");
    assert.equal(model.places, "10 places");
    assert.equal(model.adventures, 3);
    assert.equal(model.distance, "4.21 km");
    assert.equal(model.pending?.label, "1 adventure waiting to sync · ≈ +60 XP");
    // No confirmed value includes the estimate.
    assert.equal(model.confirmedXp, 7480);
    assert.ok(!model.xpLabel.includes("7,540"));
  });
}

export async function exerciseProfileStates() {
  // A build without durable storage (the browser): nothing to show as confirmed.
  const browser = createAccountWalkStore("account-a", async () => null);
  await browser.load();
  const unavailable = profileModel(profileInput(browser, { availability: "unavailable", downloaded: false }));
  assert.equal(unavailable.kind, "unavailable");
  assert.match(unavailable.kind === "unavailable" ? unavailable.title : "", /isn't available here/);

  await withDatabase(async (db) => {
    // A fresh device before its first progress download: loading, or waiting for a connection.
    const fresh = await loaded(db, "account-a");
    const loading = profileModel(profileInput(fresh, { downloaded: false }));
    assert.equal(loading.kind, "loading");
    assert.equal(loading.kind === "loading" && loading.offline, false);
    const offline = profileModel(profileInput(fresh, { downloaded: false }, false));
    assert.equal(offline.kind, "loading");
    assert.equal(offline.kind === "loading" && offline.offline, true);
    // After a completed download an empty account is genuinely level 1.
    assert.equal(profileModel(profileInput(fresh)).kind, "ready");
  });

  // Stored progress that cannot be read offers Retry.
  const broken = createAccountWalkStore("account-a", async () => { throw new Error("disk"); });
  await broken.load();
  const failed = profileModel(profileInput(broken));
  assert.equal(failed.kind, "failed");
  for (const model of [unavailable, failed])
    assert.ok(!("level" in model) && !("xpLabel" in model), "no confirmed level or totals are shown");
}

export async function exerciseSignOutWithUnsynced() {
  await withDatabase(async (db, reopen) => {
    await record(db, "account-a", "walk-a1", 3, "finish", 0);
    await record(db, "account-a", "walk-a2", 3, "finish", 10);
    await record(db, "account-a", "walk-a3", 3, "interrupt", 20);
    // A opens Sign out.
    const a = await loaded(db, "account-a");
    const sheet = signOutModel(signOutInput(a));
    assert.equal(sheet.kind, "unsynced");
    if (sheet.kind !== "unsynced") return;
    // Finished adventures waiting to sync and the interrupted one needing recovery are told apart.
    assert.deepEqual(
      sheet.notices.map((n) => [n.kind, n.title]),
      [
        ["sync", "2 finished adventures waiting to sync"],
        ["recovery", "1 interrupted adventure needs recovery"],
      ],
    );
    assert.match(sheet.notices[1].body, /finish and save or discard it on the Map/);
    assert.equal(sheet.waiting, 2);
    assert.equal(sheet.interrupted, 1);
    assert.equal(sheet.offerSync, true);
    assert.equal(sheet.syncBlocked, null);
    const ids = (store: Store) => [
      ...store.getSnapshot().entries.map((e) => `${e.id}:${e.state.state}`),
      ...store.getSnapshot().drafts.map((d) => `${d.id}:draft`),
    ].sort();
    const before = ids(a);
    // Sign out anyway: nothing is deleted or submitted. B signs in on the same device.
    a.dispose();
    db = reopen();
    const b = await loaded(db, "account-b");
    assert.deepEqual(ids(b), []);
    assert.equal(signOutModel(signOutInput(b)).kind, "clear");
    b.dispose();
    // A signs in again: the same three adventures, ready to sync.
    const again = await loaded(db, "account-a");
    assert.deepEqual(ids(again), before);
    assert.deepEqual(before, ["walk-a1:pending", "walk-a2:pending", "walk-a3:draft"]);
    assert.equal(signOutModel(signOutInput(again)).kind, "unsynced");
    // With only the interrupted adventure left, the sheet asks for recovery and offers no sync.
    const onlyDraft = signOutModel({ ...signOutInput(again), entries: [] });
    assert.equal(onlyDraft.kind, "unsynced");
    if (onlyDraft.kind !== "unsynced") return;
    assert.deepEqual(onlyDraft.notices.map((n) => n.kind), ["recovery"]);
    assert.equal(onlyDraft.offerSync, false);
  });
}

export async function exerciseSignOutDuringAdventure() {
  await withDatabase(async (db) => {
    await record(db, "account-a", "walk-a1", 3, "finish");
    const a = await loaded(db, "account-a");
    for (const phase of ["waiting", "active", "paused"] as const) {
      const sheet = signOutModel(signOutInput(a, { phase }));
      assert.equal(sheet.kind, "adventure", `${phase}: sign-out must not be offered`);
    }
    for (const phase of ["idle", "finished"] as const)
      assert.notEqual(signOutModel(signOutInput(a, { phase })).kind, "adventure");
  });
}
