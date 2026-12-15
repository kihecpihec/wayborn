import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { after, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { gridDisk } from "h3-js";

// DELETE-01 (account erasure) and DELETE-02 (retention cleanup) against the real local Supabase, with the retention
// numbers of D28: raw samples 90 days, one 30-day anti-abuse hold, resolved reports 12 months, push records 30 days.
// Ages are set by receipt time and by the p_now argument; nothing here waits.

const root = fileURLToPath(new URL("../../..", import.meta.url));
const status = JSON.parse(
  execFileSync("npx", ["--yes", "supabase@2.122.1", "status", "-o", "json"], { cwd: root, encoding: "utf8" }),
);
const url: string = status.API_URL;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, status.SERVICE_ROLE_KEY, options);
const pool = gridDisk("8b7eb57221a3fff", 20).sort();
let next = 0;
const take = (count: number) => pool.slice(next, (next += count));
const DAY = 86_400_000;
const now = () => Date.now();

function sql(query: string): string {
  return execFileSync("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", status.DB_URL, "-c", query], { encoding: "utf8" }).trim();
}

const created: string[] = [];
async function player(name?: string) {
  const email = `${randomUUID()}@example.test`;
  const password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  assert.ifError(error);
  created.push(data.user!.id);
  const client: SupabaseClient = createClient(url, status.PUBLISHABLE_KEY, options);
  assert.ifError((await client.auth.signInWithPassword({ email, password })).error);
  if (name) assert.equal((await client.rpc("set_display_name", { p_name: name })).data.status, "ok");
  return { id: data.user!.id, email, password, client };
}
after(async () => {
  for (const id of created) await admin.auth.admin.deleteUser(id);
});

const hash = () => randomBytes(32).toString("hex");
const samples = (count: number, first: number) =>
  Array.from({ length: count }, (_, i) => [first + i, 0, 46.05, 14.5, 5.0, 1796551200000 + (first + i) * 3000]);

// A committed adventure with `chunks` stored chunks, received `ageDays` ago.
async function adventure(user: string, ageDays: number, chunks = 1, cells: string[] = []) {
  const id = randomUUID();
  for (let i = 0; i < chunks; i++) {
    const { error } = await admin.rpc("stage_chunk", {
      p_user: user, p_expedition: id, p_index: i, p_sha256: hash(), p_first_sequence: i * 3,
      p_samples: samples(3, i * 3), p_state: { after: i }, p_cells: i === 0 ? cells : [],
    });
    assert.ifError(error);
  }
  const { error } = await admin.rpc("finalize_expedition", {
    p_user: user, p_id: id, p_content_hash: "a".repeat(64), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
    p_started_at: now() - ageDays * DAY, p_finished_at: now() - ageDays * DAY + 100_000, p_distance_m: 10,
    p_accepted_samples: 3 * chunks, p_rejected_samples: {}, p_cells: cells, p_received_at: now() - ageDays * DAY,
  });
  assert.ifError(error);
  return id;
}
const chunkCount = (user: string, id: string) =>
  Number(sql(`select count(*) from public.expedition_chunks where user_id = '${user}' and expedition_id = '${id}'`));
const purge = async (batch = 5000) => {
  const { data, error } = await admin.rpc("retention_purge_raw_samples", { p_batch: batch });
  assert.ifError(error);
  return data as { status: string; deleted: number; more: boolean };
};
// The job is global: isolate each test's adventures from older ones left by other runs by checking only its own rows.

