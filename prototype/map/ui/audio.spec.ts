// Music and sounds in the running app (AUDIO, docs/specifications/audio.md). The browser's own audio elements say what is
// played, how loud and in which order. The account is real; shops, boards and looks come from the test, so each state is exact.
// Nobody listens here: how it sounds, and what a phone does with it, is checked on phones.
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { gridDisk, latLngToCell } from "h3-js";
import manifest from "../assets/audio/manifest.json";
import { enterWorld, register, registerOnly, signOutFromProfile, skipArea, skipSpecialization, skipUsername } from "./accountFixture";
import { finishFromMap, home, startAdventure } from "./adventure";
import { emulateSafeArea } from "./device";
import { stubGps } from "./gps";

test.use({ timezoneId: "Europe/Ljubljana", locale: "en-GB" });
test.setTimeout(180_000);

type Now = { id: string; volume: number };
type Heard = { id: string; at: number };
/** Writes down everything the page plays. `broken`: no file arrives and nothing may play. */
async function listen(page: Page, { broken = false } = {}) {
  const log: Heard[] = [];
  await page.exposeFunction("__heard", (id: string) => void log.push({ id, at: Date.now() }));
  if (broken) await page.route(/\.mp3/, (route) => route.abort("failed"));
  await page.addInitScript((broken) => {
    const all = new Set<HTMLMediaElement>();
    const name = (media: HTMLMediaElement) => /([\w-]+)(?:\.[0-9a-f]{32})?\.mp3/.exec(decodeURIComponent(media.src))?.[1] ?? media.src;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (broken) return Promise.reject(new DOMException("refused", "NotSupportedError"));
      const started = this.paused;
      all.add(this);
      return play.call(this).then(() => { if (started) void (window as unknown as { __heard: (id: string) => void }).__heard(name(this)); });
    };
    Object.assign(window, { __playing: () => [...all].filter((media) => !media.paused && !media.ended).map((media) => ({ id: name(media), volume: media.volume })) });
  }, broken);
  const loops = new Set(manifest.filter(({ kind }) => kind !== "sound").map(({ file }) => file.replace(".mp3", "")));
  const playing = () => page.evaluate(() => (window as unknown as { __playing: () => { id: string; volume: number }[] }).__playing());
  return {
    log,
    playing,
    /** The short sounds so far, in order. */
    sounds: () => log.map(({ id }) => id).filter((id) => !loops.has(id)),
    music: async () => ((await playing()) as Now[]).filter(({ id }) => loops.has(id)).map(({ id }) => id).sort(),
    level: async (id: string) => (await playing()).find((now) => now.id === id)?.volume ?? 0,
    times: (id: string) => log.filter((entry) => entry.id === id).length,
  };
}
type Ear = Awaited<ReturnType<typeof listen>>;
const musicIs = (ear: Ear, ...ids: string[]) => expect.poll(ear.music, { timeout: 8_000 }).toEqual(ids);
/** One sound after the other, as a player would hear them. */
async function soundsAre(page: Page, ear: Ear, ...ids: string[]) {
  await expect.poll(ear.sounds, { timeout: 12_000 }).toEqual(ids);
  await page.waitForTimeout((manifest.find(({ file }) => file === `${ids.at(-1)}.mp3`)?.seconds ?? 0) * 1000 + 150);
}
const visible = (page: Page, id: string) => page.getByTestId(id).filter({ visible: true });
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true }).click();

async function start(page: Page, options: { gps?: Parameters<typeof stubGps>[1]; reduceMotion?: boolean; broken?: boolean } = {}) {
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  if (options.reduceMotion) await page.emulateMedia({ reducedMotion: "reduce" });
  await stubGps(page, options.gps ?? "forbid");
  return listen(page, options);
}
const answers = (page: Page) => (name: string, answer: (body: Record<string, unknown> | null) => unknown) =>
  page.route(`**/rest/v1/rpc/${name}`, async (route) => {
    const json = answer(route.request().postDataJSON() as Record<string, unknown> | null);
    return json === "nothing" ? route.abort("internetdisconnected") : route.fulfill({ json: json as object });
  });

