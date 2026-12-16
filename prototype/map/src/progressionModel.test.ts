import assert from "node:assert/strict";
import { test } from "node:test";
import type { EconomyState } from "./economy/types.ts";
import {
  buildReceipt, entranceLead, idleEffects, ladder, mergeProgression, nextLevelReward, numberRanges, objective, receiptCounts, receiptTitle,
} from "./progression/model.ts";
import type { Grant, ProgressionView } from "./progression/types.ts";

const look = { head: "windrunner_hood", outfit: "meridian_mantle", pack: "northlight_pack" };
const saved = {
  styles: { meridian_mantle: { entrance: true, entranceAt: 100 }, northlight_pack: { entrance: true, entranceAt: 100 } },
  outfitAt: 50, headAt: 300, packAt: 200,
};

test("the most recently equipped eligible entrance leads, a preview overrides it and none stack", () => {
  // The hood was equipped last but its entrance is off, so it is not eligible.
  assert.equal(entranceLead(look, saved), "northlight_pack");
  assert.equal(entranceLead({ ...look, palettes: { northlight_pack: "aurora" } }, saved), "aurora");
  assert.equal(entranceLead(look, saved, "windrunner_hood"), "windrunner_hood");
  assert.equal(entranceLead(look, { ...saved, packAt: 100, outfitAt: 100 }), "meridian_mantle", "a tie goes to the outfit");
  assert.equal(entranceLead({ head: "gold_cap", outfit: "atlas_mantle", pack: "northlight_pack" }, { ...saved, outfitAt: 900 }), "atlas_mantle");
  assert.equal(entranceLead({ head: "gold_cap", outfit: "ranger_coat", pack: "daypack" }, saved), null);
  assert.deepEqual(idleEffects({ ...look, palettes: { meridian_mantle: "solstice" } }), ["solstice", "windrunner_hood", "northlight_pack"]);
  assert.deepEqual(idleEffects({ head: "gold_cap", outfit: "atlas_mantle", pack: "daypack" }), []);
});

let seq = 0;
const grant = (key: string, kind: Grant["kind"], ref: string, coins = 0, origin = "history"): Grant =>
  ({ seq: ++seq, key, kind, ref, coins, origin, grantedAt: 1 });

test("one receipt combines a batch with exact coins and counts equipment and backdrops apart", () => {
  const veteran = [
    grant("level:2:coins", "coins", "2", 5), grant("achievement:level_10", "coins", "10", 50), grant("level:100:coins", "coins", "100", 10),
    grant("item:field_satchel", "item", "field_satchel"), grant("item:atlas_mantle", "item", "atlas_mantle"),
    grant("backdrop:beacon", "backdrop", "beacon"),
  ];
  const receipt = buildReceipt(veteran)!;
  assert.deepEqual([receipt.coins, receipt.items.length, receipt.backdrops, receipt.compact], [65, 2, ["beacon"], false]);
  assert.equal(receipt.through, veteran.at(-1)!.seq);
  assert.equal(receiptTitle(receipt), "Your first 100 levels");
  assert.deepEqual(receiptCounts(receipt), ["2 new items", "1 backdrop"]);

  const sync = buildReceipt([5, 6, 7].map((n) => grant(`level:${n}:coins`, "coins", String(n), 5, "sync")))!;
  assert.deepEqual([sync.compact, sync.coins, receiptTitle(sync)], [true, 15, "Level 4 to 7"]);
  const day = buildReceipt([grant("pathfinder:20", "title", "pathfinder", 0, "adventure:x"), grant("backdrop:bloom", "backdrop", "bloom", 0, "adventure:x")])!;
  assert.equal(receiptTitle(day), "Day 20");
  assert.equal(buildReceipt([]), null, "a replay grants nothing and shows nothing");
  const climb = buildReceipt([grant("achievement:level_5", "coins", "level_5", 15, "sync"), grant("level:6:coins", "coins", "6", 5, "sync")])!;
  assert.deepEqual([climb.coins, climb.achievementCoins, climb.levels], [20, 15, [5, 6]], "achievement coins are told apart from level coins");
  assert.equal(numberRanges([9, 6, 7, 8, 11]), "6–9 and 11");
});

const state: EconomyState = {
  version: "economy-v1", serverNow: 1, wallet: { balance: 5 },
  appearance: { head: "gold_cap", outfit: "trail_jacket", pack: "daypack", base: "masculine", skin: "peach", hair: "crop",
    hairColour: "ink", eyes: "umber", facialHair: "none", detail: "none", updatedAt: 1 },
  catalog: [], inventory: [{ itemId: "gold_cap", source: "starter", acquiredAt: 1 }],
};

test("a server without progression or before activation leaves the released economy state untouched", () => {
  assert.equal(mergeProgression(state, null), state);
  assert.equal(mergeProgression(state, { status: "inactive" }), state);
  const active = mergeProgression(state, {
    status: "ok", appearance: { ...state.appearance, outfit: "atlas_mantle" }, items: [],
    inventory: [{ itemId: "atlas_mantle", source: "level", acquiredAt: 2 }],
  } as unknown as ProgressionView);
  assert.deepEqual([active.appearance.outfit, active.inventory.map((i) => i.itemId), active.wallet.balance],
    ["atlas_mantle", ["gold_cap", "atlas_mantle"], 5]);
});

test("the ladder, next level reward and pinned objective read the published schedules", () => {
  assert.deepEqual(ladder("pathfinder", 19).map((r) => r.state), ["earned", "earned", "next", "locked", "locked", "locked", "locked", "locked"]);
  assert.deepEqual(ladder("pathfinder", 365).slice(-2).map((r) => [r.days, r.state]), [[365, "earned"], [730, "next"]]);
  assert.deepEqual([nextLevelReward(19).name, nextLevelReward(100).name, nextLevelReward(125).name], ["Ridgeline jacket", "Expedition 125", "Expedition 150"]);
  const view = { days: { loopkeeper: 25, pathfinder: 0, wayfarer: 0 }, honors: [] };
  assert.deepEqual([objective("loopkeeper:20", view)?.done, objective("loopkeeper:20", view)?.value], [true, 20], "a reached pin stays readable");
  assert.equal(objective("walker:20", view), null);
});