describe("DELETE-02: raw GPS retention", () => {
  test("samples older than 90 days are deleted, newer ones kept, and totals do not change", async () => {
    const p = await player();
    const old = await adventure(p.id, 100, 2, take(3));
    const recent = await adventure(p.id, 89, 2);
    const xpBefore = sql(`select xp || ':' || discovered_cells from public.progress where user_id = '${p.id}'`);
    const cellsBefore = sql(`select count(*) from public.discoveries where user_id = '${p.id}'`);
    assert.equal(chunkCount(p.id, old), 2);
    await purge();
    assert.equal(chunkCount(p.id, old), 0, "the 100 day old samples are gone");
    assert.equal(chunkCount(p.id, recent), 2, "the 89 day old samples stay");
    assert.equal(sql(`select xp || ':' || discovered_cells from public.progress where user_id = '${p.id}'`), xpBefore);
    assert.equal(sql(`select count(*) from public.discoveries where user_id = '${p.id}'`), cellsBefore);
    assert.equal(sql(`select count(*) from public.expeditions where user_id = '${p.id}'`), "2", "the confirmed adventures remain");
    assert.ok(sql(`select (result ->> 'distanceM') from public.expeditions where user_id = '${p.id}' and id = '${old}'`) !== "", "the result of the old adventure remains");
  });

  test("a staged upload is never touched by the job, however old", async () => {
    const p = await player();
    const id = randomUUID();
    assert.ifError((await admin.rpc("stage_chunk", { p_user: p.id, p_expedition: id, p_index: 0, p_sha256: hash(), p_first_sequence: 0, p_samples: samples(2, 0), p_state: {}, p_cells: [] })).error);
    sql(`update public.expedition_chunks set created_at = now() - interval '200 days' where user_id = '${p.id}'`);
    await purge();
    assert.equal(chunkCount(p.id, id), 1);
  });

  test("the job works in batches, oldest first, and a repeated run is harmless", async () => {
    const p = await player();
    const a = await adventure(p.id, 150, 2);
    const b = await adventure(p.id, 120, 1);
    const first = await purge(2);
    assert.equal(first.deleted, 2);
    assert.equal(first.more, true);
    assert.equal(chunkCount(p.id, a), 0, "the oldest adventure goes first");
    const second = await purge(2);
    assert.equal(chunkCount(p.id, b), 0);
    assert.equal(second.deleted >= 1, true);
    let guard = 0;
    while ((await purge(2)).more && guard++ < 50);
    assert.equal((await purge()).deleted, 0, "nothing is left to delete");
  });

  test("two jobs at once do not fail or delete anything twice", async () => {
    const p = await player();
    const id = await adventure(p.id, 130, 3);
    const results = await Promise.all([purge(), purge(), purge()]);
    assert.ok(results.every((r) => r.status === "ok" || r.status === "busy"));
    assert.equal(chunkCount(p.id, id), 0);
  });

  test("an anti-abuse hold keeps one adventure's samples for 30 more days and no longer", async () => {
    const p = await player();
    const held = await adventure(p.id, 85, 2);
    const plain = await adventure(p.id, 85, 1);
    const placed = (await admin.rpc("retention_hold_place", { p_user: p.id, p_expedition: held, p_reason: "route repeats exactly across three days", p_by: "operator" })).data;
    assert.equal(placed.status, "ok");
    assert.equal((await admin.rpc("retention_hold_place", { p_user: p.id, p_expedition: held, p_reason: "again", p_by: "operator" })).data.status, "already_held", "a hold cannot be repeated or extended");
    sql(`update public.expeditions set received_at = ${now() - 100 * DAY} where user_id = '${p.id}'`);
    await purge();
    assert.equal(chunkCount(p.id, held), 2, "kept at 100 days");
    assert.equal(chunkCount(p.id, plain), 0, "the unflagged adventure is gone");
    sql(`update public.expeditions set received_at = ${now() - 125 * DAY} where user_id = '${p.id}' and id = '${held}'`);
    await purge();
    assert.equal(chunkCount(p.id, held), 0, "gone after 120 days even though still flagged");
    assert.equal(sql(`select count(*) from public.retention_holds where user_id = '${p.id}'`), "0", "the hold text is dropped with the samples");
  });

  test("a hold cannot revive samples that are already due and needs a reason", async () => {
    const p = await player();
    const due = await adventure(p.id, 95, 1);
    assert.equal((await admin.rpc("retention_hold_place", { p_user: p.id, p_expedition: due, p_reason: "late", p_by: "operator" })).data.status, "expired");
    const fresh = await adventure(p.id, 5, 1);
    assert.equal((await admin.rpc("retention_hold_place", { p_user: p.id, p_expedition: fresh, p_reason: " ", p_by: "operator" })).data.status, "invalid");
    assert.equal((await admin.rpc("retention_hold_place", { p_user: p.id, p_expedition: randomUUID(), p_reason: "unknown", p_by: "operator" })).data.status, "not_found");
    assert.equal((await admin.rpc("retention_hold_release", { p_user: p.id, p_expedition: fresh })).data.status, "not_held");
  });

  test("the limits are enforced by the database and no gameplay purpose can extend raw retention", async () => {
    assert.throws(() => sql(`update public.retention_policy set days = 91 where key = 'raw_samples'`));
    assert.throws(() => sql(`update public.retention_policy set days = 31 where key = 'abuse_hold_extra'`));
    const p = await player();
    const id = await adventure(p.id, 1, 1);
    assert.throws(() => sql(`insert into public.retention_holds (user_id, expedition_id, purpose, reason, placed_by) values ('${p.id}', '${id}', 'party_settlement', 'x settle', 'job')`));
    assert.equal(sql(`select days from public.retention_policy where key = 'raw_samples'`), "90");
  });

  test("players and anonymous callers cannot run or read any of it", async () => {
    const p = await player();
    const id = await adventure(p.id, 100, 1);
    for (const [name, args] of [
      ["retention_purge_raw_samples", {}], ["retention_purge_operational", {}],
      ["retention_hold_place", { p_user: p.id, p_expedition: id, p_reason: "abc", p_by: "me" }],
      ["erase_account_prepare", { p_user: p.id }],
    ] as const) {
      assert.ok((await p.client.rpc(name, args)).error, `${name} is not callable by a player`);
    }
    const anon = createClient(url, status.PUBLISHABLE_KEY, options);
    assert.ok((await anon.rpc("account_erase", { p_confirm: "delete my account" })).error, "anonymous callers cannot erase");
    for (const table of ["retention_holds", "retention_policy", "retention_log"]) {
      const { data, error } = await p.client.from(table).select("*");
      assert.ok(error || (data ?? []).length === 0, `${table} is not readable`);
    }
    assert.equal(chunkCount(p.id, id), 1);
  });

  test("terminal push records after 30 days, resolved reports after 12 months, and nothing still in use", async () => {
    const a = await player();
    const b = await player();
    const ids: Record<string, string> = {};
    const event = async (name: string, ageDays: number, outbox: string) => {
      const row = await admin.from("inbox_events").insert({ user_id: a.id, kind: "friend_request", dedupe_key: `${name}-${randomUUID()}`, actor_id: b.id, payload: {} }).select("id").single();
      assert.ifError(row.error);
      sql(`update public.inbox_events set created_at = now() - interval '${ageDays} days' where id = '${row.data!.id}'`);
      // Inserting the event already queued its push; set the state under test.
      sql(`update public.push_outbox set status = '${outbox}' where event_id = '${row.data!.id}'`);
      assert.equal(sql(`select count(*) from public.push_outbox where event_id = '${row.data!.id}'`), "1");
      ids[name] = row.data!.id;
    };
    await event("sent-old", 40, "sent");
    await event("failed-old", 40, "failed");
    await event("pending-old", 40, "pending");
    await event("sent-new", 10, "sent");
    const ticket = async (name: string, ageDays: number) => {
      const t = `${name}-${randomUUID()}`;
      assert.ifError((await admin.from("push_tickets").insert({ ticket: t, token: `ExponentPushToken[${randomUUID()}]` })).error);
      sql(`update public.push_tickets set created_at = now() - interval '${ageDays} days' where ticket = '${t}'`);
      return t;
    };
    const oldTicket = await ticket("old", 31);
    const newTicket = await ticket("new", 5);
    const report = async (status: string, resolvedDaysAgo: number | null) => {
      const r = await admin.from("reports").insert({ reporter: a.id, subject: b.id, reason: "other", note: null, status }).select("id").single();
      assert.ifError(r.error);
      if (resolvedDaysAgo !== null) sql(`update public.reports set reviewed_at = now() - interval '${resolvedDaysAgo} days' where id = '${r.data!.id}'`);
      return r.data!.id as string;
    };
    const oldResolved = await report("actioned", 400);
    const recentResolved = await report("dismissed", 300);
    const stillOpen = await report("open", null);
    const result = (await admin.rpc("retention_purge_operational")).data;
    assert.ok(result.pushOutbox >= 2 && result.pushTickets >= 1 && result.reports >= 1);
    const outbox = (await admin.from("push_outbox").select("event_id").in("event_id", Object.values(ids))).data!.map((r) => r.event_id);
    assert.deepEqual(outbox.sort(), [ids["pending-old"], ids["sent-new"]].sort(), "only old terminal rows are gone");
    assert.equal((await admin.from("push_tickets").select("ticket").in("ticket", [oldTicket, newTicket])).data!.map((r) => r.ticket).join(), newTicket);
    const reports = (await admin.from("reports").select("id").in("id", [oldResolved, recentResolved, stillOpen])).data!.map((r) => r.id).sort();
    assert.deepEqual(reports, [recentResolved, stillOpen].sort());
  });
});