const DAY = 86_400_000;
const item = (id: string, slot: string, name: string, price: number | null, sortOrder: number) =>
  ({ id, slot, name, description: `${name}.`, price, source: price === null ? "starter" : "shop", unlockHint: null, sortOrder });
const CATALOG = [
  item("gold_cap", "head", "Gold cap", null, 10), item("straw_hat", "head", "Straw hat", 90, 20), item("star_beanie", "head", "Star beanie", 120, 30), item("goggle_cap", "head", "Goggle cap", 150, 40),
  item("trail_jacket", "outfit", "Trail jacket", null, 110), item("rain_slicker", "outfit", "Rain slicker", 160, 120), item("daypack", "pack", "Daypack", null, 210),
];
/** A shop and a wardrobe with everything the stall and the tent need. */
async function wardrobe(page: Page, { coins, owned }: { coins: number; owned: string[] }) {
  const world = { coins, owned, sells: true, look: {} as Record<string, unknown> };
  const rpc = answers(page);
  const appearance = () => ({
    head: "gold_cap", outfit: "trail_jacket", pack: "daypack", base: "masculine", skin: "sand", hair: "short", hairColour: "umber", eyes: "brown", facialHair: "none", detail: "none",
    updatedAt: Date.now() - DAY, backdrop: "sunward", styles: {}, title: null, frame: null, headAt: null, outfitAt: null, packAt: null, ...world.look,
  });
  const inventory = () => ["gold_cap", "trail_jacket", "daypack", ...world.owned].map((itemId) => ({ itemId, source: "shop", acquiredAt: Date.now() - DAY }));
  const save = (look: object) => {
    Object.assign(world.look, look);
    return { status: "ok", appearance: appearance() };
  };
  await rpc("economy_state", () => ({ version: "test", serverNow: Date.now(), wallet: { balance: world.coins }, appearance: appearance(), catalog: CATALOG, inventory: inventory() }));
  await rpc("wardrobe_view", () => ({
    status: "ok", version: "test", serverNow: Date.now(), xp: 18_360, level: 19, items: [], inventory: [], appearance: appearance(),
    days: { loopkeeper: 0, pathfinder: 0, wayfarer: 0 }, today: { day: 0, places: 0, effortM: 0, loop: false, paths: [], adventures: [] },
    honors: ["backdrop:beacon"], pin: null, receipts: [], history: [], unlocks: [], crest: null, unknownLoops: false,
  }));
  await rpc("pet_view", () => ({
    status: "ok", version: "test", serverNow: Date.now(), xp: 18_360, level: 19, equipped: "unicorn", revision: 1, receipts: [],
    pets: [{ id: "unicorn", revision: 1, name: "Unicorn", art: "unicorn", unlockLevel: 5, owned: true, gift: false, givenName: "Comet", growth: null }], trip: null,
  }));
  await rpc("appearance_save", (body) => save(body?.p_appearance as object));
  await rpc("equip_appearance", (body) => save({ head: body?.p_head, outfit: body?.p_outfit, pack: body?.p_pack }));
  await rpc("purchase_item", (body) => {
    if (!world.sells) return "nothing";
    const bought = CATALOG.find(({ id }) => id === body?.p_item)!;
    world.coins -= bought.price!;
    world.owned.push(bought.id);
    return { status: "ok", itemId: bought.id, price: bought.price, balance: world.coins, replayed: false };
  });
  return world;
}

