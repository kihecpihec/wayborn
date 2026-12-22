import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cellToLatLng, gridDisk, gridPathCells, latLngToCell } from "h3-js";

// PETS and PET_CAPTURE (D31, changes 0048 and 0049) against the real local Supabase and the served `pets` function. Expected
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
const commit = (p: Player, cells: string[], key: string = randomUUID(), refuse: string | null = null) =>
  rpc(admin, "pet_capture_commit", { p_user: p.id, p_key: key, p_pet: "unicorn", p_cells: cells, p_refuse: refuse });
async function send(p: Player, body: Record<string, unknown>) {
  const response = await fetch(`${url}/functions/v1/pets/capture`, {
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
const left = async (p: Player) => (await pets(p)).capture.left as number;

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
    assert.deepEqual([v.level, v.pets.map((x: Result) => [x.id, x.owned]), v.equipped, v.capture], [5, [["unicorn", true]], null, null]);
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
    for (const table of ["pet_right", "pet_loadout", "pet_config", "pet_use_day", "pet_definition", "pet_use_policy"])
      assert.ok((await p.client.from(table).select("*")).error, table);
    assert.ok((await p.client.from("pet_use").select("receipt")).error, "receipts are not selectable");
    for (const [name, args] of [
      ["pets_activate", {}], ["pet_capture_activate", {}],
      ["pet_capture_commit", { p_user: p.id, p_key: randomUUID(), p_pet: "unicorn", p_cells: take(1) }],
      ["pet_settle", { p_user: p.id, p_level: 5, p_origin: "sync" }],
    ] as const) assert.ok((await p.client.rpc(name, args)).error, name);
    const anon = createClient(url, status.PUBLISHABLE_KEY, options);
    assert.ok((await anon.rpc("pet_view")).error);
    assert.ok((await anon.rpc("pet_save", { p_pet: null, p_revision: 0, p_key: randomUUID() })).error);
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
    assert.deepEqual(Object.keys(seen).filter((k) => /pet|capture/i.test(k)), ["pet"], "no revision, right or captures left");
    assert.equal(sql(`select count(*) from pet_right where user_id = '${p.id}'`), "1");
    assert.equal((await save(p, null, 1)).status, "ok");
    assert.equal((await rpc(other.client, "player_profile", { p_name: p.name })).pet, null);
  });
});