describe("DELETE-01: account erasure", () => {
  test("the confirmation word is required and an account's own call erases only that account", async () => {
    const p = await player();
    const bystander = await player();
    const wrong = await p.client.rpc("account_erase", { p_confirm: "yes" });
    assert.equal(wrong.data.status, "confirmation_required");
    assert.equal(sql(`select count(*) from auth.users where id = '${p.id}'`), "1");
    const done = await p.client.rpc("account_erase", { p_confirm: "delete my account" });
    assert.ifError(done.error);
    assert.equal(done.data.status, "ok");
    assert.equal(sql(`select count(*) from auth.users where id = '${p.id}'`), "0");
    assert.equal(sql(`select count(*) from auth.users where id = '${bystander.id}'`), "1");
    const again = await createClient(url, status.PUBLISHABLE_KEY, options).auth.signInWithPassword({ email: p.email, password: p.password });
    assert.ok(again.error, "the account can no longer sign in");
  });

  test("everything about the player is gone, other players' data stays, and a guild they led gets a new leader", async () => {
    const leaverName = `Leaver${randomUUID().replace(/-/g, "").slice(0, 8)}`;
    const leaver = await player(leaverName);
    const friend = await player(`Friend${randomUUID().replace(/-/g, "").slice(0, 8)}`);
    await adventure(leaver.id, 3, 2, take(4));
    await adventure(leaver.id, 100, 1);
    const kept = await adventure(friend.id, 3, 1, take(2));
    assert.ifError((await admin.from("push_tokens").insert({ token: `ExponentPushToken[${randomUUID()}]`, user_id: leaver.id, platform: "ios" })).error);
    const token = sql(`select token from public.push_tokens where user_id = '${leaver.id}'`);
    assert.ifError((await admin.from("push_tickets").insert({ ticket: `t-${randomUUID()}`, token })).error);
    const [low, high] = [leaver.id, friend.id].sort();
    assert.ifError((await admin.from("friendships").insert({ user_low: low, user_high: high, requester: leaver.id, status: "accepted" })).error);
    assert.ifError((await admin.from("reports").insert({ reporter: leaver.id, subject: friend.id, reason: "other", note: "kept without the reporter" })).error);
    assert.ifError((await admin.from("reports").insert({ reporter: friend.id, subject: leaver.id, reason: "other", note: null })).error);
    const g = await leaver.client.rpc("guild_create", { p_name: `Erase ${randomUUID().slice(0, 8)}`, p_description: "", p_emblem: "heron", p_policy: "open" });
    assert.ifError(g.error);
    assert.equal(g.data.status, "ok", JSON.stringify(g.data));
    const guild = sql(`select guild_id from public.guild_members where user_id = '${leaver.id}'`);
    assert.ifError((await admin.from("guild_members").insert({ guild_id: guild, user_id: friend.id, role: "member" })).error);

    // Every uuid, text and jsonb column of every public table is searched for the erased id.
    const id = leaver.id;
    const search = () => sql(`
      select string_agg(t.relname || '.' || a.attname, ', ') from pg_class t join pg_namespace n on n.oid = t.relnamespace
      join pg_attribute a on a.attrelid = t.oid and a.attnum > 0 and not a.attisdropped
      where n.nspname = 'public' and t.relkind = 'r' and a.atttypid in ('uuid'::regtype, 'text'::regtype, 'jsonb'::regtype)
      and (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from public.%I where %I::text like %L', t.relname, a.attname, '%${id}%'), false, true, '')))[1]::text::int > 0`);
    assert.ok(search().includes("expeditions.user_id"), "control: before the erasure the search finds the player");
    const done = await leaver.client.rpc("account_erase", { p_confirm: "delete my account" });
    assert.ifError(done.error);
    const hits = search();
    assert.equal(hits, "", `the erased id must not remain in: ${hits}`);
    assert.equal(sql(`select count(*) from public.push_tickets where token = '${token}'`), "0", "device tokens leave with the account");
    assert.equal(sql(`select count(*) from public.profiles where display_name = '${leaverName}'`), "0");

    assert.equal(sql(`select role from public.guild_members where user_id = '${friend.id}'`), "leader", "the remaining member leads the guild");
    assert.equal(sql(`select count(*) from public.expeditions where user_id = '${friend.id}' and id = '${kept}'`), "1");
    assert.equal(sql(`select count(*) from public.discoveries where user_id = '${friend.id}'`), "2");
    assert.equal(sql(`select count(*) from public.reports where subject = '${friend.id}' and reporter is null and note = 'kept without the reporter'`), "1", "a report about someone else keeps its case without the reporter");
    assert.equal(sql(`select count(*) from public.reports where subject = '${id}'`), "0", "a report about the erased player goes with them");
    assert.equal(sql(`select count(*) from public.friendships where '${id}' in (user_low, user_high)`), "0");
  });

  test("a guild whose only member is erased is disbanded", async () => {
    const solo = await player();
    const name = `Solo ${randomUUID().slice(0, 8)}`;
    assert.equal((await solo.client.rpc("set_display_name", { p_name: `Solo${randomUUID().replace(/-/g, "").slice(0, 8)}` })).data.status, "ok");
    const made = await solo.client.rpc("guild_create", { p_name: name, p_description: "", p_emblem: "heron", p_policy: "open" });
    assert.equal(made.data.status, "ok", JSON.stringify(made.data));
    assert.ifError((await solo.client.rpc("account_erase", { p_confirm: "delete my account" })).error);
    assert.equal(sql(`select count(*) from public.guild_members g join public.guilds gg on gg.id = g.guild_id where gg.name = '${name}'`), "0");
    assert.equal(sql(`select disbanded_at is not null from public.guilds where name = '${name}'`), "t");
  });

  test("a new table cannot be added that would block erasure or keep a player", () => {
    // Every foreign key to auth.users must cascade or set null. A restrict/no-action key would make erasure fail for
    // anyone with a row in that table, so the next feature (for example parties) must choose deliberately.
    const bad = sql(`select string_agg(conrelid::regclass::text || '.' || conname, ', ') from pg_constraint
      where confrelid = 'auth.users'::regclass and contype = 'f' and confdeltype not in ('c', 'n')
      and connamespace = 'public'::regnamespace`);
    assert.equal(bad, "", `foreign keys to auth.users that block erasure: ${bad}`);
  });

  test("an erasure is re-applied after a restore brings the account back, and the record expires after 35 days", async () => {
    const p = await player();
    await adventure(p.id, 2, 1, take(2));
    assert.ifError((await p.client.rpc("account_erase", { p_confirm: "delete my account" })).error);
    const hash = `sha256('${p.id}'::text::bytea)`;
    assert.equal(sql(`select count(*) from public.erasure_tombstones where user_hash = ${hash}`), "1", "the tombstone is a hash, not the id");
    assert.equal(sql(`select count(*) from public.erasure_tombstones where encode(user_hash, 'hex') like '%${p.id.slice(0, 8)}%'`), "0");
    // A restore from an older backup puts the account back.
    sql(`insert into auth.users (id, aud, role, email) values ('${p.id}', 'authenticated', 'authenticated', '${randomUUID()}@example.test')`);
    assert.equal(sql(`select count(*) from public.profiles where id = '${p.id}'`), "1", "the restored account is back");
    const bystander = await player();
    const redo = (await admin.rpc("retention_reapply_erasures")).data;
    assert.ok(redo.erased >= 1);
    assert.equal(sql(`select count(*) from auth.users where id = '${p.id}'`), "0");
    assert.equal(sql(`select count(*) from public.profiles where id = '${p.id}'`), "0");
    assert.equal(sql(`select count(*) from auth.users where id = '${bystander.id}'`), "1", "other accounts are untouched");
    sql(`update public.erasure_tombstones set erased_at = now() - interval '36 days' where user_hash = ${hash}`);
    await admin.rpc("retention_purge_operational");
    assert.equal(sql(`select count(*) from public.erasure_tombstones where user_hash = ${hash}`), "0");
  });
});
