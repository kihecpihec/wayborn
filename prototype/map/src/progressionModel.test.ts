import assert from "node:assert/strict";
import { test } from "node:test";
import type { EconomyState } from "./economy/types.ts";
import {
  buildReceipt, comparison, crestRows, dailyGoalsClosed, dayName, entranceLead, idleEffects, ladder, lateDay, levelStory, levelUnlock, framePath,
  mergeProgression, nextLevelReward, numberRanges, objective, receiptCounts, receiptTitle, titleName,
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

const DAY = 86_400_000;
// 2026-12-14 is a Monday.
const monday = Date.UTC(2026, 11, 14) / DAY;

test("a signature piece earned on day 20 titles its receipt by the day, although it is an equipment grant", () => {
  const receipt = buildReceipt([grant("pathfinder:20", "item", "northlight_pack", 0, "adventure:a")])!;
  assert.deepEqual([receiptTitle(receipt), receipt.paths, receipt.days, receipt.items], ["Day 20", ["pathfinder"], 20, ["northlight_pack"]]);
});

test("a confirmation is late only when every grant belongs to one earlier UTC day", () => {
  const from = (finished: number, granted: number): Grant => ({ ...grant("pathfinder:20", "item", "northlight_pack"), finishedAt: finished, grantedAt: granted });
  assert.equal(lateDay([from(monday * DAY + DAY - 1, (monday + 1) * DAY)]), monday, "a minute before midnight, synced after it");
  assert.equal(lateDay([from(monday * DAY, monday * DAY + DAY - 1)]), null, "the same date is not late");
  assert.equal(lateDay([from(monday * DAY, (monday + 2) * DAY), from((monday + 1) * DAY, (monday + 2) * DAY)]), null, "two days are not one");
  assert.equal(lateDay([grant("level:6:coins", "coins", "6", 5, "goal:x:1")]), null);
  const run = { ...from(monday * DAY, (monday + 1) * DAY), mode: "run" as const };
  assert.equal(buildReceipt([run])!.word, "run");
  assert.equal(buildReceipt([run, { ...run, seq: 999, mode: "walk" }])!.word, "adventure", "a mixed day names neither");
  assert.deepEqual([dayName(monday, monday + 1), dayName(monday, monday + 6), dayName(monday, monday + 7)], ["Monday", "Monday", "14 December"]);
  // A daily goal can be collected until a day after its date ends.
  assert.deepEqual([dailyGoalsClosed(monday, (monday + 2) * DAY - 1), dailyGoalsClosed(monday, (monday + 2) * DAY)], [false, true]);
});

test("a level replay says only what its grant records", () => {
  const item = { ...grant("item:ridgeline_jacket", "item", "ridgeline_jacket", 0, "adventure:a"), mode: "walk" as const };
  const patch = grant("patch:125", "patch", "125", 0, "history");
  assert.equal(levelUnlock(20, [patch, item]), item);
  assert.equal(levelUnlock(125, [patch, item]), patch);
  assert.equal(levelUnlock(21, [patch, item]), undefined);
  assert.equal(levelStory(20, item), "You reached level 20 on this walk.");
  assert.equal(levelStory(20, { ...item, mode: "cycle" }), "You reached level 20 on this ride.");
  assert.equal(levelStory(125, patch), "You reached level 125 on earlier adventures.");
  assert.equal(levelStory(20, grant("item:ridgeline_jacket", "item", "ridgeline_jacket", 0, "goal:g:1")), "You reached level 20 by collecting a goal.");
  assert.equal(levelStory(20, undefined), "You reached level 20.");
});

test("the earned crest shows what its one adventure did", () => {
  const crest = { mode: "walk" as const, finishedAt: 1, distanceM: 3_200, newPlaces: 0, revisits: 100, takenCells: 0, guildProtected: 0 };
  assert.deepEqual(crestRows(crest), { distance: "3.2 km walk", places: "20 places", placesDetail: "100 revisits", loop: "Closed on ground you already held" });
  const taken = crestRows({ ...crest, mode: "run", distanceM: 4_000, newPlaces: 18, revisits: 14, takenCells: 3 });
  assert.deepEqual(taken, { distance: "4.0 km run", places: "20 places", placesDetail: "18 new places · 14 revisits", loop: "Closed and claimed new ground" });
});

test("two walks are compared only when they moved a path and neither met the trial", () => {
  const walk = (hour: number, distanceM: number, places: number, loop: boolean) =>
    ({ mode: "walk" as const, finishedAt: new Date(2026, 11, 14, hour).getTime(), distanceM, places, loop, trialMet: false });
  const today = { day: monday, places: 20, effortM: 3_200, loop: true, paths: ["loopkeeper" as const, "pathfinder" as const, "wayfarer" as const],
    adventures: [walk(8, 1_800, 12, true), walk(19, 1_400, 8, false)] };
  const result = comparison({ today, honors: [] })!;
  assert.equal(result.title, "Three paths advanced");
  assert.equal(result.body, "Triple compass needs all three feats in the same adventure.");
  assert.deepEqual(result.rows.map((row) => [row.title, row.distance, row.detail]),
    // design/journeys 16: "Morning walk".
    [["Morning walk", "1.8 km", "12 places · 1 loop"], ["Evening walk", "1.4 km", "8 places · No loop"]]);
  assert.equal(comparison({ today, honors: ["trial:triple_compass"] }), null, "nothing to explain once earned");
  assert.equal(comparison({ today: { ...today, paths: [] }, honors: [] }), null);
  assert.equal(comparison({ today: { ...today, adventures: [walk(8, 3_000, 20, true)] }, honors: [] }), null);
});

test("a title and a frame are shown only when this app knows them", () => {
  assert.equal(titleName("loopkeeper:5"), "Loopkeeper");
  assert.equal(titleName("wayfarer:200"), "Veteran Wayfarer");
  for (const key of [null, undefined, "", "loopkeeper:1", "loopkeeper:365", "duelist:5"]) assert.equal(titleName(key), null);
  assert.equal(framePath("pathfinder:365"), "pathfinder");
  assert.equal(framePath("pathfinder:1095"), "pathfinder");
  for (const key of [null, undefined, 365, "pathfinder:0", "pathfinder:200", "duelist:365"]) assert.equal(framePath(key), null);
});
