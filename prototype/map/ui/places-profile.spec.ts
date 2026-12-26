// The Profile tab as the player's camp (design/places/profile): its rules and every frame at 390 × 844. The account is
// real; its progress lies in the phone's own database, and what it owns, wears and earned is answered by the test, so each
// state is exact. The server's own rules for the shelf and the name are in acceptance (progression, pets).
// PLACES_SHOTS=<folder> also saves one screenshot per frame:
//   SUPABASE_WORKDIR=<isolated supabase copy> PLACES_SHOTS=/tmp/profile npx playwright test ui/places-profile.spec.ts
import { createClient } from "@supabase/supabase-js";
import { test, expect, type Page } from "@playwright/test";
import type { Achievement, CatalogItem, Records } from "../src/economy/types";
import type { PetEntry, PetRenameResult, TripState } from "../src/pets/types";
import { LEVEL_ITEMS, levelXp } from "../src/progression/rules";
import type { Grant, ProgressionView } from "../src/progression/types";
import type { Profile } from "../src/social/types";
import { register } from "./accountFixture";
import { startAdventure } from "./adventure";
import { emulateSafeArea } from "./device";
import { stubGps } from "./gps";
import { day, record, type Phone } from "./phoneRecords";
import { bridgeWalkDatabase } from "./sqliteBridge";

const out = process.env.PLACES_SHOTS;
// PLACES_SIZE=375x667 checks another phone.
const [width, height] = (process.env.PLACES_SIZE ?? "390x844").split("x").map(Number);
test.use({ viewport: { width, height }, deviceScaleFactor: 2, timezoneId: "Europe/Ljubljana", locale: "en-GB" });

const DAY = 86_400_000;
const SHELF = ["loopkeeper:1", "wayfarer:1", "pathfinder:1", "trial:triple_compass"];
const EARNED = [...SHELF, "league:2:3", "league:1:2", "achievement:level_10", "achievement:level_5", "achievement:ten_km", "achievement:first_loop", "achievement:first_ride", "achievement:first_run",
  "achievement:regular", "achievement:first_steps"];
const wearing = {
  head: "gold_cap", outfit: "trail_jacket", pack: "daypack", base: "masculine", skin: "sand", hair: "short", hairColour: "umber", eyes: "brown",
  facialHair: "none", detail: "none", updatedAt: Date.now() - DAY, backdrop: "sunward", styles: {}, title: null, frame: null, headAt: null, outfitAt: null, packAt: null,
} as unknown as ProgressionView["appearance"];

const item = (id: string, slot: CatalogItem["slot"], name: string, source: CatalogItem["source"], sortOrder: number, more: Partial<CatalogItem> = {}): CatalogItem =>
  ({ id, slot, name, description: "Made for long days on the trail.", price: null, source, unlockHint: null, sortOrder, ...more });
const CATALOG = [
  item("gold_cap", "head", "Gold cap", "starter", 1), item("trail_jacket", "outfit", "Trail jacket", "starter", 2), item("daypack", "pack", "Daypack", "starter", 3),
  item("ranger_coat", "outfit", "Ranger coat", "achievement", 4, { unlockHint: "Reach level 10" }),
  item("ranger_hat", "head", "Ranger hat", "achievement", 5, { unlockHint: "Discover 1,000 places" }),
  item("bedroll", "pack", "Bedroll", "achievement", 6, { unlockHint: "Cover 100 km" }),
  item("straw_hat", "head", "Straw hat", "shop", 7, { price: 60 }),
];
const LEVEL_GEAR = LEVEL_ITEMS.filter(({ id }) => id !== "ranger_coat").map(({ id, name, slot, level }, i) =>
  item(id, slot.toLowerCase() as CatalogItem["slot"], name, "level", 20 + i, { unlockHint: `Reach level ${level}` }));
const PATH_GEAR = [
  item("meridian_mantle", "outfit", "Meridian mantle", "mastery", 40), item("northlight_pack", "pack", "Northlight pack", "mastery", 41),
  item("windrunner_hood", "head", "Windrunner hood", "mastery", 42),
];

const achievement = (id: string, title: string, metric: string, target: number, progress: number, coins: number, icon: string, unlockItem: string | null = null): Achievement =>
  ({ id, title, description: `${title}.`, metric, target, progress, coins, icon, unlockItem, unlockedAt: progress >= target ? Date.now() - 9 * DAY : null });
const achievements = (had: { adventures: number; metres: number; runs: number; rides: number; places: number; level: number; loops: number }) => [
  achievement("first_steps", "First steps", "adventures", 1, had.adventures, 10, "boot"), achievement("regular", "Regular", "adventures", 10, had.adventures, 30, "calendar"),
  achievement("veteran", "Veteran", "adventures", 50, had.adventures, 100, "calendar"), achievement("trailblazer", "Trailblazer", "places", 1000, had.places, 40, "compass", "ranger_hat"),
  achievement("cartographer", "Cartographer", "places", 5000, had.places, 100, "compass"), achievement("level_5", "Level 5", "level", 5, had.level, 15, "xp"),
  achievement("level_10", "Level 10", "level", 10, had.level, 50, "xp", "ranger_coat"), achievement("first_loop", "First loop", "captures", 1, had.loops, 20, "loop"),
  achievement("ten_km", "Ten kilometres", "distance_m", 10_000, had.metres, 15, "boot"), achievement("hundred_km", "Hundred kilometres", "distance_m", 100_000, had.metres, 80, "boot", "bedroll"),
  achievement("first_run", "First run", "adventures_run", 1, had.runs, 10, "boot"), achievement("first_ride", "First ride", "adventures_cycle", 1, had.rides, 10, "boot"),
];
const RECORDS: Records = {
  adventures: 48, distanceM: 84_600, discoveredCells: 58, territoryCells: 15, longestM: 7200,
  byMode: { walk: { adventures: 42, distanceM: 42_200 }, run: { adventures: 5, distanceM: 30_400 }, cycle: { adventures: 1, distanceM: 12_000 } },
};
const NONE: Records = {
  adventures: 0, distanceM: 0, discoveredCells: 0, territoryCells: 0, longestM: 0,
  byMode: { walk: { adventures: 0, distanceM: 0 }, run: { adventures: 0, distanceM: 0 }, cycle: { adventures: 0, distanceM: 0 } },
};
const grant = (seq: number, ref: string): Grant => ({ seq, key: `item:${ref}`, kind: "item", ref, coins: 0, origin: "history", grantedAt: Date.now() - 9 * DAY });

