// The Shop as a market stall (design/places/shop): its rules and every frame at 390 × 844. The account is real; the shop, the
// coins and the answers to buying and saving come from the test, so each state is exact. Buying against the real server is in
// economy.spec.ts, and its own rules are in acceptance (economy).
// PLACES_SHOTS=<folder> also saves one screenshot per frame:
//   SUPABASE_WORKDIR=<isolated supabase copy> PLACES_SHOTS=/tmp/shop npx playwright test ui/places-shop.spec.ts
import { test, expect, type Page } from "@playwright/test";
import type { CatalogItem, PurchaseResult, WalletEntry } from "../src/economy/types";
import { register } from "./accountFixture";
import { startAdventure } from "./adventure";
import { emulateSafeArea } from "./device";
import { stubGps } from "./gps";

const out = process.env.PLACES_SHOTS;
// PLACES_SIZE=375x667 checks another phone.
const [width, height] = (process.env.PLACES_SIZE ?? "390x844").split("x").map(Number);
test.use({ viewport: { width, height }, deviceScaleFactor: 2, timezoneId: "Europe/Ljubljana", locale: "en-GB" });

const DAY = 86_400_000;
const item = (id: string, slot: CatalogItem["slot"], name: string, description: string, price: number | null, sortOrder: number, more: Partial<CatalogItem> = {}): CatalogItem =>
  ({ id, slot, name, description, price, source: price === null ? "starter" : "shop", unlockHint: null, sortOrder, ...more });
// The trial catalog as the server has it (supabase/migrations, economy-v1).
const CATALOG = [
  item("gold_cap", "head", "Gold cap", "The cap every explorer sets out with.", null, 10),
  item("straw_hat", "head", "Straw hat", "A wide brim for sunny paths.", 90, 20),
  item("star_beanie", "head", "Star beanie", "A warm knit with a star.", 120, 30),
  item("goggle_cap", "head", "Goggle cap", "A cap with goggles ready.", 150, 40),
  item("ranger_hat", "head", "Ranger hat", "Worn by those who have been far and wide.", null, 50, { source: "achievement", unlockHint: "Discover 1,000 places" }),
  item("trail_jacket", "outfit", "Trail jacket", "The dependable starting jacket.", null, 110),
  item("rain_slicker", "outfit", "Rain slicker", "Bright and dry in any weather.", 160, 120),
  item("rust_poncho", "outfit", "Rust poncho", "A roomy layer in warm rust.", 220, 130),
  item("star_coat", "outfit", "Star coat", "A coat for night walkers.", 300, 140),
  item("daypack", "pack", "Daypack", "Room for the essentials.", null, 210),
  item("map_tube_pack", "pack", "Map tube pack", "Keeps your maps rolled and safe.", 260, 220),
  item("lantern_pack", "pack", "Lantern pack", "A light that travels with you.", 480, 230),
];
const FOR_SALE = CATALOG.filter(({ source }) => source === "shop").map(({ id }) => id);

type Answer<T> = T | "nothing" | "held";
type World = {
  offline: boolean;
  /** The shop's own read: answered, held back or never coming. */
  shop: "open" | "held" | "gone";
  coins: number;
  owned: string[];
  worn: { head: string; outfit: string; pack: string };
  prices: Record<string, number>;
  /** What the server says to buying; undefined sells it. */
  sale: Answer<PurchaseResult> | undefined;
  saving: Answer<{ status: string; itemId?: string }> | undefined;
  wallet: WalletEntry[];
  walletAnswers: Answer<true>;
  calls: { name: string; body: Record<string, unknown> | null }[];
};