const now = Date.now();
const row = (rank: number, name: string, points: number) => ({ rank, name, look: { head: "gold_cap", outfit: "trail_jacket", pack: "daypack" }, points, mine: name === "Trailkeeper", profile: false });
const LEAGUE = {
  status: "ok", round: 3, rounds: 8, endsAt: now + 6 * DAY, serverNow: now, phase: "active", tier: 2,
  rows: [row(1, "Maja", 62), row(2, "Trailkeeper", 58), row(3, "Luka", 54)].map((peer) => ({ ...peer, toTier: 2, emblem: null })),
};
/** Three players on every board, and one league. */
async function frontier(page: Page) {
  const world = { league: LEAGUE as object };
  const rpc = answers(page);
  const competition = { id: "round-3", round: 3, rounds: 8, seasonId: 1, season: "Dawnwatch", seasonKind: "official", seasonNumber: 1, status: "active", startsAt: now - 8 * DAY, endsAt: now + 6 * DAY, releaseAt: null };
  await rpc("scoreboard_settings", () => ({ status: "ok", agreement: "scoreboard-disclosure-v1", agreed: true, local: true, national: true, revision: 1, country: "SI", municipality: "070", municipalityLabel: "Maribor", homes: {}, supported: ["SI"] }));
  await rpc("scoreboard_view", (body) => ({
    status: "ok", serverNow: now, competition, phase: "active", provisional: false, suppressed: false, total: 4, next: null,
    scope: body?.p_scope === "SI" ? { country: "SI", code: null, label: "Slovenia", local: false } : { country: "SI", code: "070", label: "Maribor", local: true },
    podium: [row(1, "Maja", 84), row(2, "Luka", 71), row(3, "Tine", 66)], rows: [],
    own: { name: "Trailkeeper", look: null, points: 62, qualified: true, neededCells: 0, published: true, rank: 4, place: null, private: false, gap: 5 },
  }));
  await rpc("league_view", (body) => (body?.p_guild ? { status: "no_guild" } : world.league));
  await rpc("frontier_season_places", () => ({ status: "ok", season: null, rounds: 8, current: 3, places: [] }));
  await rpc("frontier_season_intro", () => ({ status: "none" }));
  return world;
}

test("AUDIO-01: no place plays music from the start of an adventure until its finish", async ({ page }) => {
  const ear = await start(page, { gps: "stream" });
  await register(page);
  await musicIs(ear, "map-snes");
  await startAdventure(page);
  await musicIs(ear);
  const quiet = async () => {
    for (const name of ["Activity", "Frontier", "Guild", "Profile", "Map"]) {
      await tab(page, name);
      await page.waitForTimeout(1_600);
      expect(await ear.music(), name).toEqual([]);
    }
  };
  const songs = ["map-snes", "camp-hush", "frontier-upright", "guild-hometown", "tent-friends"].map(ear.times);
  await quiet();
  await home(page).getByRole("button", { name: "Pause", exact: true }).click();
  await quiet();
  await home(page).getByRole("button", { name: /^(Continue|Resume)/ }).first().click();
  await expect(home(page).getByLabel("Recording with good GPS", { exact: true })).toBeVisible();
  await page.waitForTimeout(1_500);
  expect(["map-snes", "camp-hush", "frontier-upright", "guild-hometown", "tent-friends"].map(ear.times), "nothing began in between").toEqual(songs);
  await finishFromMap(page);
  await musicIs(ear, "amb-campfire", "camp-hush");
  // The test's GPS answers while the start still sounds, so "GPS found you" gives way to it.
  expect(ear.sounds().filter((id) => id !== "road-steps")).toEqual(["start", "pause", "resume", "finish"]);
  await page.getByTestId("adventure-result").getByRole("button", { name: "Done", exact: true }).click();
  await musicIs(ear, "map-snes");
});

test("AUDIO-03: each account keeps its own switches on this phone", async ({ page }) => {
  const ear = await start(page);
  const first = await register(page);
  await musicIs(ear, "map-snes");
  const settings = async () => {
    await tab(page, "Profile");
    await visible(page, "profile-screen").getByRole("button", { name: "Settings", exact: true }).click();
  };
  await settings();
  await expect(visible(page, "settings-sound")).toContainText("On");
  await visible(page, "settings-sound").click();
  await musicIs(ear, "tent-friends");
  await visible(page, "pref-music").click();
  await musicIs(ear);
  await expect(visible(page, "pref-sounds")).toHaveAttribute("aria-checked", "true");

  // The app restarts.
  const before = ear.log.length;
  await page.goto("/");
  await tab(page, "Profile");
  await visible(page, "profile-screen").getByRole("button", { name: "Customize avatar" }).click();
  await expect.poll(() => ear.log.slice(before).map(({ id }) => id)).toEqual(["tent-opens"]);
  await page.waitForTimeout(1_600);
  expect(await ear.music()).toEqual([]);
  await page.goto("/profile/settings");
  await expect(visible(page, "settings-sound")).toContainText("Sounds only");

  await page.goto("/");
  await signOutFromProfile(page);
  // Signed out, the phone's last choice counts; the next account starts with both.
  await expect(page.getByRole("button", { name: /^(Create account|Sign in)$/ }).last()).toBeVisible();
  await page.waitForTimeout(1_600);
  expect(await ear.music()).toEqual([]);
  expect(first.email).toBeTruthy();
  const second = await register(page);
  expect(second.email).not.toBe(first.email);
  await musicIs(ear, "map-snes");
  await settings();
  await expect(visible(page, "settings-sound")).toContainText("On");
});

