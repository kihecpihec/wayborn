// Clothes, hair, no hat (change 0060), separate pieces and faces (0064): the wardrobe, the stall, the map and the firefly lantern at 390 × 844. The account
// is real; what it owns, wears and earned is answered by the test, so each state is exact. The server's own rules (older
// apps, prices, who gets what) are in acceptance (progression). PLACES_SHOTS=<folder> also saves one screenshot per state:
//   SUPABASE_WORKDIR=<isolated supabase copy> PLACES_SHOTS=/tmp/clothes npx playwright test ui/clothes.spec.ts
import { test, expect, type Page } from "@playwright/test";
import type { Achievement, CatalogItem, GoalsView } from "../src/economy/types";
import type { Grant, ProgressionView } from "../src/progression/types";
import { register } from "./accountFixture";
import { map, startAdventure } from "./adventure";
import { emulateSafeArea } from "./device";
import { stubGps } from "./gps";

const out = process.env.PLACES_SHOTS;
const [width, height] = (process.env.PLACES_SIZE ?? "390x844").split("x").map(Number);
test.use({ viewport: { width, height }, deviceScaleFactor: 2, timezoneId: "Europe/Ljubljana", locale: "en-GB" });
test.setTimeout(180_000);

const DAY = 86_400_000;
const item = (id: string, slot: CatalogItem["slot"], name: string, sortOrder: number, price: number | null = null, source: CatalogItem["source"] = price ? "shop" : "starter", description = ""): CatalogItem =>
  ({ id, slot, name, description, price, source, unlockHint: null, sortOrder });
const OLD = [
  item("gold_cap", "head", "Gold cap", 10), item("straw_hat", "head", "Straw hat", 20, 90), item("star_beanie", "head", "Star beanie", 30, 120), item("goggle_cap", "head", "Goggle cap", 40, 150),
  item("trail_jacket", "outfit", "Trail jacket", 110), item("rain_slicker", "outfit", "Rain slicker", 120, 160), item("star_coat", "outfit", "Star coat", 140, 300),
  item("daypack", "pack", "Daypack", 210), item("map_tube_pack", "pack", "Map tube pack", 220, 260), item("lantern_pack", "pack", "Lantern pack", 230, 480),
];
const NEW = [
  item("none", "head", "No hat", 5), item("headscarf", "head", "Headscarf", 12), item("flower_crown", "head", "Flower crown", 25, 100), item("rain_cloud", "head", "Rain cloud", 45, 450, "shop", "It follows you. It means well."),
  item("ember_crown", "head", "Ember crown", 46, 550, "shop", "Careful, it’s hot!"), item("trail_skirt", "outfit", "Trail blouse", 115), item("breeze_set", "outfit", "Breeze set", 121, 160), item("overalls", "outfit", "Overalls", 122, 180),
  item("climber", "outfit", "Climber", 125, 200), item("meadow_dress", "outfit", "Meadow dress", 132, 240), item("puffer", "outfit", "Puffer jacket", 134, 260), item("duster", "outfit", "Duster coat", 142, 320),
  item("starlight_gown", "outfit", "Starlight gown", 144, 400), item("galaxy_coat", "outfit", "Galaxy coat", 146, 500, "shop", "Those stars are real."),
  item("spark_runner", "outfit", "Spark runner", 151, null, "achievement"), item("wind_cape", "outfit", "Wind cape", 152, null, "achievement", "The wind knows your name."), item("map_poncho", "outfit", "Map poncho", 153, null, "achievement"),
  item("khaki_pants", "pants", "Khaki pants", 160), item("jeans", "pants", "Jeans", 161, 90), item("climbing_pants", "pants", "Climbing pants", 162, null, "set"), item("linen_pants", "pants", "Linen pants", 163, null, "set"),
  item("running_shorts", "pants", "Running shorts", 164, null, "set"), item("swing_skirt", "pants", "Trail skirt", 165),
  item("trail_boots", "shoes", "Trail boots", 180), item("rain_boots", "shoes", "Rain boots", 181, 100), item("sneakers", "shoes", "Sneakers", 182, 80), item("snow_boots", "shoes", "Snow boots", 183, 120),
  item("climbing_shoes", "shoes", "Climbing shoes", 184, null, "set"), item("spark_shoes", "shoes", "Spark shoes", 185, null, "set"),
  item("glider_wings", "pack", "Glider wings", 235, 600, "shop", "Flap twice, friend."), item("firefly_lantern", "pack", "Firefly lantern", 241, null, "achievement"),
];
const grant = (seq: number, ref: string): Grant => ({ seq, key: `item:${ref}`, kind: "item", ref, coins: 0, origin: "sync", grantedAt: Date.now() });
const achievement = (id: string, title: string, metric: string, target: number, progress: number, coins: number, icon: string, unlockItem: string | null = null): Achievement =>
  ({ id, title, description: `${title}.`, metric, target, progress, coins, icon, unlockItem, unlockedAt: progress >= target ? Date.now() - DAY : null });

