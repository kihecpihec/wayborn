import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { hangingCell, itemCells, itemHeight, itemWidth, onRail } from "./avatar/itemCells.ts";
import { CLOTHES_DRAWN } from "./avatar/clothes.generated.ts";

/** The width in a PNG header; the item art is drawn 12 px to an art pixel. */
const cells = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url)).readUInt32BE(16) / 12;

test("every item icon is drawn at its own number of art pixels", () => {
  let checked = 0;
  for (const source of ["avatar/spriteSources.generated.ts", "avatar/clothesSources.generated.ts", "showcase/sources.generated.ts"]) {
    const text = readFileSync(new URL(source, import.meta.url), "utf8");
    for (const [, id, file] of text.matchAll(/"?(\w+)"?: require\("\.\.\/\.\.\/(assets\/(?:ui|progression|clothes)\/items\/[^"]+)"\)/g)) {
      assert.equal(itemCells(id), cells(file), id);
      checked++;
    }
  }
  assert.ok(checked >= 50, `${checked} icons checked`);
});

test("two things hang on the tent's rail only when they fit beside each other, and what came off first", () => {
  assert.deepEqual(onRail(["gold_cap", "headscarf", "star_beanie"]), ["gold_cap", "headscarf"]);
  assert.deepEqual(onRail(["straw_hat", "gold_cap"]), ["straw_hat"], "the straw hat needs the rail to itself");
  assert.deepEqual(onRail(["gold_cap", "straw_hat", "headscarf"]), ["gold_cap", "headscarf"], "the next one that fits");
  assert.deepEqual(onRail(["glider_wings", "daypack"]), ["glider_wings"]);
  assert.deepEqual(onRail(["daypack", "lantern_pack"]), ["daypack", "lantern_pack"], "the older packs hang together as before");
  assert.deepEqual(onRail([]), []);
});

test("everything that hangs fits its hook in the shop and clears its price", () => {
  for (const id of Object.keys(CLOTHES_DRAWN)) {
    assert.ok(itemWidth(id) * hangingCell(id) <= 95, id);
    assert.ok(itemHeight(id) * hangingCell(id) <= 56, id);
  }
});
