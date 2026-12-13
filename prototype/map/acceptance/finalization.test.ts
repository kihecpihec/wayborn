import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { after, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { gridDisk } from "h3-js";

// Database-layer tests for the M2 finalize transaction, ledger, cursor and row-level security,
// run against the real local Supabase. They cover the database half of XP-01, XP-02, XP-06,
// API-03, PRIVACY-01/02 and CLAIM-03-style rollback. They are deliberately NOT registered as
// those scenarios in specifications.test.ts: the scenarios describe the full path through the
// submission endpoints, which does not exist yet. Expected values are written from the
// contract (docs/m2-submission-contract.md) and D07, never from the function under test.

const root = fileURLToPath(new URL("../../..", import.meta.url));
function backendStatus() {
  try {
    return JSON.parse(
      execFileSync("npx", ["--yes", "supabase@2.122.1", "status", "-o", "json"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }),
    );
  } catch {
    throw new Error("The local Supabase backend is not running. Start it with: npx supabase start (see README).");
  }
}
const status = backendStatus();
const url: string = status.API_URL;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, status.SERVICE_ROLE_KEY, options);

// Valid resolution-11 H3 cells. An allocator hands out each one once so tests never collide.
const pool = gridDisk("8b7eb57221a2fff", 30).sort();
let next = 0;
const take = (count: number) => pool.slice(next, (next += count));

type Player = { id: string; email: string; password: string; client: SupabaseClient };
const created: string[] = [];
async function player(): Promise<Player> {
  const email = `${randomUUID()}@example.test`;
  const password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  assert.ifError(error);
  created.push(data.user!.id);
  const client = createClient(url, status.PUBLISHABLE_KEY, options);
  assert.ifError((await client.auth.signInWithPassword({ email, password })).error);
  return { id: data.user!.id, email, password, client };
}
after(async () => {
  for (const id of created) await admin.auth.admin.deleteUser(id); // cascades to every row
});

const HASH = "a".repeat(64);
const start = Date.now() - 3_600_000; // an hour ago: any real clock is later than this
function finalize(user: string, cells: string[], id: string = randomUUID(), hash: string = HASH) {
  return admin.rpc("finalize_expedition", {
    p_user: user, p_id: id, p_content_hash: hash, p_mode: "walk",
    p_rules_version: "h3-walk-segments-v1", p_started_at: start, p_finished_at: start + 120000,
    p_distance_m: 79.4, p_accepted_samples: 12, p_rejected_samples: {}, p_cells: cells,
  });
}
async function ok(call: ReturnType<typeof finalize>) {
  const { data, error } = await call;
  assert.ifError(error);
  return data as Record<string, any>;
}
async function rows(table: string, user: string) {
  const { data, error } = await admin.from(table).select("*").eq("user_id", user);
  assert.ifError(error);
  return data as Record<string, any>[];
}
async function allChanges(client: SupabaseClient, pageSize: number) {
  const seen: Record<string, any>[] = [];
  let after = 0;
  for (;;) {
    const { data, error } = await client.rpc("progress_changes", { after_cursor: after, page_size: pageSize });
    assert.ifError(error);
    seen.push(...data.changes);
    if (!data.hasMore) return { changes: seen, last: data };
    after = data.nextCursor;
  }
}