test("AUDIO-07: a collected goal sounds once, when the server's answer arrives", async ({ page }) => {
  const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const ear = await start(page);
  const { email } = await register(page);
  const user = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((entry) => entry.email === email)!.id;
  const finishedAt = Date.now() - 60_000;
  expect((await admin.rpc("finalize_expedition", {
    p_user: user, p_id: randomUUID(), p_content_hash: "a".repeat(64), p_mode: "walk", p_rules_version: "h3-walk-segments-v1", p_started_at: finishedAt - 3_000_000, p_finished_at: finishedAt,
    p_distance_m: 3200, p_accepted_samples: 300, p_rejected_samples: {}, p_cells: gridDisk(latLngToCell(12 + Math.random(), -31 - Math.random(), 11), 3).slice(0, 21),
  })).error).toBeNull();
  await page.goto("/");
  await expect(home(page).getByTestId("map-goals")).toHaveAccessibleName(/ready to collect$/, { timeout: 30_000 });
  await home(page).getByTestId("map-goals").click();
  // The server pays, and its answer is lost on the way.
  let lost = 0;
  await page.route("**/rest/v1/rpc/goal_claim", async (route) => {
    if (lost++) return route.fallback();
    await route.fetch();
    await route.abort("internetdisconnected");
  });
  const rewards = () => ear.sounds().filter((id) => ["goal-stamped", "coins-collected", "level-up"].includes(id));
  const goals = page.getByTestId("goals-screen");
  await goals.getByTestId("collect-daily_distance").click();
  await expect.poll(() => ear.sounds().at(-1)).toBe("not-now");
  expect(rewards()).toEqual([]);
  await goals.getByTestId("goal-daily_distance").getByRole("button", { name: /^(Collect|Try again|Retry)/ }).first().click();
  await expect(page.getByTestId("collected-screen")).toBeVisible();
  await expect.poll(rewards).toEqual(["goal-stamped", "coins-collected"]);
  await page.reload();
  await page.waitForTimeout(1_500);
  await page.goto("/");
  await home(page).getByTestId("map-goals").click();
  await expect(goals.getByTestId("goal-daily_distance")).toContainText("Collected");
  await goals.getByTestId("goal-daily_distance").click();
  await page.waitForTimeout(1_500);
  expect(rewards()).toEqual(["goal-stamped", "coins-collected"]);
});

test("AUDIO-10: the stall, from its shutter to a sale that fails", async ({ page }) => {
  const ear = await start(page);
  const world = await wardrobe(page, { coins: 215, owned: [] });
  await register(page);
  await tab(page, "Profile");
  const from = ear.sounds().length;
  const shop = { ...ear, sounds: () => ear.sounds().slice(from) };
  await visible(page, "profile-screen").getByTestId("open-shop").click();
  const heard = ["shutter-up", "voice-trader-soft"];
  const next = async (press: string, ...ids: string[]) => {
    await visible(page, press).click();
    await soundsAre(page, shop, ...(heard.push(...ids), heard));
  };
  await soundsAre(page, shop, ...heard);
  await next("shop-goggle_cap", "try-on");
  await next("shop-star_beanie", "try-on");
  await next("buy-item", "buy", "voice-trader-soft");
  await next("save-item", "wear-it");
  world.sells = false;
  await next("shop-straw_hat", "try-on");
  await next("buy-item", "not-now");
  await musicIs(ear, "shop-welcome");
});

