// The character people see (change 0062): the approved design script's own drawings, and what the new face and body are for.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CLOTHES_OUTFITS, EARNED_OUTFITS, OUTFITS, normalizeAvatar } from "./avatar/appearance.ts";
import { CHARACTER_OPTIONS, MOTION, characterPalette, composeGrid, contrastRatio, miniGrid, type Avatar } from "./avatar/character.ts";
import { colourDistance, faceGrid, person, portraitGrid, type Person } from "./avatar/person.ts";
import type { Rgb } from "./avatar/png.ts";

const golden = JSON.parse(readFileSync(new URL("./avatar/personGolden.generated.json", import.meta.url), "utf8")) as { look: Avatar; drawn: string; rows?: string[] }[];
const hex = (n: number) => n.toString(16).padStart(2, "0");
const colours = ({ grid, palette }: Person) => grid.map((row) => row.map((key) => palette[key]?.map(hex).join("") ?? "------").join(""));
function checksum(rows: readonly string[]): string {
  let value = 0x811c9dc5;
  for (const row of rows) for (const char of row) value = Math.imul(value ^ char.charCodeAt(0), 0x01000193) >>> 0;
  return value.toString(16).padStart(8, "0");
}
const avatar = (over: Partial<Avatar> = {}) => normalizeAvatar({ head: "none", outfit: "trail_jacket", pack: "daypack", ...over });
const at = (drawn: Person, row: number, column: number): Rgb => drawn.palette[drawn.grid[row][column]];

test("COSMETIC-18: the app draws every look exactly as the approved design script", () => {
  assert.ok(golden.length > 350);
  for (const { look, drawn, rows } of golden) {
    const made = colours(person(normalizeAvatar(look)));
    if (rows) assert.deepEqual(made, rows, JSON.stringify(look));
    assert.equal(checksum(made), drawn, JSON.stringify(look));
  }
  // The set covers every option of the face, both bases, every skin and every hair colour.
  for (const key of ["base", "skin", "hair", "hairColour", "eyes", "facialHair", "detail"] as const)
    assert.deepEqual([...new Set(golden.map(({ look }) => look[key]))].sort(), [...CHARACTER_OPTIONS[key]].sort(), key);
});

test("COSMETIC-19: every face smiles, and a beard stands out from every skin in every hair colour", () => {
  for (const base of CHARACTER_OPTIONS.base) for (const skin of CHARACTER_OPTIONS.skin) for (const hairColour of CHARACTER_OPTIONS.hairColour) {
    const own = characterPalette(avatar({ skin, hairColour })).s;
    for (const facialHair of CHARACTER_OPTIONS.facialHair) {
      const drawn = person(avatar({ base, skin, hairColour, facialHair }));
      const where = `${base}, ${skin}, ${hairColour}, ${facialHair}`;
      // Three cells of open mouth over a tongue, or of teeth in a beard, that show against what is beside them.
      const mouth = [9, 10, 11].map((column) => at(drawn, 14, column));
      for (const cell of mouth) assert.deepEqual(cell, mouth[0], where);
      for (const beside of [at(drawn, 14, 8), at(drawn, 14, 12)]) assert.ok(colourDistance(mouth[0], beside) >= 12, `${where}: the smile vanishes`);
      if (facialHair === "beard") assert.deepEqual(mouth[0], [255, 250, 242], where);
      else assert.ok(colourDistance(at(drawn, 15, 10), at(drawn, 15, 9)) >= 12, `${where}: the tongue vanishes`);
    }
    const bearded = person(avatar({ base, skin, hairColour, facialHair: "beard" }));
    // Under the nose, on the jaw and under the mouth.
    for (const [row, column] of [[13, 10], [14, 7], [14, 13], [15, 12]]) assert.ok(contrastRatio(at(bearded, row, column), own) >= 1.75, `${hairColour} beard on ${skin} at ${row}, ${column}`);
  }
});

test("COSMETIC-19: freckles and blush never touch the mouth, and the two bodies look different", () => {
  const near = (drawn: Person, row: number, column: number) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => drawn.grid[row + y][column + x]));
  for (const base of CHARACTER_OPTIONS.base) for (const skin of CHARACTER_OPTIONS.skin) for (const hair of CHARACTER_OPTIONS.hair) for (const detail of ["freckles", "blush"] as const) {
    const drawn = person(avatar({ base, skin, hair, detail }));
    let marks = 0;
    drawn.grid.slice(0, 16).forEach((row, j) => row.forEach((key, i) => {
      if (key !== "freckle" && key !== "blush") return;
      marks++;
      for (const beside of near(drawn, j, i)) assert.ok(!["open", "lips", "tongue", "teeth"].includes(beside), `${base} ${hair} ${detail}: a mark at ${j}, ${i} touches the mouth`);
    }));
    assert.ok(marks >= 2, `${base} ${hair}: ${detail} cannot be seen`);
  }
  for (const facialHair of CHARACTER_OPTIONS.facialHair) for (const skin of CHARACTER_OPTIONS.skin)
    assert.notDeepEqual(colours(person(avatar({ base: "feminine", skin, facialHair }))), colours(person(avatar({ base: "masculine", skin, facialHair }))), `${facialHair} on ${skin}`);
});

