import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { test } from "node:test";
import {
  CHARACTER_OPTIONS, DEFAULT_CHARACTER, OPTION_NAMES, characterPalette, composeGrid, isCharacter, isDefaultCharacter,
  miniGrid, normalizeCharacter, portraitGrid, type Avatar,
} from "./avatar/character.ts";
import { CHARACTER_DATA } from "./avatar/characterData.generated.ts";
import { CLOTHES } from "./avatar/clothes.generated.ts";
import { crc32, encodePng } from "./avatar/png.ts";
import { HEADS, LOOKS, OUTFITS, PACKS } from "./avatar/appearance.ts";

type Golden = { look: Avatar & { facialHair: string }; grid: string[]; mini: string[] }[];
// The design script's own output (design/assets/cosmetics/source/character.py): it also refuses to run unless its
// default layers reproduce the approved sprite PNGs pixel for pixel.
const golden: Golden = JSON.parse(readFileSync(new URL("./avatar/characterGolden.generated.json", import.meta.url), "utf8"));

// Change 0059, approved on 24 December 2026: the top bun and the curls keep their shape under a hat, and a head without a
// hat is bare on the map too. clothes.test.ts compares both with the script that draws them now.
const reshaped = (look: Avatar) => ["bun", "curls"].includes(look.hair) && !["none", "founders_crown"].includes(look.head);

test("the runtime composer reproduces the design script for every golden appearance", () => {
  assert.ok(golden.length >= 460);
  let compared = 0;
  for (const { look, grid, mini } of golden) {
    const avatar = look as unknown as Avatar;
    if (reshaped(avatar)) continue;
    compared++;
    assert.deepEqual(composeGrid(avatar).map((row) => row.join("")), grid, JSON.stringify(look));
    if (avatar.head !== "none" && !["bun", "curls"].includes(avatar.hair)) assert.deepEqual(miniGrid(avatar).map((row) => row.join("")), mini, JSON.stringify(look));
  }
  assert.ok(compared >= 340, String(compared));
});

test("all 100 shipped looks are in the golden set with the default character, so existing players look the same", () => {
  const defaults = golden.filter(({ look }) => isDefaultCharacter(look as never));
  const keys = new Set(defaults.map(({ look }) => `${look.head}__${look.outfit}__${look.pack}`));
  for (const look of LOOKS) assert.ok(keys.has(`${look.head}__${look.outfit}__${look.pack}`), JSON.stringify(look));
  assert.equal(LOOKS.length, 100);
});

test("every option list matches the artwork data, with a name for each option", () => {
  const data = CHARACTER_DATA;
  assert.deepEqual([...CHARACTER_OPTIONS.skin].sort(), Object.keys(data.skins).sort());
  assert.deepEqual([...CHARACTER_OPTIONS.hair].sort(), [...Object.keys(data.hairs), ...Object.keys(CLOTHES.hairs)].sort());
  assert.deepEqual([...CHARACTER_OPTIONS.hairColour].sort(), Object.keys(data.hairColours).sort());
  assert.deepEqual([...CHARACTER_OPTIONS.eyes].sort(), Object.keys(data.eyeColours).sort());
  assert.deepEqual([...CHARACTER_OPTIONS.facialHair].sort(), Object.keys(data.facial).sort());
  assert.deepEqual([...CHARACTER_OPTIONS.detail].sort(), Object.keys(data.details).sort());
  assert.deepEqual([...CHARACTER_OPTIONS.base].sort(), Object.keys(data.bases).sort());
  assert.deepEqual([...HEADS].sort(), Object.keys(data.hats).filter((id) => HEADS.includes(id)).sort());
  assert.deepEqual([...OUTFITS].sort(), Object.keys(data.outfits).sort());
  assert.deepEqual([...PACKS].sort(), Object.keys(data.packs).sort());
  for (const key of Object.keys(CHARACTER_OPTIONS) as (keyof typeof CHARACTER_OPTIONS)[]) {
    for (const id of CHARACTER_OPTIONS[key]) assert.ok(OPTION_NAMES[key][id as never], `${key}/${id}`);
  }
  // The approved counts of the design: 6 skin tones, 8 hairstyles and the 13 of change 0060, 8 hair colours, 5 eye colours, 4 and 4.
  assert.deepEqual(
    [CHARACTER_OPTIONS.skin.length, CHARACTER_OPTIONS.hair.length, CHARACTER_OPTIONS.hairColour.length,
      CHARACTER_OPTIONS.eyes.length, CHARACTER_OPTIONS.facialHair.length, CHARACTER_OPTIONS.detail.length],
    [6, 21, 8, 5, 4, 4],
  );
});