describe("finalize_expedition", () => {
  test("a first walk awards 10 XP per new cell, one ledger row each, and a gap-free cursor", async () => {
    const p = await player();
    const cells = take(3);
    const result = await ok(finalize(p.id, cells));
    assert.equal(result.status, "accepted");
    assert.equal(result.schema, "wayborn.expedition.v1");
    assert.equal(result.mode, "walk");
    assert.equal(result.rulesVersion, "h3-walk-segments-v1");
    assert.equal(result.xpRulesVersion, "xp-rules-v1");
    assert.equal(result.newCellCount, 3);
    assert.equal(result.revisitedCellCount, 0);
    assert.equal(result.xpAwarded, 30);
    assert.deepEqual(result.totals, { xp: 30, level: 1, discoveredCells: 3 });
    assert.equal(result.distanceM, 79.4);
    assert.equal(result.acceptedSamples, 12);
    assert.equal(result.startedAt, start);
    assert.ok(result.receivedAt > start && result.finalizedAt >= result.receivedAt, "server times are its own");
    assert.equal(result.cursor, 7); // 3 discoveries, 3 XP rows and the expedition itself

    assert.deepEqual((await rows("discoveries", p.id)).map((r) => r.cell).sort(), [...cells].sort());
    const xp = await rows("xp_events", p.id);
    assert.equal(xp.length, 3);
    for (const row of xp) {
      assert.equal(row.reason, "first_discovery");
      assert.ok(cells.includes(row.reward_key));
      assert.equal(row.amount, 10);
      assert.equal(row.xp_rules_version, "xp-rules-v1");
    }
    const { changes } = await allChanges(p.client, 500);
    assert.deepEqual(changes.map((c) => c.cursor).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7]);
  });

  test("db layer (XP-02): repeating the identical request returns the same result and adds nothing", async () => {
    const p = await player();
    const id = randomUUID();
    const cells = take(4);
    const first = await ok(finalize(p.id, cells, id));
    const again = await ok(finalize(p.id, cells, id));
    assert.deepEqual(again, first);
    assert.equal((await rows("xp_events", p.id)).length, 4);
    assert.equal((await rows("discoveries", p.id)).length, 4);
    assert.equal((await rows("expeditions", p.id)).length, 1);
  });

  test("db layer (API-03): the same id with different content is a conflict and the original is untouched", async () => {
    const p = await player();
    const id = randomUUID();
    const cells = take(2);
    const first = await ok(finalize(p.id, cells, id));
    const { error } = await finalize(p.id, take(5), id, "b".repeat(64));
    assert.match(error?.message ?? "", /id_conflict/);
    assert.deepEqual(await ok(finalize(p.id, cells, id)), first, "a real retry returns the stored result");
    assert.equal((await rows("discoveries", p.id)).length, 2);
    assert.equal((await rows("xp_events", p.id)).length, 2);
  });

  test("db layer (FOG-03): a revisited cell is not rewarded again", async () => {
    const p = await player();
    const [a, b, c] = take(3);
    await ok(finalize(p.id, [a, b]));
    const second = await ok(finalize(p.id, [b, c]));
    assert.equal(second.newCellCount, 1);
    assert.equal(second.revisitedCellCount, 1);
    assert.equal(second.xpAwarded, 10);
    assert.deepEqual(second.totals, { xp: 30, level: 1, discoveredCells: 3 });
  });

  test("db layer (XP-01): concurrent different expeditions sharing a new cell award it once", async () => {
    for (let round = 0; round < 5; round++) {
      const p = await player();
      const [a, shared, b, c] = take(4);
      const results = await Promise.all([
        ok(finalize(p.id, [a, shared])),
        ok(finalize(p.id, [shared, b])),
        ok(finalize(p.id, [shared, c])),
      ]);
      assert.equal(results.reduce((sum, r) => sum + r.newCellCount, 0), 4, `round ${round}`);
      assert.equal(results.reduce((sum, r) => sum + r.xpAwarded, 0), 40);
      assert.equal((await rows("discoveries", p.id)).length, 4);
      const xp = await rows("xp_events", p.id);
      assert.equal(xp.length, 4);
      assert.equal(new Set(xp.map((r) => r.reward_key)).size, 4);
      const { changes } = await allChanges(p.client, 500);
      const cursors = changes.map((c) => c.cursor).sort((x, y) => x - y);
      assert.deepEqual(cursors, cursors.map((_, i) => i + 1), "cursor has no gaps or duplicates");
      assert.equal(cursors.length, 4 + 4 + 3);
    }
  });

  test("duplicate concurrent requests for one id return one result and reward once", async () => {
    const p = await player();
    const id = randomUUID();
    const cells = take(5);
    const results = await Promise.all(Array.from({ length: 6 }, () => ok(finalize(p.id, cells, id))));
    for (const result of results) assert.deepEqual(result, results[0]);
    assert.equal((await rows("xp_events", p.id)).length, 5);
    assert.equal((await rows("expeditions", p.id)).length, 1);
    assert.equal(results[0].totals.xp, 50);
  });

  test("db layer (XP-06): no cap, 300 and 200 new cells on one day give 5,000 XP", async () => {
    const p = await player();
    const first = await ok(finalize(p.id, take(300)));
    const second = await ok(finalize(p.id, take(200)));
    assert.equal(first.xpAwarded, 3000);
    assert.equal(second.xpAwarded, 2000);
    assert.deepEqual(second.totals, { xp: 5000, level: 10, discoveredCells: 500 });
    const xp = await rows("xp_events", p.id);
    assert.equal(xp.length, 500);
    assert.ok(xp.every((r) => r.amount === 10 && r.xp_rules_version === "xp-rules-v1"));
  });

  test("a failure part-way commits nothing and leaves later walks unaffected", async () => {
    const p = await player();
    const [good] = take(1);
    const { error } = await finalize(p.id, [good, "not-a-cell"]);
    assert.ok(error, "an invalid cell must fail the whole transaction");
    assert.equal((await rows("discoveries", p.id)).length, 0);
    assert.equal((await rows("xp_events", p.id)).length, 0);
    assert.equal((await rows("expeditions", p.id)).length, 0);
    const progress = await rows("progress", p.id);
    assert.ok(progress.length === 0 || (progress[0].xp === 0 && progress[0].cursor === 0));
    const after = await ok(finalize(p.id, [good]));
    assert.equal(after.cursor, 3); // starts from 1: the failed call consumed nothing
    assert.equal(after.totals.xp, 10);
  });

  test("db layer (API-03): the same hash with a different finish time, mode or rules version is also a conflict", async () => {
    const p = await player();
    const id = randomUUID();
    const cells = take(2);
    await ok(finalize(p.id, cells, id));
    const call = (patch: Record<string, unknown>) =>
      admin.rpc("finalize_expedition", {
        p_user: p.id, p_id: id, p_content_hash: HASH, p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
        p_started_at: start, p_finished_at: start + 120000, p_distance_m: 79.4, p_accepted_samples: 12,
        p_rejected_samples: {}, p_cells: cells, ...patch,
      });
    assert.match((await call({ p_finished_at: start + 120001 })).error?.message ?? "", /id_conflict/);
    assert.match((await call({ p_started_at: start + 1 })).error?.message ?? "", /id_conflict/);
    assert.match((await call({ p_rules_version: "h3-walk-segments-v2" })).error?.message ?? "", /id_conflict/);
    assert.equal((await call({})).error, null, "the identical request is still a retry");
  });

  test("values that would be stored forever in the result are validated", async () => {
    const p = await player();
    const call = (patch: Record<string, unknown>) =>
      admin.rpc("finalize_expedition", {
        p_user: p.id, p_id: randomUUID(), p_content_hash: HASH, p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
        p_started_at: start, p_finished_at: start + 1000, p_distance_m: 10, p_accepted_samples: 3,
        p_rejected_samples: {}, p_cells: take(1), ...patch,
      });
    for (const patch of [{ p_distance_m: -5 }, { p_accepted_samples: -1 }, { p_rejected_samples: [1, 2] }, { p_rejected_samples: "x" }]) {
      assert.match((await call(patch)).error?.message ?? "", /invalid_payload/, JSON.stringify(patch));
    }
    assert.equal((await rows("expeditions", p.id)).length, 0);
    assert.equal((await rows("progress", p.id)).length === 0 || (await rows("progress", p.id))[0].xp === 0, true);
  });

  test("a mode must be paired with its own rules version, and run and cycle are accepted (D13, D20)", async () => {
    const p = await player();
    const call = (mode: string, version: string, cells: string[]) =>
      admin.rpc("finalize_expedition", {
        p_user: p.id, p_id: randomUUID(), p_content_hash: HASH, p_mode: mode, p_rules_version: version,
        p_started_at: start, p_finished_at: start + 1000, p_distance_m: 10, p_accepted_samples: 3,
        p_rejected_samples: {}, p_cells: cells,
      });
    assert.match((await call("run", "h3-walk-segments-v1", take(1))).error?.message ?? "", /unsupported_rules_version/);
    assert.match((await call("walk", "h3-cycle-segments-v1", take(1))).error?.message ?? "", /unsupported_rules_version/);
    assert.equal((await rows("expeditions", p.id)).length, 0);
    const run = await call("run", "h3-run-segments-v1", take(2));
    assert.equal(run.error, null);
    assert.equal((run.data as { mode: string }).mode, "run");
    const ride = await call("cycle", "h3-cycle-segments-v1", take(1));
    assert.equal(ride.error, null);
    assert.equal((ride.data as { mode: string }).mode, "cycle");
    // Mode never changes the reward: 10 XP per new cell (D07, D14).
    assert.equal((run.data as { xpAwarded: number }).xpAwarded, 20);
    assert.equal((ride.data as { xpAwarded: number }).xpAwarded, 10);
  });

  test("an unsupported mode or malformed hash is refused with nothing stored", async () => {
    const p = await player();
    const bad = await admin.rpc("finalize_expedition", {
      p_user: p.id, p_id: randomUUID(), p_content_hash: HASH, p_mode: "hover",
      p_rules_version: "h3-walk-segments-v1", p_started_at: start, p_finished_at: start + 1,
      p_distance_m: 0, p_accepted_samples: 0, p_rejected_samples: {}, p_cells: take(1),
    });
    assert.ok(bad.error);
    assert.ok((await finalize(p.id, take(1), randomUUID(), "XYZ")).error);
    assert.equal((await rows("expeditions", p.id)).length, 0);
    assert.equal((await rows("discoveries", p.id)).length, 0);
  });
});

