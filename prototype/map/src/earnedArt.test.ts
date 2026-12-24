import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { EARNED_HEADS, EARNED_OUTFITS, EARNED_PACKS, avatarKey, normalizeAvatar } from "./avatar/appearance.ts";
import { characterPalette, composeGrid, miniGrid, type Avatar } from "./avatar/character.ts";
import { isShipped } from "./avatar/spriteUris.ts";

// The expected pixels are the design script's own output (design/m10-1/atelier.py), written by
// tools/buildProgressionArt.py, which first checks that script against the approved PNGs.
type Golden = { look: Avatar; large: string[]; mini: string[] }[];
const golden: Golden = JSON.parse(readFileSync(new URL("./avatar/earnedGolden.generated.json", import.meta.url), "utf8"));

const hex = (grid: string[][], avatar: Avatar) => {
  const palette = characterPalette(avatar);
  return grid.map((row) => row.map((key) => palette[key]?.map((v) => v.toString(16).padStart(2, "0")).join("") ?? "------").join(""));
};

test("the app composes every new item and palette exactly like the approved art", () => {
  assert.equal(golden.length, 38);
  const drawn = new Set<string>();
  for (const { look, large, mini } of golden) {
    const avatar = normalizeAvatar(look);
    // The top bun and the curls have their own shape under a hat since change 0060: clothes.test.ts compares them.
    if (!["bun", "curls"].includes(avatar.hair)) {
      assert.deepEqual(hex(composeGrid(avatar), avatar), large, JSON.stringify(look));
      assert.deepEqual(hex(miniGrid(avatar), avatar), mini, JSON.stringify(look));
    }
    for (const id of [avatar.head, avatar.outfit, avatar.pack]) drawn.add(avatar.palettes?.[id] ?? id);
  }
  for (const id of [...EARNED_HEADS, ...EARNED_OUTFITS, ...EARNED_PACKS, "solstice", "aurora", "jetstream"]) assert.ok(drawn.has(id), id);
});

test("new pieces are never mistaken for a shipped sprite, and a palette only applies to its own worn item", () => {
  for (const look of [{ head: "ridgeline_hat" }, { outfit: "atlas_mantle" }, { pack: "field_satchel" }]) {
    assert.equal(isShipped(normalizeAvatar(look)), false, JSON.stringify(look));
  }
  const plain = normalizeAvatar({ outfit: "meridian_mantle" });
  const styled = normalizeAvatar({ outfit: "meridian_mantle", palettes: { meridian_mantle: "solstice" } });
  assert.notEqual(avatarKey(plain), avatarKey(styled));
  assert.equal(normalizeAvatar({ outfit: "ranger_coat", palettes: { meridian_mantle: "solstice", ranger_coat: "aurora" } }).palettes, undefined);
});
