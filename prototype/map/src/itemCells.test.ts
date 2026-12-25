import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { hangingCell, itemCells, itemHeight, itemWidth } from "./avatar/itemCells.ts";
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

test("everything that hangs fits its hook in the shop and clears its price", () => {
  for (const id of Object.keys(CLOTHES_DRAWN)) {
    assert.ok(itemWidth(id) * hangingCell(id) <= 95, id);
    assert.ok(itemHeight(id) * hangingCell(id) <= 56, id);
  }
});