async function start(page: Page, options: { gps?: "forbid" | "stream"; largeText?: boolean; reduceMotion?: boolean } = {}) {
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  if (options.reduceMotion) await page.emulateMedia({ reducedMotion: "reduce" });
  if (options.largeText) await page.addInitScript(() => { (globalThis as Record<string, unknown>).__waybornTestLargeText = true; });
  await stubGps(page, options.gps ?? "forbid");
  const world: World = {
    offline: false, shop: "open", coins: 410, owned: ["straw_hat"], worn: { head: "gold_cap", outfit: "trail_jacket", pack: "daypack" }, prices: {}, sale: undefined, saving: undefined,
    wallet: [], walletAnswers: true, calls: [],
  };
  const rpc = (name: string, answer: (body: Record<string, unknown> | null) => unknown) =>
    page.route(`**/rest/v1/rpc/${name}`, async (route) => {
      if (world.offline) return route.abort("internetdisconnected");
      const body = route.request().postDataJSON() as Record<string, unknown> | null;
      world.calls.push({ name, body });
      const json = answer(body);
      if (json === "held") return;
      return json === "nothing" ? route.abort("internetdisconnected") : route.fulfill({ json: json as object });
    });
  const appearance = () => ({ ...world.worn, base: "masculine", skin: "sand", hair: "short", hairColour: "umber", eyes: "brown", facialHair: "none", detail: "none", updatedAt: Date.now() - DAY });
  await rpc("economy_state", () => (world.shop === "held" ? "held" : world.shop === "gone" ? "nothing" : {
    version: "test", serverNow: Date.now(), wallet: { balance: world.coins }, appearance: appearance(),
    catalog: CATALOG.map((entry) => ({ ...entry, price: world.prices[entry.id] ?? entry.price })),
    inventory: ["gold_cap", "trail_jacket", "daypack", ...world.owned].map((itemId) => ({ itemId, source: "shop", acquiredAt: Date.now() - DAY })),
  }));
  await rpc("pieces_view", () => ({ status: "inactive" }));
  await rpc("pet_view", () => ({ status: "inactive" }));
  await rpc("purchase_item", (body) => {
    if (world.sale) return world.sale;
    const id = String(body?.p_item);
    const price = world.prices[id] ?? CATALOG.find((entry) => entry.id === id)!.price!;
    world.coins -= price;
    world.owned.push(id);
    return { status: "ok", itemId: id, price, balance: world.coins, replayed: false };
  });
  await rpc("equip_appearance", (body) => {
    if (world.saving) return world.saving;
    world.worn = { head: String(body?.p_head), outfit: String(body?.p_outfit), pack: String(body?.p_pack) };
    return { status: "ok", appearance: appearance() };
  });
  await rpc("wallet_history", (body) => {
    if (world.walletAnswers !== true) return world.walletAnswers;
    const before = body?.p_before as number | undefined;
    const from = world.wallet.filter(({ id }) => !before || id < before);
    return { entries: from.slice(0, 4), next: from.length > 4 ? from[3].id : null };
  });
  await page.route("**/rest/v1/profiles?select=display_name*", (route) => (world.offline ? route.abort("internetdisconnected") : route.fulfill({ json: [{ display_name: "Trailkeeper" }] })));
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
const says = (page: Page, line: string) => expect(visible(page, "trying-on")).toHaveAccessibleName(new RegExp(`The trader says: ${line.replaceAll("?", "\\?").replaceAll(".", "\\.")}$`));
const bought = (world: World) => world.calls.filter(({ name }) => name === "purchase_item");
const saved = (world: World) => world.calls.filter(({ name }) => name === "equip_appearance");

test("At the stall: look, try on, buy and wear on one screen", async ({ page }) => {
  test.setTimeout(150_000);
  const world = await start(page);
  await open(page, "/profile/shop", "trying-on");
  await says(page, "Hello, friend! What’ll it be?");
  await expect(visible(page, "trying-on")).toHaveAccessibleName(/^Your look\. Tap something to try it on\./);
  await expect(visible(page, "shop-straw_hat")).toHaveAccessibleName("Straw hat, Head, owned");
  await expect(visible(page, "shop-lantern_pack")).toHaveAccessibleName("Lantern pack, Pack, 480 coins, 70 more needed");
  // Only what the Shop sells hangs here.
  await expect(page.getByTestId("shop-gold_cap")).toHaveCount(0);
  await expect(page.getByTestId("shop-ranger_hat")).toHaveCount(0);
  const box = (await visible(page, "shop-star_beanie").boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(95);
  expect(box.height).toBeGreaterThanOrEqual(112);
  await shot(page, "01");

  await visible(page, "shop-star_beanie").click();
  await says(page, "A warm knit with a star.");
  await expect(visible(page, "trying-note")).toHaveText("You’ll have 290 coins left");
  await expect(visible(page, "shop-star_beanie")).toHaveAttribute("aria-selected", "true");
  await expect(visible(page, "trader-says")).toHaveText("A warm knit\nwith a star.");
  await expect(visible(page, "open-collection")).toHaveCount(0);
  // Trying on asks the server nothing.
  expect(bought(world)).toHaveLength(0);
  expect(saved(world)).toHaveLength(0);
  await shot(page, "02");
  await visible(page, "take-off").click();
  await expect(visible(page, "trying-on")).toHaveAccessibleName(/^Your look\./);
  await visible(page, "shop-star_beanie").click();

  await expect(visible(page, "buy-item")).toHaveAccessibleName("Buy for 120 coins");
  await visible(page, "buy-item").click();
  await says(page, "All yours! Walk far in it.");
  await expect(visible(page, "trying-note")).toHaveText("Bought. Not worn yet.");
  await expect(visible(page, "coin-balance")).toHaveText("290");
  await expect(visible(page, "shop-star_beanie")).toHaveAccessibleName("Star beanie, Head, owned");
  expect(bought(world)).toHaveLength(1);
  expect(bought(world)[0].body).toMatchObject({ p_item: "star_beanie", p_expected_price: 120 });
  // Buying never changes what you wear.
  expect(saved(world)).toHaveLength(0);
  await shot(page, "03");

  await visible(page, "save-item").click();
  await says(page, "Look at you! It suits you.");
  await expect(visible(page, "trying-note")).toHaveText("You’re wearing it");
  expect(saved(world)).toHaveLength(1);
  expect(saved(world)[0].body).toMatchObject({ p_head: "star_beanie", p_outfit: "trail_jacket", p_pack: "daypack" });
  await expect(visible(page, "take-off")).toHaveCount(0);
  await expect(visible(page, "open-collection")).toBeVisible();
  await shot(page, "04");

  // Something that is already yours can be worn from here too.
  await visible(page, "shop-straw_hat").click();
  await says(page, "Ah, that one’s already yours.");
  await expect(visible(page, "trying-note")).toHaveText("Yours. Not worn yet.");
  await expect(visible(page, "save-item")).toHaveAccessibleName("Wear it now");
  world.worn.head = "gold_cap";
  world.coins = 410;
  world.owned = ["straw_hat"];
  await open(page, "/profile/shop?item=straw_hat", "save-item");
  await shot(page, "09");
});

test("The rail by type, coins that don't reach, and everything bought", async ({ page }) => {
  test.setTimeout(150_000);
  const world = await start(page);
  world.coins = 90;
  await open(page, "/profile/shop", "trying-on");
  await visible(page, "shop-star_beanie").click();
  // He describes it first; a tap on the button that can't be used gets a kind word, and nothing is asked.
  await says(page, "A warm knit with a star.");
  await expect(visible(page, "trying-note")).toHaveText("You have 90 coins");
  await expect(visible(page, "buy-item")).toHaveAccessibleName("30 more coins needed");
  await expect(page.getByRole("button", { name: "30 more coins needed" })).toHaveCount(0);
  await visible(page, "buy-item").click();
  await says(page, "No rush, friend. Come back soon.");
  expect(bought(world)).toHaveLength(0);
  await shot(page, "05");
  await visible(page, "open-goals").click();
  await expect(visible(page, "goals-screen")).toBeVisible();

  world.coins = 410;
  await open(page, "/profile/shop", "trying-on");
  await page.getByRole("tab", { name: "Head", exact: true }).click();
  await expect(page.getByTestId("shop-rain_slicker")).toHaveCount(0);
  await visible(page, "shop-goggle_cap").click();
  await says(page, "A cap with goggles ready.");
  await shot(page, "06");
  await visible(page, "take-off").click();
  await page.getByRole("tab", { name: "Outfit", exact: true }).click();
  await visible(page, "shop-star_coat").click();
  await says(page, "A coat for night walkers.");
  await shot(page, "07");
  await visible(page, "take-off").click();
  await page.getByRole("tab", { name: "Pack", exact: true }).click();
  await visible(page, "shop-lantern_pack").click();
  await says(page, "A light that travels with you.");
  await expect(visible(page, "buy-item")).toHaveAccessibleName("70 more coins needed");
  await shot(page, "08");

  world.owned = [...FOR_SALE];
  world.coins = 145;
  world.worn = { head: "goggle_cap", outfit: "star_coat", pack: "lantern_pack" };
  await open(page, "/profile/shop", "trying-on");
  await says(page, "You’ve bought the whole stall!");
  await expect(visible(page, "trying-on")).toHaveAccessibleName(/^Your look\. Everything here is yours\./);
  await shot(page, "10");
});

test("When something is in the way, nothing is charged and the words say what happened", async ({ page }) => {
  test.setTimeout(180_000);
  const world = await start(page);
  await open(page, "/profile/shop", "trying-on");
  world.sale = "held";
  await visible(page, "shop-star_beanie").click();
  await visible(page, "buy-item").click();
  await says(page, "One moment…");
  await expect(visible(page, "buy-item")).toHaveAccessibleName("Buying…");
  await expect(visible(page, "take-off")).toHaveCount(0);
  await expect(visible(page, "shop-goggle_cap")).toBeDisabled();
  await shot(page, "11", 700);

  world.sale = "nothing";
  await open(page, "/profile/shop", "trying-on");
  await visible(page, "shop-star_beanie").click();
  await visible(page, "buy-item").click();
  await says(page, "Hm. Nobody’s answering.");
  await expect(visible(page, "stall-message")).toHaveText("Couldn’t reach Wayborn.\nTry again; you won’t be charged twice.");
  await shot(page, "12");
  // The same attempt goes out under the same key, so a lost answer can't charge twice.
  const lost = bought(world).at(-1)!.body!.p_key;
  world.sale = { status: "price_changed", price: 140, balance: 410 };
  world.prices.star_beanie = 140;
  await visible(page, "buy-item").click();
  await says(page, "New price, I’m afraid.");
  expect(bought(world).at(-1)!.body).toMatchObject({ p_key: lost, p_expected_price: 120 });
  await expect(visible(page, "stall-message")).toHaveText("The price is now 140 coins.\nNothing was charged.");
  await expect(visible(page, "buy-item")).toHaveAccessibleName("Buy for 140 coins");
  await expect(visible(page, "trying-note")).toHaveText("You’ll have 270 coins left");
  await expect(visible(page, "shop-star_beanie")).toHaveAccessibleName("Star beanie, Head, 140 coins");
  await shot(page, "13");
  world.sale = { status: "not_for_sale" };
  await visible(page, "buy-item").click();
  await says(page, "Can’t sell that one right now.");
  expect(bought(world).at(-1)!.body).toMatchObject({ p_expected_price: 140 });
  await expect(visible(page, "coin-balance")).toHaveText("410");
  world.prices = {};
  await open(page, "/profile/shop", "trying-on");
  await visible(page, "shop-star_beanie").click();
  await visible(page, "buy-item").click();
  await expect(visible(page, "stall-message")).toHaveText("This item can’t be bought right now.\nNothing was charged.");
  await shot(page, "14");

  world.sale = undefined;
  world.saving = "nothing";
  await visible(page, "buy-item").click();
  await visible(page, "save-item").click();
  await says(page, "Try that once more?");
  await expect(visible(page, "stall-message")).toHaveText("Couldn’t save.\nYour saved look hasn’t changed.");
  await shot(page, "15");
  // The server doesn't know it as yours: the collection is out of date, and the look stays.
  world.saving = { status: "not_owned", itemId: "star_beanie" };
  await visible(page, "save-item").click();
  await expect(visible(page, "collection-stale")).toBeVisible();
  await shot(page, "stale");
  world.saving = undefined;
  await page.getByRole("button", { name: "Refresh collection" }).click();
  await visible(page, "save-item").click();
  await says(page, "Look at you! It suits you.");
});

test("Without a connection: the shutter, and a line that went quiet", async ({ page }) => {
  test.setTimeout(150_000);
  const world = await start(page);
  await open(page, "/profile/shop", "trying-on");
  world.shop = "held";
  await page.goto("/profile/shop");
  await expect(visible(page, "economy-state")).toContainText("Getting the shop from Wayborn.", { timeout: 30_000 });
  // Coins are the last ones confirmed.
  await expect(visible(page, "coin-balance")).toHaveText("410");
  await expect(page.getByRole("tab", { name: "Head", exact: true })).toHaveCount(0);
  await shot(page, "17");
  world.shop = "gone";
  await open(page, "/profile/shop", "economy-state");
  await expect(visible(page, "economy-state")).toContainText("Can’t reach Wayborn");
  await shot(page, "18");
  world.shop = "open";
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(visible(page, "shop-star_beanie")).toBeVisible();
  await visible(page, "shop-star_beanie").click();
  await expect(visible(page, "buy-item")).toBeEnabled();

  // The connection goes while the stall is open: it keeps what it has and says why it can't sell.
  world.offline = true;
  await page.evaluate(() => {
    for (const state of ["hidden", "visible"]) {
      Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }
  });
  await says(page, "The line’s gone quiet.");
  await expect(visible(page, "stall-message")).toHaveText("Connect to the internet to buy.");
  await expect(visible(page, "buy-item")).toBeDisabled();
  await shot(page, "16");
});

test("During an adventure the banner takes the space under the button", async ({ page }) => {
  test.setTimeout(150_000);
  await start(page, { gps: "stream" });
  await page.goto("/");
  await startAdventure(page);
  await page.getByRole("tab", { name: "Profile", exact: true }).click();
  await visible(page, "open-shop").click();
  await visible(page, "shop-star_beanie").click();
  await expect(page.getByRole("button", { name: /^Return/ }).filter({ visible: true }).first()).toBeVisible();
  // On a short phone the page scrolls to it, clear of the banner.
  if (height < 800) {
    await page.mouse.move(width / 2, height / 2);
    await page.mouse.wheel(0, 600);
  }
  await expect(visible(page, "buy-item")).toBeInViewport();
  if (height < 800) {
    const [buy, banner] = [(await visible(page, "buy-item").boundingBox())!, (await page.getByRole("button", { name: /^Return/ }).filter({ visible: true }).first().boundingBox())!];
    expect(buy.y + buy.height).toBeLessThanOrEqual(banner.y);
  }
  await shot(page, "19");
});

test("Large text: Take off goes under the button, and with Reduce Motion nothing moves", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, { largeText: true, reduceMotion: true });
  await open(page, "/profile/shop", "trying-on");
  await visible(page, "shop-star_beanie").click();
  // His words are there at once.
  await expect(visible(page, "trader-says").locator("span").last()).toHaveText("");
  const [buy, off] = [(await visible(page, "buy-item").boundingBox())!, (await visible(page, "take-off").boundingBox())!];
  expect(off.y).toBeGreaterThan(buy.y + buy.height);
  expect(off.width).toBeCloseTo(buy.width, 0);
  await shot(page, "20");
});