type World = {
  offline: boolean;
  /** Saving fails while everything else answers. */
  saves: boolean;
  xp: number;
  coins: number;
  owned: string[];
  progression: Partial<ProgressionView>;
  shelf: (string | null)[] | undefined;
  /** What may stand on the shelf, or undefined for a server that has no choice yet. */
  shelfEarned: string[] | undefined;
  pet: { owned: boolean; equipped: boolean; name: string | null | undefined; away: TripState["away"]; seenReachM?: number ; gift?: boolean };
  petReceipts: Grant[];
  rename: PetRenameResult;
  records: Records;
  achievements: Achievement[];
  guild: { name: string; emblem: string } | null;
  tier: number | null;
  profile: Profile;
  calls: { name: string; body: Record<string, unknown> | null }[];
};
const levelFor = (xp: number) => { let level = 1; while (levelXp(level + 1) <= xp) level += 1; return level; };

async function start(page: Page, options: { gps?: "forbid" | "stream"; largeText?: boolean; reduceMotion?: boolean; newcomer?: boolean } = {}) {
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  if (options.reduceMotion) await page.emulateMedia({ reducedMotion: "reduce" });
  if (options.largeText) await page.addInitScript(() => { (globalThis as Record<string, unknown>).__waybornTestLargeText = true; });
  await stubGps(page, options.gps ?? "forbid");
  const sqlite = await bridgeWalkDatabase(page);
  const world: World = {
    offline: false, saves: true, xp: 18_360, coins: 410, owned: ["field_satchel", "ranger_coat", "ridgeline_hat"], progression: {}, shelf: SHELF, shelfEarned: EARNED,
    pet: { owned: true, equipped: true, name: "Comet", away: null }, petReceipts: [], rename: { status: "ok", name: "Comet" }, records: RECORDS,
    achievements: achievements({ adventures: 48, metres: 84_600, runs: 5, rides: 1, places: 640, level: 19, loops: 4 }),
    guild: { name: "Heron", emblem: "heron" }, tier: 2, profile: { status: "not_found" }, calls: [],
  };
  const rpc = (name: string, answer: (body: Record<string, unknown> | null) => unknown) =>
    page.route(`**/rest/v1/rpc/${name}`, async (route) => {
      if (world.offline) return route.abort("internetdisconnected");
      const body = route.request().postDataJSON() as Record<string, unknown> | null;
      world.calls.push({ name, body });
      const json = answer(body);
      return json === null ? route.abort("internetdisconnected") : route.fulfill({ json: json as object });
    });
  const inventory = (ids: string[]) => ids.map((itemId) => ({ itemId, source: "level", acquiredAt: Date.now() - DAY }));
  const appearance = () => ({ ...wearing, ...world.progression.appearance });
  const earned = () => world.owned.filter((id) => id !== "ranger_coat");
  await rpc("economy_state", () => ({
    version: "test", serverNow: Date.now(), wallet: { balance: world.coins }, appearance: appearance(), catalog: CATALOG,
    inventory: inventory(["gold_cap", "trail_jacket", "daypack", ...world.owned.filter((id) => id === "ranger_coat")]),
  }));
  await rpc("pieces_view", () => ({
    status: "ok", version: "test", serverNow: Date.now(), xp: world.xp, level: levelFor(world.xp), items: [...LEVEL_GEAR, ...PATH_GEAR], inventory: inventory(earned()),
    days: { loopkeeper: 19, pathfinder: 12, wayfarer: 7 }, today: { day: 0, places: 0, effortM: 0, loop: false, paths: [], adventures: [] },
    honors: ["backdrop:beacon", ...SHELF], shelf: world.shelf?.filter((key) => key && !/^(league|achievement|patch):/.test(key)) as string[] | undefined,
    ...(world.shelfEarned ? { shelfSpots: world.shelf, shelfEarned: world.shelfEarned } : {}), pin: null, receipts: [], history: [], unlocks: LEVEL_ITEMS.filter(({ id }) => world.owned.includes(id)).map(({ id }, i) => grant(i + 1, id)),
    crest: null, unknownLoops: false, ...world.progression, appearance: appearance(),
  }));
  await rpc("pet_view", () => ({
    status: "ok", version: "test", serverNow: Date.now(), xp: world.xp, level: levelFor(world.xp), equipped: world.pet.equipped ? "unicorn" : null, revision: 1, receipts: world.petReceipts,
    pets: [{ id: "unicorn", revision: 1, name: "Unicorn", art: "unicorn", unlockLevel: 5, owned: world.pet.owned, gift: world.pet.gift, givenName: world.pet.name,
      growth: world.pet.owned ? { metres: 156_000, reachM: 23, fromMetres: 134_000, nextMetres: 169_500, maxReachM: 30, seenReachM: world.pet.seenReachM ?? 23 } : null } satisfies PetEntry],
    trip: { rules: "test", lastsMs: 1_800_000, reachM: 23, maxAccuracyM: 35, maxAgeMs: 10_000, limit: 3, left: 2, resetsAt: Date.now() + DAY, away: world.pet.away, back: null } satisfies TripState,
  }));
  await rpc("reward_ack", (body) => {
    world.progression.receipts = world.petReceipts = [];
    return { status: "ok", through: body?.p_through };
  });
  await rpc("pet_growth_seen", () => {
    world.pet.seenReachM = 23;
    return { status: "ok" };
  });
  await rpc("pet_rename", (body) => {
    if (world.rename.status === "ok") world.pet.name = world.rename.name = String(body?.p_name);
    return world.saves ? world.rename : null;
  });
  await rpc("appearance_save", (body) => {
    if (!world.saves) return null;
    world.progression.appearance = { ...appearance(), ...(body?.p_appearance as object) };
    return { status: "ok", appearance: appearance() };
  });
  await rpc("shelf_set", (body) => {
    if (!world.saves) return null;
    world.shelf = body?.p_spots as (string | null)[];
    return { status: "ok", spots: world.shelf };
  });
  await rpc("records", () => world.records);
  await rpc("achievements_view", () => ({ version: "test", newlyUnlocked: [], achievements: world.achievements }));
  await rpc("guild_state", () => ({
    guild: world.guild && { id: "00000000-0000-4000-8000-000000000001", description: "", policy: "open", members: 4, areaM2: 0, mix: { walker: 4, runner: 0, cyclist: 0 }, leader: null, ...world.guild },
    role: world.guild ? "member" : null, specialization: "walker", requests: 0, waitMs: 0, pending: [], invites: [],
  }));
  await rpc("league_view", () => (world.tier
    ? { status: "ok", round: 1, rounds: 4, endsAt: Date.now() + 3 * DAY, serverNow: Date.now(), phase: "active", tier: world.tier, rows: [] } : { status: "unseated", round: 1, rounds: 4, endsAt: 0, serverNow: Date.now(), phase: "active", tier: 1 }));
  await rpc("player_profile", () => world.profile);
  await rpc("profile_league", () => ({ status: "hidden" }));
  await page.route("**/rest/v1/profiles?select=display_name*", (route) => (world.offline ? route.abort("internetdisconnected") : route.fulfill({ json: [{ display_name: "Trailkeeper" }] })));
  // Someone new hears from the server that there is nothing yet; everyone else keeps what is on the phone.
  if (!options.newcomer) await page.route("**/functions/v1/expeditions/**", (route) => route.abort("internetdisconnected"));
  const { email } = await register(page);
  const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const account = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((user) => user.email === email)!.id;
  return { world, phone: { sqlite, account } satisfies Phone };
}
/** Everything the server confirmed, as the phone keeps it. */
function confirmed({ sqlite, account }: Phone, { adventures, xp, places }: { adventures: number; xp: number; places: number }) {
  for (let n = 1; n <= adventures; n += 1) record({ sqlite, account }, n, { mode: "walk", at: day(adventures - n + 2, 8, 12), minutes: 30, meters: 1762, route: null, state: { xp: 120 } });
  sqlite.prepare("INSERT OR REPLACE INTO sync_progress (account_id, cursor, xp, level, discovered_cells) VALUES (?, ?, ?, ?, ?)").run(account, adventures, xp, levelFor(xp), places);
}
const NOW = { adventures: 48, xp: 18_360, places: 58 };

