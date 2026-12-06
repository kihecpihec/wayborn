import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { after, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { gridDisk } from "h3-js";

// Database-layer tests for chunk staging (contract section 3, decisions D06 and D16) against the
// real local Supabase. The evaluator is not involved: staging stores whatever state and cells the
// endpoint hands it. Not registered as API-05 or SYNC scenarios, which need the HTTP endpoints.

const root = fileURLToPath(new URL("../../..", import.meta.url));
const status = JSON.parse(
  execFileSync("npx", ["--yes", "supabase@2.122.1", "status", "-o", "json"], { cwd: root, encoding: "utf8" }),
);
const url: string = status.API_URL;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, status.SERVICE_ROLE_KEY, options);
const pool = gridDisk("8b7eb57221a2fff", 12).sort();
let next = 0;
const take = (count: number) => pool.slice(next, (next += count));

const created: string[] = [];
async function player() {
  const email = `${randomUUID()}@example.test`;
  const password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  assert.ifError(error);
  created.push(data.user!.id);
  const client: SupabaseClient = createClient(url, status.PUBLISHABLE_KEY, options);
  assert.ifError((await client.auth.signInWithPassword({ email, password })).error);
  return { id: data.user!.id, client };
}
after(async () => {
  for (const id of created) await admin.auth.admin.deleteUser(id);
});

const hash = () => randomBytes(32).toString("hex");
const samples = (count: number, firstSequence: number) =>
  Array.from({ length: count }, (_, i) => [firstSequence + i, 0, 46.05, 14.5, 5.0, 1796551200000 + (firstSequence + i) * 3000]);
function stage(user: string, expedition: string, index: number, first: number, count: number, extra: Record<string, unknown> = {}) {
  return admin.rpc("stage_chunk", {
    p_user: user, p_expedition: expedition, p_index: index, p_sha256: hash(), p_first_sequence: first,
    p_samples: samples(count, first), p_state: { after: index }, p_cells: [], ...extra,
  });
}
async function ok(call: ReturnType<typeof stage>) {
  const { data, error } = await call;
  assert.ifError(error);
  return data as Record<string, any>;
}
async function chunkRows(user: string, expedition: string) {
  const { data, error } = await admin.from("expedition_chunks").select("*").eq("user_id", user).eq("expedition_id", expedition).order("chunk_index");
  assert.ifError(error);
  return data as Record<string, any>[];
}
function finalize(user: string, id: string, cells: string[]) {
  return admin.rpc("finalize_expedition", {
    p_user: user, p_id: id, p_content_hash: "a".repeat(64), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
    p_started_at: 1796551200000, p_finished_at: 1796551300000, p_distance_m: 10, p_accepted_samples: 5,
    p_rejected_samples: {}, p_cells: cells,
  });
}