test("COSMETIC-19: every beard and detail looks different from the others in the round face", () => {
  const face = (over: Partial<Avatar>) => { const drawn = person(avatar(over)); return colours({ ...drawn, grid: faceGrid(drawn) }).join("\n"); };
  for (const base of CHARACTER_OPTIONS.base) for (const skin of CHARACTER_OPTIONS.skin) {
    const seen = [...CHARACTER_OPTIONS.facialHair.map((facialHair) => face({ base, skin, facialHair })), ...CHARACTER_OPTIONS.detail.slice(1).map((detail) => face({ base, skin, detail }))];
    assert.equal(new Set(seen).size, seen.length, `${base} ${skin}`);
  }
});

test("COSMETIC-20: no clothes read as skin where they touch it, on any skin", () => {
  for (const outfit of [...OUTFITS, ...EARNED_OUTFITS, ...CLOTHES_OUTFITS]) for (const skin of CHARACTER_OPTIONS.skin) {
    const look = avatar({ outfit, skin });
    const drawn = person(look);
    for (let j = 16; j < 30; j++) for (let i = 0; i < 21; i++) {
      if (!["s", "k"].includes(drawn.grid[j][i])) continue;
      for (const [y, x] of [[j, i + 1], [j, i - 1], [j + 1, i], [j - 1, i]]) {
        const key = drawn.grid[y]?.[x];
        if (y < 16 || !key || ["s", "k", "O", "."].includes(key) || !drawn.palette[key]) continue;
        assert.ok(colourDistance(drawn.palette[key], drawn.palette[drawn.grid[j][i]]) >= 20, `${outfit} on ${skin} at ${y}, ${x}`);
      }
    }
  }
});

test("COSMETIC-20: the Duster coat is deep teal on the character and on the Map", () => {
  const look = avatar({ outfit: "duster" });
  const teal = [38, 92, 96];
  assert.deepEqual(at(person(look), 18, 5), teal);
  const palette = characterPalette(look);
  assert.ok(miniGrid(look).flat().some((key) => palette[key]?.join() === teal.join()));
  assert.ok(!composeGrid(look).slice(15).flat().some((key) => palette[key]?.join() === "140,86,56"), "no brown is left");
});

test("COSMETIC-18: the body is 21 by 30, its feet on the last row, with portraits cut from the same drawing", () => {
  for (const { look } of golden) {
    const drawn = person(normalizeAvatar(look));
    assert.deepEqual([drawn.grid.length, drawn.grid[0].length], [30, 21]);
    assert.ok(drawn.grid[29].includes("O"), "feet on the ground");
    assert.deepEqual([faceGrid(drawn).length, faceGrid(drawn)[0].length], [13, 13]);
    assert.deepEqual([portraitGrid(drawn).length, portraitGrid(drawn)[0].length], [17, 17]);
  }
});

test("COSMETIC-18: every sheet of moving clothes has room for the taller body, and the held pieces stay on it", () => {
  for (const [id, motion] of Object.entries(MOTION)) for (const side of ["back", "front"] as const) {
    if (!motion![side]) continue;
    const png = readFileSync(new URL(`../assets/clothes/motion/${id}-${side}.png`, import.meta.url));
    const cell = png.readUInt32BE(16) / motion!.columns / 43;
    assert.ok(Number.isInteger(cell), id);
    assert.equal(png.readUInt32BE(20), Math.ceil(motion!.frames / motion!.columns) * 42 * cell, `${id} ${side}`);
    for (const [x, y, keys] of motion![`${side}Still`] ?? []) assert.ok(y >= 0 && y < 30 && x >= 0 && x + keys.length <= 21, `${id} ${side}`);
  }
  // The flames of the Spark runners burn at the feet, and the lantern's pole stands on the ground.
  assert.ok(MOTION.spark_runner!.frontStill!.some(([, y]) => y >= 28));
  assert.ok(MOTION.firefly_lantern!.frontStill!.concat(MOTION.firefly_lantern!.backStill ?? []).some(([, y]) => y >= 28));
});
