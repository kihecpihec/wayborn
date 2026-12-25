// The clothes of change 0060: the app draws exactly what the approved design scripts draw.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CLOTHES_HEADS, CLOTHES_OUTFITS, CLOTHES_PACKS, PANTS, SHOES, normalizeAvatar } from "./avatar/appearance.ts";
import { HAIRS, HAIR_GROUPS, MOTION, characterPalette, composeGrid, miniGrid, type Avatar } from "./avatar/character.ts";
import { CLOTHES_CELLS } from "./avatar/clothes.generated.ts";
import { mapFrames } from "./avatar/mapFrames.ts";
import { spoken } from "./economy/stall.ts";

const golden = JSON.parse(readFileSync(new URL("./avatar/clothesGolden.generated.json", import.meta.url), "utf8")) as {
  looks: string[][]; map: [string, number, ...string[]][];
};
const hex = (n: number) => n.toString(16).padStart(2, "0");
function checksum(grid: readonly (readonly string[])[], avatar: Avatar): string {
  const palette = characterPalette(avatar);
  let value = 0x811c9dc5;
  for (const row of grid) for (const key of row) for (const char of palette[key]?.map(hex).join("") ?? "------")
    value = Math.imul(value ^ char.charCodeAt(0), 0x01000193) >>> 0;
  return value.toString(16).padStart(8, "0");
}

test("COSMETIC-11: every hairstyle, hat and outfit is drawn as approved, on the character and on the map", () => {
  assert.ok(golden.looks.length > 350);
  for (const [hair, head, outfit, pack, base, skin, hairColour, large, mini] of golden.looks) {
    const avatar = normalizeAvatar({ hair, head, outfit, pack, base, skin, hairColour });
    const where = `${hair}, ${head}, ${outfit}, ${pack}, ${base}`;
    assert.deepEqual([avatar.hair, avatar.head, avatar.outfit, avatar.pack], [hair, head, outfit, pack], where);
    assert.equal(checksum(composeGrid(avatar), avatar), large, where);
    assert.equal(checksum(miniGrid(avatar), avatar), mini, `${where} on the map`);
  }
});

test("COSMETIC-12: every frame of a moving piece is the approved one on the map", () => {
  for (const [piece, frame, hair, head, outfit, base, skin, hairColour, expected] of golden.map) {
    const slot = MOTION[piece]!.slot;
    const avatar = normalizeAvatar({ hair, head, outfit, base, skin, hairColour, pack: "daypack", [slot]: piece });
    const { frames, ms } = mapFrames(avatar, piece === "wind_cape" ? 100 : 200);
    assert.equal(ms * frames.length, MOTION[piece]!.ms * MOTION[piece]!.frames, piece);
    assert.equal(checksum(frames[frame], avatar), expected, `${piece} ${frame}`);
  }
});

test("the wardrobe's groups hold every hairstyle once, and every new thing has its picture", () => {
  assert.deepEqual(Object.values(HAIR_GROUPS).flat(), [...HAIRS]);
  assert.equal(HAIRS.length, 21);
  assert.deepEqual([...CLOTHES_HEADS, ...CLOTHES_OUTFITS, ...PANTS, ...SHOES, ...CLOTHES_PACKS].sort(), Object.keys(CLOTHES_CELLS).sort());
});

test("COSMETIC-14: the shopkeeper can say every new description in three short lines", () => {
  const migration = readFileSync(new URL("../../../supabase/migrations/202701060001_clothes.sql", import.meta.url), "utf8");
  const said = [...migration.matchAll(/^ {2}\('(\w+)', '(?:head|outfit|pack)', '[^']+', '([^']+)', \d+, 'shop'/gm)];
  assert.equal(said.length, 12);
  for (const [, id, text] of said) {
    const lines = spoken(text).split("\n");
    assert.ok(lines.length <= 3 && lines.every((line) => line.length <= 17), `${id}: ${lines.join(" / ")}`);
  }
});