describe("stage_chunk", () => {
  test("chunks are accepted in order and the tail is available for the next evaluation", async () => {
    const p = await player();
    const id = randomUUID();
    assert.deepEqual(await ok(stage(p.id, id, 0, 0, 3)), { index: 0, sampleCount: 3, nextIndex: 1 });
    assert.deepEqual(await ok(stage(p.id, id, 1, 3, 2, { p_state: { carry: "last fix" }, p_cells: take(2) })), { index: 1, sampleCount: 2, nextIndex: 2 });
    const open = (await admin.rpc("staged_expedition", { p_user: p.id, p_expedition: id })).data;
    assert.equal(open.status, "open");
    assert.deepEqual(open.chunks.map((c: any) => [c.index, c.sampleCount]), [[0, 3], [1, 2]]);
    assert.equal(open.nextIndex, 2);
    assert.equal(open.nextSequence, 5);
    assert.deepEqual(open.lastState, { carry: "last fix" });
    assert.equal((await chunkRows(p.id, id)).length, 2);
  });

  test("a skipped index is chunk_missing and stores nothing; the right chunk then succeeds", async () => {
    const p = await player();
    const id = randomUUID();
    await ok(stage(p.id, id, 0, 0, 3));
    const { error } = await stage(p.id, id, 2, 5, 2);
    assert.match(error?.message ?? "", /chunk_missing/);
    assert.equal((await chunkRows(p.id, id)).length, 1);
    assert.equal((await ok(stage(p.id, id, 1, 3, 2))).nextIndex, 2);
  });

  test("a chunk that does not continue the sequence is out_of_order", async () => {
    const p = await player();
    const id = randomUUID();
    assert.match((await stage(p.id, id, 0, 4, 2)).error?.message ?? "", /out_of_order/, "the first chunk starts at 0");
    await ok(stage(p.id, id, 0, 0, 3));
    assert.match((await stage(p.id, id, 1, 4, 2)).error?.message ?? "", /out_of_order/, "a gap");
    assert.match((await stage(p.id, id, 1, 2, 2)).error?.message ?? "", /out_of_order/, "an overlap");
    assert.equal((await chunkRows(p.id, id)).length, 1);
  });

  test("time and segment must not go backwards across a chunk boundary", async () => {
    const p = await player();
    const at = (sequence: number, segment: number, time: number) => [sequence, segment, 46.05, 14.5, 5.0, time];
    const send = (id: string, index: number, first: number, rows: number[][]) =>
      admin.rpc("stage_chunk", { p_user: p.id, p_expedition: id, p_index: index, p_sha256: hash(), p_first_sequence: first, p_samples: rows, p_state: {}, p_cells: [] });
    for (const [name, next, expected] of [
      ["earlier time", at(2, 2, 900), "out_of_order"],
      ["same time", at(2, 2, 1000), "out_of_order"],
      ["lower segment", at(2, 1, 1500), "out_of_order"],
      ["later time, same segment", at(2, 2, 1001), null],
      ["later time, new segment", at(2, 3, 1001), null],
    ] as [string, number[], string | null][]) {
      const id = randomUUID();
      assert.ifError((await send(id, 0, 0, [at(0, 2, 500), at(1, 2, 1000)])).error);
      const { error } = await send(id, 1, 2, [next]);
      if (expected) assert.match(error?.message ?? "", new RegExp(expected), name);
      else assert.ifError(error);
    }
  });

  test("malformed staging input is refused as invalid_payload and stores nothing", async () => {
    const p = await player();
    const id = randomUUID();
    const call = (patch: Record<string, unknown>) =>
      admin.rpc("stage_chunk", { p_user: p.id, p_expedition: id, p_index: 0, p_sha256: hash(), p_first_sequence: 0, p_samples: samples(2, 0), p_state: {}, p_cells: [], ...patch });
    for (const [name, patch] of [
      ["negative index", { p_index: -1 }],
      ["empty samples", { p_samples: [] }],
      ["samples not an array", { p_samples: { a: 1 } }],
      ["first sequence disagrees with the samples", { p_first_sequence: 1 }],
      ["bad hash", { p_sha256: "XYZ" }],
    ] as [string, Record<string, unknown>][]) {
      assert.match((await call(patch)).error?.message ?? "", /invalid_payload/, name);
    }
    assert.equal((await chunkRows(p.id, id)).length, 0);
    assert.equal((await ok(stage(p.id, id, 0, 0, 2))).nextIndex, 1, "a valid upload still starts at index 0");
  });

  test("resending a chunk is idempotent; different content for its index is id_conflict", async () => {
    const p = await player();
    const id = randomUUID();
    const sha = hash();
    const first = await ok(stage(p.id, id, 0, 0, 3, { p_sha256: sha }));
    assert.deepEqual(await ok(stage(p.id, id, 0, 0, 3, { p_sha256: sha })), first);
    const { error } = await stage(p.id, id, 0, 0, 3);
    assert.match(error?.message ?? "", /id_conflict/);
    const rows = await chunkRows(p.id, id);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].sha256, sha, "the original chunk is untouched");
  });

  test("concurrent identical chunks store one row; concurrent different chunks let exactly one win", async () => {
    const p = await player();
    const id = randomUUID();
    const sha = hash();
    const same = await Promise.all(Array.from({ length: 6 }, () => ok(stage(p.id, id, 0, 0, 3, { p_sha256: sha }))));
    for (const ack of same) assert.deepEqual(ack, same[0]);
    assert.equal((await chunkRows(p.id, id)).length, 1);

    const other = randomUUID();
    const results = await Promise.all(Array.from({ length: 4 }, () => stage(p.id, other, 0, 0, 3)));
    assert.equal(results.filter((r) => !r.error).length, 1);
    assert.equal(results.filter((r) => /id_conflict/.test(r.error?.message ?? "")).length, 3);
    assert.equal((await chunkRows(p.id, other)).length, 1);
  });

  test("two players can use the same expedition id independently", async () => {
    const a = await player();
    const b = await player();
    const id = randomUUID();
    await ok(stage(a.id, id, 0, 0, 3));
    assert.equal((await ok(stage(b.id, id, 0, 0, 2))).sampleCount, 2);
    assert.equal((await chunkRows(a.id, id))[0].sample_count, 3);
  });

  test("a player has at most 5 open uploads; finishing one frees a place", async () => {
    const p = await player();
    const open = Array.from({ length: 5 }, () => randomUUID());
    for (const id of open) await ok(stage(p.id, id, 0, 0, 3));
    const sixth = randomUUID();
    assert.match((await stage(p.id, sixth, 0, 0, 3)).error?.message ?? "", /rate_limited/);
    assert.equal((await ok(stage(p.id, open[0], 1, 3, 2))).nextIndex, 2, "an open upload keeps working at the limit");
    assert.ifError((await finalize(p.id, open[0], take(1))).error);
    assert.equal((await ok(stage(p.id, sixth, 0, 0, 3))).nextIndex, 1, "a committed upload no longer counts");
  });

  test("uncommitted chunks expire together 7 days after the last activity", async () => {
    const p = await player();
    const id = randomUUID();
    await ok(stage(p.id, id, 0, 0, 3));
    const firstExpiry = (await chunkRows(p.id, id))[0].expires_at;
    await ok(stage(p.id, id, 1, 3, 2));
    const rows = await chunkRows(p.id, id);
    assert.equal(rows[0].expires_at, rows[1].expires_at, "one expiry for the whole upload");
    assert.notEqual(rows[0].expires_at, firstExpiry, "the expiry slides with the new chunk");
    // Database time only: the newest chunk expires exactly 7 days after it was created.
    const lifetime = new Date(rows[1].expires_at).getTime() - new Date(rows[1].created_at).getTime();
    assert.equal(lifetime, 7 * 86400000);

    await admin.from("expedition_chunks").update({ expires_at: new Date(Date.now() - 1000).toISOString() }).eq("user_id", p.id).eq("expedition_id", id);
    assert.equal((await admin.rpc("staged_expedition", { p_user: p.id, p_expedition: id })).data, null, "expired means not found");
    assert.equal((await ok(stage(p.id, id, 0, 0, 4))).nextIndex, 1, "the phone can upload again from its own copy");
    const fresh = await chunkRows(p.id, id);
    assert.equal(fresh.length, 1);
    assert.equal(fresh[0].sample_count, 4);
  });

  test("expire_staged_chunks removes only expired, uncommitted rows", async () => {
    const p = await player();
    const old = randomUUID();
    const live = randomUUID();
    const done = randomUUID();
    await ok(stage(p.id, old, 0, 0, 3));
    await ok(stage(p.id, live, 0, 0, 3));
    await ok(stage(p.id, done, 0, 0, 3));
    assert.ifError((await finalize(p.id, done, take(1))).error);
    await admin.from("expedition_chunks").update({ expires_at: new Date(Date.now() - 1000).toISOString() }).eq("user_id", p.id).eq("expedition_id", old);
    const { data, error } = await admin.rpc("expire_staged_chunks");
    assert.ifError(error);
    assert.ok(data >= 1);
    assert.equal((await chunkRows(p.id, old)).length, 0);
    assert.equal((await chunkRows(p.id, live)).length, 1);
    assert.equal((await chunkRows(p.id, done)).length, 1, "committed samples are kept");
  });
});