test("Customize, Collection and Shop never open twice", async ({ page }) => {
  test.setTimeout(150_000);
  await start(page);
  await open(page, "/profile", "open-customize");
  await visible(page, "open-customize").click();
  await visible(page, "customize-screen").getByRole("tab", { name: "Head", exact: true }).click();
  // A thing the Shop sells opens the stall with it already on you.
  await visible(page, "slot-star_beanie").click();
  await page.getByRole("button", { name: "See it in the Shop" }).click();
  await expect(visible(page, "trying-on")).toHaveAccessibleName(/^Star beanie\./);
  await visible(page, "take-off").click();
  await visible(page, "shop-screen").getByRole("button", { name: "Back", exact: true }).click();
  // The same thing can be asked for again, and something further along the rail comes into view.
  await page.getByRole("button", { name: "See it in the Shop" }).click();
  await expect(visible(page, "trying-on")).toHaveAccessibleName(/^Star beanie\./);
  await visible(page, "take-off").click();
  await visible(page, "open-collection").click();
  await expect(visible(page, "collection-screen")).toBeVisible();
  for (const id of ["customize-screen", "shop-screen", "collection-screen"]) await expect(page.getByTestId(id)).toHaveCount(1);
  await visible(page, "collection-screen").getByRole("button", { name: "Back", exact: true }).click();
  await visible(page, "shop-screen").getByRole("button", { name: "Back", exact: true }).click();
  const customize = visible(page, "customize-screen");
  await customize.getByRole("tab", { name: "Pack", exact: true }).click();
  await visible(page, "slot-map_tube_pack").click();
  await page.getByRole("button", { name: "See it in the Shop" }).click();
  await expect(visible(page, "shop-map_tube_pack")).toBeInViewport({ ratio: 0.9 });
  await shot(page, "opened-from-customize");
  await visible(page, "shop-screen").getByRole("button", { name: "Back", exact: true }).click();
  await customize.getByRole("button", { name: "Back", exact: true }).click();
  await expect(visible(page, "profile-screen")).toBeVisible();

  // What isn't sold is tried on in the tent.
  await open(page, "/item/ranger_hat", "item-locked");
  await expect(page.getByRole("button", { name: "Discover 1,000 places" })).toBeDisabled();
  await shot(page, "achievement-gear");
  // A shop item's own link opens the stall as well.
  await open(page, "/item/star_beanie", "trying-on");
  await expect(visible(page, "trying-on")).toHaveAccessibleName(/^Star beanie\./);
});

