import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { cellToBoundary, gridDisk, latLngToCell } from "h3-js";
import { test, expect, type Page } from "@playwright/test";
import { finishOnboarding, registerOnly } from "./accountFixture";
import { bridgeWalkDatabase } from "./sqliteBridge";
import { setGpsAccuracy, stubGps } from "./gps";
import { emulateSafeArea, iPhones } from "./device";

// Journeys screens (design/journeys) at the 390 × 844 reference viewport, against a disposable
// local Supabase with synthetic data. Runs only with JOURNEYS_SHOTS set and only against 127.0.0.1:
//   SUPABASE_WORKDIR=<isolated supabase copy> JOURNEYS_SHOTS=/tmp/journeys npx playwright test ui/journeys-screenshots.spec.ts
// Each screenshot is named after its OpenPencil frame. Data is illustrative test data only.
const out = process.env.JOURNEYS_SHOTS!;
const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const dbUrl = () =>
  JSON.parse(
    execFileSync("npx", ["--yes", "supabase@2.122.1", "status", "-o", "json"], {
      cwd: process.env.SUPABASE_WORKDIR ?? __dirname + "/../../..",
      encoding: "utf8",
    }),
  ).DB_URL as string;
const sql = (text: string) => execFileSync("psql", ["-X", "-q", "-t", "-A", "-v", "ON_ERROR_STOP=1", dbUrl(), "-c", text], { encoding: "utf8" }).trim();
const shot = async (page: Page, name: string) => {
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/${name}.png` });
};
const created: string[] = [];

test.use({ deviceScaleFactor: 2 });
test.afterAll(() => {
  if (out && !process.env.KEEP && created.length) sql(`delete from competitions where id in (${created.map((id) => `'${id}'`).join(",")})`);
});

/** Frees a fixture name held by an earlier run's synthetic account (never a real address). */
const release = (name: string) =>
  sql(`delete from auth.users where email like '%@example.test' and id in (select id from profiles where lower(display_name) = lower('${name}'))`);

/** A new account through onboarding: name chosen, Walker, no location, intro skipped. */
async function newPlayer(page: Page, name: string) {
  release(name);
  await bridgeWalkDatabase(page);
  const { email } = await registerOnly(page);
  await page.getByLabel("Player name", { exact: true }).fill(name);
  await page.getByRole("button", { name: "Save name", exact: true }).click();
  await page.getByRole("button", { name: /^Use Walker for now/ }).click();
  await page.getByRole("button", { name: "Not now", exact: true }).click();
  const area = page.getByTestId("onboarding-area-continue");
  const intro = page.getByRole("button", { name: "Skip intro", exact: true });
  await expect(area.or(intro).first()).toBeVisible();
  if (await area.isVisible()) await area.click();
  await intro.click();
  await expect(page.getByRole("tab", { name: "Map", exact: true })).toBeVisible();
  const user = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((u) => u.email === email)!;
  return user.id;
}

/** A running round with the player seated in a league tier (1 Bronze … 7 Legend), or without a seat (null). */
async function seat(player: string, tier: number | null) {
  const last = (await admin.from("competitions").select("round").eq("season_id", 1).order("round", { ascending: false }).limit(1).maybeSingle()).data?.round ?? 0;
  const { data: round } = await admin
    .from("competitions")
    .insert({ season_id: 1, round: Math.max(last + 1, 95_000), starts_at: new Date(Date.now() + 2_000).toISOString(), ends_at: new Date(Date.now() + 6 * 86_400_000).toISOString() })
    .select("id")
    .single();
  created.push(round!.id);
  const release = `fixture-si-journeys-${randomBytes(3).toString("hex")}`;
  sql(`insert into boundary_releases (version, country, digest, source, licence, attribution, algorithm, fixture)
       values ('${release}', 'SI', '${randomBytes(32).toString("hex")}', 'synthetic UI fixture', 'test only', 'Synthetic fixture',
               'h3-r11-centre-inclusive-lower-code-v1', true);
       update boundary_releases set sealed_at = now() where version = '${release}'`);
  expect((await admin.rpc("scoreboard_register_round", { p_competition: round!.id, p_boundary: release })).data.status).toBe("registered");
  sql(`update scoreboard_rounds set season_round=3 where competition_id='${round!.id}'`);
  await new Promise((resolve) => setTimeout(resolve, 2_500));
  expect((await admin.rpc("competition_tick", { p_now: new Date().toISOString(), p_competition: round!.id })).data.started).toBe(1);
  sql(`insert into league_rounds(competition_id,locked_at) values ('${round!.id}',now());` +
    (tier === null ? "" : `insert into league_seats(competition_id,player,tier,pool) values ('${round!.id}','${player}',${tier},1);`));
  return round!.id;
}

test("Page 00: Profile (01, 53, 56)", async ({ page }) => {
  test.skip(!out, "JOURNEYS_SHOTS requires a disposable local Supabase");
  test.setTimeout(180_000);
  page.setDefaultTimeout(15_000);
  expect(new URL(process.env.EXPO_PUBLIC_SUPABASE_URL!).hostname).toBe("127.0.0.1");
  fs.mkdirSync(out, { recursive: true });
  sql("insert into competition_settings values ('test_controls', 'on') on conflict do nothing");

  const player = await newPlayer(page, "Trailkeeper");
  await page.getByRole("tab", { name: "Profile", exact: true }).click();
  // 53: first profile. No confirmed league tier, so no badge; an explicit "No guild".
  await expect(page.getByTestId("profile-guild")).toContainText("No guild");
  await expect(page.getByTestId("profile-league")).toHaveCount(0);
  await expect(page.getByTestId("profile-specialization")).toContainText("Walker");
  await shot(page, "53");

  const guild = randomUUID();
  const name = "Heron";
  sql(`insert into guilds(id,name,name_key,emblem) values ('${guild}','${name}','${name.toLowerCase()}-${randomBytes(2).toString("hex")}','heron');
    insert into guild_members(user_id,guild_id,role) values ('${player}','${guild}','leader');`);
  await seat(player, 2);
  await page.reload();
  await page.getByRole("tab", { name: "Profile", exact: true }).click();
  // 01: the owner's confirmed Silver seat and the guild crest.
  await expect(page.getByTestId("profile-league")).toContainText("Silver League");
  await expect(page.getByTestId("profile-guild")).toContainText("Heron");
  await shot(page, "01");
  // 56: the same Profile wearing an earned outfit (Meridian mantle) on the hollow backdrop.
  sql(`insert into inventory(user_id,item_id,source,acquired_at) values ('${player}','meridian_mantle','mastery',${Date.now()}) on conflict do nothing;
    update appearance set outfit='meridian_mantle', backdrop='hollow' where user_id='${player}'`);
  // Earned outfits and backdrops are read through progression: on for this shot only, as in m10-screenshots.
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  try {
    await page.reload();
    await page.getByRole("tab", { name: "Profile", exact: true }).click();
    await expect(page.getByTestId("profile-league")).toContainText("Silver League");
    await page.waitForTimeout(2_000);
    await shot(page, "56");
  } finally {
    await admin.from("progression_config").delete().neq("activated_at", -1);
  }
  // The league badge opens the owner's own race; the guild row opens the guild.
  await page.getByTestId("profile-league").click();
  await expect(page.getByTestId("league-ranks")).toContainText("Silver league");
});

/** Another player, made directly: a display name and a saved scene. */
async function other(name: string, backdrop: string, base = "masculine") {
  release(name);
  const { data } = await admin.auth.admin.createUser({ email: `${randomUUID()}@example.test`, email_confirm: true });
  expect((await admin.from("profiles").update({ display_name: name }).eq("id", data.user!.id)).error).toBeNull();
  sql(`insert into appearance(user_id,head,outfit,pack,updated_at,base,hair,backdrop)
       values ('${data.user!.id}','gold_cap','trail_jacket','daypack',${Date.now()},'${base}','${base === "feminine" ? "long" : "crop"}','${backdrop}')
       on conflict (user_id) do update set backdrop=excluded.backdrop, base=excluded.base, hair=excluded.hair`);
  return data.user!.id;
}
/** A 32 × 12 zone shape (synthetic). */
const blob = [10, 14, 18, 20, 22, 22, 20, 18, 16, 12, 8, 6]
  .map((w, y) => { const row = Array(32).fill("0"); const start = 4 + (y % 3) * 2; for (let x = 0; x < w; x++) row[(start + x) % 32] = "1"; return row.join(""); })
  .join("");
/** A confirmed adventure, shared with friends (with its zone shape when it captured ground). */
async function shared(user: string, mode: string, minutes: number, distance: number, cells: string[] = [], silhouette: string | null = null, minutesAgo = 60) {
  const id = randomUUID();
  const at = Date.now() - minutesAgo * 60_000;
  const { error } = await admin.rpc("finalize_expedition", {
    p_user: user, p_id: id, p_content_hash: randomUUID().replace(/-/g, "").repeat(2), p_mode: mode, p_rules_version: `h3-${mode}-segments-v1`,
    p_started_at: at - minutes * 60_000, p_finished_at: at, p_distance_m: distance, p_accepted_samples: 40, p_rejected_samples: {},
    p_cells: [], p_received_at: null,
    p_capture: cells.length ? { rules: "capture-rules-v1", claimedAt: at, cells, loops: 1, rejected: {} } : null,
  });
  expect(error).toBeNull();
  expect((await admin.from("capture_shares").upsert({ user_id: user, expedition_id: id, audience: "friends", silhouette, shared_at: new Date(at).toISOString() })).error).toBeNull();
}
const befriend = (a: string, b: string) => {
  const [low, high] = a < b ? [a, b] : [b, a];
  sql(`insert into friendships(user_low,user_high,requester,status) values ('${low}','${high}','${b}','accepted')`);
};
const guildOf = (name: string, emblem: string, ...members: string[]) => {
  const id = randomUUID();
  sql(`insert into guilds(id,name,name_key,emblem) values ('${id}','${name}','${name.toLowerCase()}-${randomBytes(2).toString("hex")}','${emblem}');` +
    members.map((m, i) => `insert into guild_members(user_id,guild_id,role) values ('${m}','${id}','${i ? "member" : "leader"}');`).join(""));
  return id;
};

test("Page 00: Territory owners (M03, T01, 36, T02, T04, J02, T03)", async ({ page }) => {
  test.skip(!out, "JOURNEYS_SHOTS requires a disposable local Supabase");
  test.setTimeout(240_000);
  page.setDefaultTimeout(15_000);
  expect(new URL(process.env.EXPO_PUBLIC_SUPABASE_URL!).hostname).toBe("127.0.0.1");
  fs.mkdirSync(out, { recursive: true });

  const me = await newPlayer(page, "Trailkeeper");
  const luka = await other("Luka", "frost");
  const jure = await other("Jure", "harvest");
  await other("Nika", "sunward", "feminine");
  const maja = await other("Maja", "bloom", "feminine");
  guildOf("Heron", "heron", luka, maja);
  guildOf("Northgate", "northgate", me, jure);
  befriend(me, luka);
  befriend(me, maja);
  await shared(luka, "walk", 42, 3200);
  await shared(luka, "run", 38, 6400);
  // 36: a 3 ha capture and its 32 × 12 zone shape (synthetic).
  await shared(maja, "walk", 38, 2100, gridDisk(latLngToCell(-70 + Math.random() * 8, -150 + Math.random() * 300, 11), 2).slice(0, 14), blob);
  await seat(me, 2);

  // M03: a friend's territory. Level, start year and what they shared; back to the map.
  await page.goto("/players/Luka?from=territory");
  await expect(page.getByRole("heading", { name: "Territory owner" })).toBeVisible();
  await expect(page.getByTestId("profile-connection")).toContainText("Friends");
  await expect(page.getByTestId("friend-card")).toHaveCount(2);
  await expect(page.getByTestId("profile-league")).toHaveCount(0); // no tier in the profile read
  await shot(page, "M03");
  // T01: a stranger in the viewer's own guild (the only stranger whose guild the server returns).
  await page.goto("/players/Jure?from=territory");
  await expect(page.getByTestId("profile-guild")).toContainText("Northgate");
  await expect(page.getByRole("button", { name: "Add friend" })).toBeVisible();
  await shot(page, "T01");
  // T02: a stranger outside it. The guild is withheld, so "No guild" is never claimed.
  await page.goto("/players/Nika?from=territory");
  await expect(page.getByText("Only friends see shared adventures")).toBeVisible();
  await expect(page.getByTestId("profile-guild")).toHaveCount(0);
  await shot(page, "T02");
  // 36: a friend from anywhere else: no footer link.
  await page.goto("/players/Maja");
  await expect(page.getByRole("heading", { name: "Player profile" })).toBeVisible();
  await expect(page.getByTestId("silhouette-image")).toBeVisible();
  await expect(page.getByTestId("profile-footer-link")).toHaveCount(0);
  await shot(page, "36");
  // J02: a stranger found by search.
  await page.goto("/players/Nika?from=search");
  await expect(page.getByTestId("profile-footer-link")).toHaveText("Back to search");
  await shot(page, "J02");
  // T03: the owner can't be shown.
  await page.goto("/players/Nobody?from=territory");
  await expect(page.getByTestId("profile-unavailable")).toBeVisible();
  await expect(page.getByText("Profile unavailable")).toBeVisible();
  await shot(page, "T03");
  // T04: your own ground.
  await page.goto("/territory");
  await expect(page.getByTestId("territory-owner")).toContainText("You");
  await expect(page.getByTestId("profile-league")).toContainText("Silver League");
  await shot(page, "T04");
  await page.getByRole("button", { name: "My profile" }).click();
  await expect(page.getByTestId("profile-screen").getByTestId("profile-hero")).toBeVisible();
});

/** Owners the map has drawn (read-only test hook in the map document). */
async function owners(page: Page) {
  for (const frame of page.frames()) {
    const out = await frame.evaluate(() => (window as unknown as { wbTerritory?: { owners(): string[] } }).wbTerritory?.owners() ?? null).catch(() => null);
    if (out) return out;
  }
  return null;
}

/** Captured ground (and the ground it reveals) for a player, from a confirmed adventure. */
async function capture(user: string, cells: string[], discovered: string[] = []) {
  const at = Date.now() - 6_000_000;
  const { error } = await admin.rpc("finalize_expedition", {
    p_user: user, p_id: randomUUID(), p_content_hash: randomUUID().replace(/-/g, "").repeat(2), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
    p_started_at: at - 2_280_000, p_finished_at: at, p_distance_m: 3200, p_accepted_samples: 40, p_rejected_samples: {},
    p_cells: discovered, p_received_at: null, p_capture: { rules: "capture-rules-v1", claimedAt: at, cells, loops: 1, rejected: {} },
  });
  expect(error).toBeNull();
}

test("Page 01: Map (05, T05, T06)", async ({ page }) => {
  test.skip(!out, "JOURNEYS_SHOTS requires a disposable local Supabase");
  test.setTimeout(240_000);
  page.setDefaultTimeout(15_000);
  expect(new URL(process.env.EXPO_PUBLIC_SUPABASE_URL!).hostname).toBe("127.0.0.1");
  fs.mkdirSync(out, { recursive: true });
  await page.context().grantPermissions(["geolocation"]);
  await stubGps(page, "still");
  const me = await newPlayer(page, "Trailkeeper");
  const luka = await other("Luka", "frost");
  // Ground around the stubbed fix (46.5, 14.5, ui/gps.ts "still"), placed as in frame 05: the viewer's own
  // patch about 75 m south-west, Luka's about 70 m north-east.
  const around = gridDisk(latLngToCell(46.5, 14.5, 11), 6);
  const mine = gridDisk(latLngToCell(46.49923, 14.49915, 11), 1);
  const his = gridDisk(latLngToCell(46.5006, 14.5009, 11), 1).filter((c) => !mine.includes(c));
  await capture(me, mine, around);
  await capture(luka, his);
  // D27: the ownership season ends in 2 d 6 h (the countdown on the idle Map). Cleared afterwards.
  sql(`update seasons set ends_at = now() + interval '2 days 6 hours 20 minutes' where id = (select max(id) from seasons where status = 'active')`);
  try {
    await page.reload();
    await expect(page.getByTestId("map-screen")).toBeVisible();
    await expect.poll(async () => (await owners(page))?.length, { timeout: 30_000 }).toBe(2);
    await expect(page.getByRole("button", { name: /^Reset in 2d 6h/ })).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(3_000);
    // The browser build does not download confirmed discoveries (PROGRESS-06), so the renderer gets the
    // revealed ground directly, as in fog.spec. Display only: nothing is recorded or granted.
    for (const frame of page.frames()) {
      await frame.evaluate((discovery) => {
        const w = window as unknown as { updateWayborn?: (data: unknown) => void };
        if (!w.updateWayborn) return;
        const update = w.updateWayborn;
        update({ type: "wayborn-discovery", discovery });
        w.updateWayborn = (data) => (data as { type?: string })?.type !== "wayborn-discovery" && update(data);
      }, { confirmed: around.map((cell) => cellToBoundary(cell)), provisional: [] }).catch(() => undefined);
    }
    await page.waitForTimeout(3_000);
  } finally {
    sql(`update seasons set ends_at = null where id = (select max(id) from seasons where status = 'active')`);
  }
  // Frontier review 08: Play at 650 and the providers on one line under it, nothing across the terrain.
  await expect(page.locator("iframe").first().contentFrame().locator("html.wb-compact .leaflet-control-attribution")).toContainText("OpenFreeMap");
  await shot(page, "05");
  await shot(page, "R08");
});

/** Opens the mode choice and starts, accepting the one-time location explanation. */
async function begin(page: Page) {
  const sheet = page.getByTestId("confirm-sheet");
  await page.getByTestId("map-home").getByTestId("mode-chooser").getByTestId("begin-adventure").click();
  await expect(sheet.or(page.getByTestId("map-home").getByTestId("gps-status")).first()).toBeVisible();
  if (await sheet.isVisible()) await sheet.getByRole("button", { name: "Continue", exact: true }).click();
}

test("Page 01: Choose mode and Finding GPS (09, 45)", async ({ page }) => {
  test.skip(!out, "JOURNEYS_SHOTS requires a disposable local Supabase");
  test.setTimeout(180_000);
  page.setDefaultTimeout(15_000);
  await page.context().grantPermissions(["geolocation"]);
  await stubGps(page, "silent");
  await newPlayer(page, "Trailkeeper");
  await page.getByTestId("map-home").getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByTestId("mode-chooser")).toBeVisible();
  await shot(page, "09");
  await begin(page);
  await expect(page.getByTestId("map-home").getByTestId("gps-status")).toBeVisible();
  await shot(page, "45");
});

test("Page 01: Recording, Weak GPS, Paused, Finish?, Interrupted (10, 11, 46, 70, 12)", async ({ page }) => {
  test.skip(!out, "JOURNEYS_SHOTS requires a disposable local Supabase");
  test.setTimeout(180_000);
  page.setDefaultTimeout(20_000);
  await page.context().grantPermissions(["geolocation"]);
  await stubGps(page, "controlled");
  await newPlayer(page, "Trailkeeper");
  const map = page.getByTestId("map-home");
  await map.getByRole("button", { name: "Play", exact: true }).click();
  await begin(page);
  await expect(map.getByTestId("map-hud")).toBeVisible();
  await page.waitForTimeout(4_000);
  await shot(page, "10");
  // M10 is the same recording with new places and no loop yet.
  await shot(page, "M10");
  await setGpsAccuracy(page, 80);
  await page.waitForTimeout(6_000);
  await shot(page, "11");
  await setGpsAccuracy(page, 5);
  await map.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(map.getByTestId("adventure-paused")).toBeVisible();
  await shot(page, "46");
  await map.getByTestId("adventure-paused").getByRole("button", { name: /^Finish/ }).click();
  await expect(page.getByTestId("confirm-sheet")).toBeVisible();
  await shot(page, "70");
  await page.getByTestId("confirm-sheet").getByRole("button", { name: "Cancel", exact: true }).click();
  // Closing the app mid-adventure leaves a draft that the next start offers to finish (12).
  await page.reload();
  await expect(map.getByTestId("adventure-recovery")).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(2_000);
  await shot(page, "12");
});

/** Starts an adventure from the idle Map and waits for the recording sheet. */
async function record(page: Page) {
  const map = page.getByTestId("map-home");
  await map.getByRole("button", { name: "Play", exact: true }).click();
  await begin(page);
  await expect(map.getByTestId("map-hud")).toBeVisible();
}

const shotsOnly = () => test.skip(!out, "JOURNEYS_SHOTS requires a disposable local Supabase");

test("Page 02: Location is off (M04)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(120_000);
  await stubGps(page, "deny");
  await newPlayer(page, "Trailkeeper");
  const map = page.getByTestId("map-home");
  await map.getByRole("button", { name: "Play", exact: true }).click();
  await map.getByTestId("mode-chooser").getByTestId("begin-adventure").click();
  const sheet = page.getByTestId("confirm-sheet");
  const notice = map.getByTestId("map-notice");
  await expect(sheet.or(notice).first()).toBeVisible();
  if (await sheet.isVisible()) await sheet.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(notice).toContainText("Location is off");
  await shot(page, "M04");
});

test("Page 02: Map unavailable (M05)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(120_000);
  await page.context().route(/tile\.openstreetmap\.org|tiles\.openfreemap\.org|overpass|maps\.mail\.ru/, (route) => route.abort("internetdisconnected"));
  await page.context().grantPermissions(["geolocation"]);
  await stubGps(page, "controlled");
  await newPlayer(page, "Trailkeeper");
  await expect(page.getByTestId("map-unavailable")).toBeVisible({ timeout: 20_000 });
  await record(page);
  await expect(page.getByTestId("map-unavailable")).toContainText("still recording");
  await page.waitForTimeout(3_000);
  await shot(page, "M05");
});

test("Page 02: Loop too large (M06)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(150_000);
  await page.context().grantPermissions(["geolocation"]);
  await stubGps(page, "huge");
  await newPlayer(page, "Trailkeeper");
  await record(page);
  await expect(page.getByTestId("capture-too-large")).toBeVisible({ timeout: 60_000 });
  await shot(page, "M06");
});

test("Page 02: Choose a name to capture (M07)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(120_000);
  await bridgeWalkDatabase(page);
  await registerOnly(page);
  await finishOnboarding(page);
  await expect(page.getByTestId("choose-name")).toBeVisible();
  await page.waitForTimeout(3_000);
  await shot(page, "M07");
});

test("Page 02: Discard adventure? (M09)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(150_000);
  await page.context().grantPermissions(["geolocation"]);
  await stubGps(page, "controlled");
  await newPlayer(page, "Trailkeeper");
  await record(page);
  await page.waitForTimeout(4_000);
  await page.reload();
  const recovery = page.getByTestId("map-home").getByTestId("adventure-recovery");
  await expect(recovery).toBeVisible({ timeout: 30_000 });
  await recovery.getByRole("button", { name: "Discard adventure…", exact: true }).click();
  await expect(page.getByTestId("confirm-sheet")).toContainText("Discard adventure?");
  await shot(page, "M09");
});

/** Records a few seconds of a walk, then finishes it from the Map and waits for its result. */
async function finishWalk(page: Page) {
  await record(page);
  await page.waitForTimeout(4_000);
  const map = page.getByTestId("map-home");
  await map.getByRole("button", { name: "Finish adventure", exact: true }).click();
  await page.getByTestId("confirm-sheet").getByRole("button", { name: "Finish adventure", exact: true }).click();
  await expect(page.getByTestId("adventure-result")).toBeVisible();
}

test("Page 03: Confirmed walk and XP breakdown (29, M11)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Trailkeeper");
  // Level 19 with 100 XP to go (set below), so today's walk reaches level 20 and its Ridgeline jacket (synthetic).
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  try {
    const origin = latLngToCell(-21 - Math.random(), -131, 11);
    const walk = async (cells: string[], at: number) => {
      const { error } = await admin.rpc("finalize_expedition", {
        p_user: me, p_id: randomUUID(), p_content_hash: "d".repeat(64), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
        p_started_at: at - 2_520_000, p_finished_at: at, p_distance_m: 3200, p_accepted_samples: 40, p_rejected_samples: {},
        p_cells: cells, p_received_at: null, p_capture: { rules: "capture-rules-v2", cells, loops: 1 },
      });
      expect(error).toBeNull();
    };
    // Yesterday's walk earns the first honors and the climb to level 19 is its own receipt; close them first.
    const close = async () => {
      const receipt = page.getByTestId("receipt-screen");
      await expect(receipt).toBeVisible({ timeout: 30_000 });
      await receipt.getByRole("button", { name: /^(Close|Back)$/ }).first().click();
      await expect(receipt).toHaveCount(0);
    };
    await walk(gridDisk(origin, 1), Date.now() - 86_400_000);
    await page.goto("/profile");
    await close();
    expect((await admin.from("progress").update({ xp: 18_900 }).eq("user_id", me)).error).toBeNull();
    await page.goto("/profile");
    await close();
    const cells = gridDisk(origin, 4).filter((cell) => !gridDisk(origin, 1).includes(cell));
    const at = Date.now() - 60_000;
    await walk(cells, at);
    await page.goto("/activity");
    await close();
    await page.getByTestId("adventure-card").first().click();
    const result = page.getByTestId("adventure-result");
    await expect(result.getByTestId("result-sync")).toHaveText("Confirmed");
    await expect(result.getByTestId("share-row")).toBeVisible();
    await page.waitForTimeout(1_500);
    await shot(page, "29");
    await result.getByTestId("result-breakdown").click();
    await expect(result.getByTestId("result-discovery")).toBeVisible();
    await shot(page, "M11");
  } finally {
    await admin.from("progression_config").delete().neq("activated_at", -1);
  }
});

test("Page 03: Saved offline (47)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(150_000);
  await page.context().grantPermissions(["geolocation"]);
  await stubGps(page, "controlled");
  await newPlayer(page, "Trailkeeper");
  await record(page);
  // The device reports no connection and uploads fail. (Browser offline mode would also block the
  // bundled landscape art, which a phone ships with the app.)
  await page.route("**/functions/v1/expeditions/**", (route) => route.abort("internetdisconnected"));
  await page.evaluate(() => {
    Object.defineProperty(navigator, "onLine", { get: () => false, configurable: true });
    window.dispatchEvent(new Event("offline"));
  });
  await page.waitForTimeout(4_000);
  await page.getByTestId("map-home").getByRole("button", { name: "Finish adventure", exact: true }).click();
  await page.getByTestId("confirm-sheet").getByRole("button", { name: "Finish adventure", exact: true }).click();
  await expect(page.getByTestId("adventure-result")).toContainText("Saved offline", { timeout: 30_000 });
  await shot(page, "47");
});

test("Page 03: Walk not accepted (48)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(150_000);
  await page.context().grantPermissions(["geolocation"]);
  await stubGps(page, "controlled");
  await page.route("**/functions/v1/expeditions/**", (route) => route.fulfill({ status: 422, json: { error: { code: "invalid_time" } } }));
  await newPlayer(page, "Trailkeeper");
  await finishWalk(page);
  await expect(page.getByTestId("result-rejected-state")).toBeVisible({ timeout: 30_000 });
  await shot(page, "48");
});

test("Page 03: Sync interrupted (M12)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(150_000);
  await page.context().grantPermissions(["geolocation"]);
  await stubGps(page, "controlled");
  await page.route("**/functions/v1/expeditions/**", (route) => route.fulfill({ status: 500, json: { error: { code: "server_error" } } }));
  await newPlayer(page, "Trailkeeper");
  await finishWalk(page);
  await expect(page.getByTestId("adventure-result")).toContainText("Sync interrupted", { timeout: 30_000 });
  await shot(page, "M12");
});

test("Page 03: Level up (30)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(150_000);
  page.setDefaultTimeout(20_000);
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Trailkeeper");
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  try {
    const receipt = page.getByTestId("receipt-screen");
    // Level 19 first (its own receipt), then 19,120 XP: level 20 with 1,880 to go (synthetic).
    for (const xp of [18_900, 19_120]) {
      expect((await admin.from("progress").upsert({ user_id: me, xp }, { onConflict: "user_id" })).error).toBeNull();
      await page.goto("/profile");
      await expect(receipt).toBeVisible({ timeout: 30_000 });
      if (xp === 19_120) break;
      await receipt.getByRole("button", { name: /^(Close|Back)$/ }).first().click();
      await expect(receipt).toHaveCount(0);
    }
    await expect(receipt).toContainText("Ridgeline jacket");
    await page.waitForTimeout(2_000);
    await shot(page, "30");
  } finally {
    await admin.from("progression_config").delete().neq("activated_at", -1);
  }
});

/** Keeps the root layout on its startup screen (A00), a development-build test hook (TestSafeArea.tsx). */
async function holdStartup(page: Page) {
  await page.addInitScript(() => Object.assign(window, { __waybornHoldStartup: true }));
}

/** The synthetic address of the frames, on the test domain; earlier runs' copies are removed first. */
const PLAYER = "player@example.test";
const releasePlayer = () => sql(`delete from auth.users where email = '${PLAYER}'`);
const field = (page: Page, label: string) => page.getByLabel(label, { exact: true }).filter({ visible: true }).last();

test("Page 04: Restoring session (A00)", async ({ page }) => {
  shotsOnly();
  await holdStartup(page);
  await page.goto("/");
  await expect(page.getByText("Opening your world…", { exact: true })).toBeVisible();
  await shot(page, "A00");
});

test("Page 04: Welcome, Sign in, Create account (A01, A02, A03)", async ({ page }) => {
  shotsOnly();
  await stubGps(page, "forbid");
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Sign in with email", exact: true })).toBeVisible();
  await shot(page, "A01");
  await page.getByRole("button", { name: "Sign in with email", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Sign in", exact: true })).toBeVisible();
  await field(page, "Email").fill("player@example.com");
  await field(page, "Password").fill("lantern-07");
  await page.locator("body").click({ position: { x: 5, y: 830 } });
  await shot(page, "A02");
  await page.goto("/register");
  await expect(page.getByRole("heading", { name: "Create account" })).toBeVisible();
  await field(page, "Email").fill("player@example.com");
  await field(page, "Password").fill("lantern-07");
  await page.locator("body").click({ position: { x: 5, y: 830 } });
  await shot(page, "A03");
});

test("Page 04: Verify email (A04)", async ({ page }) => {
  shotsOnly();
  releasePlayer();
  await stubGps(page, "forbid");
  await page.goto("/register");
  await field(page, "Email").fill(PLAYER);
  await field(page, "Password").fill("lantern-07");
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Verify email" })).toBeVisible();
  await field(page, "Code from your email").fill("427816");
  await page.locator("body").click({ position: { x: 5, y: 830 } });
  await shot(page, "A04");
});

test("Page 04: Forgot password?, New password (A05, A06)", async ({ page }) => {
  shotsOnly();
  releasePlayer();
  expect((await admin.auth.admin.createUser({ email: PLAYER, password: "lantern-07", email_confirm: true })).error).toBeNull();
  await stubGps(page, "forbid");
  await page.goto("/");
  await page.getByRole("button", { name: "Sign in with email", exact: true }).click();
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await expect(page.getByRole("heading", { name: "Forgot password?" })).toBeVisible();
  await field(page, "Email").fill("player@example.com");
  await page.locator("body").click({ position: { x: 5, y: 830 } });
  await shot(page, "A05");
  await field(page, "Email").fill(PLAYER);
  await page.getByRole("button", { name: "Send reset code" }).click();
  await expect(page.getByRole("heading", { name: "New password" })).toBeVisible();
  await field(page, "Code from your email").fill("427816");
  await field(page, "New password (at least 8 characters)").fill("lantern-08");
  await page.locator("body").click({ position: { x: 5, y: 830 } });
  await shot(page, "A06");
});

test("Page 04: Opening Wayborn (A07)", async ({ page }) => {
  shotsOnly();
  await stubGps(page, "forbid");
  // Google's side is simulated: the authorize page sends the browser straight back with a
  // synthetic code, and the code exchange never answers, so the sign-in stays in progress.
  await page.route("**/auth/v1/authorize**", (route) => {
    const back = new URL(new URL(route.request().url()).searchParams.get("redirect_to")!);
    back.searchParams.set("code", "synthetic");
    return route.fulfill({ status: 302, headers: { location: back.toString() } });
  });
  await page.route("**/auth/v1/token**", () => {});
  await page.goto("/");
  await page.getByRole("button", { name: "Continue with Google", exact: true }).click();
  await expect(page.getByTestId("opening-screen")).toBeVisible();
  await shot(page, "A07");
});

test("Page 05: First adventure (41, 42, 43, 61, 44)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(120_000);
  release("Trailkeeper");
  await stubGps(page, "forbid");
  // The iPhone 14 safe area (47 and 34 pt), so the frames compare at their own geometry.
  await emulateSafeArea(page, iPhones["iPhone 14"]);
  await registerOnly(page);
  await expect(page.getByRole("heading", { name: "Choose a name" })).toBeVisible();
  await page.getByLabel("Player name", { exact: true }).filter({ visible: true }).last().fill("Trailkeeper");
  await page.locator("body").click({ position: { x: 5, y: 300 } });
  await shot(page, "41");
  await page.getByRole("button", { name: "Save name", exact: true }).click();
  await expect(page.getByRole("heading", { name: "How do you travel?" })).toBeVisible();
  await shot(page, "42");
  await page.getByRole("button", { name: /^Use Walker for now/ }).click();
  await expect(page.getByRole("heading", { name: /on the map/ })).toBeVisible();
  await shot(page, "43");
  await page.getByRole("button", { name: "Not now", exact: true }).click();
  await page.getByTestId("onboarding-area-continue").click();
  await expect(page.getByRole("heading", { name: "Lift the fog" })).toBeVisible();
  await shot(page, "61");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Make your mark" })).toBeVisible();
  await shot(page, "44");
});

test("Page 06: Empty journal (57)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(120_000);
  await stubGps(page, "forbid");
  await newPlayer(page, "Trailkeeper");
  await page.getByRole("tab", { name: "Activity", exact: true }).click();
  await expect(page.getByRole("button", { name: "Go to Map", exact: true })).toBeVisible();
  await shot(page, "57");
});

test("Page 06: Journal (06)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(180_000);
  await page.context().grantPermissions(["geolocation"]);
  // Today's walk is dated a few minutes ago rather than at the stub's 1970 epoch.
  await page.addInitScript(() => Object.assign(window, { __gpsTimeBase: Date.now() - 600_000 }));
  await stubGps(page, "controlled");
  const me = await newPlayer(page, "Trailkeeper");
  // Three confirmed adventures on earlier days (synthetic), then today's walk saved while offline.
  const earlier: [string, number, number, number][] = [["run", 1, 4200, 32], ["walk", 2, 3200, 42], ["cycle", 3, 11700, 48]];
  for (const [mode, days, meters, minutes] of earlier) {
    const at = Date.now() - days * 86_400_000;
    const cells = gridDisk(latLngToCell(-25 - days - Math.random(), -131, 11), 1);
    const { error } = await admin.rpc("finalize_expedition", {
      p_user: me, p_id: randomUUID(), p_content_hash: "e".repeat(64), p_mode: mode, p_rules_version: `h3-${mode}-segments-v1`,
      p_started_at: at - minutes * 60_000, p_finished_at: at, p_distance_m: meters, p_accepted_samples: 40, p_rejected_samples: {},
      p_cells: cells, p_received_at: null, p_capture: null,
    });
    expect(error).toBeNull();
  }
  // The journal reads them while online.
  await page.reload();
  await page.getByRole("tab", { name: "Activity", exact: true }).click();
  await expect(page.getByTestId("adventure-card")).toHaveCount(3, { timeout: 30_000 });
  await page.getByRole("tab", { name: "Map", exact: true }).click();
  await record(page);
  await page.route("**/functions/v1/expeditions/**", (route) => route.abort("internetdisconnected"));
  await page.evaluate(() => {
    Object.defineProperty(navigator, "onLine", { get: () => false, configurable: true });
    window.dispatchEvent(new Event("offline"));
  });
  await page.waitForTimeout(4_000);
  await page.getByTestId("map-home").getByRole("button", { name: "Finish adventure", exact: true }).click();
  await page.getByTestId("confirm-sheet").getByRole("button", { name: "Finish adventure", exact: true }).click();
  await expect(page.getByTestId("adventure-result")).toContainText("Saved offline", { timeout: 30_000 });
  await page.getByTestId("adventure-result").getByRole("button", { name: /^(Done|Close)$/ }).first().click();
  await page.getByRole("tab", { name: "Activity", exact: true }).click();
  await expect(page.getByTestId("adventure-card")).toHaveCount(4, { timeout: 20_000 });
  await shot(page, "06");
});

test("Page 06: Friends feed (33)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(180_000);
  const me = await newPlayer(page, "Trailkeeper");
  const maja = await other("Maja", "bloom", "feminine");
  const luka = await other("Luka", "frost");
  const tine = await other("Tine", "harvest");
  for (const friend of [maja, luka, tine]) befriend(me, friend);
  // Today: Maja's 3 ha capture with its zone shape, then Luka's run and Tine's ride (synthetic).
  await shared(maja, "walk", 38, 2100, gridDisk(latLngToCell(-70 + Math.random() * 8, -150 + Math.random() * 300, 11), 2).slice(0, 14), blob, 40);
  await shared(luka, "run", 38, 6400, [], null, 80);
  await shared(tine, "cycle", 46, 12000, [], null, 120);
  await page.reload();
  await page.getByRole("tab", { name: "Activity", exact: true }).click();
  await page.getByRole("tab", { name: "Friends", exact: true }).click();
  await expect(page.getByTestId("friend-card")).toHaveCount(3, { timeout: 20_000 });
  await page.waitForTimeout(1_000);
  await shot(page, "33");
});

test("Page 06: Friends (34)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(180_000);
  const me = await newPlayer(page, "Trailkeeper");
  for (const [name, base] of [["Maja", "feminine"], ["Luka", "masculine"], ["Tine", "masculine"]]) befriend(me, await other(name, "bloom", base));
  // Nika asked to be friends (synthetic).
  const nika = await other("Nika", "sunward", "feminine");
  const [low, high] = me < nika ? [me, nika] : [nika, me];
  sql(`insert into friendships(user_low,user_high,requester,status) values ('${low}','${high}','${nika}','pending')`);
  await page.reload();
  await page.getByRole("tab", { name: "Activity", exact: true }).click();
  await page.getByTestId("open-friends").filter({ visible: true }).click();
  await expect(page.getByTestId("request-Nika")).toBeVisible();
  await expect(page.getByTestId("friend-Tine")).toBeVisible();
  await page.waitForTimeout(1_000);
  await shot(page, "34");
});

const pending = (from: string, to: string) => {
  const [low, high] = from < to ? [from, to] : [to, from];
  sql(`insert into friendships(user_low,user_high,requester,status) values ('${low}','${high}','${from}','pending')`);
};

test("Page 06: Find players (J01)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(180_000);
  const me = await newPlayer(page, "Trailkeeper");
  await other("Nika", "sunward", "feminine");
  pending(me, await other("Nika_7", "bloom", "feminine"));
  await page.goto("/find");
  await page.getByLabel("Search by display name").filter({ visible: true }).fill("Nika");
  await expect(page.getByTestId("hit-Nika_7")).toContainText("Requested");
  await expect(page.getByTestId("hit-Nika")).toContainText("Add");
  await page.getByLabel("Search by display name").filter({ visible: true }).blur();
  await page.waitForTimeout(1_000);
  await shot(page, "J01");
});

test("Page 18: Friend requests (J07)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(180_000);
  const me = await newPlayer(page, "Trailkeeper");
  pending(me, await other("Eva", "bloom", "feminine"));
  await page.goto("/find?view=requests");
  await page.getByRole("tab", { name: "Sent", exact: true }).click();
  await expect(page.getByTestId("request-Eva")).toBeVisible();
  await page.waitForTimeout(1_000);
  await shot(page, "J07");
});

test("Page 06: Report and block (J03, J04)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(180_000);
  await emulateSafeArea(page, iPhones["iPhone 14"]);
  const me = await newPlayer(page, "Trailkeeper");
  befriend(me, await other("Maja", "bloom", "feminine"));
  await page.goto("/friends");
  await page.getByRole("button", { name: "More for Maja" }).click();
  await page.getByRole("menuitem", { name: "Report" }).click();
  await expect(page.getByTestId("report-screen")).toBeVisible();
  await page.waitForTimeout(1_000);
  await shot(page, "J03");
  await page.getByTestId("report-screen").getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "More for Maja" }).click();
  await page.getByRole("menuitem", { name: "Block" }).click();
  await expect(page.getByTestId("confirm-sheet")).toContainText("Maja will be removed from your friends.");
  await page.waitForTimeout(500);
  await shot(page, "J04");
});

test("Page 06: Inbox (35, J05, J06)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  const me = await newPlayer(page, "Trailkeeper");
  const luka = await other("Luka", "frost");
  const nika = await other("Nika", "sunward", "feminine");
  const jure = await other("Jure", "harvest");
  // My capture (synthetic), then Luka took it 12 minutes ago.
  const cells = gridDisk(latLngToCell(-48 + Math.random(), 103 + Math.random(), 11), 2).slice(0, 14);
  const at = Date.now() - 3_600_000;
  expect((await admin.rpc("finalize_expedition", {
    p_user: me, p_id: randomUUID(), p_content_hash: "d".repeat(64), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
    p_started_at: at - 600_000, p_finished_at: at, p_distance_m: 900, p_accepted_samples: 12, p_rejected_samples: {},
    p_cells: [], p_received_at: null, p_capture: { rules: "capture-rules-v1", claimedAt: at, cells, loops: 1, rejected: {} },
  })).error).toBeNull();
  const list = cells.map((c) => `'${c}'`).join(",");
  // The takeover writes its own grouped loss event; it is dated 12 minutes ago.
  sql(`update territory set owner_id='${luka}' where cell in (${list})`);
  await expect.poll(() => sql(`select count(*) from inbox_events where user_id='${me}' and kind='territory_loss'`)).toBe("1");
  sql(`update inbox_events set created_at = now() - interval '12 minutes' where user_id='${me}' and kind='territory_loss'`);
  // Nika's request an hour ago; a guild invitation yesterday; Luka accepted mine on an earlier day this week.
  const [low, high] = me < nika ? [me, nika] : [nika, me];
  sql(`with f as (insert into friendships(user_low,user_high,requester,status) values ('${low}','${high}','${nika}','pending') returning id)
    insert into inbox_events(user_id,kind,dedupe_key,actor_id,friendship_id,created_at)
      select '${me}','friend_request','req:'||f.id,'${nika}',f.id,now()-interval '1 hour' from f`);
  const guild = guildOf("Heron", "heron", jure);
  sql(`with i as (insert into guild_invites(guild_id,invitee,inviter) values ('${guild}','${me}','${jure}') returning id)
    insert into inbox_events(user_id,kind,dedupe_key,actor_id,payload,created_at)
      select '${me}','guild_invite','ginv:'||i.id,'${jure}',jsonb_build_object('guildId','${guild}','name','Heron','emblem','heron','ref',i.id),now()-interval '1 day' from i`);
  befriend(me, luka);
  sql(`insert into inbox_events(user_id,kind,dedupe_key,actor_id,created_at) values ('${me}','friend_accepted','acc:${randomUUID()}','${luka}',now()-interval '3 days')`);
  await page.goto("/inbox");
  await expect(page.getByTestId("inbox-friend_request")).toBeVisible();
  await expect(page.getByTestId("inbox-friend_accepted")).toBeVisible();
  await page.waitForTimeout(1_000);
  await shot(page, "35");
  await page.getByTestId("inbox-territory_loss").click();
  await expect(page.getByTestId("loss-shape")).toBeVisible();
  await page.waitForTimeout(1_000);
  await shot(page, "J05");
  await page.goto(`/inbox/${randomUUID()}`);
  await expect(page.getByRole("heading", { name: "Update unavailable" })).toBeVisible();
  await page.waitForTimeout(1_000);
  await shot(page, "J06");
});

/** An accepted walk that finished `daysAgo` days and half an hour ago, discovering `cells` (synthetic). */
async function walked(user: string, meters: number, cells: string[], daysAgo = 0, mode = "walk") {
  const at = Date.now() - daysAgo * 86_400_000 - 1_800_000;
  const { error } = await admin.rpc("finalize_expedition", {
    p_user: user, p_id: randomUUID(), p_content_hash: randomUUID().replace(/-/g, "").repeat(2), p_mode: mode, p_rules_version: `h3-${mode}-segments-v1`,
    p_started_at: at - 1_800_000, p_finished_at: at, p_distance_m: meters, p_accepted_samples: 40, p_rejected_samples: {},
    p_cells: cells, p_received_at: null, p_capture: null,
  });
  expect(error).toBeNull();
}

/** Opens a Goals route, closing any level or reward receipt the seeded adventures raised first. */
async function goals(page: Page, path = "/goals", ready = "goals-now") {
  await page.goto(path);
  const receipt = page.getByTestId("receipt-screen");
  const screen = page.getByTestId(ready).filter({ visible: true });
  // Receipts can follow one another; the screen counts once it has stood alone for two seconds.
  for (let quiet = 0; quiet < 4; ) {
    await expect(receipt.or(screen).first()).toBeVisible({ timeout: 30_000 });
    if (await receipt.isVisible()) {
      quiet = 0;
      await receipt.getByRole("button", { name: /^(Close|Back)$/ }).first().click();
    } else quiet++;
    await page.waitForTimeout(500);
  }
  await expect(screen).toBeVisible();
}

test("Page 07: Goals (54, 02, 68)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(180_000);
  page.setDefaultTimeout(20_000);
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Goalkeeper");
  const today = Math.floor(Date.now() / 86_400_000);
  sql(`insert into mastery_days(user_id,path,day,expedition_id) select '${me}','loopkeeper',${today - 100}-g,gen_random_uuid() from generate_series(0,18) g`);
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  try {
    const now = page.getByTestId("goals-now").filter({ visible: true });
    await page.goto("/goals");
    await expect(now).toBeVisible({ timeout: 30_000 });
    await shot(page, "54");
    // 2.1 of 3 km and 15 of 20 places today, adventures on 3 days of this week, then the Loopkeeper pin.
    const cells = gridDisk(latLngToCell(-21 - Math.random(), -131, 11), 3).sort();
    await walked(me, 2_100, cells.slice(0, 15));
    for (const daysAgo of [1, 2]) await walked(me, 600, [cells[20 + daysAgo]], daysAgo);
    await goals(page, "/goals/mastery/loopkeeper", "path-screen");
    await page.getByRole("button", { name: "Pin objective" }).click();
    await goals(page);
    await expect(page.getByTestId("goals-pinned").filter({ visible: true })).toBeVisible({ timeout: 30_000 });
    await shot(page, "02");
    await page.getByTestId("goal-daily_places").filter({ visible: true }).click();
    await expect(page.getByTestId("goal-progress").filter({ visible: true })).toHaveText("15 / 20");
    await shot(page, "13");
    // Five more places complete the daily goal; without a pin only the reward card leads.
    sql(`delete from objective_pins where user_id='${me}'`);
    await walked(me, 0, cells.slice(15, 20));
    await goals(page);
    await expect(page.getByTestId("claim-daily_places").filter({ visible: true })).toBeVisible({ timeout: 30_000 });
    await shot(page, "68");
  } finally {
    await admin.from("progression_config").delete().neq("activated_at", -1);
  }
});

test("Page 07: Claim, collected, completed goals, replace pin (31, 69, 50, 71)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  // The frames' own geometry: a 52 pt status bar and the 34 pt home indicator.
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Goalkeeper");
  const today = Math.floor(Date.now() / 86_400_000);
  sql(`insert into mastery_days(user_id,path,day,expedition_id) select '${me}',p,${today - 100}-g,gen_random_uuid()
       from generate_series(0,18) g, (values ('loopkeeper'),('pathfinder')) v(p)`);
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  try {
    // Yesterday's 3 km and today's 20 places, both ready to claim (synthetic).
    const cells = gridDisk(latLngToCell(-23 - Math.random(), -129, 11), 3).sort();
    await walked(me, 3_000, [cells[30]], 1);
    await walked(me, 900, cells.slice(0, 20));
    await goals(page);
    await page.getByTestId("claim-daily_places").filter({ visible: true }).click();
    await expect(page.getByTestId("claim-sheet")).toContainText("20 / 20 confirmed");
    await shot(page, "31");
    await page.getByTestId("collect-reward").click();
    await expect(page.getByTestId("collected-screen")).toContainText("Goal collected");
    await shot(page, "69");
    await page.getByTestId("collected-screen").getByRole("button", { name: "Done" }).click();
    await goals(page);
    await page.getByTestId("claim-daily_distance").filter({ visible: true }).click();
    await page.getByTestId("collect-reward").click();
    await page.getByTestId("collected-screen").getByRole("button", { name: "Done" }).click();
    await goals(page, "/goals/history", "history-screen");
    await expect(page.getByTestId("history-xp")).toContainText("+100");
    await shot(page, "50");
    await goals(page, "/goals/mastery/loopkeeper", "path-screen");
    await page.getByRole("button", { name: "Pin objective" }).click();
    await goals(page, "/goals/mastery/pathfinder", "path-screen");
    await page.getByRole("button", { name: "Pin objective" }).click();
    await expect(page.getByText("Replace pin?")).toBeVisible();
    await shot(page, "71");
  } finally {
    await admin.from("progression_config").delete().neq("activated_at", -1);
  }
});

test("Page 08: Mastery (55, 03, 14, 65, 66, 15, 49)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Goalkeeper");
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  try {
    const mastery = async () => {
      await goals(page);
      await page.getByRole("tab", { name: "Mastery", exact: true }).click();
      await page.waitForTimeout(600);
    };
    await mastery();
    await shot(page, "55");
    // Mastery days as in the frames: Loopkeeper 19, Pathfinder 36, Wayfarer 7 (synthetic).
    const today = Math.floor(Date.now() / 86_400_000);
    sql(`insert into mastery_days(user_id,path,day,expedition_id) select '${me}',p,${today - 200}-g,gen_random_uuid()
         from (values ('loopkeeper',19),('pathfinder',36),('wayfarer',7)) v(p,n), generate_series(0,99) g where g < n`);
    await mastery();
    await shot(page, "03");
    // 14 is the pinned path.
    for (const [path, name] of [["loopkeeper", "14"], ["pathfinder", "65"], ["wayfarer", "66"]]) {
      await goals(page, `/goals/mastery/${path}`, "path-screen");
      if (path === "loopkeeper") {
        await page.getByRole("button", { name: "Pin objective" }).click();
        await expect(page.getByRole("button", { name: "Remove pin" })).toBeVisible();
      }
      await shot(page, name);
    }
    await goals(page, "/goals/rewards/loopkeeper", "path-rewards-screen");
    await shot(page, "15");
    await goals(page, "/goals/mastery-how", "mastery-how-screen");
    await shot(page, "49");
  } finally {
    await admin.from("progression_config").delete().neq("activated_at", -1);
  }
});

test("Page 08: Mastery while recording (58)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(180_000);
  page.setDefaultTimeout(20_000);
  await page.context().grantPermissions(["geolocation"]);
  await stubGps(page, "controlled");
  const me = await newPlayer(page, "Goalkeeper");
  const today = Math.floor(Date.now() / 86_400_000);
  sql(`insert into mastery_days(user_id,path,day,expedition_id) select '${me}',p,${today - 200}-g,gen_random_uuid()
       from (values ('loopkeeper',19),('pathfinder',36),('wayfarer',7)) v(p,n), generate_series(0,99) g where g < n`);
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  try {
    await page.reload();
    await expect(page.getByRole("tab", { name: "Map", exact: true })).toBeVisible({ timeout: 30_000 });
    await record(page);
    await page.waitForTimeout(3_000);
    await page.getByRole("tab", { name: "Goals", exact: true }).click();
    await page.getByRole("tab", { name: "Mastery", exact: true }).click();
    await expect(page.getByTestId("mastery-recording")).toBeVisible();
    await shot(page, "58");
  } finally {
    await admin.from("progression_config").delete().neq("activated_at", -1);
  }
});

/** A confirmed walk today, `minutesAgo`, discovering `cells`, closing a loop over `loop` when given (synthetic). */
async function walkedToday(user: string, meters: number, cells: string[], minutesAgo: number, loop: string[] = []) {
  const at = Date.now() - minutesAgo * 60_000;
  const { error } = await admin.rpc("finalize_expedition", {
    p_user: user, p_id: randomUUID(), p_content_hash: randomUUID().replace(/-/g, "").repeat(2), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
    p_started_at: at - 1_800_000, p_finished_at: at, p_distance_m: meters, p_accepted_samples: 40, p_rejected_samples: {},
    p_cells: cells, p_received_at: null,
    p_capture: loop.length ? { rules: "capture-rules-v1", claimedAt: at, cells: loop, loops: 1, rejected: {} } : null,
  });
  expect(error).toBeNull();
}

test("Page 08: Compass Trials, trial result, earned crest (04, 16, 67)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  // Bottom-anchored actions: the status bar inset only. The web tab bar already holds the home-indicator space.
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Goalkeeper");
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  try {
    // Two walks today that together moved all three paths, neither meeting the trial alone (synthetic).
    const cells = gridDisk(latLngToCell(-25 - Math.random(), -127, 11), 4).sort();
    await walkedToday(me, 1_800, cells.slice(0, 12), 120, cells.slice(40, 47));
    await walkedToday(me, 1_400, cells.slice(12, 20), 60);
    const trials = async () => {
      await goals(page);
      await page.getByRole("tab", { name: "Trials", exact: true }).click();
      await page.waitForTimeout(600);
    };
    await trials();
    await expect(page.getByTestId("open-trial-result")).toBeVisible();
    await shot(page, "04");
    await page.getByTestId("open-trial-result").click();
    await expect(page.getByTestId("trial-walks")).toBeVisible();
    await shot(page, "16");
    // One walk that meets all three earns the crest.
    await walkedToday(me, 3_200, cells.slice(20, 42), 20, cells.slice(47, 54));
    await trials();
    await expect(page.getByTestId("trial-earned")).toBeVisible();
    await shot(page, "67");
  } finally {
    await admin.from("progression_config").delete().neq("activated_at", -1);
  }
});

test("Page 09: Level, offline, roadmap, level reward (17, 64, 18, P01)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  // The frames' status bar; the level reward's action is anchored above the tab bar.
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Levelwalker");
  // Level 19 before progression is switched on, so the earlier levels arrive as past rewards (synthetic).
  expect((await admin.from("progress").upsert({ user_id: me, xp: 18_360 }, { onConflict: "user_id" })).error).toBeNull();
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  try {
    const view = "**/rest/v1/rpc/progression_view";
    await page.route(view, (route) => route.abort());
    await page.goto("/profile/level");
    await expect(page.getByTestId("progress-offline").filter({ visible: true })).toBeVisible({ timeout: 30_000 });
    await shot(page, "64");
    await page.unroute(view);
    await goals(page, "/profile/level", "level-screen");
    await expect(page.getByTestId("open-past-rewards")).toBeVisible();
    await shot(page, "17");
    await goals(page, "/profile/level-rewards", "roadmap-screen");
    await shot(page, "18");
    expect((await admin.from("progress").update({ xp: 19_120 }).eq("user_id", me)).error).toBeNull();
    await goals(page, "/profile/level-reward/20", "level-replay-screen");
    await expect(page.getByRole("button", { name: "Try it on" })).toBeVisible();
    await page.waitForTimeout(2500);
    await shot(page, "P01");
  } finally {
    await admin.from("progression_config").delete().neq("activated_at", -1);
  }
});

test("Page 09: Past rewards (32)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Pastwalker");
  // Earlier play: level 4, five Pathfinder days and one Wayfarer day, and a walk with no loop record (synthetic).
  const today = Math.floor(Date.now() / 86_400_000);
  const days = (path: string, count: number) =>
    Array.from({ length: count }, (_, i) => ({ user_id: me, path, day: today - 30 - i, expedition_id: randomUUID() }));
  await walked(me, 900, [latLngToCell(-23 - Math.random(), -129, 11)], 30);
  expect((await admin.from("mastery_days").insert([...days("pathfinder", 5), ...days("wayfarer", 1)])).error).toBeNull();
  expect((await admin.from("progress").upsert({ user_id: me, xp: 610 }, { onConflict: "user_id" })).error).toBeNull();
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  try {
    await goals(page, "/profile/past-rewards", "past-rewards-screen");
    await expect(page.getByTestId("unknown-history")).toBeVisible();
    await shot(page, "32");
  } finally {
    await admin.from("progression_config").delete().neq("activated_at", -1);
  }
});

test("Page 09: Statistics and achievements (19, 20)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Statwalker");
  // Confirmed adventures in all three modes (synthetic distances and places).
  const cells = gridDisk(latLngToCell(-24 - Math.random(), -128, 11), 3).sort();
  await walked(me, 7_200, cells.slice(0, 14), 6);
  await walked(me, 4_300, cells.slice(14, 22), 5);
  await walked(me, 3_100, cells.slice(22, 26), 4);
  await walked(me, 5_400, cells.slice(26, 30), 3, "run");
  await walked(me, 12_000, cells.slice(30, 34), 2, "cycle");
  await goals(page, "/profile/stats", "statistics-screen");
  await expect(page.getByTestId("records")).toBeVisible();
  await shot(page, "19");
  await page.getByRole("tab", { name: "Achievements", exact: true }).click();
  await expect(page.getByTestId("achievements")).toBeVisible();
  await shot(page, "20");
});

/** Mastery days on one path, before today (synthetic). */
const masteryDays = (user: string, path: string, count: number) => {
  const today = Math.floor(Date.now() / 86_400_000);
  return Array.from({ length: count }, (_, i) => ({ user_id: user, path, day: today - 30 - i, expedition_id: randomUUID() }));
};

test("Page 10: Customize (21, P02, P03, 25, 22, 72)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Lookwalker");
  // Level 20 (the level outfits and Beacon Bay) and 19 Loopkeeper days, one short of Prism Hollow (synthetic).
  expect((await admin.from("mastery_days").insert(masteryDays(me, "loopkeeper", 19))).error).toBeNull();
  expect((await admin.from("progress").upsert({ user_id: me, xp: 19_120 }, { onConflict: "user_id" })).error).toBeNull();
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  try {
    await goals(page, "/profile/customize", "customize-screen");
    await shot(page, "21");
    const customize = page.getByTestId("customize-screen");
    await customize.getByRole("tab", { name: "Hair", exact: true }).click();
    await shot(page, "P02");
    await customize.getByRole("tab", { name: "Face", exact: true }).click();
    await shot(page, "P03");
    await customize.getByRole("tab", { name: /^Equipment/ }).click();
    await customize.getByRole("tab", { name: /^Outfit/ }).click();
    await customize.getByTestId("slot-ridgeline_jacket").click();
    await customize.getByRole("button", { name: "Save appearance" }).click();
    await page.waitForTimeout(3000);
    await shot(page, "25");
    await customize.getByRole("tab", { name: /^Backdrops/ }).click();
    await customize.getByTestId("backdrop-beacon").click();
    await shot(page, "22");
    await customize.getByTestId("backdrop-hollow").click();
    await shot(page, "72");
  } finally {
    await admin.from("progression_config").delete().neq("activated_at", -1);
  }
});

test("Page 10: Signature colors and entrance, Reduce Motion (51, 60)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Mantlewalker");
  // 120 Loopkeeper days: the Meridian mantle, its Solstice palette and its entrance (synthetic).
  expect((await admin.from("mastery_days").insert(masteryDays(me, "loopkeeper", 120))).error).toBeNull();
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  expect((await admin.rpc("progression_reconcile", { p_user: me })).error).toBeNull();
  try {
    await goals(page, "/profile/signature/meridian_mantle", "signature-screen");
    await page.getByRole("tab", { name: "Compass orbit", exact: true }).click();
    await page.waitForTimeout(2500);
    await shot(page, "51");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await goals(page, "/profile/signature/meridian_mantle", "signature-screen");
    await expect(page.getByTestId("reduce-motion-note")).toBeVisible();
    await shot(page, "60");
  } finally {
    await admin.from("progression_config").delete().neq("activated_at", -1);
  }
});

test("Page 11: Collection, mastery gear, more equipment, shop, item, coins (23, P10, P11, 27, P07, P08, 28)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(300_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Shelfwalker");
  // Level 19, and 19 Loopkeeper, 36 Pathfinder and 7 Wayfarer days, with 410 coins (synthetic).
  const days = [...masteryDays(me, "loopkeeper", 19), ...masteryDays(me, "pathfinder", 36), ...masteryDays(me, "wayfarer", 7)];
  expect((await admin.from("mastery_days").insert(days)).error).toBeNull();
  expect((await admin.from("progress").upsert({ user_id: me, xp: 18_360 }, { onConflict: "user_id" })).error).toBeNull();
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  expect((await admin.rpc("progression_reconcile", { p_user: me })).error).toBeNull();
  expect((await admin.from("wallets").update({ balance: 410 }).eq("user_id", me)).error).toBeNull();
  try {
    await goals(page, "/profile/collection", "collection-screen");
    await shot(page, "23");
    await page.getByTestId("open-mastery-gear").click();
    await expect(page.getByTestId("collection-mastery-screen")).toBeVisible();
    await shot(page, "P10");
    await goals(page, "/profile/collection?view=more", "collection-more-screen");
    await shot(page, "P11");
    await goals(page, "/profile/shop", "shop-screen");
    await shot(page, "27");
    // The item screen has no tab bar: the home indicator's 34 pt are the device's bottom inset.
    await emulateSafeArea(page, { top: 52, bottom: 34 });
    await goals(page, "/item/star_beanie", "item-sheet");
    await page.waitForTimeout(1500);
    await shot(page, "P07");
    await page.getByTestId("buy-item").click();
    await expect(page.getByTestId("item-owned")).toBeVisible();
    await shot(page, "P08");
    await emulateSafeArea(page, { top: 52, bottom: 0 });
    await goals(page, "/profile/wallet", "wallet-screen");
    await expect(page.getByTestId("wallet-screen").getByLabel(/^Bought Star beanie/)).toBeVisible();
    await shot(page, "28");
  } finally {
    await admin.from("progression_config").delete().neq("activated_at", -1);
  }
});

test("Page 11: Honors, titles, frames, crests, owned items (24, P04, P05, P06, 26, P09)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(300_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Honorwalker");
  // Level 20, 730 Loopkeeper days (two frames, the veteran title), 6 Wayfarer and 5 Pathfinder days, and the
  // Triple compass granted as the operator repair does (synthetic).
  const days = [...masteryDays(me, "loopkeeper", 730), ...masteryDays(me, "wayfarer", 6), ...masteryDays(me, "pathfinder", 5)];
  expect((await admin.from("mastery_days").insert(days)).error).toBeNull();
  expect((await admin.from("progress").upsert({ user_id: me, xp: 19_120 }, { onConflict: "user_id" })).error).toBeNull();
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  expect((await admin.rpc("progression_reconcile", { p_user: me })).error).toBeNull();
  sql(`select public.progression_grant('${me}', 'trial:triple_compass', 'crest', 'triple_compass', 'history')`);
  try {
    await goals(page, "/profile/honors/title", "honors-screen");
    await page.getByTestId("honor-loopkeeper:200").click();
    await expect(page.getByTestId("honor-loopkeeper:200")).toHaveAttribute("aria-checked", "true");
    await shot(page, "P04");
    await goals(page, "/profile/honors/frame", "honors-screen");
    await page.getByTestId("honor-loopkeeper:730").click();
    await expect(page.getByTestId("honor-loopkeeper:730")).toHaveAttribute("aria-checked", "true");
    await shot(page, "P05");
    await goals(page, "/profile/honors/crests", "honors-screen");
    await shot(page, "P06");
    await goals(page, "/profile/collection?section=honors", "collection-screen");
    await expect(page.getByTestId("honor-shown-title")).toBeVisible();
    await shot(page, "24");
    await emulateSafeArea(page, { top: 52, bottom: 34 });
    await goals(page, "/item/ridgeline_jacket", "item-sheet");
    await page.waitForTimeout(1500);
    await shot(page, "26");
    await goals(page, "/item/meridian_mantle", "item-sheet");
    await page.waitForTimeout(2500);
    await shot(page, "P09");
  } finally {
    await admin.from("progression_config").delete().neq("activated_at", -1);
  }
});

/** A guild with its description, policy and members' roles and specializations (synthetic). */
const guildWith = (name: string, emblem: string, description: string, members: [string, string, string][]) => {
  const id = randomUUID();
  sql(`insert into guilds(id,name,name_key,emblem,description) values ('${id}','${name}','${name.toLowerCase()}','${emblem}','${description}');` +
    members.map(([user, role, spec]) => `insert into guild_members(user_id,guild_id,role,specialization) values ('${user}','${id}','${role}','${spec}');`).join(""));
  return id;
};

test("Page 12: Guild options as an officer and a leader (G01 to G16, U14, U06)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(420_000);
  page.setDefaultTimeout(20_000);
  // The Guild tab: the tab bar covers the home indicator (as in review 05).
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await stubGps(page, "forbid");
  sql(`delete from guilds where name_key in ('heron', 'northgate')`);
  const me = await newPlayer(page, "Trailkeeper");
  const maja = await other("Maja", "bloom", "feminine");
  const luka = await other("Luka", "frost");
  const tine = await other("Tine", "sunward");
  const eva = await other("Eva", "harvest", "feminine");
  const nika = await other("Nika", "sunward", "feminine");
  const jure = await other("Jure", "harvest");
  const ana = await other("Ana", "bloom", "feminine");
  const heron = guildWith("Heron", "heron", "Waders of the river bend", [
    [maja, "leader", "walker"], [me, "officer", "walker"], [luka, "member", "runner"], [eva, "member", "walker"], [ana, "member", "runner"], [jure, "member", "cyclist"],
  ]);
  const northgate = guildWith("Northgate", "northgate", "Exploring the trails north of the river.", [[tine, "leader", "walker"]]);
  sql(`insert into guild_requests(guild_id,user_id) values ('${heron}','${nika}')`);
  // Ground held by members inside the viewer's revealed map (synthetic).
  const centre = latLngToCell(-60 + Math.random() * 6, -150 + Math.random() * 300, 11);
  const ground = gridDisk(centre, 3);
  await capture(luka, ground.slice(0, 20));
  await capture(me, ground.slice(20), ground);
  await capture(tine, gridDisk(latLngToCell(-50 + Math.random() * 6, -150 + Math.random() * 300, 11), 2));
  for (const friend of [luka, tine, eva, nika]) befriend(me, friend);
  const confirm = () => page.getByTestId("confirm-sheet");
  const cancel = () => confirm().getByRole("button", { name: "Cancel" }).click();
  const about = async () => {
    await page.getByTestId("guild-more").click();
    await expect(page.getByTestId("guild-about-sheet")).toBeVisible();
    await expect(page.getByTestId("guild-about-sheet")).toContainText(/3\s*Walkers/);
  };
  const selected = (tab: "members" | "territory") => expect(page.getByTestId(`guild-${tab}-tab`)).toHaveAttribute("aria-selected", "true");
  try {
    // Officer: Members (01), About Heron (02), Report (03) and Leave (04) from the header.
    await goals(page, "/guild", "guild-screen");
    await expect(page.getByTestId("request-Nika")).toBeVisible();
    await page.waitForTimeout(1_500);
    await shot(page, "G01");
    await about();
    await expect(page.getByRole("menuitem", { name: "Edit guild" })).toHaveCount(0);
    await shot(page, "G02");
    await page.getByRole("menuitem", { name: "Report guild" }).click();
    await expect(page.getByTestId("guild-report-sheet")).toContainText("Inappropriate name");
    await shot(page, "G03");
    await page.getByTestId("guild-report-sheet").getByRole("button", { name: "Cancel" }).click();
    await about();
    await page.getByRole("menuitem", { name: "Leave guild" }).click();
    await expect(confirm()).toContainText("You’ll need to wait 24 hours before joining or creating another guild.");
    await shot(page, "G04");
    await cancel();
    await selected("members");
    // Territory (13) and the same sheet over it (14); Done returns to Territory.
    await page.getByTestId("guild-territory-tab").click();
    await expect(page.getByText("Only ground you’ve explored is shown.", { exact: true })).toBeVisible();
    await page.waitForTimeout(1_500);
    await shot(page, "G13");
    await about();
    await shot(page, "G14");
    await page.getByTestId("guild-about-sheet").getByRole("button", { name: "Done" }).click();
    await selected("territory");
    // A link to the viewer's own guild opens the Guild tab, never a second copy of it.
    await goals(page, `/guild/${heron}?tab=territory`, "guild-screen");
    await selected("territory");
    await expect(page.getByTestId("guild-detail-screen")).toHaveCount(0);
    await goals(page, `/guild/${heron}`, "guild-screen");
    await expect(page.getByTestId("guild-about-sheet")).toBeVisible();

    // Leader of six: Maja an officer, Nika a member with less ground than Luka.
    sql(`update guild_members set role = 'officer' where user_id = '${maja}'; update guild_members set role = 'leader' where user_id = '${me}';
         delete from guild_requests where user_id = '${nika}'; delete from guild_members where user_id = '${eva}';
         insert into guild_members(user_id,guild_id,role,specialization) values ('${nika}','${heron}','member','walker')`);
    await capture(nika, gridDisk(latLngToCell(-40 + Math.random() * 6, -150 + Math.random() * 300, 11), 1));
    await goals(page, "/guild", "guild-screen");
    await expect(page.getByTestId("member-Nika")).toBeVisible();
    await page.waitForTimeout(1_500);
    await shot(page, "G09");
    await page.getByRole("button", { name: "More for Luka" }).click();
    await shot(page, "G10");
    await page.getByRole("menuitem", { name: "Make Leader" }).click();
    await expect(confirm()).toContainText("Luka will become the leader of Heron.");
    await shot(page, "G11");
    await cancel();
    await page.getByRole("button", { name: "More for Luka" }).click();
    await page.getByRole("menuitem", { name: "Remove from guild" }).click();
    await expect(confirm()).toContainText("Luka will have to wait 24 hours before joining or creating another guild.");
    await shot(page, "G12");
    await cancel();
    // The leader's sheet: Edit, Report, Disband and how to leave (15), then Report (16).
    await about();
    await expect(page.getByRole("menuitem", { name: "Leave guild" })).toHaveCount(0);
    await expect(page.getByTestId("guild-about-sheet")).toContainText("To leave, open a member’s menu and choose Make Leader.");
    await shot(page, "G15");
    await page.getByTestId("guild-about-sheet").getByRole("button", { name: "Done" }).click();
    await selected("members");
    // Territory (05), its sheet (06), Report (16) and Disband (08).
    await page.getByTestId("guild-territory-tab").click();
    await expect(page.getByText("Only ground you’ve explored is shown.", { exact: true })).toBeVisible();
    await page.waitForTimeout(1_500);
    await shot(page, "G05");
    await about();
    await shot(page, "G06");
    await page.getByRole("menuitem", { name: "Report guild" }).click();
    await expect(page.getByTestId("guild-report-sheet")).toBeVisible();
    await shot(page, "G16");
    await page.getByTestId("guild-report-sheet").getByRole("button", { name: "Cancel" }).click();
    await selected("territory");
    await about();
    await page.getByRole("menuitem", { name: "Disband guild" }).click();
    await expect(confirm()).toContainText("All members will lose their membership.");
    await shot(page, "G08");
    await cancel();
    await selected("territory");

    await about();
    await page.getByRole("menuitem", { name: "Edit guild" }).click();
    await expect(page.getByTestId("guild-description").getByRole("textbox")).toHaveValue("Waders of the river bend");
    // Pushed screens: no tab bar, so the home indicator's 34 pt are the bottom inset (applied on load).
    await emulateSafeArea(page, { top: 52, bottom: 34 });
    await goals(page, "/guild/edit", "create-guild-screen");
    await shot(page, "G07");
    await goals(page, `/guild/${northgate}?from=profile`, "guild-detail-screen");
    await expect(page.getByTestId("guild-back")).toBeVisible();
    await shot(page, "U14");
    sql(`insert into guild_invites(guild_id,invitee,inviter) values ('${heron}','${tine}','${me}')`);
    await goals(page, "/guild/invite", "guild-invite-screen");
    await expect(page.getByTestId("invite-Tine")).toContainText("Invited");
    await shot(page, "U06");
  } finally {
    sql(`delete from guilds where id in ('${heron}', '${northgate}')`);
  }
});

test("Page 12: A guild seen before joining, and creating one (U01, U04)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  await stubGps(page, "forbid");
  sql(`delete from guilds where name_key = 'heron'`);
  await newPlayer(page, "Wanderer");
  const maja = await other("Maja", "bloom", "feminine");
  const luka = await other("Luka", "frost");
  const eva = await other("Eva", "harvest", "feminine");
  const ana = await other("Ana", "bloom", "feminine");
  const jure = await other("Jure", "harvest");
  const tine = await other("Tine", "sunward");
  const heron = guildWith("Heron", "heron", "Waders of the river bend", [
    [maja, "leader", "walker"], [luka, "member", "runner"], [eva, "member", "walker"], [ana, "member", "runner"], [jure, "member", "cyclist"], [tine, "member", "walker"],
  ]);
  await capture(luka, gridDisk(latLngToCell(-40 + Math.random() * 6, -150 + Math.random() * 300, 11), 3));
  try {
    await goals(page, `/guild/${heron}`, "guild-detail-screen");
    await expect(page.getByTestId("guild-join")).toBeVisible();
    await shot(page, "U01");
    await goals(page, "/guild/create", "create-guild-screen");
    await page.getByTestId("guild-name").getByRole("textbox").fill("Kestrel");
    await page.getByTestId("guild-description").getByRole("textbox").fill("Waders of the river bend");
    await page.getByTestId("guild-description").getByRole("textbox").blur();
    await page.waitForTimeout(1000);
    await shot(page, "U04");
  } finally {
    sql(`delete from guilds where id = '${heron}'`);
  }
});

test("Page 13: Preferences and privacy (38, K01, K02, K03, 63, 62, K04, 40, K05)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(300_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Trailkeeper");
  const gal = await other("Gal", "frost");
  sql(`insert into blocks(blocker, blocked) values ('${me}', '${gal}')`);
  for (const [path, ready, name] of [
    ["/profile/account", "account-screen", "38"], ["/profile/specialization", "specialization-screen", "K02"],
    ["/profile/map-display", "map-display-screen", "K03"], ["/profile/sharing", "sharing-screen", "63"],
    ["/profile/notifications", "notifications-screen", "62"], ["/profile/blocked", "blocked-screen", "K04"],
    ["/profile/location", "location-screen", "40"], ["/profile/about", "about-screen", "K05"],
  ]) {
    await goals(page, path, ready);
    await page.waitForTimeout(1_000);
    await shot(page, name);
  }
  // Change username is a full screen without the tab bar.
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  await goals(page, "/username", "username-screen");
  await shot(page, "K01");
});

test("Page 13: Leaving the account (K07, K06, 39)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  await page.context().grantPermissions(["geolocation"]);
  await stubGps(page, "controlled");
  await newPlayer(page, "Trailkeeper");
  await record(page);
  await page.waitForTimeout(3_000);
  await page.getByRole("tab", { name: "Profile", exact: true }).click();
  await page.getByTestId("profile-screen").getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByTestId("settings-account").click();
  await page.getByTestId("account-sign-out").click();
  await page.waitForTimeout(1_000);
  await shot(page, "K07");
  await page.getByRole("button", { name: "Go to the Map", exact: true }).click();
  // The upload fails, so the walk waits on this device.
  await page.route("**/functions/v1/expeditions/**", (route) => route.abort("connectionrefused"));
  await page.getByTestId("map-home").getByRole("button", { name: "Finish adventure", exact: true }).click();
  await page.getByTestId("confirm-sheet").getByRole("button", { name: "Finish adventure", exact: true }).click();
  await expect(page.getByTestId("adventure-result")).toBeVisible({ timeout: 30_000 });
  await goals(page, "/profile/account", "account-screen");
  await page.getByTestId("account-sign-out").click();
  await page.waitForTimeout(1_000);
  await shot(page, "K06");
  await page.goBack();
  await page.getByTestId("account-delete").click();
  await page.waitForTimeout(1_000);
  await shot(page, "39");
});

test("Page 14: Seasons and legacy rounds (52, F05, F06, F08, F10, F11, F12, F13, F02, F03, F07, F09, F04, F01)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(420_000);
  page.setDefaultTimeout(20_000);
  // Frontier is pushed above the tabs: the home indicator's 34 pt are the bottom inset.
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  await stubGps(page, "forbid");
  sql("insert into competition_settings values ('test_controls', 'on') on conflict do nothing");
  sql(`delete from seasons where name = 'Dawnwatch'; delete from guilds where name in ('Heron', 'Northgate', 'Mossgate')`);
  const me = await newPlayer(page, "Trailkeeper");
  const maja = await other("Maja", "bloom", "feminine");
  const luka = await other("Luka", "frost");
  const nika = await other("Nika", "sunward", "feminine");
  const [brin, vid, zala, rok] = [await other("Brin", "harvest"), await other("Vid", "frost"), await other("Zala", "bloom", "feminine"), await other("Rok", "sunward")];
  const joined = new Date(Date.now() - 3_600_000).toISOString();
  const roster = (id: string, members: string[]) =>
    sql(members.map((m) => `insert into guild_membership_log(guild_id,user_id,role,joined_at) values ('${id}','${m}','member','${joined}');`).join(""));
  roster(guildWith("Heron", "heron", "Waders of the river bend", [[maja, "leader", "walker"], [luka, "member", "runner"], [me, "member", "walker"], [nika, "member", "walker"]]), [maja, luka, me, nika]);
  roster(guildWith("Northgate", "northgate", "Up the north road", [[brin, "leader", "walker"], [vid, "member", "walker"]]), [brin, vid]);
  roster(guildWith("Mossgate", "mossgate", "Moss and stone", [[zala, "leader", "walker"], [rok, "member", "walker"]]), [zala, rok]);
  const { data: id, error } = await admin.rpc("competition_test_round", { p_starts: new Date().toISOString(), p_seconds: 3600 });
  expect(error).toBeNull();
  created.push(id);
  const tick = async (delta: number) =>
    expect((await admin.rpc("competition_tick", { p_now: new Date(Date.now() + delta).toISOString(), p_competition: id })).error).toBeNull();
  await page.waitForTimeout(200);
  await tick(0);
  const cells = gridDisk(latLngToCell(37.8, -25.5, 11), 15);
  let next = 0;
  for (const [user, n] of [[maja, 28], [luka, 22], [me, 18], [nika, 12], [brin, 60], [vid, 40], [zala, 35], [rok, 25]] as const) {
    await capture(user, cells.slice(next, next + n));
    next += n + 5;
  }
  const frontier = (params: string, ready: string) => goals(page, `/frontier${params}`, ready);
  // 52 is the guild race of a backend without geographic standings (legacy rounds): no Local or National.
  await page.route("**/rest/v1/rpc/scoreboard_settings", (route) => route.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
  await frontier("", "frontier-overview");
  await expect(page.getByText("Guild race", { exact: true })).toBeVisible();
  await shot(page, "52");
  await page.unroute("**/rest/v1/rpc/scoreboard_settings");
  await frontier(`?page=board&id=${id}`, "frontier-board");
  await shot(page, "F05");
  await frontier(`?page=board&id=${id}&mode=walk`, "frontier-board");
  await shot(page, "F06");
  await frontier(`?page=members&id=${id}`, "frontier-members");
  await shot(page, "F08");
  await goals(page, "/frontier-visibility", "frontier-visibility");
  await shot(page, "F10");
  await frontier("?page=rules&section=league", "frontier-rules");
  await shot(page, "F11");
  await frontier("?page=rules&section=local", "frontier-rules");
  await shot(page, "F12");
  await frontier("?page=rules&section=guilds", "frontier-rules");
  await shot(page, "F13");
  await frontier("?page=reset", "frontier-reset");
  await shot(page, "F02");
  await frontier("?page=gear&season=1", "frontier-gear");
  await shot(page, "F03");
  // Scoring closes, then the 24-hour review releases the round and its rewards.
  await tick(3_700_000);
  await tick(26 * 3_600_000);
  await frontier(`?page=results&id=${id}`, "frontier-results");
  await shot(page, "F07");
  await frontier(`?page=reward&id=${id}`, "frontier-reward");
  await shot(page, "F09");
  await frontier("?page=history", "frontier-history");
  await shot(page, "F04");
  // F01: an official season (synthetic, one week) whose ownership resets in 2 d 6 h; removed afterwards.
  const ends = Date.now() + (2 * 24 + 6) * 3_600_000 + 120_000;
  const first = new Date(ends - 7 * 86_400_000).toISOString();
  const season = sql(`insert into seasons(kind,number,name,starts_at,claims_from,first_round_at,ends_at,rounds,round_seconds,status)
    values ('official',1,'Dawnwatch','${first}','${first}','${first}','${new Date(ends).toISOString()}',1,604800,'scheduled') returning id`).split("\n")[0];
  try {
    await frontier(`?page=season&season=${season}`, "frontier-season");
    await shot(page, "F01");
  } finally {
    sql(`delete from seasons where id = ${season}`);
  }
});

test("Page 14: Player league without a seat (F14)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  await stubGps(page, "forbid");
  sql("insert into competition_settings values ('test_controls', 'on') on conflict do nothing");
  const me = await newPlayer(page, "Trailkeeper");
  const round = await seat(me, null);
  await goals(page, "/frontier?page=leagues&section=league", "frontier-leagues");
  await expect(page.getByText("Players enter automatically. Your rank isn’t available yet.")).toBeVisible();
  await expect(page.getByTestId("league-ladder-current")).toHaveCount(0);
  await shot(page, "F15-unavailable");
  await goals(page, "/frontier?section=league", "frontier-overview");
  await expect(page.getByText("League unavailable", { exact: true })).toBeVisible();
  await expect(page.getByText("Refresh league", { exact: true })).toBeVisible();
  await expect(page.getByText(/Join next round|Leave after this round/)).toHaveCount(0);
  await shot(page, "F14");
  // A retry repairs missing seats in a previously locked round without a client enrollment request.
  expect(sql(`select public.league_lock('${round}')`)).toBe("locked");
  await page.getByText("Refresh league", { exact: true }).click();
  await expect(page.getByTestId("league-ranks")).toContainText("Bronze league");
  await expect(page.getByText(/Join next round|Leave after this round/)).toHaveCount(0);
  await shot(page, "S23-recovered");
});

test("Page 15: Searching for GPS too long, search interrupted (E02, E03)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  await page.context().grantPermissions(["geolocation"]);
  await stubGps(page, "silent");
  await newPlayer(page, "Trailkeeper");
  const map = page.getByTestId("map-home");
  await map.getByRole("button", { name: "Play", exact: true }).click();
  await begin(page);
  // A minute without a fix raises the alert (SIGNAL_ALERT_SECONDS).
  await expect(map.getByTestId("map-notice")).toContainText("Still searching for GPS", { timeout: 90_000 });
  await shot(page, "E02");
  // The app goes to the background before any fix: nothing was recorded.
  const visibility = (state: "hidden" | "visible") =>
    page.evaluate((value) => {
      Object.defineProperty(document, "visibilityState", { value, configurable: true });
      Object.defineProperty(document, "hidden", { value: value === "hidden", configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }, state);
  await visibility("hidden");
  await page.waitForTimeout(1_500);
  await visibility("visible");
  await expect(map.getByTestId("map-notice")).toContainText("No GPS fix yet");
  await shot(page, "E03");
});

test("Page 15: Storage unavailable (E01)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(150_000);
  page.setDefaultTimeout(20_000);
  await page.context().grantPermissions(["geolocation"]);
  await stubGps(page, "still");
  await newPlayer(page, "Trailkeeper");
  // The device database can't be opened.
  await page.addInitScript(() => {
    const fail = () => Promise.reject(new Error("disk I/O error"));
    (globalThis as Record<string, unknown>).__waybornWalkDatabase = { exec: fail, run: fail, all: fail };
  });
  await page.goto("/");
  await expect(page.getByTestId("map-home").getByTestId("map-notice")).toContainText("Storage unavailable", { timeout: 30_000 });
  await page.waitForTimeout(2_000);
  await shot(page, "E01");
});

test("Page 15: Discovery incomplete (E04)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(180_000);
  page.setDefaultTimeout(20_000);
  await page.context().grantPermissions(["geolocation"]);
  await stubGps(page, "controlled");
  await newPlayer(page, "Trailkeeper");
  // The walk waits on this device, saved under rules this build can no longer replay.
  await page.route("**/functions/v1/expeditions/**", (route) => route.abort("connectionrefused"));
  await record(page);
  await page.waitForTimeout(4_000);
  const map = page.getByTestId("map-home");
  await map.getByRole("button", { name: "Finish adventure", exact: true }).click();
  await page.getByTestId("confirm-sheet").getByRole("button", { name: "Finish adventure", exact: true }).click();
  await expect(page.getByTestId("adventure-result")).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() =>
    (globalThis as unknown as { __waybornWalkDatabase: { run: (sql: string) => Promise<unknown> } }).__waybornWalkDatabase.run(
      "UPDATE walk_meta SET rules_version = 'h3-walk-segments-v0'",
    ),
  );
  // Still waiting to upload: held for a later retry rather than settled.
  await page.evaluate((later) =>
    (globalThis as unknown as { __waybornWalkDatabase: { run: (sql: string) => Promise<unknown> } }).__waybornWalkDatabase.run(
      `UPDATE walk_sync SET state = 'held', code = 'network', cursor = NULL, next_attempt_at = ${later}`,
    ), Date.now() + 86_400_000);
  await page.goto("/");
  await expect(map.getByTestId("map-notice")).toContainText("Discovery incomplete", { timeout: 30_000 });
  await page.waitForTimeout(2_000);
  await shot(page, "E04");
});

test("Page 15: Appearance not saved (E05)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(150_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await stubGps(page, "forbid");
  await newPlayer(page, "Trailkeeper");
  await goals(page, "/profile/customize", "customize-screen");
  await page.getByTestId("customize-screen").getByTestId("skin-honey").click();
  await page.route("**/rpc/equip_appearance", (route) => route.abort("internetdisconnected"));
  await page.getByRole("button", { name: "Save appearance", exact: true }).click();
  await expect(page.getByText("Appearance not saved", { exact: true })).toBeVisible();
  await page.waitForTimeout(1_500);
  await shot(page, "E05");
});

test("Page 15: Empty friends and inbox, failed code, confirmations and menus (E06, E07, E08, E11, E09, E10, E12)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Trailkeeper");
  await goals(page, "/friends", "friends-screen");
  await expect(page.getByText("No friends yet", { exact: true })).toBeVisible();
  await shot(page, "E06");
  await goals(page, "/inbox", "inbox-screen");
  await expect(page.getByText("All quiet", { exact: true })).toBeVisible();
  await shot(page, "E07");
  const maja = await other("Maja", "bloom", "feminine");
  befriend(me, maja);
  const gal = await other("Gal", "frost");
  sql(`insert into blocks(blocker,blocked) values ('${me}','${gal}')`);
  await goals(page, "/players/Maja", "player-screen");
  await page.getByRole("button", { name: "More for Maja", exact: true }).click();
  await page.waitForTimeout(800);
  await shot(page, "E11");
  await page.getByRole("menuitem", { name: "Remove friend", exact: true }).click();
  await expect(page.getByTestId("confirm-sheet")).toContainText("Remove friend?");
  await shot(page, "E09");
  await page.getByTestId("confirm-sheet").getByRole("button", { name: "Cancel", exact: true }).click();
  await goals(page, "/profile/blocked", "blocked-screen");
  await page.getByRole("button", { name: "Unblock Gal", exact: true }).click();
  await expect(page.getByTestId("confirm-sheet")).toContainText("Unblock Gal?");
  await shot(page, "E10");
  await page.getByTestId("confirm-sheet").getByRole("button", { name: "Cancel", exact: true }).click();
  // E12: a confirmed walk of the viewer's.
  const id = randomUUID();
  const at = Date.now() - 3_600_000;
  expect((await admin.rpc("finalize_expedition", {
    p_user: me, p_id: id, p_content_hash: randomUUID().replace(/-/g, "").repeat(2), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
    p_started_at: at - 2_400_000, p_finished_at: at, p_distance_m: 2100, p_accepted_samples: 40, p_rejected_samples: {},
    p_cells: [], p_received_at: null, p_capture: null,
  })).error).toBeNull();
  await goals(page, `/adventure/${id}`, "adventure-result");
  await page.getByTestId("share-row").getByRole("button").first().click();
  await expect(page.getByTestId("share-sheet")).toBeVisible();
  await page.waitForTimeout(800);
  await shot(page, "E12");
});

test("Page 15: Verification failed (E08)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(120_000);
  releasePlayer();
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  await stubGps(page, "forbid");
  await page.goto("/register");
  await field(page, "Email").fill(PLAYER);
  await field(page, "Password").fill("lantern-07");
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Verify email" })).toBeVisible();
  await field(page, "Code from your email").fill("427816");
  await page.getByRole("button", { name: "Verify email", exact: true }).click();
  await expect(page.getByText("That code didn’t work. Check the latest email or request a new code.", { exact: true })).toBeVisible();
  // The frame shows the resend action once its wait is over.
  await expect(page.getByRole("button", { name: "Resend code", exact: true })).toBeVisible({ timeout: 45_000 });
  await page.locator("body").click({ position: { x: 5, y: 830 } });
  await shot(page, "E08");
});

test("Page 16: Beta competition rules (F16, F17, F18)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(180_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  await stubGps(page, "forbid");
  sql("insert into competition_settings values ('test_controls', 'on') on conflict do nothing");
  await newPlayer(page, "Trailkeeper");
  const { data: id, error } = await admin.rpc("competition_test_round", { p_starts: new Date().toISOString(), p_seconds: 3600 });
  expect(error).toBeNull();
  created.push(id);
  expect((await admin.rpc("competition_tick", { p_now: new Date().toISOString(), p_competition: id })).error).toBeNull();
  await goals(page, "/frontier?page=rules", "frontier-rules");
  await expect(page.getByTestId("rules-scoring")).toContainText("BETA PRESEASON");
  await shot(page, "F16");
  await page.getByText("Schedule", { exact: true }).click();
  await expect(page.getByTestId("rules-schedule")).toBeVisible();
  await shot(page, "F17");
  await page.getByText("Rewards", { exact: true }).click();
  await expect(page.getByTestId("rules-rewards")).toBeVisible();
  await shot(page, "F18");
});

test("Page 16: Weekly, complete and expired goals, what counts (G03, G01, G02, G05)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Goalkeeper");
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  try {
    const day = 86_400_000;
    const today = Math.floor(Date.now() / day) * day;
    // 15 of 20 places today and adventures on 3 days of this week (synthetic).
    const cells = gridDisk(latLngToCell(-25 - Math.random(), -127, 11), 3).sort();
    await walked(me, 600, cells.slice(0, 15));
    for (const daysAgo of [1, 2]) await walked(me, 600, [cells[20 + daysAgo]], daysAgo);
    // G03: the screen stays open while today's claim window closes.
    await page.route("**/rest/v1/rpc/goals_view", async (route) => {
      const response = await route.fetch();
      const json = await response.json();
      json.serverNow = today + 2 * day + 3_600_000;
      await route.fulfill({ response, json });
    });
    await goals(page, `/goals/daily_places?window=${today}`, "goal-screen");
    await expect(page.getByText("Claim window closed", { exact: true })).toBeVisible();
    await shot(page, "G03");
    await page.unroute("**/rest/v1/rpc/goals_view");
    await goals(page, "/goals");
    await page.getByTestId("goal-weekly_explore_5_days").filter({ visible: true }).click();
    await expect(page.getByTestId("goal-progress").filter({ visible: true })).toHaveText("3 / 5 days");
    await shot(page, "G01");
    await walked(me, 0, cells.slice(15, 20));
    await goals(page, `/goals/daily_places?window=${today}`, "goal-screen");
    await expect(page.getByRole("button", { name: "Claim reward" })).toBeVisible();
    await shot(page, "G02");
    await goals(page, "/goals/what-counts", "trial-rules-screen");
    await shot(page, "G05");
  } finally {
    await admin.from("progression_config").delete().neq("activated_at", -1);
  }
});

test("Page 16: Mastery unlocked (G04)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(180_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Goalkeeper");
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  try {
    const receipt = page.getByTestId("receipt-screen");
    // Level 20 first (its own receipt, closed), so today's loop raises no level (synthetic).
    expect((await admin.from("progress").upsert({ user_id: me, xp: 19_120 }, { onConflict: "user_id" })).error).toBeNull();
    await page.goto("/profile");
    await expect(receipt).toBeVisible({ timeout: 30_000 });
    await receipt.getByRole("button", { name: /^(Close|Back)$/ }).first().click();
    await expect(receipt).toHaveCount(0);
    // 18 Loopkeeper days already (synthetic). Yesterday's loop is the 19th and brings the earlier steps (closed);
    // today's short loop is the 20th.
    const today = Math.floor(Date.now() / 86_400_000);
    sql(`insert into mastery_days(user_id,path,day,expedition_id) select '${me}','loopkeeper',${today - 100}-g,gen_random_uuid() from generate_series(0,17) g`);
    const origin = latLngToCell(-27 - Math.random(), -125, 11);
    const loop = async (cells: string[], at: number) =>
      expect((await admin.rpc("finalize_expedition", {
        p_user: me, p_id: randomUUID(), p_content_hash: randomUUID().replace(/-/g, "").repeat(2), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
        p_started_at: at - 1_200_000, p_finished_at: at, p_distance_m: 400, p_accepted_samples: 40, p_rejected_samples: {},
        p_cells: cells, p_received_at: null, p_capture: { rules: "capture-rules-v2", cells, loops: 1 },
      })).error).toBeNull();
    await loop([origin], Date.now() - 86_400_000);
    await page.goto("/profile");
    await expect(receipt).toBeVisible({ timeout: 30_000 });
    await receipt.getByRole("button", { name: /^(Close|Back)$/ }).first().click();
    await expect(receipt).toHaveCount(0);
    await loop(gridDisk(origin, 1).filter((cell) => cell !== origin), Date.now() - 60_000);
    await page.goto("/profile");
    await expect(receipt).toBeVisible({ timeout: 30_000 });
    await expect(receipt.getByText("Mastery unlocked")).toBeVisible();
    await page.waitForTimeout(2_500);
    await shot(page, "G04");
  } finally {
    await admin.from("progression_config").delete().neq("activated_at", -1);
  }
});

test("Page 17: Run and Cycle selected, recording a ride (M13, M14, M16)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(180_000);
  page.setDefaultTimeout(20_000);
  await page.context().grantPermissions(["geolocation"]);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await page.addInitScript(() => Object.assign(window, { __gpsTimeBase: Date.now() - 600_000 }));
  await stubGps(page, "controlled");
  await newPlayer(page, "Trailkeeper");
  const map = page.getByTestId("map-home");
  await map.getByRole("button", { name: "Play", exact: true }).click();
  const chooser = map.getByTestId("mode-chooser");
  await chooser.getByTestId("mode-option-run").click();
  await page.waitForTimeout(600);
  await shot(page, "M13");
  await chooser.getByTestId("mode-option-cycle").click();
  await page.waitForTimeout(600);
  await shot(page, "M14");
  await begin(page);
  await expect(map.getByTestId("map-hud")).toBeVisible();
  await page.waitForTimeout(14_000);
  await shot(page, "M16");
});

test("Page 17: Recording a run, resumable interruption (M15, M19)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(180_000);
  page.setDefaultTimeout(20_000);
  await page.context().grantPermissions(["geolocation"]);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await page.addInitScript(() => Object.assign(window, { __gpsTimeBase: Date.now() - 600_000 }));
  await stubGps(page, "controlled");
  await newPlayer(page, "Trailkeeper");
  const map = page.getByTestId("map-home");
  await map.getByRole("button", { name: "Play", exact: true }).click();
  await map.getByTestId("mode-chooser").getByTestId("mode-option-run").click();
  await begin(page);
  await expect(map.getByTestId("map-hud")).toBeVisible();
  await page.waitForTimeout(14_000);
  await shot(page, "M15");
  const visibility = (state: "hidden" | "visible") =>
    page.evaluate((value) => {
      Object.defineProperty(document, "visibilityState", { value, configurable: true });
      Object.defineProperty(document, "hidden", { value: value === "hidden", configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }, state);
  await visibility("hidden");
  await page.waitForTimeout(1_500);
  await visibility("visible");
  await expect(map.getByTestId("adventure-interrupted")).toBeVisible();
  await page.waitForTimeout(1_000);
  await shot(page, "M19");
});

test("Page 17: First map, first discovery, recovery unavailable (M17, M18, M20)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  await page.context().grantPermissions(["geolocation"]);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await page.addInitScript(() => Object.assign(window, { __gpsTimeBase: Date.now() - 600_000 }));
  await stubGps(page, "controlled");
  await newPlayer(page, "Trailkeeper");
  const map = page.getByTestId("map-home");
  await expect(map.getByRole("button", { name: "Play", exact: true })).toBeEnabled({ timeout: 30_000 });
  await page.waitForTimeout(2_000);
  await shot(page, "M17");
  await record(page);
  await page.waitForTimeout(10_000);
  await map.getByRole("button", { name: "Finish adventure", exact: true }).click();
  await page.getByTestId("confirm-sheet").getByRole("button", { name: "Finish adventure", exact: true }).click();
  await expect(page.getByTestId("adventure-result")).toContainText("Confirmed", { timeout: 60_000 });
  await page.waitForTimeout(2_000);
  await shot(page, "M18");
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  await page.goto(`/adventure/${randomUUID()}`);
  await expect(page.getByTestId("adventure-unavailable")).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(3_000);
  await shot(page, "M20");
});

test("Page 18: Star beanie saved look and short of coins, headwear, packs (P14, P15, P12, P13)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Lookwalker");
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  await goals(page, "/profile/wallet", "wallet-screen");
  // 90 coins against the 120-coin Star beanie (synthetic balance).
  expect((await admin.from("wallets").update({ balance: 90 }).eq("user_id", me)).error).toBeNull();
  await goals(page, "/item/star_beanie", "item-sheet");
  const sheet = page.getByTestId("item-sheet");
  await expect(sheet.getByTestId("buy-item")).toHaveText(/30 more coins needed/);
  await sheet.getByRole("radio", { name: "Saved look" }).or(sheet.getByRole("tab", { name: "Saved look" })).first().click();
  await expect(sheet.getByTestId("saved-look-notice")).toBeVisible();
  await page.waitForTimeout(1_000);
  await shot(page, "P14");
  await sheet.getByRole("radio", { name: "Preview" }).or(sheet.getByRole("tab", { name: "Preview" })).first().click();
  await page.waitForTimeout(1_000);
  await shot(page, "P15");
  // Level 5 (the Field satchel), the Star beanie bought, Ranger hat and Bedroll earned (synthetic grants).
  const now = Date.now();
  expect((await admin.from("inventory").insert([
    { user_id: me, item_id: "star_beanie", source: "shop", acquired_at: now },
    { user_id: me, item_id: "ranger_hat", source: "achievement", acquired_at: now },
    { user_id: me, item_id: "bedroll", source: "achievement", acquired_at: now },
  ])).error).toBeNull();
  expect((await admin.from("progress").upsert({ user_id: me, xp: 1_000 }, { onConflict: "user_id" })).error).toBeNull();
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  expect((await admin.rpc("progression_reconcile", { p_user: me })).error).toBeNull();
  try {
    await emulateSafeArea(page, { top: 52, bottom: 0 });
    await goals(page, "/profile/customize", "customize-screen");
    const customize = page.getByTestId("customize-screen");
    const save = async () => {
      await customize.getByRole("button", { name: "Save appearance" }).click();
      await page.waitForTimeout(3_000);
    };
    await customize.getByRole("tab", { name: /^Equipment/ }).click();
    await customize.getByRole("tab", { name: /^Head/ }).click();
    await customize.getByTestId("slot-star_beanie").click();
    await save();
    await shot(page, "P12");
    await customize.getByTestId("slot-gold_cap").click();
    await customize.getByRole("tab", { name: /^Pack/ }).click();
    await customize.getByTestId("slot-field_satchel").click();
    await save();
    await shot(page, "P13");
  } finally {
    await admin.from("progression_config").delete().neq("activated_at", -1);
  }
});

test("Page 18: Request sent, How alerts work (U13, K08)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  await stubGps(page, "forbid");
  sql(`delete from guilds where name_key = 'heron'`);
  await newPlayer(page, "Wanderer");
  const maja = await other("Maja", "bloom", "feminine");
  const luka = await other("Luka", "frost");
  const heron = guildWith("Heron", "heron", "Waders of the river bend", [[maja, "leader", "walker"], [luka, "member", "runner"]]);
  sql(`update guilds set join_policy = 'request' where id = '${heron}'`);
  try {
    await goals(page, `/guild/${heron}`, "guild-detail-screen");
    await page.getByTestId("guild-join").click();
    await expect(page.getByTestId("guild-request-sent")).toBeVisible();
    await page.waitForTimeout(1_000);
    await shot(page, "U13");
  } finally {
    sql(`delete from guilds where id = '${heron}'`);
  }
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await goals(page, "/profile/notifications", "notifications-screen");
  await page.getByTestId("alerts-help").click();
  await expect(page.getByTestId("alerts-help-screen")).toBeVisible();
  await page.waitForTimeout(1_000);
  await shot(page, "K08");
});

// Frontier F6: the season start (FS01, FS02) from a fixed answer to frontier_season_intro, opened by the gate
// on the Map, and the Frontier alert switch (FS04) against the disposable stack. FS03 is the system's own alert.
test("Frontier F6: Season start (FS01, FS02, FS04)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(180_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  await stubGps(page, "forbid");
  await newPlayer(page, "Trailkeeper");
  const day = 86_400_000;
  const seen: number[] = [];
  const intro = (over: object) => ({ status: "show", season: 3, number: 1, rounds: 8, round: 1, roundEndsAt: Date.now() + 14 * day - 3_600_000,
    startTier: null, bestTier: null, ...over });
  const answer = async (value: object) => {
    await page.unroute("**/rest/v1/rpc/frontier_season_intro");
    await page.route("**/rest/v1/rpc/frontier_season_intro", (route) => route.fulfill({ json: value }));
  };
  await page.route("**/rest/v1/rpc/frontier_season_seen", (route) => {
    seen.push(JSON.parse(route.request().postData() ?? "{}").p_season);
    return route.fulfill({ json: "ok" });
  });

  // FS01: a first season, opened over the Map.
  await answer(intro({}));
  await page.goto("/");
  await expect(page.getByTestId("season-start")).toBeVisible();
  await expect(page.getByRole("heading", { name: "The Frontier is open" })).toBeVisible();
  await shot(page, "FS01");
  expect(seen).toEqual([3]);
  // Later returns to the Map and the gate does not open it again.
  await page.getByRole("button", { name: "Later", exact: true }).click();
  await expect(page.getByTestId("season-start")).toHaveCount(0);

  // FS02: a returning player, starting in Silver with Platinum as their best.
  await answer(intro({ season: 4, number: 2, startTier: 2, bestTier: 4 }));
  await page.goto("/season-start");
  await expect(page.getByRole("heading", { name: "Season 2 is open" })).toBeVisible();
  await shot(page, "FS02");
  // Enter the Frontier opens the standings.
  await page.getByTestId("season-start-enter").click();
  await expect(page).toHaveURL(/\/frontier/);
  await page.unroute("**/rest/v1/rpc/frontier_season_intro");

  // FS04: the Frontier alert, on by default.
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await goals(page, "/profile/notifications", "notifications-screen");
  await expect(page.getByRole("switch", { name: "Frontier", exact: true })).toBeChecked();
  await page.waitForTimeout(1_000);
  await shot(page, "FS04");
});

// Frontier review 01 to 04: Standings (Local / National) and Leagues (Individual / Guild) in one Frontier, from
// fixed synthetic answers to the standings and league reads; the rest of the app talks to the disposable stack.
test("Frontier review: Standings and Leagues (R01, R02, R03, R04)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(180_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  await newPlayer(page, "Trailkeeper");
  const now = Date.now();
  const day = 86_400_000;
  const look = (head: string, outfit: string) => ({ head, outfit, pack: "daypack" });
  const looks: Record<string, object> = {
    Maja: look("star_beanie", "star_coat"), Luka: look("ranger_hat", "ranger_coat"), Tine: look("goggle_cap", "rust_poncho"),
    Nika: look("ranger_hat", "trail_jacket"), Jan: look("goggle_cap", "trail_jacket"), Eva: look("ranger_hat", "rust_poncho"), Gal: look("goggle_cap", "trail_jacket"),
  };
  const row = (rank: number, name: string, points: number, profile = true) => ({ rank, name, look: looks[name], points, mine: false, profile });
  const competition = { id: "review-round", round: 3, rounds: 8, seasonId: 1, season: "Season 1", seasonKind: "official", seasonNumber: 1, status: "active",
    startsAt: now - 8 * day, endsAt: now + 6 * day + 4 * 3_600_000 + 60_000, releaseAt: null };
  const own = (rank: number, points: number, gap: number) => ({
    name: "Trailkeeper", look: null, points, qualified: true, neededCells: 0, published: true, rank, place: null, private: false, gap });
  const board = (national: boolean) => ({
    status: "ok", serverNow: now, competition, phase: "active", provisional: false, suppressed: false, total: national ? 40 : 8, next: null,
    scope: national ? { country: "SI", code: null, label: "Slovenia", local: false } : { country: "SI", code: "070", label: "Maribor", local: true },
    podium: national ? [row(1, "Maja", 412), row(2, "Luka", 388), row(3, "Tine", 351)] : [row(1, "Maja", 84), row(2, "Luka", 71), row(3, "Tine", 66)],
    rows: national ? [row(25, "Nika", 164), row(26, "Gal", 163, false), row(28, "Jan", 159)] : [row(5, "Nika", 58), row(6, "Jan", 54), row(7, "Eva", 50)],
    own: national ? own(27, 162, 2) : own(4, 62, 5),
  });
  await page.route("**/rest/v1/rpc/scoreboard_settings", (route) => route.fulfill({ json: {
    status: "ok", agreement: "scoreboard-disclosure-v1", agreed: true, local: true, national: true, revision: 1,
    country: "SI", municipality: "070", municipalityLabel: "Maribor", homes: {}, supported: ["SI"] } }));
  await page.route("**/rest/v1/rpc/scoreboard_view", (route) =>
    route.fulfill({ json: board(JSON.parse(route.request().postData() ?? "{}").p_scope === "SI") }));
  const header = { round: 3, rounds: 8, endsAt: competition.endsAt, serverNow: now, phase: "active", enabled: true, revision: 1 };
  const peer = (rank: number, name: string, points: number, toTier: number, extra: object = {}) =>
    ({ mine: false, rank, toTier, points, name, look: looks[name] ?? null, emblem: null, ...extra });
  let unplaced = false;
  await page.route("**/rest/v1/rpc/league_view", (route) => {
    const guild = JSON.parse(route.request().postData() ?? "{}").p_guild === true;
    return route.fulfill({ json: guild
      ? { ...header, status: "ok", tier: 3, contribution: { points: 18, renewals: 2, counted: true }, rows: [
          peer(1, "Northgate", 100, 4, { emblem: "northgate", look: null }),
          peer(2, "Heron", 80, 3, { emblem: "heron", look: null, mine: true }),
          peer(3, "Mossgate", 60, 3, { emblem: "mossgate", look: null }),
        ] }
      : unplaced
        ? { ...header, status: "ok", tier: 2, rows: [
            peer(1, "Maja", 58, 3), peer(2, "Luka", 54, 2), peer(3, "Tine", 45, 1),
            { mine: true, rank: null, toTier: null, points: 6, name: "Trailkeeper", look: null, emblem: null },
          ] }
      : { ...header, status: "ok", tier: 2, rows: [
          peer(1, "Trailkeeper", 62, 3, { mine: true, look: null }),
          peer(2, "Maja", 58, 2), peer(3, "Luka", 54, 2), peer(4, "Tine", 45, 1),
        ] } });
  });

  // R01: Standings, Local.
  await page.goto("/frontier");
  await expect(page.getByRole("tab", { name: "Standings", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("standings-own")).toContainText("5 pts to take 3rd");
  await shot(page, "R01");
  // R02: National in place, under the same Standings.
  await page.getByRole("tab", { name: "National", exact: true }).click();
  await expect(page.getByText("Slovenia", { exact: true })).toBeVisible();
  await expect(page.getByTestId("standings-own")).toContainText("2 pts to take 26th");
  await shot(page, "R02");
  // R03: Leagues opens the individual race; the heading still opens the seven-tier guide.
  await page.getByRole("tab", { name: "Leagues", exact: true }).click();
  await expect(page.getByTestId("league-ranks")).toContainText("Silver league");
  await expect(page.getByText(/Join next round|Leave after this round/)).toHaveCount(0);
  await expect(page.getByTestId("league-own-progress")).toHaveCount(0);
  await shot(page, "R03");
  // R04: the guild race in place.
  await page.getByRole("tab", { name: "Guild", exact: true }).click();
  await expect(page.getByTestId("league-ranks")).toContainText("Gold guild league");
  await shot(page, "R04");
  // Each group keeps its scope: back on Standings, National is still chosen.
  await page.getByRole("tab", { name: "Standings", exact: true }).click();
  await expect(page.getByText("Slovenia", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Leagues", exact: true }).click();
  await expect(page.getByTestId("league-ranks")).toContainText("Gold guild league");
  // R03, before qualifying: below ten national cells the own row counts down to a place, with the bar.
  unplaced = true;
  await page.goto("/frontier?section=league");
  await expect(page.getByTestId("league-own")).toContainText("4 cells to qualify");
  await expect(page.getByTestId("league-own-progress")).toBeVisible();
  await shot(page, "R03-qualifying");
});

// Frontier F3: every Local standings state from a fixed synthetic answer to the standings read. Only the two
// scoreboard reads are replaced; the rest of the app talks to the disposable stack.
test("Frontier F3: standings states (S04, S05, S07, S10, S06, S08, S09, S12, S28, S11, S31, S32)", async ({ page }) => {
  test.skip(!out, "JOURNEYS_SHOTS requires a disposable local Supabase");
  test.setTimeout(300_000);
  expect(new URL(process.env.EXPO_PUBLIC_SUPABASE_URL!).hostname).toBe("127.0.0.1");
  fs.mkdirSync(out, { recursive: true });
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  await newPlayer(page, "Trailkeeper");
  const now = Date.now();
  const day = 86_400_000;
  const settings = (over: object = {}) => ({
    status: "ok", agreement: "scoreboard-disclosure-v1", agreed: true, local: true, national: true, revision: 1,
    country: "SI", municipality: "070", municipalityLabel: "Maribor", homes: {}, supported: ["SI"], ...over,
  });
  const competition = (over: object = {}) => ({
    id: "f3-round", round: 3, rounds: 8, seasonId: 1, season: "Season 1", seasonKind: "official", seasonNumber: 1, status: "active",
    startsAt: now - 8 * day, endsAt: now + 6 * day + 4 * 3_600_000 + 60_000, releaseAt: null, ...over,
  });
  const row = (rank: number, name: string, points: number) => ({ rank, name, look: null, points, mine: false, profile: true });
  const own = (over: object = {}) => ({
    name: "Trailkeeper", look: null, points: 62, qualified: true, neededCells: 0, published: true, rank: 4, place: null, private: false, gap: 5, ...over,
  });
  const board = (over: object = {}) => ({
    status: "ok", serverNow: now, competition: competition(), phase: "active", scope: { country: "SI", code: "070", label: "Maribor", local: true },
    provisional: false, suppressed: false, total: 8, next: null,
    podium: [row(1, "Maja", 84), row(2, "Luka", 71), row(3, "Tine", 66)],
    rows: [row(5, "Nika", 58), row(6, "Jan", 54), row(7, "Eva", 50), row(8, "Žiga", 46)], own: own(), ...over,
  });
  let hold: (() => void) | null = null;
  const answer = async (view: object | "abort" | "hold", account: object = settings()) => {
    await page.unroute("**/rest/v1/rpc/scoreboard_settings");
    await page.unroute("**/rest/v1/rpc/scoreboard_view");
    await page.route("**/rest/v1/rpc/scoreboard_settings", (route) => route.fulfill({ json: account }));
    await page.route("**/rest/v1/rpc/scoreboard_view", async (route) => {
      if (view === "abort") return route.abort("internetdisconnected");
      if (view === "hold") await new Promise<void>((resolve) => (hold = resolve));
      return route.fulfill({ json: view === "hold" ? board() : view });
    });
  };
  const open = async (testID: string) => {
    await page.goto("/frontier?section=local");
    await expect(page.getByTestId(testID).filter({ visible: true }).first()).toBeVisible({ timeout: 20_000 });
  };

  // S04: the activity menu over the board.
  await answer(board());
  await open("standings-own");
  await page.getByTestId("standings-filter").click();
  await expect(page.getByRole("radio", { name: "Cycle", exact: true })).toBeVisible();
  await shot(page, "S04");
  await page.getByRole("radio", { name: "All activities", exact: true }).click();

  // S05: four cells to qualify, no place yet.
  await answer(board({ rows: [row(4, "Nika", 58), row(5, "Jan", 54), row(6, "Eva", 50), row(7, "Žiga", 46)],
    own: own({ points: 6, qualified: false, neededCells: 4, rank: null, gap: null }) }));
  await open("standings-own");
  await expect(page.getByTestId("standings-own")).toContainText("4 cells to qualify");
  await expect(page.getByTestId("standings-own-progress")).toBeVisible();
  await shot(page, "S05");

  // S07: published elsewhere, hidden from Local.
  await answer(board({ rows: [row(4, "Nika", 58), row(5, "Jan", 54), row(6, "Eva", 50)], own: own({ rank: null, place: 4, published: false, private: true, gap: null }) }),
    settings({ local: false }));
  await open("standings-hidden");
  await expect(page.getByTestId("standings-own")).toContainText("Private place");
  await shot(page, "S07");

  // S10: in review, final at the server's release time.
  const release = new Date(now + day);
  release.setHours(1, 0, 0, 0);
  await answer(board({ phase: "review", provisional: true, competition: competition({ status: "final", releaseAt: release.getTime() }) }));
  await open("standings-own");
  await expect(page.getByTestId("standings-own")).toContainText("Final tomorrow at 01:00");
  await shot(page, "S10");

  // S06: fewer than five publishers in Hoče-Slivnica.
  await answer(board({ suppressed: true, scope: { country: "SI", code: "160", label: "Hoče-Slivnica", local: true }, podium: [], rows: [],
    own: own({ points: 14, rank: null, gap: null }) }));
  await open("standings-waiting");
  await expect(page.getByTestId("standings-own")).toContainText("Qualified");
  await expect(page.getByTestId("standings-own-progress")).toHaveCount(0);
  await shot(page, "S06");

  // S06, before qualifying: too few players to place anyone, but the own row still fills toward ten cells.
  await answer(board({ suppressed: true, scope: { country: "SI", code: "160", label: "Hoče-Slivnica", local: true }, podium: [], rows: [],
    own: own({ points: 6, qualified: false, neededCells: 4, rank: null, gap: null }) }));
  await open("standings-waiting");
  await expect(page.getByTestId("standings-own")).toContainText("4 cells to qualify");
  await expect(page.getByTestId("standings-own-progress")).toBeVisible();
  await shot(page, "S06-qualifying");

  // S08: the read fails; nothing is guessed.
  await answer("abort");
  await open("standings-offline");
  await shot(page, "S08");

  // S09, S28: the round is being counted, or was cancelled.
  const maribor = { country: "SI", code: "070", label: "Maribor", local: true };
  await answer({ status: "unavailable", serverNow: now, competition: competition(), scope: maribor });
  await open("standings-updating");
  await shot(page, "S09");
  await answer({ status: "cancelled", serverNow: now, competition: competition({ status: "cancelled" }), scope: maribor });
  await open("standings-cancelled");
  await shot(page, "S28");

  // S12: the first round starts on a Monday at least two days away.
  const monday = new Date(now);
  monday.setDate(monday.getDate() + ((8 - monday.getDay()) % 7 || 7));
  if (monday.getTime() - now < 2 * day) monday.setDate(monday.getDate() + 7);
  monday.setHours(1, 0, 0, 0);
  await answer({ status: "scheduled", serverNow: now, competition: competition({ round: 1, status: "scheduled", startsAt: monday.getTime(), endsAt: monday.getTime() + 14 * day }), scope: maribor });
  await open("standings-scheduled");
  await expect(page.getByText("The round starts Monday", { exact: true })).toBeVisible();
  await shot(page, "S12");

  // S11: your own final result only.
  await answer(board({ phase: "released", competition: competition({ status: "released" }), own: own({ rank: 3, points: 67, gap: null }) }));
  await open("standings-released");
  await expect(page.getByText("3rd in Maribor", { exact: true })).toBeVisible();
  await shot(page, "S11");

  // S31: a fresh read in progress.
  await answer("hold");
  await page.goto("/frontier?section=local");
  await expect(page.getByTestId("standings-loading").filter({ visible: true })).toBeVisible({ timeout: 20_000 });
  await shot(page, "S31");
  (hold as (() => void) | null)?.();

  // S32: the Map's standing peek can't refresh.
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  await answer("abort");
  await page.goto("/");
  await page.getByTestId("map-player-chip").click();
  await expect(page.getByText("We couldn’t refresh your place. Your adventures still save.")).toBeVisible();
  await shot(page, "S32");
});

test("Frontier F4: Guild home and Find a guild (S21, review 05, 06)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(300_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await stubGps(page, "forbid");
  sql(`delete from guilds where name_key in ('heron', 'ember watch', 'northgate', 'mossgate')`);
  const me = await newPlayer(page, "Trailkeeper");
  const maja = await other("Maja", "bloom", "feminine");
  const luka = await other("Luka", "frost");
  const eva = await other("Eva", "harvest", "feminine");
  const ana = await other("Ana", "bloom", "feminine");
  const jure = await other("Jure", "harvest");
  const nika = await other("Nika", "sunward", "feminine");
  const tine = await other("Tine", "sunward");
  const ids: string[] = [];
  try {
    // S21 first, without a guild: four guilds to choose from (synthetic).
    ids.push(guildWith("Heron", "heron", "Waders of the river bend", [[maja, "leader", "walker"], [luka, "member", "runner"], [eva, "member", "walker"], [ana, "member", "runner"], [jure, "member", "cyclist"]]));
    ids.push(guildWith("Ember Watch", "ember", "Night owls of the old town", [[tine, "leader", "walker"]]));
    ids.push(guildWith("Northgate", "northgate", "Exploring the trails north of the river.", [[nika, "leader", "walker"]]));
    await goals(page, "/guild", "guild-screen");
    await expect(page.getByTestId("guild-row-Heron")).toBeVisible();
    await shot(page, "S21");
    // S20: an officer of Heron with Nika's request waiting and ground inside the revealed map.
    sql(`delete from guild_members where user_id = '${nika}'; insert into guild_members(user_id,guild_id,role,specialization) values ('${me}','${ids[0]}','officer','walker');
         insert into guild_requests(guild_id,user_id) values ('${ids[0]}','${nika}')`);
    const ground = gridDisk(latLngToCell(-60 + Math.random() * 6, -150 + Math.random() * 300, 11), 3);
    await capture(luka, ground.slice(0, 20));
    await capture(me, ground.slice(20), ground);
    await goals(page, "/guild", "guild-screen");
    // Frontier review 05: Members under the crest, with Nika's request and the roster in place.
    await expect(page.getByTestId("guild-requests")).toBeVisible();
    await expect(page.getByText("6 members", { exact: true })).toBeVisible();
    await page.waitForTimeout(1_500);
    await shot(page, "R05");
    // Review 06: Territory in place, only revealed ground.
    await page.getByTestId("guild-territory-tab").click();
    await expect(page.getByText("Only ground you’ve explored is shown.", { exact: true })).toBeVisible();
    await page.waitForTimeout(1_500);
    await shot(page, "R06");
    // S13: the one agreement, opened from Frontier's Join the standings (synthetic standings answers).
    await emulateSafeArea(page, { top: 52, bottom: 34 });
    await page.route("**/rest/v1/rpc/scoreboard_settings", (route) => route.fulfill({ json: {
      status: "ok", agreement: "scoreboard-disclosure-v1", agreed: false, local: false, national: false, revision: 1,
      country: "SI", municipality: "070", municipalityLabel: "Maribor", homes: { SI: "070" }, supported: ["SI"] } }));
    await page.route("**/rest/v1/rpc/scoreboard_view", (route) => route.fulfill({ json: { status: "no_round", serverNow: Date.now(),
      scope: { country: "SI", code: "070", label: "Maribor", local: true } } }));
    await page.goto("/frontier?section=local");
    await page.getByTestId("standings-join").filter({ visible: true }).click();
    await expect(page.getByTestId("standings-agreement")).toBeVisible();
    await page.waitForTimeout(1_000);
    await shot(page, "S13");
  } finally {
    sql(`delete from guilds where id in (${ids.map((id) => `'${id}'`).join(",") || "null"})`);
  }
});

/** A read as another signed-in player, inside a transaction that is rolled back (LEAGUES-12/13, FEED-12). */
const asPlayer = (viewer: string, call: string) =>
  sql(`begin; set local role authenticated; select set_config('request.jwt.claims', '{"sub":"${viewer}","role":"authenticated"}', true) is null; select ${call}::text;`)
    .split("\n").at(-1)!;

test("Frontier F4: league on profiles (S16, L01, L02, LEAGUES-12, LEAGUES-13)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(300_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Trailkeeper");
  const maja = await other("Maja", "bloom", "feminine");
  const luka = await other("Luka", "frost");
  const eva = await other("Eva", "harvest", "feminine");
  const ana = await other("Ana", "bloom", "feminine");
  befriend(me, maja);
  befriend(maja, eva);
  // A running round: the viewer in Silver, Maja in Gold, Eva and Ana unseated (synthetic).
  await seat(me, 2);
  sql(`insert into league_seats(competition_id,player,tier,pool) select competition_id, '${maja}', 3, 1 from league_rounds order by locked_at desc nulls last limit 1`);
  sql(`insert into blocks(blocker, blocked) values ('${eva}', '${maja}')`);

  // S16, L01, L02: your league is yours alone until you choose; the choice is kept.
  await goals(page, "/profile/standings", "standings-settings");
  const choice = page.getByTestId("league-audience");
  await expect(choice.getByRole("radio", { name: "Only me" })).toBeChecked();
  await expect(page.getByText("Only you can see your league on your profile.", { exact: false })).toBeVisible();
  await shot(page, "S16");
  await choice.getByRole("radio", { name: "Friends" }).click();
  await expect(page.getByText("Only friends can see your league on your profile.", { exact: false })).toBeVisible();
  await page.waitForTimeout(800);
  await shot(page, "L01");
  await choice.getByRole("radio", { name: "Everyone" }).click();
  await expect(page.getByText("Anyone who can open your profile can see your league.", { exact: false })).toBeVisible();
  await page.waitForTimeout(800);
  await shot(page, "L02");
  await page.reload();
  await expect(page.getByTestId("league-audience").getByRole("radio", { name: "Everyone" })).toBeChecked({ timeout: 20_000 });
  expect(sql(`select audience from league_profile_audience where user_id = '${me}'`)).toBe("everyone");

  // LEAGUES-12: Maja shares with friends. Only a friend sees Gold, and only the tier.
  expect(asPlayer(me, "public.profile_league('Maja')")).toContain('"status": "hidden"');
  sql(`insert into league_profile_audience(user_id, audience) values ('${maja}', 'friends')`);
  const shown = JSON.parse(asPlayer(me, "public.profile_league('Maja')"));
  expect(shown).toEqual({ status: "ok", tier: 3 });
  expect(asPlayer(luka, "public.profile_league('Maja')")).toContain('"status": "hidden"');
  expect(asPlayer(eva, "public.profile_league('Maja')")).toContain('"status": "hidden"');
  await goals(page, "/players/Maja", "player-screen");
  await expect(page.getByTestId("profile-league")).toContainText("Gold League");
  await page.waitForTimeout(1_000);
  await shot(page, "36-league");
  // Back to Only me: hidden at the next read.
  sql(`update league_profile_audience set audience = 'private' where user_id = '${maja}'`);
  expect(asPlayer(me, "public.profile_league('Maja')")).toContain('"status": "hidden"');
  // LEAGUES-13: never chose, or Everyone without a seat: no badge, never Bronze; the choice is kept.
  expect(asPlayer(luka, "public.profile_league('Ana')")).toContain('"status": "hidden"');
  sql(`insert into league_profile_audience(user_id, audience) values ('${ana}', 'everyone')`);
  expect(asPlayer(luka, "public.profile_league('Ana')")).toContain('"status": "hidden"');
  expect(sql(`select audience from league_profile_audience where user_id = '${ana}'`)).toBe("everyone");
});

test("Page 18: Summary unavailable from an inbox link (J08, FEED-12)", async ({ page }) => {
  shotsOnly();
  test.setTimeout(240_000);
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  await stubGps(page, "forbid");
  const me = await newPlayer(page, "Trailkeeper");
  const nika = await other("Nika", "sunward", "feminine");
  const luka = await other("Luka", "frost");
  befriend(me, nika);
  // Nika's adventure is shared with friends automatically, with an inbox notice for the viewer (synthetic ground).
  await capture(nika, gridDisk(latLngToCell(-30 + Math.random() * 6, -150 + Math.random() * 300, 11), 1));
  const story = sql(`select expedition_id from capture_shares where user_id = '${nika}' order by shared_at desc limit 1`);
  expect(story).toMatch(/[0-9a-f-]{36}/);
  expect(JSON.parse(asPlayer(me, `public.friend_story('${story}')`)).status).toBe("ok");
  expect(JSON.parse(asPlayer(luka, `public.friend_story('${story}')`)).status).toBe("unavailable");
  // Still shared: the link lands on the story in Friends.
  await goals(page, "/inbox", "inbox-screen");
  await page.getByTestId("inbox-friend_share").first().click();
  await expect(page.getByTestId("friend-card").first()).toBeVisible();
  // Unshared afterwards: the same link says so, without the reason, and Back to friends returns to the feed.
  sql(`update capture_shares set audience = 'private' where user_id = '${nika}' and expedition_id = '${story}'`);
  expect(JSON.parse(asPlayer(me, `public.friend_story('${story}')`)).status).toBe("unavailable");
  await goals(page, "/inbox", "inbox-screen");
  await page.getByTestId("inbox-friend_share").first().click();
  await expect(page.getByTestId("story-unavailable")).toBeVisible();
  await page.waitForTimeout(1_000);
  await shot(page, "J08");
  await page.getByRole("button", { name: "Back to friends", exact: true }).click();
  await expect(page.getByTestId("story-unavailable")).toHaveCount(0);
  // A block afterwards: unavailable too.
  sql(`update capture_shares set audience = 'friends' where user_id = '${nika}' and expedition_id = '${story}'; insert into blocks(blocker, blocked) values ('${nika}', '${me}')`);
  expect(JSON.parse(asPlayer(me, `public.friend_story('${story}')`)).status).toBe("unavailable");
});
