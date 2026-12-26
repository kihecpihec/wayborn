// COSMETIC-32 to 34 beyond their scenarios: where a thing comes from, the order of the rows, what the paper note says and what
// hangs in the tent (design/places/wardrobe). The expected words and orders are the approved frames', not the helpers'.
import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_LOOK } from "./avatar/appearance.ts";
import { ITEM_BOX } from "./avatar/hanging.generated.ts";
import { coveredNote, hung, noteOf, shelves, wayOf, type Known } from "./economy/wardrobe.ts";
import type { Achievement, CatalogItem } from "./economy/types.ts";

const item = (id: string, slot: CatalogItem["slot"], name: string, source: CatalogItem["source"], price: number | null = null, sortOrder = 0): CatalogItem =>
  ({ id, slot, name, description: "", price, source, unlockHint: null, sortOrder });
const goal = (id: string, target: number, progress: number, unlockItem: string | null, coins = 100, metric = "adventures"): Achievement =>
  ({ id, title: id, description: "Finish 50 adventures.", metric, target, progress, coins, icon: "calendar", unlockItem, unlockedAt: progress >= target ? 1 : null });
const CATALOG = [
  item("trail_jacket", "outfit", "Trail jacket", "starter"), item("duster", "outfit", "Duster coat", "shop", 320), item("climber", "outfit", "Climber", "shop", 200), item("meadow_dress", "outfit", "Meadow dress", "shop", 240),
  item("wind_cape", "outfit", "Wind cape", "achievement"), item("ridgeline_jacket", "outfit", "Ridgeline jacket", "level"), item("meridian_mantle", "outfit", "Meridian mantle", "mastery"),
  item("khaki_pants", "pants", "Khaki pants", "starter"), item("jeans", "pants", "Jeans", "shop", 90), item("climbing_pants", "pants", "Climbing pants", "set"),
  item("trail_boots", "shoes", "Trail boots", "starter"), item("climbing_shoes", "shoes", "Climbing shoes", "set"),
  item("gold_cap", "head", "Gold cap", "starter"), item("s2_laurel", "head", "Laurel of season two", "season"), item("s1_cap", "head", "Heron cap", "season"), item("founders_crown", "head", "Founder's Crown", "founder"),
  item("straw_hat", "head", "Straw hat", "shop", 90),
];
const known = (more: Partial<Known> = {}): Known => ({
  catalog: CATALOG, owned: new Set(["trail_jacket", "khaki_pants", "trail_boots", "gold_cap"]), achievements: [goal("veteran", 50, 48, "wind_cape")],
  progress: { xp: 18_360, level: 19, days: { loopkeeper: 5, pathfinder: 12, wayfarer: 7 } }, ...more,
});
const by = (id: string) => CATALOG.find((entry) => entry.id === id)!;
const note = (id: string, now: Partial<Parameters<typeof noteOf>[3]> = {}, given = known()) =>
  noteOf(by(id), wayOf(by(id), given), given, { balance: 410, online: true, trouble: null, ...now })!;

test("the player's own things come first, then the Shop's by price, then what is nearest to being earned", () => {
  const { mine, others } = shelves("outfit", known());
  assert.deepEqual(mine.map(({ item: { id } }) => id), ["trail_jacket"]);
  assert.deepEqual(others.map(({ item: { id } }) => id), ["climber", "meadow_dress", "duster", "ridgeline_jacket", "wind_cape", "meridian_mantle"]);
  assert.deepEqual(shelves("outfit", known({ owned: new Set(["climber"]) })).mine.map(({ item: { id } }) => id), ["climber"]);
});

test("only the newest season keeps a secret, at the end, and the Founder's Crown is there for its owners alone", () => {
  const heads = () => shelves("head", known()).others;
  assert.deepEqual(heads().map(({ item: { id }, way }) => [id, way.kind]), [["straw_hat", "shop"], ["s2_laurel", "secret"]]);
  const said = JSON.stringify(note("s2_laurel"));
  assert.match(said, /Golden leaves, tied in a ring\./);
  assert.doesNotMatch(said, /laurel|season|two/i);
  assert.deepEqual([note("s2_laurel").buy, note("s2_laurel").opens], [null, null]);
  const founder = shelves("head", known({ owned: new Set(["gold_cap", "founders_crown", "s1_cap"]) }));
  assert.deepEqual(founder.mine.map(({ item: { id } }) => id), ["gold_cap", "s1_cap", "founders_crown"]);
});

test("a thing for coins says what is left, what comes with it, and only what is missing when the coins don't reach", () => {
  assert.deepEqual(note("meadow_dress"), { title: "240 coins", line: "You’ll have 170 left.", done: null, alert: false, buy: { price: 240, sells: "meadow_dress", enabled: true }, opens: null });
  // A piece of an outfit is bought with the outfit, the cheapest one that brings it.
  const pants = note("climbing_pants");
  assert.deepEqual([pants.title, pants.line, pants.buy?.sells], ["200 coins", "You’ll have 210 left. Comes with the climbing top and climbing shoes.", "climber"]);
  const short = note("meadow_dress", { balance: 210 });
  assert.deepEqual([short.title, short.line, short.done, short.buy, short.opens], ["30 more coins needed", "You have 210 of 240.", 0.875, null, null]);
  assert.equal(note("meadow_dress", { balance: 239 }).title, "1 more coin needed");
  assert.equal(note("meadow_dress", { balance: 240 }).buy?.price, 240);
});