test("Coins: every coin in and out, none yet, loading and no answer", async ({ page }) => {
  test.setTimeout(150_000);
  const world = await start(page);
  const entry = (id: number, delta: number, reason: WalletEntry["reason"], ref: string, days: number): WalletEntry =>
    ({ id, delta, reason, ref, key: `${reason}:${ref}`, balanceAfter: 0, createdAt: Date.now() - days * DAY });
  world.wallet = [
    entry(9, 5, "level_reward", "20", 0), entry(8, 10, "level_reward", "12", 0), entry(7, -90, "purchase", "straw_hat", 2), entry(6, 5, "level_reward", "19", 3), entry(5, 40, "level_reward", "11", 9),
  ];
  await open(page, "/profile/wallet", "wallet-entry-9");
  const coins = visible(page, "wallet-screen");
  await expect(visible(page, "coin-balance")).toHaveAccessibleName("410 coins");
  await expect(coins.getByLabel(/^Bought Straw hat, minus 90 coins/)).toBeVisible();
  await shot(page, "21");
  // Older entries that don't come leave what is there.
  world.walletAnswers = "nothing";
  await coins.getByRole("button", { name: "Show older" }).click();
  await expect(coins.getByText("Couldn’t reach Wayborn.")).toBeVisible();
  await expect(visible(page, "wallet-entry-9")).toBeVisible();
  world.walletAnswers = true;
  await coins.getByRole("button", { name: "Show older" }).click();
  await expect(visible(page, "wallet-entry-5")).toBeVisible();
  await expect(coins.getByRole("button", { name: "Show older" })).toHaveCount(0);

  world.walletAnswers = "nothing";
  await open(page, "/profile/wallet", "coin-balance");
  await expect(coins.getByText("Your coins are safe.")).toBeVisible();
  await shot(page, "23");
  world.walletAnswers = "held";
  await coins.getByRole("button", { name: "Try again" }).click();
  await expect(visible(page, "wallet-loading")).toBeVisible();
  await shot(page, "24");
  world.walletAnswers = true;
  world.wallet = [];
  world.coins = 0;
  await open(page, "/profile/wallet", "coin-balance");
  await expect(coins.getByText("No coins yet")).toBeVisible();
  await shot(page, "22");
  await coins.getByRole("button", { name: "Earn coins with goals" }).click();
  await expect(visible(page, "goals-screen")).toBeVisible();
});