describe("staging racing a commit", () => {
  test("a chunk arriving while its expedition commits never ends up with an expiry", async () => {
    for (let round = 0; round < 25; round++) {
      const p = await player();
      const id = randomUUID();
      await ok(stage(p.id, id, 0, 0, 3));
      const [committed, late] = await Promise.all([finalize(p.id, id, take(1)), stage(p.id, id, 1, 3, 2)]);
      assert.ifError(committed.error);
      assert.ok(!late.error || /id_conflict/.test(late.error.message), `round ${round}: ${late.error?.message}`);
      for (const row of await chunkRows(p.id, id)) {
        assert.equal(row.expires_at, null, `round ${round}: chunk ${row.chunk_index} of a committed expedition must not expire`);
      }
    }
  });
});

describe("after a commit", () => {
  test("finalizing keeps the raw samples with no expiry and answers as accepted", async () => {
    const p = await player();
    const id = randomUUID();
    const sha = hash();
    await ok(stage(p.id, id, 0, 0, 3, { p_sha256: sha }));
    const result = (await finalize(p.id, id, take(2))).data;
    const rows = await chunkRows(p.id, id);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].expires_at, null, "committed samples are never expired");
    assert.equal(rows[0].samples.length, 3);
    const staged = (await admin.rpc("staged_expedition", { p_user: p.id, p_expedition: id })).data;
    assert.equal(staged.status, "accepted");
    assert.deepEqual(staged.result, result);
    assert.deepEqual(await ok(stage(p.id, id, 0, 0, 3, { p_sha256: sha })), { index: 0, sampleCount: 3, nextIndex: 1 }, "a retried chunk is acknowledged");
    assert.match((await stage(p.id, id, 1, 3, 2)).error?.message ?? "", /id_conflict/, "no new chunks for a committed expedition");
  });
});

describe("privileges", () => {
  test("clients and anonymous callers cannot stage, read staging state or expire chunks", async () => {
    const p = await player();
    const anon = createClient(url, status.PUBLISHABLE_KEY, options);
    const id = randomUUID();
    for (const client of [p.client, anon]) {
      assert.ok((await client.rpc("stage_chunk", { p_user: p.id, p_expedition: id, p_index: 0, p_sha256: hash(), p_first_sequence: 0, p_samples: samples(1, 0), p_state: {}, p_cells: [] })).error);
      assert.ok((await client.rpc("staged_expedition", { p_user: p.id, p_expedition: id })).error);
      assert.ok((await client.rpc("expire_staged_chunks")).error);
    }
    assert.equal((await chunkRows(p.id, id)).length, 0);
  });
});