type World = { coins: number; owned: string[]; look: Record<string, unknown>; receipts: Grant[]; fireflies: number; adventures: number; flag?: string | null; pet?: boolean; calls: { name: string; body: Record<string, unknown> | null }[] };
async function start(page: Page, options: { reduceMotion?: boolean; gps?: "forbid" | "stream" } = {}) {
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  if (options.reduceMotion) await page.emulateMedia({ reducedMotion: "reduce" });
  await stubGps(page, options.gps ?? "forbid");
  const world: World = { coins: 640, owned: ["star_beanie"], look: {}, receipts: [], fireflies: 18, adventures: 32, calls: [] };
  const rpc = (name: string, answer: (body: Record<string, unknown> | null) => unknown) =>
    page.route(`**/rest/v1/rpc/${name}`, async (route) => {
      const body = route.request().postDataJSON() as Record<string, unknown> | null;
      world.calls.push({ name, body });
      await route.fulfill({ json: answer(body) as object });
    });
  const appearance = () => ({
    head: "gold_cap", outfit: "trail_jacket", pack: "daypack", base: "masculine", skin: "sand", hair: "coils", hairColour: "brown", eyes: "umber", facialHair: "none", detail: "none",
    updatedAt: Date.now() - DAY, backdrop: "sunward", styles: {}, title: null, frame: null, headAt: null, outfitAt: null, packAt: null, ...world.look,
  }) as unknown as ProgressionView["appearance"];
  const inventory = (list: CatalogItem[]) => list.filter(({ id, source }) => source === "starter" || world.owned.includes(id)).map(({ id }) => ({ itemId: id, source: "shop", acquiredAt: Date.now() - DAY }));
  await rpc("economy_state", () => ({ version: "test", serverNow: Date.now(), wallet: { balance: world.coins }, appearance: appearance(), catalog: OLD, inventory: inventory(OLD), ...(world.flag === undefined ? {} : { flag: world.flag }) }));
  await rpc("pieces_view", () => ({
    status: "ok", version: "test", serverNow: Date.now(), xp: 18_360, level: 19, items: NEW, inventory: inventory(NEW), appearance: appearance(),
    days: { loopkeeper: 19, pathfinder: 12, wayfarer: 7 }, today: { day: 0, places: 0, effortM: 0, loop: false, paths: [], adventures: [] },
    honors: [], pin: null, receipts: world.receipts, history: [], unlocks: [], crest: null, unknownLoops: false,
  }));
  await rpc("pet_view", () => (world.pet ? {
    status: "ok", version: "test", serverNow: Date.now(), xp: 18_360, level: 19, equipped: "unicorn", revision: 1, receipts: [], trip: null,
    pets: [{ id: "unicorn", revision: 1, name: "Unicorn", art: "unicorn", unlockLevel: 5, owned: true, givenName: "Comet" }],
  } : { status: "inactive" }));
  await rpc("reward_ack", (body) => {
    world.receipts = [];
    return { status: "ok", through: body?.p_through };
  });
  await rpc("appearance_save", (body) => {
    const { drawn: _, ...look } = body?.p_appearance as Record<string, unknown>;
    world.look = { ...world.look, ...look };
    return { status: "ok", appearance: appearance() };
  });
  await rpc("purchase_item", (body) => {
    const bought = [...OLD, ...NEW].find(({ id }) => id === body?.p_item)!;
    world.coins -= bought.price!;
    world.owned.push(bought.id);
    return { status: "ok", itemId: bought.id, price: bought.price, balance: world.coins, replayed: false };
  });
  await rpc("achievements_view", () => ({ version: "test", newlyUnlocked: [], achievements: [
    achievement("veteran", "Veteran", "adventures", 50, world.adventures, 100, "calendar", "wind_cape"), achievement("firefly_keeper", "Firefly keeper", "daily_goals", 30, world.fireflies, 50, "firefly", "firefly_lantern"),
    achievement("cartographer", "Cartographer", "places", 5000, 3120, 100, "compass", "map_poncho"), achievement("regular", "Regular", "adventures", 10, 8, 30, "calendar"),
    achievement("first_loop", "First loop", "captures", 1, 1, 20, "loop", "spark_runner"),
  ] }));
  await register(page);
  return world;
}
const visible = (page: Page, id: string) => page.getByTestId(id).filter({ visible: true });
async function shot(page: Page, name: string, wait = 1200) {
  if (!out) return;
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${out}/${name}.png` });
}
async function open(page: Page, path: string, ready: string) {
  await page.goto(path);
  await expect(visible(page, ready).first()).toBeVisible({ timeout: 30_000 });
}

test("COSMETIC-13: the hat comes off, their own hair is on its tile, and the mirror shows the head bare", async ({ page }) => {
  const world = await start(page);
  await open(page, "/profile/customize", "customize-screen");
  const customize = visible(page, "customize-screen");
  await customize.getByRole("tab", { name: "Equipment" }).click();
  await expect(customize.locator('[data-testid^="slot-"]').first()).toHaveAccessibleName("No hat, Owned");
  await shot(page, "head-hat");
  await customize.getByTestId("slot-none").click();
  await expect(customize.getByTestId("slot-none")).toHaveAccessibleName("No hat, Preview");
  await shot(page, "head-none");
  await customize.getByRole("button", { name: "Save appearance" }).click();
  await expect(customize.getByTestId("slot-none")).toHaveAccessibleName("No hat, Equipped");
  expect(world.calls.findLast(({ name }) => name === "appearance_save")?.body).toMatchObject({ p_appearance: { head: "none", drawn: "pieces" } });

  world.owned.push("straw_hat");
  world.look.head = "straw_hat";
  await open(page, "/profile/customize", "customize-screen");
  await customize.getByRole("tab", { name: "Appearance" }).click();
  await customize.getByRole("tab", { name: "Hair", exact: true }).click();
  // The mirror shows the hair, and the hat stays what they wear.
  await expect(customize.getByTestId("face-in-the-mirror")).toBeAttached();
  const mirror = () => customize.getByTestId("face-in-the-mirror").locator("img").first().getAttribute("src");
  const bare = await mirror();
  await expect(customize.getByTestId("hair-group-textured")).toHaveAttribute("aria-selected", "true");
  await shot(page, "hair");
  await customize.getByTestId("hair-group-protective").click();
  await expect(customize.getByTestId("hair-group-protective")).toHaveAttribute("aria-selected", "true");
  await expect(customize.getByTestId("hair-locs")).toBeInViewport();
  await customize.getByTestId("hair-group-short").click();
  await expect(customize.getByTestId("hair-bob")).toBeInViewport();
  await expect(customize.getByTestId("hair-group-short")).toHaveAttribute("aria-selected", "true");
  await customize.getByTestId("hair-bob").click();
  await shot(page, "hair-short");
  await customize.getByRole("tab", { name: /^Equipment/ }).click();
  await expect(customize.getByTestId("slot-straw_hat")).toHaveAccessibleName("Straw hat, Equipped");
  await customize.getByTestId("slot-gold_cap").click();
  await shot(page, "straw-hat");
  await customize.getByRole("tab", { name: /^Appearance/ }).click();
  await customize.getByRole("tab", { name: "Hair, unsaved change" }).click();
  // Another hat changes nothing in the mirror; the bob does.
  const bob = await mirror();
  expect(bob).not.toBe(bare);
  await customize.getByRole("button", { name: "Reset" }).click();
  await expect.poll(mirror).toBe(bare);
});

const WARDROBE = ["ranger", "climber", "meadow_dress", "galaxy_coat", "climbing_pants", "climbing_shoes", "jeans", "rain_boots", "sneakers", "map_tube_pack"];
test("COSMETIC-27: shirts, pants and shoes are chosen one by one, seen from behind, and a dress is worn without pants", async ({ page }) => {
  const world = await start(page);
  world.owned = WARDROBE;
  Object.assign(world.look, { hair: "crop", facialHair: "beard", skin: "peach" });
  await open(page, "/profile/customize", "customize-screen");
  const customize = visible(page, "customize-screen");
  const pick = (kind: string) => customize.getByRole("tab", { name: new RegExp(`^${kind}(, unsaved change)?$`) }).click();
  const saves = () => world.calls.filter(({ name }) => name === "appearance_save");
  await pick("Equipment");
  await expect(customize.getByLabel("Item type").getByRole("tab")).toHaveText(["Head", "Shirt", "Pants", "Shoes", "Pack"]);
  await pick("Shirt");
  await expect(customize.getByTestId("slot-climber")).toHaveAccessibleName("Climbing top, Owned");
  await customize.getByTestId("slot-climber").click();
  // Only the shirt changed.
  await expect(customize.getByRole("tab", { name: "Shirt, unsaved change" })).toBeVisible();
  await expect(customize.getByRole("tab", { name: "Pants", exact: true })).toBeVisible();
  await expect(customize.getByRole("tab", { name: "Shoes", exact: true })).toBeVisible();
  await shot(page, "07-shirt");
  await pick("Pants");
  await expect(customize.getByTestId("slot-climbing_pants")).toHaveAccessibleName("Climbing pants, Owned");
  await customize.getByTestId("slot-jeans").click();
  await expect(customize.getByTestId("slot-jeans")).toHaveAccessibleName("Jeans, Preview");
  await expect(customize.getByTestId("slot-khaki_pants")).toHaveAccessibleName("Khaki pants, Equipped");
  await shot(page, "08-pants");
  await pick("Shoes");
  await customize.getByTestId("slot-rain_boots").click();
  await shot(page, "09-shoes");
  await expect(customize.getByTestId("from-behind")).toHaveCount(0);
  await customize.getByTestId("turn-around").click();
  await expect(customize.getByTestId("from-behind")).toBeAttached();
  await customize.getByTestId("turn-around").click();
  await expect(customize.getByTestId("from-behind")).toHaveCount(0);
  await pick("Pack");
  await expect(customize.getByTestId("from-behind")).toBeAttached();
  await customize.getByTestId("slot-map_tube_pack").click();
  await shot(page, "10-pack");
  await pick("Shirt");
  await expect(customize.getByTestId("from-behind")).toHaveCount(0);

  await customize.getByTestId("slot-meadow_dress").click();
  await pick("Pants");
  await expect(customize.getByTestId("covered")).toContainText("The dress is worn without pants.");
  await expect(customize.getByTestId("covered")).toContainText("Pick pants to put your shirt back on.");
  await expect(customize.getByTestId("slot-jeans")).toHaveAccessibleName("Jeans, Owned");
  await shot(page, "11-dress");
  await customize.getByTestId("slot-jeans").click();
  await expect(customize.getByTestId("covered")).toHaveCount(0);
  await expect(customize.getByTestId("slot-jeans")).toHaveAccessibleName("Jeans, Preview");
  await pick("Shirt");
  await expect(customize.getByTestId("slot-climber")).toHaveAccessibleName("Climbing top, Preview");
  await customize.getByTestId("slot-galaxy_coat").click();
  await pick("Shoes");
  await expect(customize.getByTestId("covered")).toContainText("The coat covers your shoes.");
  await shot(page, "coat-shoes");
  await pick("Shirt");
  await customize.getByTestId("slot-climber").click();

  expect(saves()).toHaveLength(0);
  await customize.getByRole("button", { name: "Save appearance" }).click();
  await expect(customize.getByTestId("stage-chip")).toContainText("Saved");
  expect(saves()).toHaveLength(1);
  expect(saves()[0].body).toMatchObject({ p_appearance: { head: "gold_cap", outfit: "climber", pants: "jeans", shoes: "rain_boots", pack: "map_tube_pack", face: "smile", drawn: "pieces" } });
  await open(page, "/profile/customize", "customize-screen");
  await pick("Equipment");
  for (const [kind, piece] of [["Shirt", "climber"], ["Pants", "jeans"], ["Shoes", "rain_boots"], ["Pack", "map_tube_pack"]]) {
    await pick(kind);
    await expect(customize.getByTestId(`slot-${piece}`)).toHaveAccessibleName(/, Equipped$/);
  }
});

test("COSMETIC-28: twelve faces and every beard on their own face, and a second tap takes the glasses off", async ({ page }) => {
  const world = await start(page);
  Object.assign(world.look, { hair: "crop", skin: "peach" });
  await open(page, "/profile/customize", "customize-screen");
  const customize = visible(page, "customize-screen");
  const mirror = () => customize.getByTestId("face-in-the-mirror").locator("img").first().getAttribute("src");
  await shot(page, "body");
  await customize.getByRole("tab", { name: "Face", exact: true }).click();
  const tiles = customize.locator('[data-testid^="face-"][role="button"]');
  await expect(tiles).toHaveText(["Smile", "Laugh", "Happy", "Wink", "Cheeky", "Smirk", "Calm", "Shy", "Surprised", "Sleepy", "Sad", "Angry"]);
  expect(new Set(await tiles.locator("img").evaluateAll((all) => all.map((image) => image.getAttribute("src")))).size).toBe(12);
  await expect(customize.getByTestId("face-smile")).toHaveAttribute("aria-selected", "true");
  await shot(page, "12-face");
  const smile = await mirror();
  await customize.getByTestId("face-angry").click();
  await expect.poll(mirror).not.toBe(smile);
  await customize.getByTestId("eyes-green").click();
  await shot(page, "13-face");
  await customize.getByRole("tab", { name: "Details", exact: true }).click();
  await expect(customize.locator('[data-testid^="facial-"]')).toHaveText(["No beard", "Stubble", "Moustache", "Beard"]);
  await expect(customize.locator('[data-testid^="detail-"]')).toHaveText(["Freckles", "Blush", "Glasses"]);
  await customize.getByTestId("facial-beard").click();
  await customize.getByTestId("detail-glasses").click();
  await expect(customize.getByTestId("detail-glasses")).toHaveAttribute("aria-selected", "true");
  await shot(page, "14-details");
  await customize.getByTestId("detail-glasses").click();
  await expect(customize.getByTestId("detail-glasses")).toHaveAttribute("aria-selected", "false");
  await customize.getByRole("button", { name: "Save appearance" }).click();
  await expect(customize.getByTestId("stage-chip")).toContainText("Saved");
  expect(world.look).toMatchObject({ face: "angry", eyes: "green", facialHair: "beard", detail: "none" });
  await open(page, "/profile/customize", "customize-screen");
  await customize.getByRole("tab", { name: "Face", exact: true }).click();
  await expect(customize.getByTestId("face-angry")).toHaveAttribute("aria-selected", "true");
});

test("COSMETIC-31: both bodies are pictures of the player, who stands in the tent, and Feminine brings long hair only over the starting hair", async ({ page }) => {
  const world = await start(page);
  Object.assign(world.look, { hair: "crop", skin: "peach" });
  await open(page, "/profile/customize", "customize-screen");
  const customize = visible(page, "customize-screen");
  const part = (name: string) => customize.getByRole("tab", { name: new RegExp(`^${name}(, unsaved change)?$`) }).click();
  const [masculine, feminine] = [customize.getByTestId("base-masculine"), customize.getByTestId("base-feminine")];
  const picture = (tile: typeof masculine) => tile.locator("img").first().getAttribute("src");
  await expect(masculine).toHaveAttribute("aria-selected", "true");
  await expect(masculine).toHaveAccessibleName("Masculine");
  await expect(feminine).toHaveAccessibleName("Feminine");
  const before = [await picture(masculine), await picture(feminine)];
  expect(before[0]).not.toBe(before[1]);
  // The whole character, not the mirror, and they can turn around.
  await expect(customize.getByTestId("face-in-the-mirror")).toHaveCount(0);
  // Everything fits without scrolling.
  expect(await customize.evaluate((root) => [...root.querySelectorAll("*")].some((node) => /auto|scroll/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight))).toBe(false);
  await shot(page, "body-masculine");
  await customize.getByTestId("turn-around").click();
  await expect(customize.getByTestId("from-behind")).toBeAttached();
  await shot(page, "body-behind");
  await part("Face");
  await expect(customize.getByTestId("face-in-the-mirror")).toBeAttached();
  await expect(customize.getByTestId("turn-around")).toHaveCount(0);
  await part("Body");
  await expect(customize.getByTestId("from-behind")).toHaveCount(0);
  // The pictures follow the skin.
  await customize.getByTestId("skin-brown").click();
  await expect.poll(() => picture(feminine)).not.toBe(before[1]);
  await customize.getByTestId("skin-peach").click();
  await expect.poll(() => picture(feminine)).toBe(before[1]);

  const hair = async (id: string) => {
    await part("Hair");
    await expect(customize.getByTestId(`hair-${id}`)).toHaveAttribute("aria-selected", "true");
    await part("Body");
  };
  await feminine.click();
  await expect(feminine).toHaveAttribute("aria-selected", "true");
  await shot(page, "body-feminine");
  await hair("long");
  await masculine.click();
  await hair("crop");
  // Their own choice stays on either body.
  await part("Hair");
  await customize.getByTestId("hair-group-tied").click();
  await customize.getByTestId("hair-bun").click();
  await part("Body");
  await feminine.click();
  await hair("bun");
  await customize.getByRole("button", { name: "Save appearance" }).click();
  await expect(customize.getByTestId("stage-chip")).toContainText("Saved");
  expect(world.look).toMatchObject({ base: "feminine", hair: "bun", skin: "peach" });
  await open(page, "/profile/customize", "customize-screen");
  await expect(feminine).toHaveAttribute("aria-selected", "true");
  await hair("bun");

  // Any other saved hair stays, and the long hair is saved with the body.
  Object.assign(world.look, { base: "masculine", hair: "coils" });
  await open(page, "/profile/customize", "customize-screen");
  await feminine.click();
  await hair("coils");
  Object.assign(world.look, { base: "masculine", hair: "crop" });
  await open(page, "/profile/customize", "customize-screen");
  await feminine.click();
  await customize.getByRole("button", { name: "Save appearance" }).click();
  await expect(customize.getByTestId("stage-chip")).toContainText("Saved");
  expect(world.look).toMatchObject({ base: "feminine", hair: "long" });
});

test("COSMETIC-29: in the stall an outfit brings its pants and shoes, and jeans go with everything else", async ({ page }) => {
  const world = await start(page);
  Object.assign(world.look, { hair: "crop", skin: "peach", pants: "khaki_pants", shoes: "sneakers" });
  world.owned = ["sneakers"];
  await open(page, "/profile/shop", "shop-rail");
  const shop = visible(page, "shop-screen");
  const mirror = () => shop.getByTestId("in-the-mirror").locator("img").first().getAttribute("src");
  await expect(shop.getByLabel("Item type").getByRole("tab")).toHaveText(["All", "Head", "Outfit", "Pants", "Shoes", "Pack"]);
  // What only comes with an outfit is not for sale.
  await expect(shop.getByTestId("shop-climbing_pants")).toHaveCount(0);
  const before = await mirror();
  await shop.getByRole("tab", { name: "Outfit" }).click();
  await shop.getByTestId("shop-climber").click();
  await expect.poll(mirror).not.toBe(before);
  await shot(page, "shop-climber");
  await shop.getByRole("tab", { name: "Pants" }).click();
  await shop.getByTestId("shop-jeans").click();
  await expect(visible(page, "buy-item")).toContainText("Buy for 90 coins");
  await page.waitForTimeout(1_500);
  await shot(page, "shop-jeans");
  await visible(page, "buy-item").click();
  await visible(page, "save-item").click();
  await expect(visible(page, "trying-note")).toHaveText("You’re wearing it");
  expect(world.look).toMatchObject({ outfit: "trail_jacket", pants: "jeans", shoes: "sneakers" });
  await shop.getByRole("tab", { name: "Shoes" }).click();
  await shot(page, "shop-shoes");
  // Part of an outfit: its page says so.
  await open(page, "/item/climbing_shoes", "item-sheet");
  await shot(page, "item-piece");
});

test("COSMETIC-14: the stall sells the clothes among the old things, and they move in the mirror", async ({ page }) => {
  const world = await start(page);
  await open(page, "/profile/shop", "shop-rail");
  const shop = visible(page, "shop-screen");
  await expect(shop.getByTestId("shop-none")).toHaveCount(0);
  await expect(shop.getByTestId("shop-wind_cape")).toHaveCount(0);
  const order = () => shop.locator('[data-testid^="shop-"][role="button"]').evaluateAll((all) => all.map((thing) => thing.getAttribute("data-testid")!.slice(5)));
  await shop.getByRole("tab", { name: "Head" }).click();
  expect(await order()).toEqual(["straw_hat", "flower_crown", "star_beanie", "goggle_cap", "rain_cloud", "ember_crown"]);
  await shop.getByTestId("shop-ember_crown").click();
  // The words come a letter at a time, and the unsaid ones are there but clear.
  await expect(visible(page, "trader-says")).toHaveText(/Careful,\s*it’s hot!/);
  await page.waitForTimeout(1_500);
  await shot(page, "shop-head");
  await shop.getByRole("tab", { name: "Outfit" }).click();
  await shop.getByTestId("shop-galaxy_coat").click();
  await expect(visible(page, "trader-says")).toHaveText(/Those stars\s*are real\./);
  await page.waitForTimeout(1_500);
  await shot(page, "shop-outfit");
  await shop.getByRole("tab", { name: "Pack" }).click();
  await shop.getByTestId("shop-glider_wings").click();
  await expect(visible(page, "buy-item")).toContainText("Buy for 600 coins");
  // The wings beat: a frame's place in the sheet changes.
  const wings = shop.getByTestId("in-the-mirror").locator("img").first();
  const frame = () => wings.evaluate((image) => image.parentElement!.style.transform || (image as HTMLElement).style.transform || getComputedStyle(image.parentElement!).transform);
  const seen = new Set<string>();
  await expect.poll(async () => seen.add(await frame()).size, { intervals: [150] }).toBeGreaterThan(2);
  await shot(page, "shop-pack");
  await visible(page, "buy-item").click();
  await visible(page, "save-item").click();
  await expect(visible(page, "trying-note")).toHaveText("You’re wearing it");
  expect(world.look.pack).toBe("glider_wings");
});

test("TERRITORY-05: Flag stands beside the pieces and the pet with room for all seven, and only where the server knows flags", async ({ page }) => {
  const world = await start(page);
  world.pet = true;
  await open(page, "/profile/customize?section=pet", "customize-screen");
  const customize = visible(page, "customize-screen");
  await expect(customize.getByRole("tab", { name: "Pet", exact: true })).toBeVisible();
  await expect(customize.getByRole("tab", { name: "Flag" })).toHaveCount(0);

  world.flag = null;
  for (const [at, name] of [[width, "flag"], [375, "flag-375"]] as const) {
    await page.setViewportSize({ width: at, height });
    await open(page, "/profile/customize?section=flag", "flag-on-map");
    await expect(customize.getByTestId("flag-green")).toHaveAccessibleName("Green, Your flag");
    for (const label of ["Head", "Shirt", "Pants", "Shoes", "Pack", "Pet", "Flag"]) {
      const tab = customize.getByRole("tab", { name: label, exact: true });
      await expect(tab).toBeInViewport({ ratio: 1 });
      expect(await tab.evaluate((node) => [node, ...node.querySelectorAll("*")].every((part) => part.scrollWidth <= part.clientWidth + 1 || !part.clientWidth)), `${label} is not cut off at ${at}`).toBe(true);
    }
    await shot(page, name);
  }
});

test("COSMETIC-15: on the map the clothes move while nothing records, and hold still during an adventure", async ({ page }) => {
  const world = await start(page, { gps: "stream" });
  await page.context().grantPermissions(["geolocation"]);
  Object.assign(world.look, { head: "rain_cloud", outfit: "wind_cape", pack: "glider_wings" });
  await open(page, "/", "map-goals");
  const moving = map(page).locator(".wb-avatar .moves img");
  await expect(moving).toHaveAttribute("style", /animation: ?wb-moves \d+ms steps\(\d+/);
  await shot(page, "map");
  await startAdventure(page);
  await expect(moving).toHaveAttribute("style", /^width: ?103\.\d+%;?$/);
  await shot(page, "map-adventure");
});

test("COSMETIC-15: with Reduce Motion nothing moves", async ({ page }) => {
  const world = await start(page, { reduceMotion: true, gps: "stream" });
  await page.context().grantPermissions(["geolocation"]);
  Object.assign(world.look, { head: "none", outfit: "wind_cape", pack: "firefly_lantern" });
  await open(page, "/", "map-goals");
  await expect(map(page).locator(".wb-avatar .moves img")).toHaveAttribute("style", /^width: ?103\.\d+%;?$/);
  await open(page, "/profile", "profile-screen");
  await page.waitForTimeout(500);
  const look = () => page.evaluate(() => [...document.querySelectorAll('[data-testid="profile-screen"] img')].map((image) => getComputedStyle(image.parentElement!).transform + getComputedStyle(image).transform).join());
  const before = await look();
  await page.waitForTimeout(700);
  expect(await look()).toBe(before);
  await shot(page, "camp-still");
});

test("GOALS-09: the lantern in Statistics, a firefly for every daily goal, and the reward", async ({ page }) => {
  const world = await start(page);
  world.look = { head: "none", hair: "crop", hairColour: "ink" };
  await open(page, "/profile/stats?section=achievements", "achievements");
  await expect(visible(page, "achievement-firefly_keeper")).toHaveAccessibleName(/18 \/ 30 fireflies, Firefly lantern/);
  await expect(visible(page, "firefly-lantern")).toBeVisible();
  await shot(page, "statistics");

  const today = Math.floor(Date.now() / DAY) * DAY;
  const goals: GoalsView = { version: "test", serverNow: Date.now(), graceMs: DAY, windows: [{ cadence: "daily", start: today, end: today + DAY, claimUntil: today + 2 * DAY, current: true, goals: [
    { id: "daily_places", title: "Discover 20 new places", subtitle: "", metric: "effort_places", target: 20, modes: null, xp: 60, coins: 18, icon: "compass", progress: 20, status: "complete", claimedAt: null }] }] };
  await page.route("**/rest/v1/rpc/goals_view", (route) => route.fulfill({ json: goals }));
  await page.route("**/rest/v1/rpc/goal_claim", (route) => {
    world.fireflies += 1;
    if (world.fireflies === 30) world.receipts = [grant(7, "firefly_lantern")];
    return route.fulfill({ json: { status: "ok", goalId: "daily_places", windowStart: today, xp: 60, coins: 18, totals: { xp: 18_420, level: 19, balance: 658 }, replayed: false } });
  });
  const collect = async () => {
    await open(page, "/goals", "goals-now");
    await visible(page, "collect-daily_places").click();
    await expect(visible(page, "collected-screen")).toBeVisible();
  };
  await collect();
  await expect(visible(page, "firefly-caught").getByLabel("19 of 30 fireflies in the lantern")).toHaveText("18 / 30");
  await shot(page, "collected-flying", 500);
  await expect(visible(page, "firefly-caught").getByLabel("19 of 30 fireflies in the lantern")).toHaveText("19 / 30");
  await shot(page, "collected-cheer", 200);

  world.fireflies = 29;
  await collect();
  await expect(visible(page, "firefly-caught").getByLabel("30 of 30 fireflies in the lantern")).toHaveText("30 / 30");
  await page.getByRole("button", { name: "Done" }).click();
  const reward = visible(page, "receipt-screen");
  await expect(reward).toContainText("New reward");
  await expect(reward).toContainText("30 fireflies. The lantern is yours.");
  await expect(reward.getByTestId("nightfall")).toBeAttached();
  await shot(page, "reward-lantern", 2500);

  // Full: later goals send nobody.
  world.fireflies = 30;
  world.receipts = [];
  await collect();
  await expect(visible(page, "firefly-caught")).toHaveCount(0);

  world.receipts = [grant(9, "spark_runner")];
  await open(page, "/profile", "receipt-screen");
  await expect(visible(page, "receipt-screen")).toContainText("You closed your first loop");
  await shot(page, "reward-spark");
  await page.getByRole("button", { name: "Try it on" }).click();
  await expect(visible(page, "item-sheet")).toBeVisible();
  await shot(page, "item");
  world.look = { head: "ember_crown", outfit: "wind_cape", pack: "firefly_lantern", hair: "puffs" };
  await open(page, "/profile", "profile-screen");
  await shot(page, "camp");
});
