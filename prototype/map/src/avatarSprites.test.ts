import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { inflateSync } from "node:zlib";
import { DEFAULT_LOOK, HEADS, isLook, LOOKS, lookKey, normalizeLook, OUTFITS, PACKS } from "./avatar/appearance.ts";
import { DEFAULT_CHARACTER, characterPalette, composeGrid, miniGrid } from "./avatar/character.ts";
import { person } from "./avatar/person.ts";
import { encodePng } from "./avatar/png.ts";
import { miniDataUris } from "./avatar/miniDataUris.generated.ts";
import { locationMessage } from "./map/mapMessages.ts";
import { worldPresenceSprite } from "./map/mapSprites.ts";

const file = (path: string) => readFileSync(new URL(path, import.meta.url));
const SIGNATURE = "89504e470d0a1a0a";

/** RGBA pixels of a non-interlaced 8-bit RGBA or 1/2/4/8-bit palette PNG. */
function pixels(png: Buffer) {
  assert.equal(png.subarray(0, 8).toString("hex"), SIGNATURE);
  const chunks: Record<string, Buffer[]> = {};
  for (let at = 8; at < png.length; at += png.readUInt32BE(at) + 12)
    (chunks[png.toString("latin1", at + 4, at + 8)] ??= []).push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));
  const [header] = chunks.IHDR;
  const width = header.readUInt32BE(0), height = header.readUInt32BE(4), depth = header[8], type = header[9];
  assert.ok((type === 3 || (type === 6 && depth === 8)) && header[12] === 0, "unsupported PNG layout");
  const bpp = type === 6 ? 4 : 1;
  const stride = Math.ceil((width * (type === 6 ? 32 : depth)) / 8);
  const raw = inflateSync(Buffer.concat(chunks.IDAT));
  const lines = Buffer.alloc(stride * height);
  const out = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? lines[y * stride + x - bpp] : 0;
      const b = y ? lines[(y - 1) * stride + x] : 0;
      const c = x >= bpp && y ? lines[(y - 1) * stride + x - bpp] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      lines[y * stride + x] = raw[y * (stride + 1) + 1 + x] + [0, a, b, (a + b) >> 1, paeth][filter];
    }
    for (let x = 0; x < width; x++) {
      const target = (y * width + x) * 4;
      if (type === 6) lines.copy(out, target, y * stride + x * 4, y * stride + x * 4 + 4);
      else {
        const shift = 8 - depth - ((x * depth) % 8);
        const index = (lines[y * stride + ((x * depth) >> 3)] >> shift) & ((1 << depth) - 1);
        chunks.PLTE[0].copy(out, target, index * 3, index * 3 + 3);
        out[target + 3] = chunks.tRNS?.[0][index] ?? 255;
      }
      if (!out[target + 3]) out.fill(0, target, target + 4); // colour of a clear pixel is irrelevant
    }
  }
  return { width, height, data: out };
}

type Image = ReturnType<typeof pixels>;
/**
 * Compares two decoded images without assert.deepEqual: on a mismatch, deepEqual of two 560 KB buffers builds a failure
 * diff that exhausted memory (tens of GiB). This reports the first differing pixel instead.
 */
function assertSamePixels(actual: Image, expected: Image, label: string) {
  assert.deepEqual([actual.width, actual.height], [expected.width, expected.height], `${label}: size`);
  if (actual.data.equals(expected.data)) return;
  const at = actual.data.findIndex((byte, k) => byte !== expected.data[k]);
  const pixel = Math.floor(at / 4);
  assert.fail(`${label}: first difference at x=${pixel % actual.width}, y=${Math.floor(pixel / actual.width)}`);
}

test("every one of the 100 looks has its large and mini PNG and a matching data URI", () => {
  assert.equal(HEADS.length * OUTFITS.length * PACKS.length, 100);
  assert.equal(new Set(LOOKS.map(lookKey)).size, 100);
  assert.deepEqual(Object.keys(miniDataUris).sort(), LOOKS.map(lookKey).sort());
  for (const look of LOOKS) {
    const key = lookKey(look);
    const large = file(`../assets/ui/avatar/large/${key}.png`);
    const mini = file(`../assets/ui/avatar/mini/${key}.png`);
    for (const png of [large, mini]) assert.equal(png.subarray(0, 8).toString("hex"), SIGNATURE, key);
    assert.deepEqual([large.readUInt32BE(16), large.readUInt32BE(20)], [336, 480], key);
    assert.deepEqual([mini.readUInt32BE(16), mini.readUInt32BE(20)], [130, 150], key);
    assert.equal(miniDataUris[key], `data:image/png;base64,${mini.toString("base64")}`, key);
  }
});

test("the default look is pixel-identical to the approved design exports", () => {
  const key = lookKey(DEFAULT_LOOK);
  const approved = (name: string) => pixels(file(`../../../design/assets/cosmetics/${name}.png`));
  assertSamePixels(pixels(file(`../assets/ui/avatar/mini/${key}.png`)), approved("mini-default"), "mini-default");
  // The large export is the layers the taller body starts from (change 0062).
  const layers = encodePng(composeGrid({ ...DEFAULT_CHARACTER, ...DEFAULT_LOOK }), characterPalette(DEFAULT_CHARACTER), 16);
  assertSamePixels(pixels(Buffer.from(layers)), approved("char-default"), "char-default");
  assert.equal(miniDataUris[key], worldPresenceSprite);
});

test("unknown cosmetic ids fall back to the default slot by slot", () => {
  assert.deepEqual(normalizeLook(undefined), DEFAULT_LOOK);
  assert.deepEqual(normalizeLook("ranger_hat"), DEFAULT_LOOK);
  assert.deepEqual(normalizeLook({ head: "ranger_hat", outfit: "toString", pack: 3 }), {
    head: "ranger_hat", outfit: "trail_jacket", pants: "khaki_pants", shoes: "trail_boots", pack: "daypack",
  });
  assert.equal(isLook(DEFAULT_LOOK), true);
  assert.equal(isLook({ ...DEFAULT_LOOK, pack: "gold_cap" }), false);
  assert.equal(isLook(null), false);
});

test("the location message carries the chosen look and only its sprite", () => {
  const base = { point: null, path: [], recenter: 0, pixel: true };
  const look = { ...DEFAULT_LOOK, head: "straw_hat", outfit: "star_coat", pack: "lantern_pack" };
  const message = locationMessage({ ...base, look });
  assert.equal(message.look, "straw_hat__star_coat__lantern_pack");
  assert.equal(message.sprite, miniDataUris["straw_hat__star_coat__lantern_pack"]);
  assert.notEqual(message.sprite, worldPresenceSprite);
  assert.equal(locationMessage(base).sprite, worldPresenceSprite);
});

test("the run-time composer redraws all 100 shipped sprites pixel for pixel with the default character", () => {
  for (const look of LOOKS) {
    const key = lookKey(look);
    const avatar = { ...DEFAULT_CHARACTER, ...look };
    const drawn = person(avatar);
    for (const [folder, grid, palette, scale] of [["large", drawn.grid, drawn.palette, 16], ["mini", miniGrid(avatar), characterPalette(avatar), 10]] as const) {
      const made = pixels(Buffer.from(encodePng(grid, palette, scale)));
      assertSamePixels(made, pixels(file(`../assets/ui/avatar/${folder}/${key}.png`)), `${folder} ${key}`);
    }
  }
});
