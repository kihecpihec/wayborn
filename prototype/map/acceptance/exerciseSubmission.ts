import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { createSubmissionTransport } from "../src/sync/submissionTransport.ts";
import { TransportError, createSyncWorker } from "../src/sync/syncWorker.ts";
import { canonicalText } from "../src/contracts/validate.ts";
import {
  EXPEDITION_SCHEMA,
  RULES_VERSION,
  type Sample,
  type CommitRequest,
  type ActivityMode,
} from "../src/contracts/expedition.ts";
import { evaluateChunk } from "../src/rules/evaluator.ts";
import { syncStorage } from "../src/storage/syncStorage.ts";
import { createAccountWalkStore } from "../src/storage/accountWalkStore.ts";
import { migrateWalkStorage, walkStorage } from "../src/storage/walkStorage.ts";
import { openSqlite } from "./sqliteFixture.ts";

const sha = async (text: string) =>
  createHash("sha256").update(text).digest("hex");
const at = Date.UTC(2026, 11, 4, 10);
// Independent equatorial three-cell crossing from GEO-05, sampled at walking speed.
const samples: Sample[] = [
  [0, 0, 0, -0.00025, 5, at],
  [1, 0, 0, 0, 5, at + 7500],
  [2, 0, 0, 0.00025, 5, at + 15000],
];
const root = new URL("../../..", import.meta.url);
export async function fixture() {
  const status = JSON.parse(
    execFileSync("npx", ["--yes", "supabase@2.122.1", "status", "-o", "json"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }),
  );
  const admin = createClient(status.API_URL, status.SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
  const password = randomUUID();
  const email = `${randomUUID()}@example.test`;
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  assert.ifError(created.error);
  const accountId = created.data.user!.id;
  const client = createClient(status.API_URL, status.PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const signed = await client.auth.signInWithPassword({ email, password });
  assert.ifError(signed.error);
  const token = signed.data.session!.access_token;
  const transport = createSubmissionTransport({
    url: status.API_URL,
    key: status.PUBLISHABLE_KEY,
    accountId,
    session: async () => ({ accountId, accessToken: token }),
  });
  const raw = (path: string, method: string, body?: unknown, auth = token) =>
    fetch(`${status.API_URL}/functions/v1/expeditions/${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${auth}`,
        apikey: status.PUBLISHABLE_KEY,
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  const id = randomUUID();
  async function chunk(index = 0, points = samples, walkId: string = id, mode?: ActivityMode) {
    return transport.putChunk(walkId, {
      schema: EXPEDITION_SCHEMA,
      index,
      firstSequence: points[0][0],
      samples: points,
      sha256: await sha(canonicalText(points)),
      ...(mode ? { mode } : {}),
    });
  }
  async function commit(overrides: Partial<CommitRequest> = {}, walkId: string = id, points = samples) {
    return transport.commit(walkId, {
      schema: EXPEDITION_SCHEMA,
      mode: "walk",
      rulesVersion: RULES_VERSION,
      startedAt: points[0][5],
      finishedAt: points.at(-1)![5],
      sampleCount: points.length,
      chunkCount: 1,
      contentHash: await sha(canonicalText(points)),
      ...overrides,
    });
  }
  return {
    admin,
    client,
    // For a second device of the same account (SPECIALIZATION-01).
    credentials: { email, password, url: status.API_URL as string, key: status.PUBLISHABLE_KEY as string },
    accountId,
    transport,
    raw,
    id,
    chunk,
    commit,
    close: async () => {
      await admin.auth.admin.deleteUser(accountId);
    },
  };
}
async function rejects(call: Promise<unknown>, code: string) {
  await assert.rejects(
    call,
    (error: unknown) => error instanceof TransportError && error.code === code,
  );
}
export async function exerciseSubmission(scenario: { id: string }) {
  const f = await fixture();
  try {
    switch (scenario.id) {
      case "API-01": {
        const body = {
          schema: EXPEDITION_SCHEMA,
          index: 0,
          firstSequence: 0,
          samples,
          sha256: await sha(canonicalText(samples)),
          userId: randomUUID(),
          xpAwarded: 10000,
        };
        const response = await f.raw(`${f.id}/chunks/0`, "PUT", body);
        assert.equal(response.status, 400);
        assert.equal((await response.json()).error.code, "invalid_payload");
        assert.equal(
          (await f.raw(f.id, "GET", undefined, "invalid")).status,
          401,
        );
        await rejects(f.transport.result(f.id), "not_found");
        break;
      }
      case "API-02": {
        const body = {
          schema: EXPEDITION_SCHEMA,
          index: 0,
          firstSequence: 0,
          samples: [...samples].reverse(),
          sha256: "a".repeat(64),
        };
        const r = await f.raw(`${f.id}/chunks/0`, "PUT", body);
        assert.equal((await r.json()).error.code, "invalid_payload");
        const oversized = await f.raw(`${f.id}/commit`, "POST", {
          junk: "x".repeat(262145),
        });
        assert.equal(oversized.status, 413);
        await rejects(
          f.commit({ rulesVersion: "unknown" as typeof RULES_VERSION }),
          "unsupported_rules_version",
        );
        await rejects(f.transport.result(f.id), "not_found");
        break;
      }
      case "API-03": {
        await f.chunk();
        const result = await f.commit();
        await rejects(f.commit({ finishedAt: at + 30000 }), "id_conflict");
        assert.deepEqual(await f.transport.result(f.id), result);
        break;
      }
      case "API-04": {
        await f.chunk(0, samples.slice(0, 1));
        await f.chunk(1, samples.slice(1));
        const first = await f.commit({ chunkCount: 2 });
        assert.deepEqual(
          await f.commit({ chunkCount: 1 }),
          first,
          "chunk plan is not result identity",
        );
        assert.ok(!("chunks" in first));
        assert.equal(first.acceptedSamples, 3);
        const other = randomUUID();
        await f.chunk(0, samples, other);
        const second = await f.commit({}, other);
        assert.equal(second.distanceM, first.distanceM);
        assert.equal(second.xpAwarded, 0);
        assert.equal(second.newCellCount, 0);
        assert.equal(second.revisitedCellCount, first.newCellCount);
        break;
      }
      case "API-05": {
        const ack = await f.chunk();
        assert.deepEqual(await f.chunk(), ack);
        await rejects(f.chunk(0, [[0, 0, 0.001, 0, 5, at]]), "id_conflict");
        await rejects(f.commit({ chunkCount: 2 }), "chunk_missing");
        await rejects(
          f.commit({ contentHash: "a".repeat(64) }),
          "content_hash_mismatch",
        );
        const page = await f.transport.progressChanges(0, 500);
        assert.deepEqual(page.changes, []);
        assert.equal(page.totals.xp, 0);
        break;
      }
      case "API-06": {
        await f.chunk();
        const old = await f.commit();
        assert.ok(old.receivedAt > old.finishedAt);
        for (const [changes, code] of [
          [{ startedAt: Date.UTC(2025, 0, 1) }, "invalid_time"],
          [{ finishedAt: at - 1 }, "invalid_time"],
        ] as const) {
          const id = randomUUID();
          await f.chunk(0, samples, id);
          await rejects(f.commit(changes, id), code);
        }
        const id = randomUUID();
        const futureAt = Date.now() + 3 * 3600000;
        const future: Sample[] = [[0, 0, 0, 0, 5, futureAt]];
        await f.chunk(0, future, id);
        await rejects(
          f.commit(
            {
              startedAt: futureAt,
              finishedAt: futureAt,
              sampleCount: 1,
              contentHash: await sha(canonicalText(future)),
            },
            id,
          ),
          "clock_ahead",
        );
        const boundaryId = randomUUID();
        const boundaryAt = Date.now() + 601000;
        await f.chunk(0, [[0, 0, 0, 0, 5, boundaryAt]], boundaryId);
        const boundaryCommit = {
          startedAt: boundaryAt,
          finishedAt: boundaryAt,
          sampleCount: 1,
          contentHash: await sha(canonicalText([[0, 0, 0, 0, 5, boundaryAt]])),
        };
        await rejects(f.commit(boundaryCommit, boundaryId), "clock_ahead");
        await new Promise((resolve) =>
          setTimeout(
            resolve,
            Math.max(0, boundaryAt - 600000 - Date.now() + 100),
          ),
        );
        assert.equal(
          (await f.commit(boundaryCommit, boundaryId)).status,
          "accepted",
        );
        break;
      }
      case "GEO-01": {
        await f.chunk(0, samples.slice(0, 1));
        await f.chunk(1, samples.slice(1));
        const result = await f.commit({ chunkCount: 2 });
        assert.ok(result.distanceM > 55 && result.distanceM < 56);
        assert.equal(result.acceptedSamples, 3);
        const local = evaluateChunk(RULES_VERSION, null, samples);
        assert.ok("cells" in local);
        const page = await f.transport.progressChanges(0, 500);
        const cells = page.changes
          .flatMap((c) => (c.type === "discovery" ? [c.cell] : []))
          .sort();
        assert.deepEqual(cells, [
          "8b754e649928fff",
          "8b754e649929fff",
          "8b754e64992dfff",
        ]);
        assert.deepEqual(cells, local.cells);
        assert.equal(result.xpAwarded, cells.length * 10);
        break;
      }
      case "SYNC-01":
      case "SYNC-02":
      case "SYNC-03":
      case "SYNC-05":
      case "RECONCILE-01": {
        const dir = mkdtempSync(join(tmpdir(), "wayborn-edge-sync-"));
        const path = join(dir, "walk.sqlite");
        let local = openSqlite(path);
        try {
          await migrateWalkStorage(local.db);
          const storage = () => syncStorage(local.db, f.accountId);
          const isClock = scenario.id === "SYNC-05";
          // Just outside the real server's allowed skew: later the unchanged body is accepted.
          const future = Date.now() + 603000;
          async function save(id: string, points: Sample[], finish: number) {
            const walks = walkStorage(local.db, f.accountId);
            await walks.start(id, points[0][5]);
            for (const [
              sequence,
              segment,
              latitude,
              longitude,
              accuracy,
              timestamp,
            ] of points)
              await walks.append(id, {
                sequence,
                segment,
                latitude,
                longitude,
                accuracy,
                timestamp,
              });
            assert.equal(await walks.finish(id, finish), true);
          }
          if (scenario.id === "RECONCILE-01") {
            await f.chunk();
            await f.commit();
          } else if (isClock) {
            await save(f.id, [[0, 0, 0, 0, 5, future]], future);
            await save(
              "00000000-0000-4000-8000-000000000001",
              [[0, 0, 0, 0, 5, 1]],
              2,
            );
          } else {
            const points: Sample[] =
              scenario.id === "SYNC-03"
                ? samples.map((s) => [
                    s[0],
                    s[1],
                    s[2],
                    s[3],
                    s[4],
                    s[5] - at + 1,
                  ])
                : samples;
            await save(
              f.id,
              points,
              scenario.id === "SYNC-03" ? 20000 : at + 20000,
            );
            if (scenario.id === "SYNC-03")
              await save(
                "00000000-0000-4000-8000-000000000002",
                samples,
                at + 20000,
              );
          }
          let lost = scenario.id === "SYNC-02";
          let offline = scenario.id === "SYNC-01";
          let commits = 0;
          const transport = {
            ...f.transport,
            commit: async (...args: Parameters<typeof f.transport.commit>) => {
              commits++;
              const result = await f.transport.commit(...args);
              if (lost) {
                lost = false;
                throw new TypeError("lost response");
              }
              return result;
            },
            putChunk: async (
              ...args: Parameters<typeof f.transport.putChunk>
            ) => {
              if (offline) throw new TypeError("offline");
              return f.transport.putChunk(...args);
            },
          };
          let now = Date.now();
          const worker = () =>
            createSyncWorker({
              accountId: f.accountId,
              db: local.db,
              transport,
              sha256Hex: sha,
              now: () => now,
            });
          await worker().run();
          local.sqlite.close();
          local = openSqlite(path);
          await migrateWalkStorage(local.db);
          offline = false;
          now += 60000;
          if (isClock) {
            const entries = await storage().entries();
            assert.equal(
              entries.find((e) => e.id === f.id)!.state.state,
              "held",
            );
            assert.equal(
              entries.find((e) => e.id.endsWith("0001"))!.state.state,
              "rejected",
            );
            assert.equal(
              (await walkStorage(local.db, f.accountId).samples(f.id)).length,
              1,
            );
            await new Promise((resolve) =>
              setTimeout(
                resolve,
                Math.max(0, future - 600000 - Date.now() + 100),
              ),
            );
          }
          if (scenario.id === "SYNC-03") {
            const before = commits;
            await worker().run();
            assert.equal(commits, before, "terminal errors are not retried");
            const rejection = (await storage().entries()).find(
              (e) => e.id === f.id,
            )!.state;
            assert.equal(rejection.state, "rejected");
            assert.ok(
              rejection.state === "rejected" &&
                rejection.code === "invalid_time",
            );
            assert.equal(
              (await walkStorage(local.db, f.accountId).samples(f.id)).length,
              3,
            );
            assert.ok(
              (await storage().progress()).xp > 0,
              "the other valid walk is not blocked",
            );
            return;
          }
          await worker().run();
          assert.ok((await storage().progress()).xp > 0);
          const store = createAccountWalkStore(
            f.accountId,
            async () => local.db,
          );
          await store.load();
          assert.ok(store.getSnapshot().confirmed.size > 0);
          assert.equal(store.getSnapshot().provisional.size, 0);
          const other = createAccountWalkStore(
            randomUUID(),
            async () => local.db,
          );
          await other.load();
          assert.equal(other.getSnapshot().confirmed.size, 0);
          if (scenario.id !== "RECONCILE-01")
            assert.equal(
              (await storage().entries()).find((e) => e.id === f.id)!.state
                .state,
              "confirmed",
            );
          assert.equal(
            (await f.transport.progressChanges(0, 500)).totals.xp,
            (await storage().progress()).xp,
          );
          if (isClock) {
            const rejected = "00000000-0000-4000-8000-000000000001";
            assert.equal(
              (await walkStorage(local.db, f.accountId).samples(rejected))
                .length,
              1,
            );
            assert.equal(await storage().discardRejected(rejected), true);
            assert.equal(
              (await walkStorage(local.db, f.accountId).samples(rejected))
                .length,
              0,
            );
          }
        } finally {
          local.sqlite.close();
          rmSync(dir, { recursive: true, force: true });
        }
        break;
      }
      default:
        throw new Error("Unregistered submission scenario");
    }
  } finally {
    await f.close();
  }
}

export async function exerciseSubmissionBoundaries() {
  const f = await fixture();
  const other = await fixture();
  try {
    await f.chunk();
    const [first, concurrent] = await Promise.all([f.commit(), f.commit()]);
    assert.deepEqual(
      concurrent,
      first,
      "concurrent HTTP commits return one immutable result",
    );
    assert.equal(first.newCellCount, 3);
    assert.equal(first.xpAwarded, 30);
    await rejects(other.transport.result(f.id), "not_found");
    assert.deepEqual((await other.transport.progressChanges(0, 1)).changes, []);
    for (const name of [
      "take_submission_slot",
      "submission_chunks",
      "reject_submission",
      "commit_submission",
    ]) {
      const args: Record<string, unknown> =
        name === "take_submission_slot"
          ? { p_user: f.accountId }
          : { p_user: f.accountId, p_id: f.id };
      if (name === "commit_submission")
        Object.assign(args, {
          p_hashes: [],
          p_commit: {},
          p_distance_m: 0,
          p_accepted_samples: 0,
          p_rejected_samples: {},
          p_cells: [],
          p_received_at: 0,
        });
      assert.ok(
        (await other.client.rpc(name, args)).error,
        `${name} is service-only`,
      );
    }
    let cursor = 0;
    const cells: string[] = [];
    let pages = 0;
    for (;;) {
      const page = await f.transport.progressChanges(cursor, 1);
      pages++;
      assert.equal(page.changes.length, 1);
      assert.ok(page.nextCursor > cursor);
      cursor = page.nextCursor;
      for (const change of page.changes)
        if (change.type === "discovery") cells.push(change.cell);
      if (!page.hasMore) break;
    }
    assert.equal(pages, 7);
    assert.equal(cursor, first.cursor);
    assert.deepEqual(cells.sort(), [
      "8b754e649928fff",
      "8b754e649929fff",
      "8b754e64992dfff",
    ]);

    const id = randomUUID();
    await other.chunk(0, samples, id);
    await rejects(other.chunk(1, [[3, 0, 0, 0, 5, at]], id), "out_of_order");
    const stillOpen = await other.transport.result(id);
    assert.equal(stillOpen.status, "open");
    assert.ok(stillOpen.status === "open" && stillOpen.chunks.length === 1);
    await rejects(
      other.chunk(1, [[3, 1, 86, 0, 5, at + 20000]], id),
      "unsupported_region",
    );
    await rejects(other.transport.result(id), "not_found");
    assert.equal((await other.transport.progressChanges(0, 1)).totals.xp, 0);

    // The limit must persist across HTTP isolates and must not leak other accounts' slots.
    assert.ifError(
      (
        await other.admin
          .from("submission_rate")
          .upsert({
            user_id: other.accountId,
            window_start: new Date(
              Math.floor(Date.now() / 60000) * 60000,
            ).toISOString(),
            requests: 60,
          })
      ).error,
    );
    const limited = await other.raw(`${randomUUID()}/chunks/0`, "PUT", {});
    assert.equal(limited.status, 429);
    assert.equal(limited.headers.get("Retry-After"), "60");
    assert.equal((await limited.json()).error.retryable, true);
    assert.ifError(
      (
        await other.admin
          .from("submission_rate")
          .update({ window_start: "2026-01-01T00:00:00Z" })
          .eq("user_id", other.accountId)
      ).error,
    );
    await other.chunk(0, samples, randomUUID());
  } finally {
    await f.close();
    await other.close();
  }
}
