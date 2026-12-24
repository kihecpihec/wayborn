import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cellToLatLng, gridDisk, gridPathCells, latLngToCell } from "h3-js";
import { claimOwn } from "./pushClaim.ts";

// PETS, PET_CAPTURE and PET_GROWTH (D31, changes 0048 to 0051) against the real local Supabase and the served `pets` function. Expected
// values are written out from the approved scenarios, never taken from the functions under test. Pets are switched on
// for this suite only and off again afterwards. Municipalities are a synthetic fixture, as in scoreboard.suite.ts.

const root = fileURLToPath(new URL("../../..", import.meta.url));
function backendStatus() {
  try {
    return JSON.parse(execFileSync("npx", ["--yes", "supabase@2.122.1", "status", "-o", "json"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
  } catch {
    throw new Error("The local Supabase backend is not running. Start it with: npx supabase start (see README).");
  }
}
const status = backendStatus();
const url: string = status.API_URL;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, status.SERVICE_ROLE_KEY, options);
const sql = (statement: string) =>
  execFileSync("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", status.DB_URL, "-c", statement], { encoding: "utf8" }).trim();
const deactivate = () => sql("delete from public.pet_config; delete from public.progression_config");

type Result = Record<string, any>;
type Player = { id: string; name: string; client: SupabaseClient; token: string };
const created: string[] = [];
const rounds: string[] = [];
async function rpc(client: SupabaseClient, name: string, args?: Record<string, unknown>): Promise<Result> {
  const { data, error } = await client.rpc(name, args);
  assert.ifError(error);
  return data as Result;
}
async function signIn(email: string, password: string) {
  const client = createClient(url, status.PUBLISHABLE_KEY, options);
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  assert.ifError(error);
  return { client, token: data.session!.access_token };
}
async function player(xp = 0, named = true): Promise<Player> {
  const email = `${randomUUID()}@example.test`;
  const password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  assert.ifError(error);
  const id = data.user!.id;
  created.push(id);
  const session = await signIn(email, password);
  const name = named ? `U${randomUUID().replace(/-/g, "").slice(0, 10)}` : "";
  if (named) assert.equal((await rpc(session.client, "set_display_name", { p_name: name })).status, "ok");
  if (xp) await setXp(id, xp);
  return { id, name, ...session };
}
/** Confirmed XP written directly, as the finalizer or a goal claim writes it. Level 4 is 600 to 999 XP, level 5 is 1,000. */
async function setXp(id: string, xp: number) {
  assert.ifError((await admin.from("progress").upsert({ user_id: id, xp }, { onConflict: "user_id" })).error);
}
const pets = (p: Player) => rpc(p.client, "pet_view");
const save = (p: Player, pet: string | null, revision: number, key = randomUUID()) =>
  rpc(p.client, "pet_save", { p_pet: pet, p_revision: revision, p_key: key });
/** A level 5 player with the unicorn equipped. */
async function rider(): Promise<Player> {
  const p = await player(1_000);
  assert.equal((await save(p, "unicorn", 0)).status, "ok");
  return p;
}

// Open ocean, a new spot for every run, so nothing real or left over is ever touched.
const origin = latLngToCell(-30 - Math.random() * 10, -110 - Math.random() * 10, 11);
const pool = gridDisk(origin, 40).sort();
let next = 0;
const take = (count: number) => {
  assert.ok(next + count <= pool.length, "cell pool exhausted");
  return pool.slice(next, (next += count));
};
const owner = (cell: string) => sql(`select owner_id from public.territory where cell = '${cell}'`);
/** Sends the unicorn for these places, as the `pets` function does once it has turned a position into places. */
const leave = (p: Player, cells: string[], key: string = randomUUID(), refuse: string | null = null, reach = 20) =>
  rpc(admin, "pet_trip_send", { p_user: p.id, p_key: key, p_pet: "unicorn", p_reach: reach, p_cells: cells, p_refuse: refuse });
/** The trip's time is over. Nothing else about it moves, so what happened since it was sent keeps its order. */
const elapse = (p: Player) => sql(`update pet_trip set due_at = sent_at + 1 where user_id = '${p.id}' and settled_at is null`);
async function comeBack(p: Player): Promise<Result> {
  elapse(p);
  assert.equal((await rpc(admin, "pet_trips_tick")).failed, 0);
  return JSON.parse(sql(`select receipt from pet_trip where user_id = '${p.id}' order by settled_at desc, sent_at desc limit 1`));
}
/** A whole trip: sent, out for its time and back. */
async function commit(p: Player, cells: string[], key?: string, refuse?: string | null): Promise<Result> {
  const sent = await leave(p, cells, key, refuse);
  return sent.status === "ok" && !sent.replayed ? { status: "ok", receipt: await comeBack(p), left: await left(p) } : sent;
}
async function send(p: Player, body: Record<string, unknown>) {
  const response = await fetch(`${url}/functions/v1/pets/trip`, {
    method: "POST",
    headers: { Authorization: `Bearer ${p.token}`, apikey: status.PUBLISHABLE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: response.status, body: (await response.json()) as Result };
}
const position = (cell: string, extra: Record<string, unknown> = {}) => {
  const [latitude, longitude] = cellToLatLng(cell);
  return { key: randomUUID(), pet: "unicorn", latitude, longitude, accuracyM: 5, ageMs: 1_000, ...extra };
};
const left = async (p: Player) => (await pets(p)).trip.left as number;

let clock = Date.now() - 3_000_000;
type Loop = { mode?: "walk" | "run" | "cycle"; at?: number; finished?: number; meters?: number };
async function loop(p: Player, cells: string[], { mode = "walk", at = (clock += 5_000), finished = at, meters = 900 }: Loop = {}) {
  return rpc(admin, "finalize_expedition", {
    p_user: p.id, p_id: randomUUID(), p_content_hash: "d".repeat(64), p_mode: mode, p_rules_version: `h3-${mode}-segments-v1`,
    p_started_at: at - 1_800_000, p_finished_at: finished, p_distance_m: meters, p_accepted_samples: 12, p_rejected_samples: {},
    p_cells: [], p_received_at: null, p_capture: { rules: "capture-rules-v2", claimedAt: at, cells, loops: 1, rejected: {} },
  });
}

const MARIBOR = "070";
const release = `fixture-pets-${randomBytes(4).toString("hex")}`;
function attribute(cells: string[]) {
  sql(`insert into cell_regions (version, cell, code, outside) values ${cells.map((c) => `('${release}', '${c}', '${MARIBOR}', false)`).join(",")}`);
  return cells;
}
async function round(boundary = release) {
  const now = Date.now();
  const last = (await admin.from("competitions").select("round").eq("season_id", 1).order("round", { ascending: false }).limit(1).maybeSingle()).data?.round ?? 0;
  const { data, error } = await admin.from("competitions")
    .insert({ season_id: 1, round: Math.max(last + 1, 90_000 + Math.floor(Math.random() * 9_000)), starts_at: new Date(now).toISOString(), ends_at: new Date(now + 3_600_000).toISOString() })
    .select("id").single();
  assert.ifError(error);
  const id = data!.id as string;
  rounds.push(id);
  assert.equal((await rpc(admin, "scoreboard_register_round", { p_competition: id, p_boundary: boundary })).status, "registered");
  await new Promise((resolve) => setTimeout(resolve, 30));
  const tick = (at = Date.now()) => rpc(admin, "competition_tick", { p_now: new Date(at).toISOString(), p_competition: id });
  return { id, tick, ends: now + 3_600_000 };
}
/** A classified, agreed player, as a seated competitor is. */
async function competitor(p: Player) {
  assert.equal((await rpc(admin, "account_class_set", { p_user: p.id, p_class: "player" })).status, "ok");
  assert.equal((await rpc(p.client, "scoreboard_agree", { p_agreement: "scoreboard-disclosure-v1" })).status, "ok");
  return p;
}
const guildOf = async (p: Player) => {
  const made = await rpc(p.client, "guild_create", { p_name: `G${randomUUID().replace(/-/g, "").slice(0, 10)}`, p_description: "", p_emblem: "heron", p_policy: "open" });
  assert.equal(made.status, "ok");
  return sql(`select guild_id from public.guild_members where user_id = '${p.id}'`);
};
/** A guild large enough to be rostered: the player and two more members. */
async function crew(p: Player) {
  const guild = await guildOf(p);
  for (const mate of await Promise.all([player(), player()]))
    assert.equal((await rpc(mate.client, "guild_request", { p_guild: guild })).status, "joined");
  return guild;
}
const points = async (p: Player, c: { id: string }, scope = MARIBOR) =>
  (await rpc(p.client, "scoreboard_view", { p_competition: c.id, p_scope: scope })).own.points as number;

before(() => {
  sql("insert into competition_settings values ('test_controls', 'on') on conflict do nothing");
  deactivate();
  sql(`insert into boundary_releases (version, country, digest, source, licence, attribution, algorithm, fixture)
       values ('${release}', 'SI', '${randomBytes(32).toString("hex")}', 'synthetic acceptance fixture', 'test only',
               'Synthetic fixture', 'h3-r11-centre-inclusive-lower-code-v1', true);
       insert into municipalities values ('${release}', '${MARIBOR}', 'Maribor');
       update boundary_releases set sealed_at = now() where version = '${release}'`);
});
after(async () => {
  deactivate();
  for (const id of rounds) await admin.from("competitions").delete().eq("id", id);
  for (const id of created) await admin.auth.admin.deleteUser(id);
});

describe("activation", () => {
  test("PETS-01 before activation there is no pet, and reconciling a level 5 player twice gives one unicorn, unequipped", async () => {
    const veteran = await player(1_000);
    assert.deepEqual(await pets(veteran), { status: "inactive" });
    assert.equal((await rpc(admin, "pets_activate")).status, "progression_inactive");
    await rpc(admin, "progression_activate");
    assert.deepEqual(await pets(veteran), { status: "inactive" }, "progression alone brings no pets");
    assert.deepEqual(await save(veteran, "unicorn", 0), { status: "inactive" });

    assert.equal((await rpc(admin, "pets_activate")).status, "ok");
    assert.deepEqual(await rpc(admin, "pets_activate"), { status: "ok", granted: 0 });
    const v = await pets(veteran);
    assert.deepEqual([v.level, v.pets.map((x: Result) => [x.id, x.owned]), v.equipped, v.trip], [5, [["unicorn", true]], null, null]);
    assert.deepEqual(v.receipts.map((g: Result) => [g.kind, g.ref, g.origin]), [["pet", "unicorn", "history"]]);
    assert.equal(sql(`select count(*) from pet_right where user_id = '${veteran.id}'`), "1");
    assert.equal(sql(`select count(*) from reward_grants where user_id = '${veteran.id}' and kind = 'pet'`), "1");

    const beginner = await player(600);
    assert.equal((await save(beginner, "unicorn", 0)).status, "not_owned");
    assert.equal((await save(veteran, "dragon", 0)).status, "not_owned");
    assert.equal((await pets(beginner)).equipped, null);
  });

  test("captures stay off until their own activation", async () => {
    const p = await rider();
    const [cell] = take(1);
    assert.deepEqual(await commit(p, [cell]), { status: "inactive" });
    assert.equal(owner(cell), "");
    assert.equal((await rpc(admin, "pet_capture_activate")).status, "ok");
    assert.equal(await left(p), 3);
  });

  test("clients cannot read pet tables or call the service functions", async () => {
    const p = await rider();
    for (const table of ["pet_right", "pet_loadout", "pet_config", "pet_use_day", "pet_definition", "pet_use_policy", "pet_trip", "pet_bond", "pet_bond_walk"])
      assert.ok((await p.client.from(table).select("*")).error, table);
    assert.ok((await p.client.from("pet_use").select("receipt")).error, "receipts are not selectable");
    for (const [name, args] of [
      ["pets_activate", {}], ["pet_capture_activate", {}],
      ["pet_trip_send", { p_user: p.id, p_key: randomUUID(), p_pet: "unicorn", p_reach: 20, p_cells: take(1) }],
      ["pet_trip_reach", { p_user: p.id }], ["pet_trip_settle", { p_user: p.id }], ["pet_trip_state", { p_user: p.id }], ["pet_trips_tick", {}],
      ["pet_settle", { p_user: p.id, p_level: 5, p_origin: "sync" }],
    ] as const) assert.ok((await p.client.rpc(name, args)).error, name);
    const anon = createClient(url, status.PUBLISHABLE_KEY, options);
    assert.ok((await anon.rpc("pet_view")).error);
    assert.ok((await anon.rpc("pet_save", { p_pet: null, p_revision: 0, p_key: randomUUID() })).error);
    assert.ok((await anon.rpc("pet_rename", { p_pet: "unicorn", p_name: "Biscuit" })).error);
  });
});

describe("ownership", () => {
  test("PETS-05 level 4 sees a locked unicorn with 420 XP to go; level 5 gets the unicorn and the satchel once, neither equipped", async () => {
    const low = await player(580);
    const locked = await pets(low);
    assert.deepEqual([locked.level, 1_000 - locked.xp, locked.pets[0].unlockLevel, locked.pets[0].owned], [3, 420, 5, false]);
    await setXp(low.id, 999);
    assert.deepEqual([(await pets(low)).level, (await pets(low)).pets[0].owned], [4, false]);
    await setXp(low.id, 1_000);
    await setXp(low.id, 1_200);
    const v = await pets(low);
    assert.deepEqual([v.level, v.pets[0].owned, v.equipped], [5, true, null]);
    assert.equal(sql(`select string_agg(kind || ':' || ref, ',' order by kind) from reward_grants where user_id = '${low.id}' and kind in ('item', 'pet')`),
      "item:field_satchel,pet:unicorn");
    const { appearance, receipts, unlocks, honors } = await rpc(low.client, "progression_view");
    assert.notEqual(appearance.pack, "field_satchel");
    for (const list of [receipts, unlocks]) assert.ok(!list.some((g: Result) => g.kind === "pet"), "older apps never meet an unknown reward");
    assert.ok(!honors.includes("pet:unicorn"));
    await rpc(low.client, "reward_ack", { p_through: v.receipts[0].seq });
    assert.deepEqual((await pets(low)).receipts, []);
  });

  test("PETS-02 two stale saves leave one equipped pet and one conflict, and a retry is not a conflict", async () => {
    const p = await player(1_000);
    sql("insert into pet_definition values ('test_fox', 1, 'Test fox', 'none', 99) on conflict do nothing");
    sql(`insert into pet_right values ('${p.id}', 'test_fox', 'level', 'fixture', 1)`);
    try {
      const answers = await Promise.all([save(p, "unicorn", 0), save(p, "test_fox", 0)]);
      assert.deepEqual(answers.map((a) => a.status).sort(), ["conflict", "ok"]);
      const won = answers.find((a) => a.status === "ok")!.equipped;
      assert.deepEqual([(await pets(p)).equipped, (await pets(p)).revision], [won, 1]);
      assert.equal(answers.find((a) => a.status === "conflict")!.equipped, won, "the loser learns what is equipped");
      const key = randomUUID();
      const saved = await save(p, null, 1, key);
      assert.deepEqual(saved, { status: "ok", equipped: null, revision: 2 });
      assert.deepEqual(await save(p, null, 1, key), saved, "the same save again");
      assert.equal((await save(p, "unicorn", 2, key)).status, "conflict", "a key names one save");
      assert.equal(sql(`select count(*) from pet_right where user_id = '${p.id}'`), "2");
    } finally {
      sql("delete from pet_loadout where pet_id = 'test_fox'; delete from pet_right where pet_id = 'test_fox'; delete from pet_definition where id = 'test_fox'");
    }
  });

  test("PETS-04 an older app changes the character and the unicorn stays; others see only the equipped pet", async () => {
    const [p, other] = [await rider(), await player()];
    const character = { base: "feminine", skin: "deep", hair: "bun", hairColour: "silver", eyes: "green", facialHair: "none", detail: "none" };
    assert.equal((await rpc(p.client, "equip_appearance", { p_head: "gold_cap", p_outfit: "trail_jacket", p_pack: "daypack", p_character: character })).status, "ok");
    assert.equal((await rpc(p.client, "appearance_save", { p_appearance: { backdrop: "sunward" } })).status, "ok");
    assert.equal((await pets(p)).equipped, "unicorn");
    const seen = await rpc(other.client, "player_profile", { p_name: p.name });
    assert.equal(seen.pet, "unicorn");
    assert.deepEqual(Object.keys(seen).filter((k) => /pet|capture/i.test(k)), ["pet", "petName"], "no revision, right or captures left");
    assert.equal(sql(`select count(*) from pet_right where user_id = '${p.id}'`), "1");
    assert.equal((await save(p, null, 1)).status, "ok");
    assert.equal((await rpc(other.client, "player_profile", { p_name: p.name })).pet, null);
  });

  test("PETS-09 the beta gift reaches everyone once at any level, and ends without taking anything back", async () => {
    const here = await player(0), earned = await player(1_000);
    assert.deepEqual([(await pets(here)).pets[0].owned, (await pets(here)).pets[0].gift, (await pets(earned)).pets[0].gift], [false, false, false]);
    for (const p of [here, earned]) assert.ok((await p.client.rpc("pets_beta_gift", { p_on: true })).error, "only an operator starts it");
    try {
      const first = await rpc(admin, "pets_beta_gift", { p_on: true });
      assert.equal(first.status, "ok");
      assert.ok(first.granted >= 1);
      assert.deepEqual(await rpc(admin, "pets_beta_gift", { p_on: true }), { status: "ok", on: true, granted: 0 });
      // Someone new owns it the first time their app asks, without XP, and only once however many phones ask.
      const late = await player();
      await Promise.all([pets(late), pets(late), pets(late)]);
      for (const p of [here, late]) {
        const v = await pets(p);
        assert.deepEqual([v.level, v.pets[0].owned, v.pets[0].gift, v.equipped], [1, true, true, null]);
        assert.deepEqual(v.receipts.map((g: Result) => [g.kind, g.ref, g.origin]), [["pet", "unicorn", "beta"]]);
        assert.ok(!(await rpc(p.client, "progression_view")).receipts.some((g: Result) => g.kind === "pet"), "older apps never meet an unknown reward");
      }
      assert.equal((await save(late, "unicorn", 0)).status, "ok");
      // Whoever earned theirs keeps it as earned, and level 5 brings the gifted player only the satchel.
      assert.deepEqual([(await pets(earned)).pets[0].owned, (await pets(earned)).pets[0].gift], [true, false]);
      await setXp(here.id, 1_000);
      assert.equal(sql(`select string_agg(kind || ':' || origin, ',' order by kind) from reward_grants where user_id = '${here.id}' and kind in ('item', 'pet')`).split(",").length, 2);
      assert.equal(sql(`select count(*) from pet_right where user_id = '${here.id}'`), "1");
      // The end of the beta: owners keep it, the next player starts at level 5 again.
      assert.deepEqual(await rpc(admin, "pets_beta_gift", { p_on: false }), { status: "ok", on: false, granted: 0 });
      assert.deepEqual([(await pets(late)).equipped, (await pets(late)).pets[0].gift], ["unicorn", true]);
      assert.equal((await pets(await player(999))).pets[0].owned, false);
    } finally {
      sql("update pet_config set beta_gift = false");
    }
  });

  test("PETS-06 the latest name reaches its player and visitors, and naming leaves the equipped pet alone", async () => {
    const [p, other, none] = [await rider(), await player(), await player(600)];
    const rename = (who: Player, name: string) => rpc(who.client, "pet_rename", { p_pet: "unicorn", p_name: name });
    const seen = async () => { const v = await rpc(other.client, "player_profile", { p_name: p.name }); return [v.pet, v.petName]; };
    const before = await pets(p);
    assert.equal(before.pets[0].givenName, null);
    assert.deepEqual(await seen(), ["unicorn", null]);

    assert.deepEqual(await rename(p, "Biscuit"), { status: "ok", name: "Biscuit" });
    assert.deepEqual(await seen(), ["unicorn", "Biscuit"]);
    assert.deepEqual(await rename(p, "  Žuta   zvezda 7 "), { status: "ok", name: "Žuta zvezda 7" });
    assert.equal((await rpc(p.client, "appearance_save", { p_appearance: { backdrop: "sunward" } })).status, "ok");
    const after = await pets(p);
    assert.deepEqual([after.pets[0].givenName, after.equipped, after.revision], ["Žuta zvezda 7", "unicorn", before.revision]);
    assert.deepEqual(await seen(), ["unicorn", "Žuta zvezda 7"]);

    // Two players can use the same name.
    const twin = await rider();
    assert.deepEqual(await rename(twin, "Žuta zvezda 7"), { status: "ok", name: "Žuta zvezda 7" });
    assert.deepEqual(await rename(none, "Biscuit"), { status: "not_owned" });
    assert.deepEqual(await rpc(p.client, "pet_rename", { p_pet: "dragon", p_name: "Biscuit" }), { status: "not_owned" });

    // A unicorn that stays home is nobody else's business.
    assert.equal((await save(p, null, after.revision)).status, "ok");
    assert.deepEqual(await seen(), [null, null]);
    assert.equal((await pets(p)).pets[0].givenName, "Žuta zvezda 7");
  });

  test("PETS-07 a name that is empty, too long or refused changes nothing", async () => {
    const p = await rider();
    const rename = async (name: string | null) => (await rpc(p.client, "pet_rename", { p_pet: "unicorn", p_name: name })).status;
    assert.equal(await rename("Sixteen letters1"), "ok");
    for (const name of ["", "   ", null, "Seventeen letters", "Bis-cuit", "Biscuit!", "🦄", "Bis\ncuit", "Бисквит", "a×b"])
      assert.equal(await rename(name), "invalid", JSON.stringify(name));
    for (const name of ["Wayborn", "Wayborn Support", "the ADMIN", "Shithead", "Shít", "s h i t", "Pička", "M o d 1"])
      assert.equal(await rename(name), "not_allowed", name);
    assert.equal((await pets(p)).pets[0].givenName, "Sixteen letters1");
    assert.equal(await rename("Modest"), "ok", "a refused word inside an ordinary one is fine");
  });
});

describe("capture", () => {
  test("PET_CAPTURE-02 three trips succeed, the fourth changes nothing and the next UTC day starts with three", async () => {
    const p = await rider();
    const cells = take(5);
    for (const [i, cell] of cells.slice(0, 3).entries()) {
      const done = await commit(p, [cell]);
      assert.deepEqual([done.status, done.receipt.cells, done.left], ["ok", [cell], 2 - i]);
      assert.equal(owner(cell), p.id);
    }
    const refused = await commit(p, [cells[3]]);
    assert.deepEqual([refused.status, refused.trip.left, owner(cells[3])], ["limit", 0, ""]);
    const midnight = new Date(refused.trip.resetsAt);
    assert.deepEqual([midnight.getUTCHours(), midnight.getUTCMinutes(), refused.trip.resetsAt > Date.now(), refused.trip.resetsAt - Date.now() <= 86_400_000], [0, 0, true, true]);
    // Midnight passes: everything used so far belongs to yesterday.
    sql(`update pet_use_day set day = day - 1 where user_id = '${p.id}'; update pet_use set day = day - 1 where user_id = '${p.id}'; update pet_trip set day = day - 1 where user_id = '${p.id}'`);
    assert.equal(await left(p), 3, "never more than three");
    const today = await commit(p, [cells[4]]);
    assert.deepEqual([today.status, today.left], ["ok", 2]);
  });

  test("PET_CAPTURE-03 takes the open and the rival's place, leaves its own and a guild mate's, and uses one trip", async () => {
    const [p, mate, rival, viewer] = [await rider(), await player(), await player(), await player()];
    const guild = await guildOf(p);
    assert.equal((await rpc(mate.client, "guild_request", { p_guild: guild })).status, "joined");
    const [open, theirs, own, mates] = take(4);
    await loop(rival, [theirs]);
    await loop(p, [own]);
    await loop(mate, [mates]);
    const held = sql(`select captured_at from territory where cell = '${own}'`);
    const before = Number(sql(`select coalesce(cursor, 0) from progress where user_id = '${p.id}'`));
    const done = await commit(p, [open, theirs, own, mates]);
    assert.equal(done.status, "ok");
    assert.deepEqual([done.receipt.cells, done.receipt.fromRivals, done.left], [[open, theirs].sort(), [{ name: rival.name, cells: 1 }], 2]);
    assert.deepEqual([open, theirs, own, mates].map(owner), [p.id, p.id, p.id, mate.id]);
    assert.equal(sql(`select captured_at from territory where cell = '${own}'`), held, "own ground is not renewed");
    // Every device learns the revealed ground from the ordered page older apps already read.
    const page = await rpc(p.client, "progress_changes", { after_cursor: before, page_size: 10 });
    const change = page.changes.find((c: Result) => c.type === "capture");
    assert.deepEqual([change.cells, change.takenCells, change.cursor], [[open, theirs].sort(), 2, before + 1]);
    assert.ok(!page.changes.some((c: Result) => c.type !== "capture"), "revealed, never discovered");
    assert.equal((await rpc(viewer.client, "progress_changes", { after_cursor: 0, page_size: 10 })).changes.length, 0);
    // The previous owner hears about it as about any loss.
    assert.equal(sql(`select payload->>'count' from inbox_events where user_id = '${rival.id}' and kind = 'territory_loss'`), "1");
  });

  test("PET_CAPTURE-04 only own and guild ground is a clear refusal without a used trip", async () => {
    const [p, mate] = [await rider(), await player()];
    assert.equal((await rpc(mate.client, "guild_request", { p_guild: await guildOf(p) })).status, "joined");
    const [own, mates] = take(2);
    await loop(p, [own]);
    await loop(mate, [mates]);
    const refused = await commit(p, [own, mates]);
    assert.deepEqual([refused.status, refused.trip.left], ["nothing", 3]);
    assert.deepEqual([owner(own), owner(mates)], [p.id, mate.id]);
    assert.equal(sql(`select count(*) from pet_use where user_id = '${p.id}'`), "0");
  });

  test("PET_CAPTURE-05 three trips raise every rank by their places and nothing else", async () => {
    const [a, b, victim] = [await rider(), await rider(), await player()];
    const guilds = [await crew(a), await crew(b)];
    for (const p of [a, b]) await competitor(p);
    const c = await round();
    assert.equal((await c.tick()).started, 1);
    const cells = attribute(take(24));
    const pet = attribute(take(6));
    await loop(a, cells.slice(0, 12), { at: Date.now() - 60_000 });
    await loop(b, cells.slice(12), { at: Date.now() - 60_000 });
    await loop(victim, [pet[0]], { at: Date.now() - 50_000 });

    const scrub = (value: unknown, p: Player, guild: string) =>
      JSON.parse(JSON.stringify(value).replaceAll(p.id, "ME").replaceAll(p.name, "ME").replaceAll(guild, "GUILD"));
    const own = (rows: string) => sql(rows).split("\n");
    async function totals(p: Player, guild: string) {
      const achievements = await rpc(p.client, "achievements_view"); // reading them pays what is due, so this comes first
      const progression = await rpc(p.client, "progression_view");
      const goals = await rpc(p.client, "goals_view");
      return scrub({
        progress: own(`select xp, xp_level from (select xp, level_for_xp(xp) as xp_level from progress where user_id = '${p.id}') x`),
        coins: (await rpc(p.client, "economy_state")).wallet.balance,
        ledger: own(`select coalesce(sum(delta), 0), count(*) from coin_ledger where user_id = '${p.id}'`),
        goals: goals.windows.map((w: Result) => (w.goals ?? []).map((g: Result) => [g.id, g.progress ?? g.value])),
        mastery: [progression.days, progression.today.paths, progression.today.loop, progression.today.places],
        achievements: achievements.achievements.map((x: Result) => [x.id, x.progress ?? x.value, x.unlockedAt != null]),
        walk: own(`select scope, points from scoreboard_live_scores('${c.id}') where user_id = '${p.id}' and scope like '%:%' order by 1`),
        boards: (await rpc(p.client, "competition_mine", { p_competition: c.id })).mine.boards,
        activity: own(`select board, cells, points from competition_live_scores('${c.id}') where user_id = '${p.id}' and track = 'individual' order by 1`),
        season: own(`select count(*) from capture_season_rewards where user_id = '${p.id}'`),
        discovered: own(`select count(*) from discoveries where user_id = '${p.id}'`),
      }, p, guild);
    }
    /** Everything that ranks: Frontier local and national, the guild's round, and the ground that breaks a tie. */
    const ranks = async (p: Player, guild: string) => ({
      frontier: [await points(p, c), await points(p, c, "SI")],
      league: own(`select points from scoreboard_live_scores('${c.id}') where user_id = '${p.id}' and scope = 'SI'`),
      guildLeague: own(`select points from league_contributions('${c.id}') where guild = '${guild}' and player = '${p.id}'`),
      guild: own(`select cells, points, held_cells from competition_live_scores('${c.id}') where guild_id = '${guild}' and user_id = '${p.id}'`),
    });
    const ranked = (cells: number) => ({ frontier: [cells, cells], league: [`${cells}`], guildLeague: [`${cells}`], guild: [`${cells}|${cells}|${cells}`] });
    const start = await totals(a, guilds[0]);
    assert.deepEqual(start, await totals(b, guilds[1]), "identical before");
    assert.deepEqual(start.walk, ["070:walk|12", "SI:walk|12"], "the comparison sees real points");
    assert.deepEqual(start.activity, ["walk|12|12"]);
    assert.deepEqual([await ranks(a, guilds[0]), await ranks(b, guilds[1])], [ranked(12), ranked(12)]);

    for (let i = 0; i < 3; i++) assert.equal((await commit(a, pet.slice(i * 2, i * 2 + 2))).status, "ok");
    assert.deepEqual(await ranks(a, guilds[0]), ranked(18), "each captured place scores once");
    assert.deepEqual(await ranks(b, guilds[1]), ranked(12));
    assert.deepEqual(await totals(a, guilds[0]), start, "no reward and no activity board moved");
    assert.deepEqual(await totals(b, guilds[1]), start);
    const held = async (p: Player) => (await rpc(p.client, "records")).territoryCells;
    assert.deepEqual([await held(a), await held(b)], [18, 12]);
    assert.equal(sql(`select count(*) from capture_reveals where user_id = '${a.id}' and cell in (${pet.map((x) => `'${x}'`).join()})`), "6");

    // The frozen round agrees with the live one.
    await c.tick(c.ends + 1_000);
    const frozen = (p: Player) => own(`select scope, points from scoreboard_scores where competition_id = '${c.id}' and user_id = '${p.id}' order by 1`);
    assert.deepEqual(frozen(a), ["070|18", "070:walk|12", "SI|18", "SI:walk|12"]);
    assert.deepEqual(frozen(b), ["070|12", "070:walk|12", "SI|12", "SI:walk|12"]);
  });

  test("PET_CAPTURE-06 a later loop adds the pet's place to its activity board only and pays no capture XP", async () => {
    const p = await competitor(await rider());
    const guild = await crew(p);
    const c = await round();
    assert.equal((await c.tick()).started, 1);
    const [cell, early] = attribute(take(2));
    assert.equal((await commit(p, [cell])).status, "ok");
    const board = (mode: string) => sql(`select coalesce(sum(points), 0) from scoreboard_live_scores('${c.id}') where user_id = '${p.id}' and scope = '${MARIBOR}:${mode}'`);
    assert.deepEqual([await points(p, c), board("walk")], [1, "0"], "a pet capture claims, but nobody walked");
    const claims = () => sql(`select count(*) from competition_claims('${c.id}', 'member') where guild_id = '${guild}'`);
    assert.equal(claims(), "1");
    const xp = () => sql(`select xp from progress where user_id = '${p.id}'`);
    const xpBefore = xp();
    const walked = await loop(p, [cell], { at: Date.now() + 1_000 });
    assert.deepEqual([walked.capture.takenCells, xp()], [0, xpBefore]);
    assert.deepEqual([await points(p, c), claims(), board("walk")], [1, "1", "1"]);
    await loop(p, [cell], { at: Date.now() + 2_000, mode: "run" });
    assert.deepEqual([await points(p, c), claims(), board("walk"), board("run")], [1, "1", "1", "0"], "once");
    assert.equal(sql(`select origin from territory where cell = '${cell}'`), "adventure");

    // The loop closed just before the send, inside the adventure that ends after the trip: it took the ground first, so it
    // is paid and counted like any loop.
    const closed = Date.now();
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal((await commit(p, [early])).status, "ok");
    const heldSince = Number(sql(`select captured_at from territory where cell = '${early}'`));
    assert.ok(heldSince > closed);
    const during = await loop(p, [early], { at: closed, finished: Date.now() + 1_000 });
    assert.deepEqual([during.capture.takenCells, during.capture.xp, during.capture.fromRivals], [1, 10, []]);
    assert.deepEqual([await points(p, c), board("walk")], [2, "2"]);
    assert.equal(Number(sql(`select captured_at from territory where cell = '${early}'`)), heldSince, "time never runs back");
  });

  test("an adventure older than a rival's pet capture does not take the place back", async () => {
    const [p, rival] = [await player(), await rider()];
    const [cell] = take(1);
    const before = Date.now() - 60_000;
    assert.equal((await commit(rival, [cell])).status, "ok");
    await loop(p, [cell], { at: before });
    assert.equal(owner(cell), rival.id);
    await loop(p, [cell], { at: Date.now() + 1_000 });
    assert.equal(owner(cell), p.id);
  });

  test("PET_CAPTURE-07 two phones share the last trip and a retry finds the trip that left", async () => {
    const p = await rider();
    const cells = take(5);
    await commit(p, [cells[0]]);
    await commit(p, [cells[1]]);
    const keys = [randomUUID(), randomUUID()];
    const answers = await Promise.all([leave(p, [cells[2]], keys[0]), leave(p, [cells[3]], keys[1])]);
    assert.deepEqual(answers.map((x) => x.status).sort(), ["away", "ok"]);
    const won = answers.findIndex((x) => x.status === "ok");
    // Both phones know the same trip and that none is left.
    for (const answer of answers) assert.deepEqual([answer.trip.away.cells, answer.trip.left], [[cells[2 + won]], 0]);
    // The response was lost: the same key again, even with a position that has aged.
    const retry = await leave(p, [cells[4]], keys[won]);
    assert.deepEqual([retry.status, retry.replayed, retry.trip], ["ok", true, answers[won].trip]);
    assert.deepEqual(await leave(p, [], keys[won], "stale_fix"), retry);
    const receipt = await comeBack(p);
    assert.deepEqual([(await leave(p, [cells[4]], keys[won])).trip.back, receipt.cells], [receipt, [cells[2 + won]]], "the key still names its trip");
    assert.deepEqual([owner(cells[4]), owner(cells[3 - won])], ["", ""]);
    assert.equal(sql(`select count(*) from pet_use where user_id = '${p.id}'`), "3");
    assert.equal((await leave(p, [cells[4]])).status, "limit");
    // Two copies of one request at once are one trip, and so are two calls that end it.
    const twin = await rider();
    const key = randomUUID();
    const [cell] = take(1);
    const both = await Promise.all([leave(twin, [cell], key), leave(twin, [cell], key)]);
    assert.deepEqual(both.map((x) => x.replayed).sort(), [false, true]);
    elapse(twin);
    await Promise.all([rpc(admin, "pet_trips_tick"), pets(twin), pets(twin), rpc(admin, "pet_trips_tick")]);
    assert.deepEqual([owner(cell), await left(twin), sql(`select count(*) from pet_use where user_id = '${twin.id}'`)], [twin.id, 2, "1"]);
    assert.equal(sql(`select count(*) from inbox_events where user_id = '${twin.id}' and kind = 'pet_back'`), "1");
  });

  test("PET_CAPTURE-08 a weak, old or unusable position, or no equipped unicorn, changes nothing", async () => {
    const p = await rider();
    const [cell] = take(1);
    for (const [extra, answer] of [
      [{ accuracyM: 11 }, "weak_fix"], [{ accuracyM: null }, "weak_fix"], [{ accuracyM: 0 }, "weak_fix"],
      [{ ageMs: 11_000 }, "stale_fix"], [{ ageMs: -60_000 }, "stale_fix"],
    ] as const) assert.deepEqual((await send(p, position(cell, extra))).body, { status: answer });
    // The phone can't name places, a map centre, a day or another player: such a request is not understood at all.
    for (const extra of [{ cells: [cell] }, { mapCentre: true }, { user: p.id }, { latitude: "1" }, { key: "1" }])
      assert.equal((await send(p, position(cell, extra))).status, 400);
    assert.equal((await send({ ...p, token: "nobody" }, position(cell))).status, 401);
    assert.equal((await save(p, null, 1)).status, "ok");
    assert.deepEqual((await send(p, position(cell))).body, { status: "not_equipped" });
    const nameless = await player(1_000, false);
    assert.equal((await save(nameless, "unicorn", 0)).status, "ok");
    assert.deepEqual((await send(nameless, position(cell))).body, { status: "no_username" });
    assert.equal(owner(cell), "");
    assert.deepEqual([await left(p), await left(nameless)], [3, 3]);
  });

  test("PET_CAPTURE-11 the position is stored nowhere, and deleting the account erases the trips and the ground", async () => {
    const [p, rival] = [await rider(), await player()];
    // Three places meet where the frozen fixture stands (src/pets.test.ts); here only the server's answer matters.
    const [a, b] = [take(1)[0], origin];
    const [latitude, longitude] = cellToLatLng(gridPathCells(a, b)[0]);
    await loop(rival, [latLngToCell(latitude, longitude, 11)]);
    const body = position(a, { latitude: latitude + 0.0000123, longitude: longitude + 0.0000123 });
    const done = await send(p, body);
    assert.deepEqual([done.status, done.body.status], [200, "ok"]);
    const receipt = await comeBack(p);
    assert.ok(receipt.cells.length >= 1);
    const stored = sql(`select coalesce(string_agg(x, ' '), '') from (
      select to_jsonb(t)::text as x from pet_use t where user_id = '${p.id}' union all
      select to_jsonb(t)::text from pet_trip t where user_id = '${p.id}' union all
      select to_jsonb(t)::text from inbox_events t where user_id = '${p.id}' union all
      select to_jsonb(t)::text from pet_use_day t where user_id = '${p.id}' union all
      select to_jsonb(t)::text from capture_transfers t where to_owner = '${p.id}' union all
      select to_jsonb(t)::text from inbox_events t where actor_id = '${p.id}') s`);
    assert.ok(stored.includes(receipt.id));
    for (const text of [stored, JSON.stringify(done.body), JSON.stringify(receipt)])
      for (const value of [body.latitude, body.longitude] as number[]) assert.ok(!text.includes(String(Math.abs(value)).slice(0, 8)), "no position");
    // The function's only log lines name a failed step and a status, nothing about the player or the place.
    const logs = readFileSync(new URL("../../../supabase/functions/pets/index.ts", import.meta.url), "utf8").match(/console\..*/g);
    assert.deepEqual(logs, ['console.warn("scoreboard_map_cells failed", response.status);', 'console.warn("scoreboard_map_cells failed");']);

    assert.ifError((await admin.auth.admin.deleteUser(p.id)).error);
    created.splice(created.indexOf(p.id), 1);
    for (const table of ["pet_use", "pet_use_day", "pet_trip", "pet_bond", "pet_bond_walk", "pet_right", "pet_loadout", "capture_reveals"])
      assert.equal(sql(`select count(*) from ${table} where user_id = '${p.id}'`), "0", table);
    assert.equal(sql(`select count(*) from territory where owner_id = '${p.id}'`), "0");
  });

  test("PET_CAPTURE-12 the served function attributes the places, and a trip survives a failed attribution", async () => {
    // A real (non-fixture) release: one municipality around this run's patch of ocean. Removed again below.
    const version = `${release}-real`;
    const [latitude, longitude] = cellToLatLng(origin);
    sql(`insert into boundary_releases (version, country, digest, source, licence, attribution, algorithm)
           values ('${version}', 'SI', '${randomBytes(32).toString("hex")}', 'synthetic square', 'test only', 'Synthetic', 'h3-r11-centre-inclusive-lower-code-v1');
         insert into municipalities values ('${version}', '${MARIBOR}', 'Maribor');
         insert into boundary_shapes values ('${version}', '${MARIBOR}', extensions.st_multi(extensions.st_makeenvelope(${longitude - 1}, ${latitude - 1}, ${longitude + 1}, ${latitude + 1}, 4326)));
         insert into boundary_masks select version, geom from boundary_shapes where version = '${version}';
         update boundary_releases set sealed_at = now() where version = '${version}'`);
    const mapping = "function public.scoreboard_map_cells(text[], double precision[], double precision[])";
    try {
      const p = await competitor(await rider());
      const c = await round(version);
      assert.equal((await c.tick()).started, 1);
      const first = await send(p, position(take(1)[0]));
      assert.equal(first.body.status, "ok");
      const cells = (await comeBack(p)).cells.length as number;
      assert.ok(cells >= 1);
      assert.deepEqual([await points(p, c), await points(p, c, "SI")], [cells, cells]);

      sql(`revoke execute on ${mapping} from service_role`);
      const second = await send(p, position(pool[pool.length - 1]));
      assert.deepEqual([second.status, second.body.status], [200, "ok"]);
      const [place] = (await comeBack(p)).cells;
      assert.equal(owner(place), p.id);
      assert.equal(sql(`select count(*) from cell_regions where version = '${version}' and cell = '${place}'`), "0");
    } finally {
      sql(`grant execute on ${mapping} to service_role`);
      for (const id of rounds) await admin.from("competitions").delete().eq("id", id);
      sql(`set session_replication_role = replica;
           delete from cell_regions where version = '${version}'; delete from boundary_shapes where version = '${version}';
           delete from boundary_masks where version = '${version}'; delete from municipalities where version = '${version}';
           delete from boundary_releases where version = '${version}'`);
    }
  });

  test("PET_CAPTURE-13 nothing changes for 30 minutes, then the places count in the round that is running", async () => {
    const p = await competitor(await rider());
    const [a, b, late] = attribute(take(3));
    const sent = await leave(p, [a, b]);
    const { away } = sent.trip;
    assert.deepEqual([away.dueAt - away.sentAt, away.cells, away.reachM, sent.trip.left], [1_800_000, [a, b].sort(), 20, 2]);
    assert.ok(Math.abs(away.sentAt - Date.now()) < 5_000);
    // One pet out at a time, and neither the schedule nor the app ends a trip early.
    const second = await leave(p, [late]);
    assert.deepEqual([second.status, second.trip.away.id, second.trip.left], ["away", away.id, 2]);
    await rpc(admin, "pet_trips_tick");
    assert.deepEqual([(await pets(p)).trip.away.id, (await pets(p)).trip.back, owner(a)], [away.id, null, ""]);
    // The round starts while the unicorn is out.
    const c = await round();
    assert.equal((await c.tick()).started, 1);
    assert.equal(await points(p, c), 0);
    // Without the schedule the player's own app ends it.
    elapse(p);
    const { trip } = await pets(p);
    assert.deepEqual([trip.away, trip.back.id, trip.back.cells, trip.back.faster], [null, away.id, [a, b].sort(), []]);
    assert.deepEqual([owner(a), owner(b), await points(p, c)], [p.id, p.id, 2]);
    assert.equal((await rpc(p.client, "pet_trip_seen", { p_trip: away.id })).status, "ok");
    assert.equal((await pets(p)).trip.back, null, "shown once");
    assert.equal((await leave(p, [late])).status, "ok");
  });

  test("PET_CAPTURE-14 whoever walks around a place after the unicorn left keeps it, also when the walk arrives later", async () => {
    const [p, luka, mate] = [await rider(), await player(), await player()];
    assert.equal((await rpc(mate.client, "guild_request", { p_guild: await guildOf(p) })).status, "joined");
    const [before, early, late, own, mates] = take(5);
    // Only on revealed ground does the player learn a name.
    sql(`insert into capture_reveals (user_id, cell) values ('${p.id}', '${early}')`);
    await loop(luka, [before], { at: Date.now() - 60_000 });
    const sent = (await leave(p, [before, early, late, own, mates])).trip.away.sentAt as number;
    await loop(luka, [early], { at: sent + 1 });
    await loop(p, [own], { at: sent + 1 });
    await loop(mate, [mates], { at: sent + 1 });
    const receipt = await comeBack(p);
    assert.deepEqual(receipt.cells, [before, late].sort());
    assert.deepEqual(receipt.faster, [{ by: "guild", name: null, cells: 1 }, { by: "player", name: luka.name, cells: 1 }, { by: "you", name: null, cells: 1 }]);
    assert.deepEqual([before, early, late, own, mates].map(owner), [p.id, luka.id, p.id, p.id, mate.id]);
    assert.equal(await left(p), 2);
    // Luka closed this loop while the unicorn was out and uploads it now.
    const uploaded = await loop(luka, [late], { at: sent + 2, finished: Date.now() });
    assert.deepEqual([uploaded.capture.takenCells, owner(late)], [1, luka.id]);
    assert.ok(Number(sql(`select count(*) from inbox_events where user_id = '${p.id}' and kind = 'territory_loss'`)) >= 1);
    // An older walk is not faster.
    await loop(luka, [before], { at: sent - 1, finished: Date.now() });
    assert.equal(owner(before), p.id);
  });

  test("PET_CAPTURE-14 the player's own loop during the trip is paid, and of two unicorns the first one home wins", async () => {
    const p = await rider();
    const [cell, shared] = take(2);
    const xp = () => Number(sql(`select xp from progress where user_id = '${p.id}'`));
    const sent = (await leave(p, [cell])).trip.away.sentAt as number;
    await comeBack(p);
    const start = xp();
    // The walk ends after the unicorn is back, but its loop was closed before.
    const walked = await loop(p, [cell], { at: sent, finished: Date.now() });
    assert.deepEqual([walked.capture.takenCells, walked.capture.xp, walked.capture.fromRivals, xp() - start], [1, 10, [], 10]);
    const again = await loop(p, [cell], { at: Date.now() + 1_000 });
    assert.deepEqual([again.capture.takenCells, again.capture.xp], [0, 0], "own ground pays nothing");

    const rival = await rider();
    await leave(rival, [shared]);
    await new Promise((resolve) => setTimeout(resolve, 5));
    await leave(p, [shared]);
    assert.deepEqual((await comeBack(rival)).cells, [shared]);
    const second = await comeBack(p);
    assert.deepEqual([second.cells, second.faster, owner(shared)], [[], [{ by: "pet", name: null, cells: 1 }], rival.id]);
  });

  test("PET_CAPTURE-15 a trip that brings nothing home is given back, but never as a fourth trip tomorrow", async () => {
    const [p, luka] = [await rider(), await player()];
    const [cell, other] = take(2);
    let sent = (await leave(p, [cell])).trip;
    assert.equal(sent.left, 2);
    await loop(luka, [cell], { at: sent.away.sentAt + 1 });
    const cursor = () => sql(`select cursor from progress where user_id = '${p.id}'`);
    const before = cursor();
    const receipt = await comeBack(p);
    assert.deepEqual([receipt.cells, receipt.returned, await left(p), cursor()], [[], true, 3, before]);
    assert.equal(sql(`select count(*) from pet_use where user_id = '${p.id}'`), "0");
    // Sent before midnight, back after it: the day it belonged to is over.
    sent = (await leave(p, [other])).trip;
    await loop(luka, [other], { at: sent.away.sentAt + 1 });
    sql(`update pet_use_day set day = day - 1 where user_id = '${p.id}'; update pet_trip set day = day - 1 where user_id = '${p.id}'`);
    assert.deepEqual([(await comeBack(p)).returned, await left(p)], [false, 3]);
    assert.equal(sql(`select free_used from pet_use_day where user_id = '${p.id}'`), "0");
  });

  test("PET_CAPTURE-16 one notification per trip names no place, and none is sent once the player has seen it", async () => {
    const p = await rider();
    const token = `ExponentPushToken[pet-${randomUUID().slice(0, 12)}]`;
    assert.equal((await rpc(p.client, "push_token_register", { p_token: token, p_platform: "ios" })).status, "ok");
    const mine = () => claimOwn(admin, (t) => t === token);
    const cells = take(4);
    await leave(p, cells.slice(0, 3));
    assert.deepEqual(await mine(), [], "nothing while it is out");
    const receipt = await comeBack(p);
    await rpc(admin, "pet_trips_tick");
    const [push, ...rest] = (await mine()) as Result[];
    assert.deepEqual([push.title, push.body, push.link, push.count, rest.length], ["Your unicorn is back", "It captured 3 places for you.", "/pet-trip", 1, 0]);
    assert.ok(![...cells, receipt.id, p.name].some((x) => JSON.stringify(push).includes(x)), "no place, trip or name");
    const inbox = async (kind: string) => ((await rpc(p.client, "inbox_view", { p_kind: kind })).events as Result[]).filter((e) => e.kind === "pet_back");
    assert.deepEqual((await inbox("all_with_pets")).map((e) => [e.count, e.actor, e.read]), [[3, null, false]]);
    for (const older of ["all_kinds", "everything", "every", "territory", "friends", "guild"]) assert.deepEqual(await inbox(older), [], older);
    assert.equal((await rpc(p.client, "pet_trip_seen", { p_trip: receipt.id })).status, "ok");
    assert.equal((await inbox("all_with_pets"))[0].read, true);
    // Seen in the app before the push left: no alert. One place reads as one.
    const next = await commit(p, [cells[3]]);
    sql(`update push_outbox o set next_attempt_at = now() from inbox_events e where e.id = o.event_id and e.user_id = '${p.id}'`);
    await rpc(p.client, "pet_trip_seen", { p_trip: next.receipt.id });
    assert.deepEqual(await mine(), []);
    const other = await player();
    assert.equal((await rpc(other.client, "pet_trip_seen", { p_trip: next.receipt.id })).status, "not_found");
  });
});

describe("growth", () => {
  const growth = async (p: Player) => (await pets(p)).pets[0].growth as Result;

  test("PET_GROWTH-01 confirmed distance with the unicorn counts once, cycling for a third, and nothing before it", async () => {
    const p = await player(1_000);
    const at = Date.now() + 1_000;
    const walk = (extra: Loop = {}) => loop(p, take(1), { at, ...extra });
    await walk({ meters: 4_000 });
    assert.deepEqual(await growth(p), { metres: 0, reachM: 20, fromMetres: 0, nextMetres: 5_000, maxReachM: 30, seenReachM: 20 }, "the unicorn was at home");
    assert.equal((await save(p, "unicorn", 0)).status, "ok");
    await walk({ meters: 3_000 });
    await walk({ meters: 1_000, mode: "run" });
    await walk({ meters: 2_997, mode: "cycle" });
    assert.deepEqual([(await growth(p)).metres, (await growth(p)).reachM], [4_999, 20]);
    // An adventure from before growth began adds nothing, and a trip never does.
    await walk({ at: Number(sql("select growth_from from pet_config")) - 1, meters: 9_000 });
    await commit(p, take(1));
    assert.equal((await growth(p)).metres, 4_999);
    // The same adventure confirmed twice counts once; a corrected result corrects the distance.
    const id = randomUUID();
    const same = () => rpc(admin, "finalize_expedition", {
      p_user: p.id, p_id: id, p_content_hash: "e".repeat(64), p_mode: "walk", p_rules_version: "h3-walk-segments-v1", p_started_at: at - 1_000, p_finished_at: at,
      p_distance_m: 2_001, p_accepted_samples: 12, p_rejected_samples: {}, p_cells: [], p_received_at: null, p_capture: null,
    });
    await same();
    await same();
    assert.deepEqual([(await growth(p)).metres, (await growth(p)).reachM, (await growth(p)).nextMetres], [7_000, 21, 15_000]);
    sql(`update expeditions set result = result || '{"distanceM": 1}' where user_id = '${p.id}' and id = '${id}'`);
    assert.deepEqual([(await growth(p)).metres, (await growth(p)).reachM], [5_000, 21]);
  });

  test("PET_GROWTH-02 one metre more after 5, 15, 35, 65, 105, 155, 220, 300, 395 and 500 km, and never more than 30", () => {
    const reach = (km: number) => Number(sql(`select pet_growth(${km * 1_000}) ->> 'reachM'`));
    for (const [km, metres] of [[5, 21], [15, 22], [35, 23], [65, 24], [105, 25], [155, 26], [220, 27], [300, 28], [395, 29], [500, 30]] as const)
      assert.deepEqual([reach(km - 0.001), reach(km)], [metres - 1, metres], `${km} km`);
    assert.deepEqual([reach(0), reach(5_000), sql("select pet_growth(600000) ->> 'nextMetres'")], [20, 30, ""]);
  });

  test("PET_GROWTH-03 the server uses the reach the unicorn has grown to, whatever the phone believes", async () => {
    const [young, grown] = [await rider(), await rider()];
    sql(`insert into pet_bond (user_id, pet_id, metres) values ('${grown.id}', 'unicorn', 500000)`);
    // 22 m from the nearest border: outside 20 m, inside 30 m. The border point is the middle of two neighbours' centres.
    const [cell] = take(1);
    const [here, there] = [cellToLatLng(cell), cellToLatLng(gridDisk(cell, 1).find((x) => x !== cell)!)];
    const metres = Math.hypot((there[0] - here[0]) * 111_195, (there[1] - here[1]) * 111_195 * Math.cos((here[0] * Math.PI) / 180));
    const share = 0.5 - 22 / metres;
    const spot = { latitude: here[0] + (there[0] - here[0]) * share, longitude: here[1] + (there[1] - here[1]) * share };
    const [a, b] = [await send(young, position(cell, spot)), await send(grown, position(cell, spot))];
    assert.deepEqual([a.body.trip.away.reachM, a.body.trip.away.cells], [20, [cell]]);
    assert.equal(b.body.trip.away.reachM, 30);
    assert.ok(b.body.trip.away.cells.length > 1 && b.body.trip.away.cells.includes(cell));
    assert.equal((await send(young, { ...position(cell, spot), reachM: 30 })).status, 400);
    assert.ok((await admin.rpc("pet_trip_send", { p_user: young.id, p_key: randomUUID(), p_pet: "unicorn", p_reach: 21, p_cells: [cell], p_refuse: null })).error === null, "one is out already");
    await comeBack(young);
    assert.ok((await admin.rpc("pet_trip_send", { p_user: young.id, p_key: randomUUID(), p_pet: "unicorn", p_reach: 21, p_cells: take(1), p_refuse: null })).error, "more than it has grown to");
  });

  test("PET_GROWTH-04 a new reach is shown once, and only up to what was reached", async () => {
    const p = await rider();
    sql(`insert into pet_bond (user_id, pet_id, metres) values ('${p.id}', 'unicorn', 35000)`);
    assert.deepEqual([(await growth(p)).reachM, (await growth(p)).seenReachM], [23, 20]);
    await rpc(p.client, "pet_growth_seen", { p_pet: "unicorn", p_reach: 30 });
    assert.equal((await growth(p)).seenReachM, 20);
    await rpc(p.client, "pet_growth_seen", { p_pet: "unicorn", p_reach: 23 });
    await rpc(p.client, "pet_growth_seen", { p_pet: "unicorn", p_reach: 21 });
    assert.equal((await growth(p)).seenReachM, 23);
  });
});