test("unknown character values fall back to the shipped character option by option", () => {
  assert.deepEqual(normalizeCharacter(null), DEFAULT_CHARACTER);
  assert.deepEqual(normalizeCharacter({ base: "feminine", skin: "lilac", hair: "braids" }), { ...DEFAULT_CHARACTER, base: "feminine", hair: "braids" });
  assert.equal(isCharacter(DEFAULT_CHARACTER), true);
  assert.equal(isCharacter({ ...DEFAULT_CHARACTER, skin: "lilac" }), false);
});

test("facial hair and details are drawn on both bases; options never change the footprint", () => {
  for (const base of ["masculine", "feminine"] as const) {
    const bare = composeGrid({ ...DEFAULT_CHARACTER, base, head: "gold_cap", outfit: "trail_jacket", pack: "daypack" });
    const bearded = composeGrid({ ...DEFAULT_CHARACTER, base, facialHair: "beard", head: "gold_cap", outfit: "trail_jacket", pack: "daypack" });
    assert.notDeepEqual(bare, bearded, base);
    assert.equal(bare.length, 26);
    assert.ok(bare.every((row) => row.length === 21));
  }
});

test("the portrait is the head and shoulders of the full sprite", () => {
  const avatar: Avatar = { ...DEFAULT_CHARACTER, head: "founders_crown", outfit: "trail_jacket", pack: "daypack" };
  const full = composeGrid(avatar);
  assert.deepEqual(portraitGrid(avatar), full.slice(0, 17).map((row) => row.slice(2, 19)));
});

function decode(png: Uint8Array) {
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  const chunks: Record<string, Uint8Array> = {};
  let at = 8;
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  while (at < png.length) {
    const length = view.getUint32(at);
    const type = String.fromCharCode(...png.subarray(at + 4, at + 8));
    const body = png.subarray(at + 8, at + 8 + length);
    assert.equal(view.getUint32(at + 8 + length), crc32(png.subarray(at + 4, at + 8 + length)), `${type} checksum`);
    chunks[type] = body;
    at += 12 + length;
  }
  const head = new DataView(chunks.IHDR.buffer, chunks.IHDR.byteOffset);
  const width = head.getUint32(0);
  const height = head.getUint32(4);
  const raw = inflateSync(chunks.IDAT);
  return { width, height, raw, plte: chunks.PLTE, trns: chunks.tRNS };
}

test("the PNG writer produces a valid indexed image with a transparent background", () => {
  const grid = [[".", "a"], ["b", "."]];
  const { width, height, raw, plte, trns } = decode(encodePng(grid, { a: [1, 2, 3], b: [4, 5, 6] }, 3));
  assert.deepEqual([width, height, raw.length], [6, 6, 6 * 7]);
  assert.deepEqual([...trns], [0]);
  assert.deepEqual([...plte], [0, 0, 0, 1, 2, 3, 4, 5, 6]);
  const pixel = (x: number, y: number) => raw[y * 7 + 1 + x];
  assert.deepEqual([pixel(0, 0), pixel(2, 2), pixel(3, 0), pixel(5, 2), pixel(0, 3), pixel(2, 5), pixel(3, 3)], [0, 0, 1, 1, 2, 2, 0]);
});

test("a full-size sprite spans several stored blocks and still round-trips", () => {
  const avatar: Avatar = { ...DEFAULT_CHARACTER, head: "gold_cap", outfit: "trail_jacket", pack: "daypack" };
  const grid = composeGrid(avatar);
  const { width, height, raw } = decode(encodePng(grid, characterPalette(avatar), 16));
  assert.deepEqual([width, height], [336, 416]);
  assert.equal(raw.length, 416 * 337);
});