test("buying without a connection, an answer or the old price is said in words, and never charged twice", () => {
  const offline = note("meadow_dress", { online: false });
  assert.deepEqual([offline.line, offline.buy?.enabled], ["Connect to the internet to buy.", false]);
  const silent = note("meadow_dress", { trouble: { kind: "unanswered" } as never });
  assert.deepEqual([silent.line, silent.alert, silent.buy?.enabled], ["Try again. You won’t be charged twice.", true, true]);
  const dearer = note("meadow_dress", { trouble: { kind: "price", price: 300 } as never });
  assert.deepEqual([dearer.title, dearer.buy?.price, dearer.alert], ["300 coins", 300, true]);
  assert.match(dearer.line!, /^The price changed\. Nothing was charged\. You’ll have 110 left\./);
});

test("a thing to earn says how far it is and opens the place where it is earned", () => {
  const cape = note("wind_cape");
  assert.equal(cape.title, "Finish 50 adventures");
  assert.match(cape.line!, /^48 of 50\. Also brings .*100 coins\.$/);
  assert.deepEqual([cape.done, cape.opens?.symbol, cape.buy], [0.96, "cup", null]);
  const jacket = note("ridgeline_jacket");
  assert.deepEqual([jacket.title, jacket.line, jacket.opens?.symbol], ["Reach level 20", "You’re level 19. 640 XP to go.", "signpost"]);
  const mantle = note("meridian_mantle");
  assert.deepEqual([mantle.title, mantle.line, mantle.opens?.symbol, mantle.done], ["Collect 20 Loopkeeper days", "5 of 20 days.", "loopkeeper", 0.25]);
  const metres = known({ achievements: [goal("hundred_km", 100_000, 64_200, "wind_cape", 0, "distance_m")] });
  assert.match(note("wind_cape", {}, metres).line!, /^64\.2 of 100 km\./);
  // A server without levels and paths, or an achievement this app doesn't know: only the server's own words.
  assert.equal(wayOf({ ...by("ridgeline_jacket"), unlockHint: "Reach level 20" }, known({ progress: null })).kind, "told");
});

test("the rack holds up to six of the player's own shirts and pants, the newest first, without what they wear", () => {
  const owned = new Set(["trail_jacket", "duster", "climber", "meadow_dress", "wind_cape", "ridgeline_jacket", "khaki_pants", "jeans", "climbing_pants", "straw_hat"]);
  const at = (itemId: string, acquiredAt: number) => ({ itemId, acquiredAt, source: "shop" }) as never;
  const inventory = [at("trail_jacket", 1), at("khaki_pants", 1), at("duster", 2), at("climber", 3), at("climbing_pants", 3), at("meadow_dress", 9), at("wind_cape", 4), at("ridgeline_jacket", 5)];
  // The jeans were bought a moment ago: they aren't in the server's list yet.
  assert.deepEqual(hung(DEFAULT_LOOK, CATALOG, owned, inventory), ["jeans", "meadow_dress", "ridgeline_jacket", "wind_cape", "climber", "climbing_pants"]);
  assert.deepEqual(hung(DEFAULT_LOOK, CATALOG, new Set(["trail_jacket", "khaki_pants", "straw_hat"]), inventory), []);
  assert.ok(!hung({ ...DEFAULT_LOOK, outfit: "meadow_dress" }, CATALOG, owned, inventory).includes("meadow_dress"));
});

test("everything that can hang has its own size", () => {
  for (const [id, [left, top, right, bottom]] of Object.entries(ITEM_BOX) as [string, readonly number[]][])
    assert.ok(left >= 0 && top >= 0 && right <= 1 && bottom <= 1 && right > left && bottom > top, id);
  for (const { id, slot } of CATALOG) if (slot === "outfit" || slot === "pants") assert.ok(id in ITEM_BOX, id);
});

test("clothes that reach the ground say what they hide", () => {
  assert.deepEqual(coveredNote("meadow_dress", "pants"), ["The dress is worn without pants.", "Pick pants to put your shirt back on."]);
  assert.deepEqual(coveredNote("overalls", "pants"), ["The overalls are worn without pants.", "Pick pants to put your shirt back on."]);
  assert.deepEqual(coveredNote("galaxy_coat", "shoes"), ["The coat covers your shoes.", "You’ll see them with another shirt."]);
  assert.equal(coveredNote("trail_jacket", "pants"), null);
  assert.equal(coveredNote("meadow_dress", "head"), null);
});