describe("level_for_xp (D07: cumulative XP to reach level n is 50 x n x (n - 1))", () => {
  test("db layer (XP-05): thresholds", async () => {
    const table: [number, number][] = [
      [0, 1], [99, 1], [100, 2], [299, 2], [300, 3], [999, 4], [1000, 5],
      [4499, 9], [4500, 10], [18999, 19], [19000, 20],
    ];
    for (const [xp, level] of table) {
      const { data, error } = await admin.rpc("level_for_xp", { p_xp: xp });
      assert.ifError(error);
      assert.equal(data, level, `xp ${xp}`);
    }
  });
});

describe("progress_changes", () => {
  test("pages are ordered, complete, repeatable and end cleanly", async () => {
    const p = await player();
    await ok(finalize(p.id, take(3)));
    await ok(finalize(p.id, take(2)));
    const small = await allChanges(p.client, 2);
    const large = await allChanges(p.client, 500);
    const cursors = small.changes.map((c) => c.cursor);
    assert.deepEqual(cursors, cursors.map((_, i) => i + 1));
    assert.equal(cursors.length, 3 + 3 + 1 + 2 + 2 + 1);
    assert.deepEqual(small.changes, large.changes, "page size does not change the content");
    assert.deepEqual(small.last.totals, { xp: 50, level: 1, discoveredCells: 5 });
    const types = new Set(small.changes.map((c) => c.type));
    assert.deepEqual([...types].sort(), ["discovery", "expedition", "xp"]);
    const end = await p.client.rpc("progress_changes", { after_cursor: small.last.nextCursor, page_size: 10 });
    assert.deepEqual(end.data.changes, []);
    assert.equal(end.data.hasMore, false);
    assert.equal(end.data.nextCursor, small.last.nextCursor);
    const huge = await p.client.rpc("progress_changes", { after_cursor: 0, page_size: 5000 });
    assert.equal(huge.data.changes.length, cursors.length, "a large page size is clamped, not rejected");
  });

  test("a second device pages from zero to the same confirmed state", async () => {
    const p = await player();
    await ok(finalize(p.id, take(4)));
    const second = createClient(url, status.PUBLISHABLE_KEY, options);
    // A new session for the same account is a second device.
    assert.ifError((await second.auth.signInWithPassword({ email: p.email, password: p.password })).error);
    const first = await allChanges(p.client, 500);
    const other = await allChanges(second, 3);
    assert.deepEqual(other.changes, first.changes);
    assert.deepEqual(other.last.totals, first.last.totals);
  });

  test("a player sees none of another player's changes", async () => {
    const a = await player();
    const b = await player();
    await ok(finalize(a.id, take(2)));
    await ok(finalize(b.id, take(3)));
    const seen = await allChanges(a.client, 500);
    assert.equal(seen.last.totals.discoveredCells, 2);
    const mine = new Set((await rows("discoveries", a.id)).map((r) => r.cell));
    for (const c of seen.changes.filter((c) => c.type === "discovery")) assert.ok(mine.has(c.cell));
  });
});

