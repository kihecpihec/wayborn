import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY_SHELF, putOnShelf, sameShelf, shelfOf, shelfThing, shelfWords } from "./progression/shelf.ts";

test("every kind of thing has its own words, and a badge says its season", () => {
  assert.deepEqual(["loopkeeper:1", "trial:triple_compass", "patch:125", "achievement:first_loop", "league:2:3"].map((key) => {
    const thing = shelfThing(key)!;
    return [thing.kind, thing.name, thing.detail];
  }), [
    ["symbol", "Loopkeeper", "Emblem"], ["symbol", "Triple compass", "Crest"], ["symbol", "Expedition 125", "Patch"],
    ["trophy", "First loop", "Achievement"], ["badge", "Gold", "League badge, Season 2"],
  ]);
});

test("a key this app doesn't know, a title, a frame or a broken badge is an empty spot and never a crash", () => {
  for (const key of [null, undefined, "", "loopkeeper:5", "loopkeeper:365", "achievement:toString", "achievement:new_one", "league:1:8", "league:1", "league::3", "pet:unicorn", "patch:"])
    assert.equal(shelfThing(key), null, String(key));
  assert.equal(shelfWords(["pet:dragon", null, null, null]), "Shelf, empty");
});

test("the shelf always has four spots, from a new server, an older one or none", () => {
  assert.deepEqual(shelfOf({ shelfSpots: [null, "loopkeeper:1", 7, null], shelf: ["wayfarer:1"] }), [null, "loopkeeper:1", null, null]);
  assert.deepEqual(shelfOf({ shelf: ["wayfarer:1", "loopkeeper:1"] }), ["wayfarer:1", "loopkeeper:1", null, null]);
  assert.deepEqual(shelfOf({ shelfSpots: ["a", "b", "c", "d", "e"] }), ["a", "b", "c", "d"]);
  assert.deepEqual([shelfOf(null), shelfOf({ shelf: "x" })], [EMPTY_SHELF, EMPTY_SHELF]);
});

test("a thing stands once: picking it for another spot swaps the two, and a spot can be emptied", () => {
  const shelf = ["loopkeeper:1", "wayfarer:1", null, null];
  assert.deepEqual(putOnShelf(shelf, 2, "patch:125"), ["loopkeeper:1", "wayfarer:1", "patch:125", null]);
  assert.deepEqual(putOnShelf(shelf, 1, "loopkeeper:1"), ["wayfarer:1", "loopkeeper:1", null, null]);
  assert.deepEqual(putOnShelf(shelf, 3, "loopkeeper:1"), [null, "wayfarer:1", null, "loopkeeper:1"]);
  assert.deepEqual(putOnShelf(shelf, 0, "loopkeeper:1"), shelf);
  assert.deepEqual(putOnShelf(shelf, 0, null), [null, "wayfarer:1", null, null]);
  assert.deepEqual(shelf, ["loopkeeper:1", "wayfarer:1", null, null], "the saved shelf is untouched");
  assert.ok(sameShelf(putOnShelf(putOnShelf(shelf, 1, "loopkeeper:1"), 0, "loopkeeper:1"), shelf));
});

test("a screen reader hears what stands there", () => {
  assert.equal(shelfWords(["loopkeeper:1", null, "league:1:2", "achievement:level_10"]), "On the shelf: Loopkeeper, Silver League badge, Season 1, Level 10");
});