test("AUDIO-14: without files and without an audio system everything still works, silently", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const ear = await start(page, { gps: "stream", broken: true });
  await wardrobe(page, { coins: 215, owned: [] });
  await register(page);
  await startAdventure(page);
  await finishFromMap(page);
  await expect(page.getByTestId("adventure-result").getByRole("heading", { name: "Adventure complete" })).toBeVisible();
  await page.getByTestId("adventure-result").getByRole("button", { name: "Done", exact: true }).click();
  await tab(page, "Profile");
  await visible(page, "profile-screen").getByTestId("open-shop").click();
  await visible(page, "shop-star_beanie").click();
  await visible(page, "buy-item").click();
  await expect(visible(page, "trying-note")).toHaveText("Bought. Not worn yet.", { timeout: 3_000 });
  expect(ear.log).toEqual([]);
  expect(errors).toEqual([]);
  await expect(page.getByRole("alert").filter({ visible: true })).toHaveCount(0);
});

test("AUDIO-17: the giant wakes up first, then the music comes in", async ({ page }) => {
  const ear = await start(page);
  await frontier(page);
  await register(page);
  await musicIs(ear, "map-snes");
  await tab(page, "Frontier");
  await expect.poll(() => ear.times("giant-wakes")).toBe(1);
  expect(ear.times("frontier-upright")).toBe(0);
  await expect.poll(() => ear.times("frontier-upright"), { timeout: 10_000 }).toBe(1);
  const woke = ear.log.find(({ id }) => id === "giant-wakes")!.at;
  const sang = ear.log.find(({ id }) => id === "frontier-upright")!.at;
  expect(sang - woke).toBeGreaterThanOrEqual(manifest.find(({ file }) => file === "giant-wakes.mp3")!.seconds * 1000 - 100);
  await page.waitForTimeout(1_000);
  const early = await ear.level("frontier-upright");
  expect(early).toBeGreaterThan(0.05);
  expect(early).toBeLessThan(0.7);
  await page.waitForTimeout(3_500);
  expect(await ear.level("frontier-upright")).toBe(1);

  await tab(page, "Profile");
  await visible(page, "profile-screen").getByTestId("open-shop").click();
  await musicIs(ear, "shop-welcome");
  await tab(page, "Frontier");
  await musicIs(ear, "frontier-upright");
  await page.waitForTimeout(1_500);
  expect(ear.times("giant-wakes")).toBe(1);
});

/** Night and morning as they are now, in hundredths. */
const road = async (ear: Ear) => [await ear.level("road-night"), await ear.level("road-morning")].map((level) => Math.round(level * 100));

test("AUDIO-19: with Reduce Motion there are no footsteps and no stone", async ({ page }) => {
  const ear = await start(page, { reduceMotion: true });
  const world = await frontier(page);
  await registerOnly(page);
  await expect.poll(() => road(ear), { timeout: 8_000 }).toEqual([85, 5]);
  await skipUsername(page);
  await expect.poll(() => road(ear)).toEqual([60, 25]);
  await skipSpecialization(page);
  await expect.poll(() => road(ear)).toEqual([32, 55]);
  await page.getByRole("button", { name: "Not now", exact: true }).click();
  await expect.poll(() => road(ear)).toEqual([12, 85]);
  await skipArea(page);
  await expect.poll(() => road(ear)).toEqual([0, 100]);
  await enterWorld(page);
  await tab(page, "Frontier");
  await visible(page, "frontier-overview").getByRole("tab", { name: "League", exact: true }).click();
  await expect(visible(page, "league-own")).toBeVisible();
  expect(ear.sounds()).toEqual([]);
  world.league = { ...LEAGUE, round: 4, tier: 3, endsAt: now + 20 * DAY };
  await visible(page, "frontier-overview").getByRole("tab", { name: "League", exact: true }).click();
  await expect(visible(page, "league-ranks")).toContainText("Gold league");
  await expect.poll(ear.sounds).toEqual(["league-up"]);
  await visible(page, "frontier-overview").getByRole("tab", { name: "League", exact: true }).click();
  await page.waitForTimeout(3_000);
  expect(ear.sounds()).toEqual(["league-up"]);
});