const visible = (page: Page, id: string) => page.getByTestId(id).filter({ visible: true });
async function shot(page: Page, name: string, wait = 1500) {
  if (!out) return;
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${out}/${name}.png` });
}
async function open(page: Page, path: string, ready: string) {
  await page.goto(path);
  await expect(visible(page, ready).first()).toBeVisible({ timeout: 30_000 });
}

test("Your camp: who you are, your shelf and your unicorn, in the backdrop you wear", async ({ page }) => {
  test.setTimeout(180_000);
  const { world, phone } = await start(page);
  confirmed(phone, NOW);
  await open(page, "/profile", "profile-level");
  const camp = visible(page, "profile-screen");
  await expect(visible(page, "profile-username")).toHaveAccessibleName("Username: Trailkeeper. Change");
  await expect(visible(page, "profile-level")).toHaveText("19");
  await expect(visible(page, "profile-xp")).toHaveText("640 XP to level 20");
  await expect(camp.getByLabel("Adventures: 48")).toBeVisible();
  await expect(visible(page, "profile-guild")).toContainText("Heron");
  await expect(visible(page, "profile-league")).toContainText("Silver");
  await expect(visible(page, "profile-specialization")).toContainText("Walker");
  await expect(visible(page, "camp-pet")).toContainText("Comet");
  await expect(camp.getByLabel("On the shelf: Loopkeeper, Wayfarer, Pathfinder, Triple compass")).toHaveCount(1);
  // The level says it all in words too, and the numbers have their unit.
  await expect(camp.getByRole("button", { name: "Level 19, 640 XP to level 20" })).toBeVisible();
  await expect(camp.getByLabel("Explored: 58 cells")).toBeVisible();
  // The name, the level, the coins and Settings are on one panel at the top (design/places/wardrobe).
  const middle = async (id: string) => visible(page, id).evaluate((node) => { const box = node.getBoundingClientRect(); return box.top + box.height / 2; });
  for (const id of ["profile-username", "profile-level", "coin-balance", "open-settings"]) {
    const y = await middle(id);
    expect(y, id).toBeGreaterThan(54);
    expect(y, id).toBeLessThan(114);
  }
  // Four ways on, two beside each other, and Back returns here.
  const ways = await Promise.all(["open-customize", "open-shop", "open-stats", "open-collection"].map(async (id) => (await visible(page, id).boundingBox())!));
  for (const row of [0, 2]) {
    expect(Math.abs(ways[row].y - ways[row + 1].y)).toBeLessThan(1);
    expect(ways[row + 1].x).toBeGreaterThan(ways[row].x + ways[row].width);
  }
  expect(ways[2].y).toBeGreaterThanOrEqual(ways[0].y + ways[0].height);
  await shot(page, "28");
  await visible(page, "open-shop").click();
  await expect(visible(page, "shop-screen")).toBeVisible();
  await visible(page, "shop-screen").getByRole("button", { name: "Back", exact: true }).click();
  await expect(visible(page, "profile-level")).toBeVisible();

  world.progression.appearance = { ...wearing, backdrop: "beacon", outfit: "meridian_mantle" };
  await open(page, "/profile", "profile-level");
  await shot(page, "04");
  world.progression = {};

  // On a trip its place is empty, and only its own player is told.
  world.pet.away = { id: "trip", pet: "unicorn", sentAt: Date.now() - 12 * 60_000, dueAt: Date.now() + 18 * 60_000 - 5_000, reachM: 23, cells: [] };
  await open(page, "/profile", "profile-level");
  await expect(visible(page, "camp-pet")).toContainText("On a trip");
  await expect(visible(page, "camp-pet")).toContainText("18 min");
  await expect(visible(page, "camp-pet")).not.toContainText("Comet");
  await shot(page, "03");
  await visible(page, "camp-pet").click();
  await expect(visible(page, "pet-state")).toHaveText("On a trip");
  await expect(page.getByRole("button", { name: "Leave at home" })).toBeDisabled();
  await shot(page, "23-trip");
  world.pet.away = null;

  // The league doesn't need a guild, and a guild doesn't need a league.
  world.guild = null;
  await open(page, "/profile", "profile-level");
  await expect(visible(page, "profile-guild")).toContainText("No guild");
  await expect(visible(page, "profile-league")).toContainText("Silver");
  await shot(page, "25");

  record(phone, 60, { mode: "walk", at: day(0, 8, 12), minutes: 24, meters: 900, route: [[0, 0], [30, 0], [60, 10]], state: "waiting" });
  record(phone, 61, { mode: "walk", at: day(0, 9, 30), minutes: 14, meters: 500, route: [[0, 60], [30, 70]], state: "waiting" });
  world.guild = { name: "Heron", emblem: "heron" };
  await open(page, "/profile", "profile-pending");
  await expect(visible(page, "profile-pending")).toContainText("Waiting to sync (2)");
  await expect(visible(page, "profile-pending")).toContainText(/≈ \+\d+ XP/);
  // An estimate never counts toward the level.
  await expect(visible(page, "profile-xp")).toHaveText("640 XP to level 20");
  await shot(page, "05");
});

test("First day, no connection, large text and during an adventure", async ({ browser }) => {
  test.setTimeout(240_000);
  const one = async (options: Parameters<typeof start>[1], run: (page: Page, given: Awaited<ReturnType<typeof start>>) => Promise<void>) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    try { await run(page, await start(page, options)); } finally { await context.close(); }
  };
  await one({ newcomer: true }, async (page, { world }) => {
    Object.assign(world, { xp: 0, coins: 0, owned: [], shelf: [], guild: null, tier: null, records: NONE, progression: { honors: [] } });
    world.pet = { owned: false, equipped: false, name: null, away: null };
    await open(page, "/profile", "profile-level");
    await expect(visible(page, "profile-level")).toHaveText("1");
    await expect(visible(page, "profile-guild")).toContainText("No guild");
    await expect(visible(page, "profile-league")).toHaveCount(0);
    await expect(visible(page, "camp-pet")).toHaveCount(0);
    await shot(page, "02");
  });
  await one({}, async (page) => {
    await open(page, "/profile", "profile-state");
    await expect(visible(page, "camp-pet")).toBeVisible();
    await page.context().setOffline(true);
    await expect(visible(page, "profile-state")).toContainText("Waiting for a connection");
    await expect(page.getByText(/ XP to level /)).toHaveCount(0);
    await shot(page, "06");
  });
  await one({ largeText: true }, async (page, { phone }) => {
    confirmed(phone, NOW);
    await open(page, "/profile", "profile-level");
    await expect(visible(page, "profile-league")).toContainText("League");
    const [customize, shop] = await Promise.all([page.getByRole("button", { name: "Customize avatar" }).boundingBox(), visible(page, "open-shop").boundingBox()]);
    expect(shop!.y).toBeGreaterThanOrEqual(customize!.y + customize!.height);
    await shot(page, "08");
  });
  await one({ gps: "stream" }, async (page, { phone }) => {
    confirmed(phone, NOW);
    await page.goto("/");
    await startAdventure(page);
    await page.getByRole("tab", { name: "Profile", exact: true }).click();
    await expect(visible(page, "profile-level")).toBeVisible();
    await expect(visible(page, "active-adventure-banner")).toBeVisible();
    await shot(page, "07");
  });
});

test("The trail: your level, the road ahead and no invented progress", async ({ page }) => {
  test.setTimeout(180_000);
  const { world, phone } = await start(page);
  confirmed(phone, NOW);
  await open(page, "/profile/level", "level-screen");
  await expect(visible(page, "level-screen")).toContainText("18,360 XP");
  await expect(visible(page, "level-next")).toContainText("Ridgeline jacket");
  await shot(page, "09");
  await visible(page, "open-roadmap").click();
  await expect(visible(page, "roadmap-screen")).toBeVisible();
  await expect(visible(page, "roadmap-screen")).toContainText("Coin rewards");
  await shot(page, "10");
  // A reward on the road opens the piece itself; there is no second page about it.
  await visible(page, "roadmap-screen").getByRole("button", { name: /^Ridgeline hat/ }).click();
  await expect(visible(page, "item-sheet")).toBeVisible();
  await expect(visible(page, "save-item")).toHaveAccessibleName("Wear it now");
  await shot(page, "gear-owned");

  world.xp = 19_020;
  world.owned = [...world.owned, "ridgeline_jacket"];
  await open(page, "/item/ridgeline_jacket", "save-item");
  await shot(page, "11");
  await visible(page, "save-item").click();
  await expect(visible(page, "save-item")).toHaveAccessibleName("You’re wearing it");
  expect(world.calls.findLast(({ name }) => name === "appearance_save")!.body).toMatchObject({ p_appearance: { outfit: "ridgeline_jacket" } });
  await open(page, "/item/surveyor_visor", "item-locked");
  await expect(page.getByRole("button", { name: "Reach level 30" })).toBeDisabled();
  await shot(page, "gear-locked");

  await open(page, "/profile/past-rewards", "past-rewards-screen");
  await shot(page, "past-rewards");
  await page.route("**/rest/v1/rpc/pieces_view", (route) => route.abort("internetdisconnected"));
  await open(page, "/profile/level", "progress-offline");
  await expect(page.getByText("No saved progress")).toBeVisible();
  await expect(page.getByText(/XP to level/)).toHaveCount(0);
  await shot(page, "12");
});

test("The notebook and the cabinet", async ({ page }) => {
  test.setTimeout(120_000);
  const { world } = await start(page);
  await open(page, "/profile/stats", "records");
  await expect(visible(page, "records")).toContainText("84.6 km");
  await expect(visible(page, "record-walk")).toContainText("42");
  await shot(page, "13");
  await page.getByRole("tab", { name: "Achievements", exact: true }).click();
  await expect(visible(page, "achievements")).toContainText("8 of 12 unlocked");
  await expect(visible(page, "achievement-hundred_km")).toContainText("84.6 / 100 km");
  await shot(page, "14");
  world.achievements = achievements({ adventures: 0, metres: 0, runs: 0, rides: 0, places: 0, level: 1, loops: 0 });
  await open(page, "/profile/stats?section=achievements", "achievements");
  await expect(visible(page, "achievements")).toContainText("0 of 12 unlocked");
  await shot(page, "15");
});

test("Inside the tent: a preview changes nothing until it is saved", async ({ page }) => {
  test.setTimeout(180_000);
  const { world } = await start(page);
  await open(page, "/profile/customize", "customize-screen");
  const save = page.getByRole("button", { name: "Save", exact: true });
  await expect(save).toHaveCount(0);
  await page.getByRole("tab", { name: "Shirt", exact: true }).click();
  await page.getByRole("button", { name: /^Ranger coat/ }).filter({ visible: true }).click();
  await expect(save).toBeVisible();
  await expect(visible(page, "shown-name")).toHaveAccessibleName("Ranger coat, Not saved yet");
  await shot(page, "17");
  expect(world.calls.some(({ name }) => name === "appearance_save")).toBe(false);
  // A save nobody answered keeps the preview, and says that the saved look is unchanged.
  world.saves = false;
  await save.click();
  await expect(page.getByText("Appearance not saved")).toBeVisible();
  await expect(page.getByText(/Your saved look hasn’t changed/)).toBeVisible();
  await shot(page, "20");
  world.saves = true;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(visible(page, "stage-chip")).toBeVisible();
  // A piece of a level says how far it is and opens the level's rewards.
  await visible(page, "slot-ridgeline_jacket").click();
  await expect(visible(page, "trying-note")).toContainText("Reach level 20");
  await expect(visible(page, "trying-note")).toContainText("You’re level 19. 640 XP to go.");
  await shot(page, "to-earn-level");
  await page.getByRole("button", { name: "See level rewards" }).click();
  await expect(page).toHaveURL(/\/profile\/level-rewards/);
  await page.goBack();

  await page.getByRole("tab", { name: "Camp", exact: true }).click();
  await visible(page, "backdrop-beacon").click();
  await expect(visible(page, "shown-name")).toHaveAccessibleName(/, Not saved yet$/);
  await shot(page, "18");
  await visible(page, "backdrop-hollow").click();
  await expect(visible(page, "shown-name")).toHaveAccessibleName(/, Trying it on$/);
  await expect(visible(page, "trying-note")).toContainText("19 of 20 days.");
  await expect(save).toHaveCount(0);
  await shot(page, "19");
  await page.getByRole("button", { name: "Take it off" }).click();
  await expect(save).toBeVisible();
  await page.getByRole("tab", { name: "Pet", exact: true }).click();
  await expect(visible(page, "open-pet")).toHaveAccessibleName(/What does Comet do\?/);
  await shot(page, "pet-tiles");
});

test("The cabinet and the shelf", async ({ page }) => {
  test.setTimeout(180_000);
  const { world } = await start(page);
  await open(page, "/profile/collection", "achievements");
  await expect(visible(page, "achievements")).toContainText("8 of 12 unlocked");
  await shot(page, "21");

  world.progression = { days: { loopkeeper: 731, pathfinder: 12, wayfarer: 7 }, honors: ["backdrop:beacon", ...SHELF, "loopkeeper:5", "loopkeeper:200", "loopkeeper:365", "loopkeeper:730"],
    appearance: { ...wearing, title: "loopkeeper:200", frame: "loopkeeper:730" } };
  await open(page, "/profile/collection?section=honors", "honor-shelf");
  await expect(visible(page, "honor-shown-title")).toHaveText("Veteran Loopkeeper");
  await expect(visible(page, "honor-frame")).toContainText("Loopkeeper II");
  await expect(visible(page, "honor-arrange")).toContainText("Your shelf");
  await expect(page.getByText("Crests and emblems")).toHaveCount(0);
  for (const kind of ["title", "frame"]) {
    await open(page, `/profile/honors/${kind}`, "honors-screen");
    await shot(page, `honors-${kind}`);
  }
});

test("Your shelf: a spot, then what goes in it, and nothing changes before it is saved", async ({ page }) => {
  test.setTimeout(180_000);
  const { world } = await start(page);
  await open(page, "/profile", "profile-screen");
  const camp = visible(page, "honor-shelf");
  await expect(camp).toHaveAccessibleName("On the shelf: Loopkeeper, Wayfarer, Pathfinder, Triple compass");
  await camp.click();
  await expect(visible(page, "shelf-screen")).toBeVisible();
  const inSpot = visible(page, "shelf-in-spot");
  const save = visible(page, "shelf-save");
  await expect(inSpot).toHaveText("LoopkeeperEmblem");
  await expect(save).toBeDisabled();
  await expect(page.getByText("Everyone can see your shelf.")).toBeVisible();
  await shot(page, "29");
  // The whole choice and Save fit on the phone of the design.
  const bottom = async (id: string) => visible(page, id).evaluate((node) => node.getBoundingClientRect().bottom);
  if (height >= 844) {
    expect(await bottom("shelf-achievement:first_steps")).toBeLessThan(await visible(page, "shelf-save").evaluate((node) => node.getBoundingClientRect().top));
    expect(await bottom("shelf-save")).toBeLessThan(height - 80);
  }

  // The crest moves to the second spot, and what stood there takes its place.
  await visible(page, "spot-1").click();
  await visible(page, "shelf-trial:triple_compass").click();
  await expect(visible(page, "spot-3")).toHaveAccessibleName("Spot 4 of 4, Wayfarer, Emblem");
  await visible(page, "spot-3").click();
  await visible(page, "shelf-achievement:first_loop").click();
  await visible(page, "spot-2").click();
  await visible(page, "shelf-league:2:3").click();
  await expect(inSpot).toHaveText("GoldLeague badge, Season 2");
  await expect(visible(page, "shelf-league:2:3")).toHaveAccessibleName("Gold, League badge, Season 2, on your shelf");
  await expect(visible(page, "shelf-wayfarer:1")).toHaveAccessibleName("Wayfarer, Emblem");
  expect(world.calls.some(({ name }) => name === "shelf_set"), "nothing is sent before Save").toBe(false);
  await shot(page, "30");

  // A save that doesn't arrive keeps the choice, and Reset brings the saved shelf back.
  world.saves = false;
  await save.click();
  await expect(page.getByRole("alert").filter({ visible: true })).toHaveText("Couldn’t save your shelf. Try again.");
  await expect(inSpot).toHaveText("GoldLeague badge, Season 2");
  await shot(page, "33");
  world.saves = true;
  await save.click();
  await expect(visible(page, "shelf-saved")).toBeVisible();
  await expect(save).toBeDisabled();
  expect(world.shelf).toEqual(["loopkeeper:1", "trial:triple_compass", "league:2:3", "achievement:first_loop"]);
  await visible(page, "shelf-none").click();
  await expect(inSpot).toHaveText("Empty spotPick something you’ve earned");
  await visible(page, "shelf-reset").click();
  await expect(inSpot).toHaveText("GoldLeague badge, Season 2");

  // The camp and Honors show the same four things.
  await open(page, "/profile", "profile-screen");
  await expect(camp).toHaveAccessibleName("On the shelf: Loopkeeper, Triple compass, Gold League badge, Season 2, First loop");
  await shot(page, "31");
  world.progression = { days: { loopkeeper: 731, pathfinder: 12, wayfarer: 7 }, honors: ["backdrop:beacon", ...SHELF, "loopkeeper:5", "loopkeeper:200", "loopkeeper:365", "loopkeeper:730"],
    appearance: { ...wearing, title: "loopkeeper:200", frame: "loopkeeper:730" } };
  await open(page, "/profile/collection?section=honors", "honor-arrange");
  await shot(page, "34");
  await visible(page, "honor-arrange").click();
  await expect(visible(page, "shelf-screen")).toBeVisible();
  // The page it replaced leads here too.
  await open(page, "/profile/honors/crests", "shelf-screen");
});

test("A shelf that is just started, one with nothing to put on it, and a server without the choice", async ({ page }) => {
  test.setTimeout(180_000);
  const { world } = await start(page);
  Object.assign(world, { shelf: [null, null, null, null], shelfEarned: ["achievement:first_loop", "achievement:first_steps"] });
  await open(page, "/profile/shelf", "shelf-screen");
  await visible(page, "shelf-achievement:first_steps").click();
  await visible(page, "spot-1").click();
  await visible(page, "shelf-achievement:first_loop").click();
  await visible(page, "spot-2").click();
  await expect(visible(page, "shelf-in-spot")).toHaveText("Empty spotPick something you’ve earned");
  await shot(page, "32");

  world.shelfEarned = [];
  await open(page, "/profile/shelf", "shelf-screen");
  await expect(visible(page, "shelf-in-spot")).toHaveText("Empty spotFinish an adventure to earn something for your shelf");
  await expect(page.getByTestId("shelf-save")).toHaveCount(0);
  await shot(page, "shelf-nothing");

  Object.assign(world, { shelf: SHELF, shelfEarned: undefined });
  await open(page, "/profile", "profile-screen");
  await expect(visible(page, "honor-shelf")).toHaveAccessibleName("On the shelf: Loopkeeper, Wayfarer, Pathfinder, Triple compass");
  await expect(visible(page, "honor-shelf")).toHaveAttribute("role", "img");
});

test("The meadow: your unicorn has the name you gave it", async ({ page }) => {
  test.setTimeout(180_000);
  const { world } = await start(page);
  await open(page, "/profile/pet", "pet-screen");
  await expect(page.getByRole("heading", { name: "Comet" })).toBeVisible();
  await expect(visible(page, "pet-state")).toHaveText("With you");
  await expect(visible(page, "pet-reach")).toHaveText("Reach 23 m");
  await expect(visible(page, "pet-today")).toContainText("2 of 3");
  await shot(page, "23");
  await visible(page, "pet-name").click();
  const field = visible(page, "pet-name-field");
  await expect(field).toHaveValue("Comet");
  await field.focus();
  await shot(page, "26");
  await visible(page, "pet-name-clear").click();
  await expect(visible(page, "pet-name-save")).toBeDisabled();
  // The field takes 16 characters and no more.
  await field.pressSequentially("Wayborn Support and more");
  await expect(field).toHaveValue("Wayborn Support ");
  world.rename = { status: "not_allowed" };
  await visible(page, "pet-name-save").click();
  await expect(visible(page, "pet-name-note")).toHaveText("That name isn’t allowed.");
  await expect(visible(page, "pet-name-save")).toBeDisabled();
  await shot(page, "27");
  await field.fill("Star!");
  world.rename = { status: "invalid" };
  await visible(page, "pet-name-save").click();
  await expect(visible(page, "pet-name-note")).toHaveText("Use letters, numbers and spaces.");
  // No answer: the name stays in the field and can be sent again.
  await field.fill("Star");
  world.saves = false;
  await visible(page, "pet-name-save").click();
  await expect(visible(page, "pet-name-note")).toContainText("Couldn’t save");
  world.saves = true;
  world.rename = { status: "ok", name: "" };
  await visible(page, "pet-name-save").click();
  await expect(page.getByRole("heading", { name: "Star" })).toBeVisible();
  expect(world.calls.findLast(({ name }) => name === "pet_rename")!.body).toEqual({ p_pet: "unicorn", p_name: "Star" });

  // A server without names: it is called Unicorn, and there is nothing to change.
  world.pet.name = undefined;
  await open(page, "/profile/pet", "pet-screen");
  await expect(page.getByRole("heading", { name: "Unicorn" })).toBeVisible();
  await expect(visible(page, "pet-name")).toHaveCount(0);
  world.pet = { owned: false, equipped: false, name: null, away: null };
  world.xp = 700;
  await open(page, "/profile/pet", "pet-screen");
  await expect(page.getByRole("heading", { name: "Reach level 5" })).toBeVisible();
  // It waits in its meadow as an outline: it can't be named, sent away or brought along.
  await expect(visible(page, "meadow-pet")).toHaveAccessibleName("Unicorn, locked");
  await expect(visible(page, "living-pet")).toHaveCount(0);
  await expect(visible(page, "pet-screen").getByRole("button", { name: "See level rewards" })).toBeVisible();
  await shot(page, "pet-locked");
});

test("Visitors see your progress, shelf and the unicorn's name", async ({ page }) => {
  const { world } = await start(page);
  const visited = {
    status: "ok", name: "Maja", look: { ...wearing, frame: "loopkeeper:730" }, backdrop: "bloom", pet: "unicorn", petName: "Biscuit", shelf: SHELF.slice(0, 1), shelfSpots: [SHELF[0], null, "league:1:4", "achievement:ten_km"], relation: "none", friendshipId: null,
    title: "loopkeeper:200", level: 24, since: 2026, sharedCount: 1,
    cards: [{ id: "p1", author: "Maja", look: wearing, mode: "run", areaM2: null, minutes: 41, distanceM: 6_400, newCells: 9, sharedAt: Date.now(), silhouette: null }],
  };
  world.profile = visited as unknown as Profile;
  await open(page, "/players/Maja", "camp-pet");
  await expect(visible(page, "camp-pet")).toContainText("Biscuit");
  await expect(page.getByLabel("On the shelf: Loopkeeper, Platinum League badge, Season 1, Ten kilometres").filter({ visible: true })).toHaveCount(1);
  await expect(page.getByText(/On a trip/)).toHaveCount(0);
  // The title waits for a new place (Ismar, 23 December 2026).
  await expect(page.getByText("Veteran Loopkeeper")).toHaveCount(0);
  await expect(page.getByLabel("Level: 24")).toBeVisible();
  await expect(visible(page, "friend-card")).toHaveCount(1);
  await shot(page, "visit");
  // Nobody named it, and there is nothing on the shelf: no shelf at all.
  world.profile = { ...visited, look: wearing, title: null, petName: null, shelf: [], shelfSpots: [null, null, null, null], cards: [], sharedCount: 0 } as unknown as Profile;
  await open(page, "/players/Maja", "camp-pet");
  await expect(visible(page, "camp-pet")).toContainText("Unicorn");
  await expect(page.getByLabel(/emblem/).filter({ visible: true })).toHaveCount(0);
  await shot(page, "visit-new");
});

test("The unicorn moves at rest and is the still with Reduce Motion", async ({ page }) => {
  const { phone } = await start(page);
  confirmed(phone, NOW);
  await open(page, "/profile/pet", "living-pet");
  /** Which pose shows, and how high it is. */
  const pose = () => visible(page, "living-pet").evaluate((box) => {
    const at = [...box.children].findIndex((child) => getComputedStyle(child).opacity !== "0");
    return `${at}:${Math.round(box.children[at].getBoundingClientRect().top - box.getBoundingClientRect().top)}`;
  });
  const poses = new Set<string>();
  for (const end = Date.now() + 15_000; Date.now() < end; await page.waitForTimeout(40)) poses.add(await pose());
  expect([...poses].filter((p) => p.endsWith(":0")).length).toBeGreaterThanOrEqual(5);
  expect([...poses].some((p) => !p.endsWith(":0"))).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(300);
  const still = new Set<string>();
  for (let i = 0; i < 40; i++, await page.waitForTimeout(100)) still.add(await pose());
  expect([...still]).toEqual(["0:0"]);
});

test("New rewards open in the colors of the place they belong to", async ({ page }) => {
  test.setTimeout(180_000);
  const { world } = await start(page);
  const fresh = (key: string, kind: Grant["kind"], ref: string, coins = 0, origin = "sync"): Grant => ({ seq: 90 + (world.progression.receipts?.length ?? 0), key, kind, ref, coins, origin, grantedAt: Date.now() });
  const receive = async (name: string, grants: Grant[], text: string) => {
    world.progression.receipts = grants.map((g, i) => ({ ...g, seq: 90 + i }));
    await open(page, "/profile", "receipt-screen");
    await expect(visible(page, "receipt-screen")).toContainText(text);
    await shot(page, name, 2500);
  };
  world.xp = 19_020;
  world.owned = [...world.owned, "ridgeline_jacket"];
  await receive("receipt-level", [fresh("level:20:coins", "coins", "20", 5), fresh("item:ridgeline_jacket", "item", "ridgeline_jacket")], "Ridgeline jacket");
  await page.getByRole("button", { name: "Close" }).click();
  await expect(visible(page, "profile-screen")).toBeVisible();
  // Seen once, it does not come back.
  expect(world.calls.some(({ name }) => name === "reward_ack")).toBe(true);
  await open(page, "/profile", "profile-screen");
  await expect(page.getByTestId("receipt-screen")).toHaveCount(0);
  await receive("receipt-levels", [fresh("level:18:coins", "coins", "18", 5), fresh("level:19:coins", "coins", "19", 5), fresh("level:20:coins", "coins", "20", 5), fresh("item:ridgeline_jacket", "item", "ridgeline_jacket")], "15 Coins added");
  await receive("receipt-past", [fresh("item:field_satchel", "item", "field_satchel", 0, "history"), fresh("item:ridgeline_hat", "item", "ridgeline_hat", 0, "history"), fresh("backdrop:beacon", "backdrop", "beacon", 0, "history"),
    fresh("loopkeeper:1", "emblem", "loopkeeper", 0, "history")], "Added to your collection");
  world.progression.receipts = [];
  world.pet = { owned: true, equipped: false, name: null, away: null };
  world.petReceipts = [fresh("pet:unicorn", "pet", "unicorn")];
  await open(page, "/profile", "receipt-screen");
  await expect(visible(page, "receipt-screen")).toContainText("New pet!");
  await expect(visible(page, "receipt-screen")).toContainText("Level 5 reward");
  await shot(page, "receipt-pet", 2500);
  // PETS-09: given to beta players, whatever their level.
  world.pet.gift = true;
  world.petReceipts = [fresh("pet:unicorn", "pet", "unicorn", 0, "beta")];
  await open(page, "/profile", "receipt-screen");
  await expect(visible(page, "receipt-screen")).toContainText("A gift for beta players");
  await shot(page, "receipt-gift", 2500);
  world.petReceipts = [];
  await open(page, "/profile/pet", "pet-screen");
  await expect(visible(page, "pet-screen")).toContainText("Beta gift");
  await expect(visible(page, "pet-screen")).not.toContainText("Level 5");
  await shot(page, "pet-gift");
  world.pet.gift = false;
  world.pet = { owned: true, equipped: true, name: "Comet", away: null, seenReachM: 22 };
  await open(page, "/profile", "pet-grew");
  await expect(visible(page, "pet-grew-reach")).toHaveText("Reach 23 m");
  await shot(page, "pet-grew", 2500);
});

test("Settings and the plain pages take the camp's colors", async ({ page }) => {
  test.setTimeout(180_000);
  await start(page);
  await open(page, "/profile/settings", "settings-screen");
  await expect(visible(page, "settings-account")).toContainText("Trailkeeper");
  await shot(page, "24");
  for (const [path, ready] of [["account", "account-screen"], ["specialization", "specialization-screen"], ["map-display", "map-display-screen"], ["sharing", "sharing-screen"],
    ["standings", "standings-settings"], ["notifications", "notifications-screen"], ["blocked", "blocked-screen"], ["location", "location-screen"], ["about", "about-screen"]]) {
    await open(page, `/profile/${path}`, ready);
    if (path === "standings") for (const name of ["Show my score in", "On my profile", "Default area"]) await expect(visible(page, ready).getByRole("heading", { name })).toBeVisible();
    await shot(page, `settings-${path}`);
  }
});