describe("capture", () => {
  test("PET_CAPTURE-02 three captures succeed, the fourth changes nothing and the next UTC day starts with three", async () => {
    const p = await rider();
    const cells = take(5);
    for (const [i, cell] of cells.slice(0, 3).entries()) {
      const done = await commit(p, [cell]);
      assert.deepEqual([done.status, done.receipt.cells, done.receipt.capture.left], ["ok", [cell], 2 - i]);
      assert.equal(owner(cell), p.id);
    }
    const refused = await commit(p, [cells[3]]);
    assert.deepEqual([refused.status, refused.capture.left, owner(cells[3])], ["limit", 0, ""]);
    const midnight = new Date(refused.capture.resetsAt);
    assert.deepEqual([midnight.getUTCHours(), midnight.getUTCMinutes(), refused.capture.resetsAt > Date.now(), refused.capture.resetsAt - Date.now() <= 86_400_000], [0, 0, true, true]);
    // Midnight passes: everything used so far belongs to yesterday.
    sql(`update pet_use_day set day = day - 1 where user_id = '${p.id}'; update pet_use set day = day - 1 where user_id = '${p.id}'`);
    assert.equal(await left(p), 3, "never more than three");
    const today = await commit(p, [cells[4]]);
    assert.deepEqual([today.status, today.receipt.capture.left], ["ok", 2]);
  });

  test("PET_CAPTURE-03 takes the open and the rival's place, leaves its own and a guild mate's, and uses one capture", async () => {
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
    assert.deepEqual([done.receipt.cells, done.receipt.fromRivals, done.receipt.capture.left], [[open, theirs].sort(), [{ name: rival.name, cells: 1 }], 2]);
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

  test("PET_CAPTURE-04 only own and guild ground is a clear refusal without a used capture", async () => {
    const [p, mate] = [await rider(), await player()];
    assert.equal((await rpc(mate.client, "guild_request", { p_guild: await guildOf(p) })).status, "joined");
    const [own, mates] = take(2);
    await loop(p, [own]);
    await loop(mate, [mates]);
    const refused = await commit(p, [own, mates]);
    assert.deepEqual([refused.status, refused.capture.left], ["nothing", 3]);
    assert.deepEqual([owner(own), owner(mates)], [p.id, mate.id]);
    assert.equal(sql(`select count(*) from pet_use where user_id = '${p.id}'`), "0");
  });

  test("PET_CAPTURE-05 three pet captures raise every rank by their places and nothing else", async () => {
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

    // The loop closed just before the capture, inside the same adventure: it still counts.
    const closed = Date.now();
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal((await commit(p, [early])).status, "ok");
    const heldSince = Number(sql(`select captured_at from territory where cell = '${early}'`));
    assert.ok(heldSince > closed);
    const during = await loop(p, [early], { at: closed, finished: Date.now() + 1_000 });
    assert.equal(during.capture.takenCells, 0);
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

  test("PET_CAPTURE-07 two phones share the last capture and a retry returns the first receipt", async () => {
    const p = await rider();
    const cells = take(5);
    await commit(p, [cells[0]]);
    await commit(p, [cells[1]]);
    const keys = [randomUUID(), randomUUID()];
    const answers = await Promise.all([commit(p, [cells[2]], keys[0]), commit(p, [cells[3]], keys[1])]);
    assert.deepEqual(answers.map((x) => x.status).sort(), ["limit", "ok"]);
    const won = answers.findIndex((x) => x.status === "ok");
    // The response was lost: the same key again, even with a position that has aged.
    const retry = await commit(p, [cells[4]], keys[won]);
    assert.deepEqual([retry.status, retry.replayed, retry.receipt], ["ok", true, answers[won].receipt]);
    assert.deepEqual(await commit(p, [], keys[won], "stale_fix"), retry);
    assert.deepEqual([owner(cells[4]), owner(cells[3 - won])], ["", ""]);
    assert.equal(sql(`select count(*) from pet_use where user_id = '${p.id}'`), "3");
    assert.equal(await left(p), 0);
    // Two copies of one request at once are one capture too.
    const twin = await rider();
    const key = randomUUID();
    const [cell] = take(1);
    const both = await Promise.all([commit(twin, [cell], key), commit(twin, [cell], key)]);
    assert.deepEqual(both.map((x) => x.replayed).sort(), [false, true]);
    assert.equal(await left(twin), 2);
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

  test("PET_CAPTURE-11 the position is stored nowhere, and deleting the account erases the captures and the ground", async () => {
    const [p, rival] = [await rider(), await player()];
    // Three places meet where the frozen fixture stands (src/pets.test.ts); here only the server's answer matters.
    const [a, b] = [take(1)[0], origin];
    const [latitude, longitude] = cellToLatLng(gridPathCells(a, b)[0]);
    await loop(rival, [latLngToCell(latitude, longitude, 11)]);
    const body = position(a, { latitude: latitude + 0.0000123, longitude: longitude + 0.0000123 });
    const done = await send(p, body);
    assert.deepEqual([done.status, done.body.status], [200, "ok"]);
    assert.ok(done.body.receipt.cells.length >= 1);
    const stored = sql(`select coalesce(string_agg(x, ' '), '') from (
      select to_jsonb(t)::text as x from pet_use t where user_id = '${p.id}' union all
      select to_jsonb(t)::text from pet_use_day t where user_id = '${p.id}' union all
      select to_jsonb(t)::text from capture_transfers t where to_owner = '${p.id}' union all
      select to_jsonb(t)::text from inbox_events t where actor_id = '${p.id}') s`);
    assert.ok(stored.includes(done.body.receipt.id));
    for (const text of [stored, JSON.stringify(done.body)])
      for (const value of [body.latitude, body.longitude] as number[]) assert.ok(!text.includes(String(Math.abs(value)).slice(0, 8)), "no position");
    // The function's only log lines name a failed step and a status, nothing about the player or the place.
    const logs = readFileSync(new URL("../../../supabase/functions/pets/index.ts", import.meta.url), "utf8").match(/console\..*/g);
    assert.deepEqual(logs, ['console.warn("scoreboard_map_cells failed", response.status);', 'console.warn("scoreboard_map_cells failed");']);

    assert.ifError((await admin.auth.admin.deleteUser(p.id)).error);
    created.splice(created.indexOf(p.id), 1);
    for (const table of ["pet_use", "pet_use_day", "pet_right", "pet_loadout", "capture_reveals"])
      assert.equal(sql(`select count(*) from ${table} where user_id = '${p.id}'`), "0", table);
    assert.equal(sql(`select count(*) from territory where owner_id = '${p.id}'`), "0");
  });

  test("PET_CAPTURE-12 the served function attributes the places, and a capture survives a failed attribution", async () => {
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
      const cells = first.body.receipt.cells.length as number;
      assert.ok(cells >= 1);
      assert.deepEqual([await points(p, c), await points(p, c, "SI")], [cells, cells]);

      sql(`revoke execute on ${mapping} from service_role`);
      const second = await send(p, position(pool[pool.length - 1]));
      assert.deepEqual([second.status, second.body.status], [200, "ok"]);
      assert.equal(owner(second.body.receipt.cells[0]), p.id);
      assert.equal(sql(`select count(*) from cell_regions where version = '${version}' and cell = '${second.body.receipt.cells[0]}'`), "0");
    } finally {
      sql(`grant execute on ${mapping} to service_role`);
      for (const id of rounds) await admin.from("competitions").delete().eq("id", id);
      sql(`set session_replication_role = replica;
           delete from cell_regions where version = '${version}'; delete from boundary_shapes where version = '${version}';
           delete from boundary_masks where version = '${version}'; delete from municipalities where version = '${version}';
           delete from boundary_releases where version = '${version}'`);
    }
  });
});