test("AUDIO-18: moving up breaks the shell once, with the music after it", async ({ page }) => {
  const ear = await start(page);
  const world = await frontier(page);
  await register(page);
  await tab(page, "Frontier");
  const league = visible(page, "frontier-overview").getByRole("tab", { name: "League", exact: true });
  await league.click();
  await expect(visible(page, "league-own")).toBeVisible();
  await expect.poll(() => ear.times("frontier-upright"), { timeout: 12_000 }).toBeGreaterThan(0);
  const before = ear.sounds().length;
  world.league = { ...LEAGUE, status: "released", settledTier: 3, place: 1, points: 62, endsAt: now - DAY };
  await league.click();
  await expect(visible(page, "league-promoted")).toBeVisible();
  await expect.poll(() => ear.sounds().slice(before)).toEqual(["giant-breaks"]);
  await expect.poll(ear.music).toEqual([]);
  await expect(visible(page, "league-released")).toContainText("Promoted to Gold", { timeout: 15_000 });
  await musicIs(ear, "frontier-upright");
  await league.click();
  await page.waitForTimeout(2_000);
  expect(ear.sounds().slice(before)).toEqual(["giant-breaks"]);
});

test("AUDIO-20: onboarding goes from night to morning, and the Map's music carries on", async ({ page }) => {
  const ear = await start(page);
  await registerOnly(page);
  const steps = async (walked: number, night: number, morning: number) => {
    await expect.poll(() => ear.times("road-steps")).toBe(walked);
    await expect.poll(() => road(ear), { timeout: 8_000 }).toEqual([night, morning]);
    // The next walk starts when this one has arrived, as a player would.
    await page.waitForTimeout(1_200);
  };
  // Until the first stop there was only the night.
  expect(ear.log.map(({ id }) => id).filter((id) => id !== "road-steps").slice(0, 1)).toEqual(["road-night"]);
  await steps(1, 85, 5);
  expect(await ear.music()).toEqual(["road-morning", "road-night"]);
  await skipUsername(page);
  await steps(2, 60, 25);
  await skipSpecialization(page);
  await steps(3, 32, 55);
  await page.getByRole("button", { name: "Not now", exact: true }).click();
  await steps(4, 12, 85);
  expect(ear.times("map-snes")).toBe(0);
  await skipArea(page);
  await steps(5, 0, 100);
  await musicIs(ear, "map-snes", "road-morning");
  await enterWorld(page);
  await expect(page.getByRole("tab", { name: "Map", exact: true })).toBeVisible();
  await musicIs(ear, "map-snes");
  await page.waitForTimeout(2_000);
  expect(ear.times("map-snes"), "the track carries on").toBe(1);
  expect(ear.sounds()).toEqual(Array(5).fill("road-steps"));
});

test("AUDIO-21: in the tent every new choice has its sound", async ({ page }) => {
  const ear = await start(page);
  await wardrobe(page, { coins: 0, owned: ["straw_hat", "rain_slicker"] });
  await register(page);
  await tab(page, "Profile");
  const from = ear.sounds().length;
  const tent = { ...ear, sounds: () => ear.sounds().slice(from) };
  const heard = ["tent-opens"];
  await visible(page, "profile-screen").getByRole("button", { name: "Customize avatar" }).click();
  await soundsAre(page, tent, ...heard);
  const customize = visible(page, "customize-screen");
  const choose = async (press: string, id: string | null) => {
    await customize.getByTestId(press).first().click();
    if (id) heard.push(id);
    else await page.waitForTimeout(400);
    await soundsAre(page, tent, ...heard);
  };
  const to = (name: RegExp | string) => customize.getByRole("tab", { name }).click();
  await to(/^Equipment/);
  await choose("slot-straw_hat", "wear-hat");
  await choose("slot-straw_hat", null);
  await to(/^Outfit/);
  await choose("slot-rain_slicker", "wear-outfit");
  await to(/^Appearance/);
  await to("Body");
  await choose("base-feminine", "new-body");
  await to("Hair");
  await choose("hair-bob", "new-hair");
  await customize.locator('[data-testid^="haircolour-"]:not([aria-selected="true"])').last().click();
  heard.push("new-color");
  await soundsAre(page, tent, ...heard);
  await to("Backdrops");
  await choose("backdrop-beacon", "new-backdrop");
  await to(/^Equipment/);
  await to(/^Pet/);
  await choose("pet-none", null);
  await choose("pet-unicorn", "pet-joins");
  await customize.getByRole("button", { name: "Save appearance" }).click();
  heard.push("wear-it");
  await soundsAre(page, tent, ...heard);
});