describe("row-level security (PRIVACY-01 private rows, PRIVACY-02 XP part)", () => {
  const tables = ["discoveries", "xp_events", "expeditions", "progress", "expedition_chunks"];

  test("owners read their own rows and nobody else's", async () => {
    const a = await player();
    const b = await player();
    await ok(finalize(a.id, take(2)));
    await ok(finalize(b.id, take(2)));
    const expedition = (await rows("expeditions", a.id))[0];
    // A staged chunk is private raw data (decision 5): only the owner may read it.
    const chunk = await admin.from("expedition_chunks").insert({
      user_id: a.id, expedition_id: expedition.id, chunk_index: 0, sha256: HASH, sample_count: 1,
      first_sequence: 0, samples: [[0, 0, 46.05, 14.5, 5.0, start]], evaluator_state: {}, cells: take(1),
    });
    assert.ifError(chunk.error);
    for (const table of tables) {
      const own = await a.client.from(table).select("user_id");
      assert.ifError(own.error);
      assert.ok(own.data!.length > 0, `${table}: owner sees own rows`);
      assert.ok(own.data!.every((r) => r.user_id === a.id), `${table}: only own rows`);
      const foreign = await b.client.from(table).select("*").eq("user_id", a.id);
      assert.deepEqual(foreign.data, [], `${table}: another player sees nothing`);
    }
  });

  test("clients cannot write rewards, discoveries, progress, results or samples", async () => {
    const a = await player();
    await ok(finalize(a.id, take(1)));
    const expedition = (await rows("expeditions", a.id))[0];
    const attempts = [
      a.client.from("xp_events").insert({ user_id: a.id, expedition_id: expedition.id, reason: "first_discovery", reward_key: take(1)[0], amount: 99999, xp_rules_version: "xp-rules-v1", cursor: 99 }),
      a.client.from("discoveries").insert({ user_id: a.id, cell: take(1)[0], first_expedition_id: expedition.id, cursor: 98 }),
      a.client.from("progress").update({ xp: 999999 }).eq("user_id", a.id),
      a.client.from("expeditions").update({ result: {} }).eq("user_id", a.id),
      a.client.from("expeditions").delete().eq("user_id", a.id),
      a.client.from("expedition_chunks").insert({ user_id: a.id, expedition_id: expedition.id, chunk_index: 5, sha256: HASH, sample_count: 0, first_sequence: 0, samples: [], evaluator_state: {}, cells: [] }),
    ];
    for (const attempt of attempts) {
      const { error, status: code } = await attempt;
      assert.ok(error || code >= 400, "write must be refused");
    }
    assert.equal((await rows("progress", a.id))[0].xp, 10, "XP unchanged by client writes");
    assert.equal((await rows("xp_events", a.id)).length, 1);
  });

  test("clients and anonymous callers cannot run the finalize function", async () => {
    const a = await player();
    const asUser = await a.client.rpc("finalize_expedition", {
      p_user: a.id, p_id: randomUUID(), p_content_hash: HASH, p_mode: "walk",
      p_rules_version: "h3-walk-segments-v1", p_started_at: start, p_finished_at: start + 1,
      p_distance_m: 0, p_accepted_samples: 0, p_rejected_samples: {}, p_cells: take(1),
    });
    assert.ok(asUser.error, "a signed-in client must not finalize");
    const anon = createClient(url, status.PUBLISHABLE_KEY, options);
    assert.ok((await anon.rpc("progress_changes", { after_cursor: 0, page_size: 10 })).error, "anonymous callers have no progress");
    for (const table of tables) assert.ok((await anon.from(table).select("*")).error, `${table}: anonymous read refused`);
    assert.equal((await rows("expeditions", a.id)).length, 0);
  });
});
