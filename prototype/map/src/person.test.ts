// The character people see (change 0062): the approved design script's own drawings, and what the new face and body are for.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CLOTHES_OUTFITS, EARNED_OUTFITS, EARNED_PACKS, OUTFITS, PACKS, PANTS, SHOES, coversPants, coversShoes, isOnePiece, lookKey, normalizeAvatar, putOn, wears, withChanges } from "./avatar/appearance.ts";
import { CHARACTER_OPTIONS, FACES, MOTION, characterPalette, composeGrid, contrastRatio, mapGrid, miniGrid, ownPants, ownShoes, type Avatar } from "./avatar/character.ts";
import { colourDistance, faceGrid, person, portraitGrid, type Person } from "./avatar/person.ts";
import type { Rgb } from "./avatar/png.ts";

const golden = JSON.parse(readFileSync(new URL("./avatar/personGolden.generated.json", import.meta.url), "utf8")) as { look: Avatar; drawn: string; behind?: boolean; rows?: string[] }[];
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
  for (const { look, drawn, behind, rows } of golden) {
    const avatar = normalizeAvatar(look);
    for (const [key, value] of Object.entries(look)) assert.equal(avatar[key as keyof Avatar], value);
    const made = colours(person(avatar, { behind }));
    if (rows) assert.deepEqual(made, rows, JSON.stringify(look));
    assert.equal(checksum(made), drawn, JSON.stringify(look));
  }
  // The set covers every option of the face, both bases, every skin and every hair colour.
  for (const key of ["base", "skin", "hair", "hairColour", "eyes", "facialHair", "detail", "face"] as const)
    assert.deepEqual([...new Set(golden.map(({ look }) => look[key]))].sort(), [...CHARACTER_OPTIONS[key]].sort(), key);
  for (const [key, all] of Object.entries({ pants: PANTS, shoes: SHOES })) for (const behind of [undefined, true])
    assert.deepEqual([...new Set(golden.filter((entry) => entry.behind === behind).map(({ look }) => look[key as "pants" | "shoes"]))].sort(), [...all].sort(), key);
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
  // The flames of the Spark shoes burn at the feet, and the lantern's pole stands on the ground.
  assert.ok(MOTION.spark_shoes!.frontStill!.some(([, y]) => y >= 28));
  assert.ok(MOTION.firefly_lantern!.frontStill!.concat(MOTION.firefly_lantern!.backStill ?? []).some(([, y]) => y >= 28));
});

const ALL_OUTFITS = [...OUTFITS, ...EARNED_OUTFITS, ...CLOTHES_OUTFITS];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

test("COSMETIC-21: a look from before the pieces wears its outfit's own pants and shoes, and others look different", () => {
  for (const outfit of ALL_OUTFITS) {
    const before = avatar({ outfit });
    assert.deepEqual([before.pants, before.shoes], [ownPants(outfit), ownShoes(outfit)], outfit);
    // The marker of a look with its own pieces is the design script's own (COSMETIC-11 compares its pixels).
    assert.ok(same(mapGrid(before), mapGrid({ ...before })));
    for (const [slot, all, covered] of [["pants", PANTS, coversPants(outfit)], ["shoes", SHOES, coversShoes(outfit)]] as const) {
      for (const id of all) {
        const other = { ...before, [slot]: id };
        const where = `${outfit} with ${id}`;
        const [large, small] = [colours(person(other)), mapGrid(other)];
        assert.deepEqual([small.length, small[0].length], [15, 13], where);
        const worn = covered || id === before[slot];
        assert.equal(same(large, colours(person(before))), worn, where);
        // At the marker's size the Map poncho reaches the shoes, so its pants don't show there.
        const hidden = slot === "pants" && outfit === "map_poncho";
        assert.equal(same(small, mapGrid(before)), worn || hidden, `${where} on the Map`);
      }
    }
  }
});

test("COSMETIC-22: a one-piece looks the same with any pants, and what reaches the ground hides the shoes", () => {
  assert.deepEqual(ALL_OUTFITS.filter(isOnePiece).sort(), ["meadow_dress", "overalls", "starlight_gown"]);
  for (const behind of [false, true]) {
    for (const outfit of ALL_OUTFITS.filter(isOnePiece)) for (const pants of PANTS)
      assert.deepEqual(colours(person(avatar({ outfit, pants }), { behind })), colours(person(avatar({ outfit }), { behind })), `${outfit} over ${pants}`);
    for (const outfit of ["starlight_gown", "galaxy_coat"]) for (const shoes of SHOES)
      assert.deepEqual(colours(person(avatar({ outfit, shoes }), { behind: false })), colours(person(avatar({ outfit }), { behind: false })), `${outfit} over ${shoes}`);
  }
});

test("COSMETIC-23: twelve faces differ in the round portrait, nothing touches the mouth, and the clothes stay", () => {
  assert.equal(FACES.length, 12);
  const MOUTH = ["open", "lips", "tongue", "teeth", "mouth", "corner"];
  for (const base of CHARACTER_OPTIONS.base) for (const skin of CHARACTER_OPTIONS.skin) for (const facialHair of CHARACTER_OPTIONS.facialHair) for (const detail of CHARACTER_OPTIONS.detail) {
    const seen = new Set<string>();
    let clothes: string | undefined;
    for (const face of FACES) {
      const drawn = person(avatar({ base, skin, facialHair, detail, face, hair: "bob" }));
      const where = `${base}, ${skin}, ${facialHair}, ${detail}, ${face}`;
      seen.add(colours({ ...drawn, grid: faceGrid(drawn) }).join());
      drawn.grid.slice(0, 16).forEach((row, j) => row.forEach((key, i) => {
        if (key !== "freckle" && key !== "blush") return;
        for (const y of [-1, 0, 1]) for (const x of [-1, 0, 1]) assert.ok(!MOUTH.includes(drawn.grid[j + y][i + x]), `${where}: ${key} at ${j}, ${i}`);
      }));
      const body = colours(drawn).slice(16).join();
      assert.equal(clothes ??= body, body, where);
    }
    assert.equal(seen.size, 12, `${base}, ${skin}, ${facialHair}, ${detail}`);
  }
});

/** The first and the last column that is drawn in a row. */
const ends = (row: readonly string[]) => { const used = row.flatMap((key, i) => (key === "." ? [] : [i])); return [used[0], used[used.length - 1]]; };
const drawnAt = (grid: readonly (readonly string[])[], j: number, i: number) => (grid[j]?.[i] ?? ".") !== ".";
/** Every cell but an outline has something beside it on all four sides, the ground included. */
function assertOutlined(grid: readonly (readonly string[])[], where: string) {
  grid.forEach((row, j) => row.forEach((key, i) => {
    if (key === "." || key === "O") return;
    for (const [y, x] of [[j, i - 1], [j, i + 1], [j - 1, i], [j + 1, i]]) if (y < grid.length) assert.ok(drawnAt(grid, y, x), `${where}: open at ${j}, ${i}`);
  }));
}

test("COSMETIC-18: glasses are black with a pale lens on every skin, hair and face", () => {
  for (const base of CHARACTER_OPTIONS.base) for (const skin of CHARACTER_OPTIONS.skin) for (const hairColour of CHARACTER_OPTIONS.hairColour) for (const face of FACES) for (const facialHair of ["none", "beard"] as const) {
    const { grid, palette } = person(avatar({ base, skin, hairColour, face, facialHair, hair: "buzz", detail: "glasses" }));
    const where = `${base}, ${skin}, ${hairColour}, ${face}, ${facialHair}`;
    // Around both eyes and over the nose.
    for (const [j, i] of [[10, 8], [11, 5], [12, 5], [13, 6], [13, 7], [13, 8], [12, 9], [11, 10], [12, 11], [13, 12], [13, 13], [13, 14], [11, 15], [12, 15]]) assert.ok(Math.max(...palette[grid[j][i]]) < 40, `${where}: ${j},${i}`);
    // The outer lenses stay free beside open and closed eyes.
    for (const i of [6, 14]) assert.ok(contrastRatio(palette[grid[12][i]], palette[grid[13][i]]) >= 4, `${where}: lens ${i}`);
  }
});

test("COSMETIC-30: the feminine body is narrower at the shoulders and arms, from the front, from behind and in moving clothes", () => {
  for (const outfit of ALL_OUTFITS) for (const [behind, frame] of [[false, undefined], [true, undefined], [false, 1]] as const) {
    // A buzz cut leaves the shoulders free, and the climbing shoes show under every coat.
    const [him, her] = (["masculine", "feminine"] as const).map((base) => person(avatar({ base, outfit, hair: "buzz", pants: "jeans", shoes: "climbing_shoes" }), { behind, frame }).grid);
    const where = `${outfit}${behind ? " from behind" : ""}`;
    let narrower = 0;
    for (let j = 16; j < 30; j++) {
      const [[a, b], [c, d]] = [ends(him[j]), ends(her[j])];
      assert.ok(c >= a && d <= b, `${where}: wider in row ${j}`);
      if (c > a && d < b) narrower++;
    }
    // Under a cloak or a gown the lower rows keep their width.
    assert.ok(narrower >= 4, `${where}: ${narrower} rows are narrower`);
    // The pocket of the Daypack hangs over the first row of the pants.
    assert.deepEqual(her.slice(behind ? 25 : 24), him.slice(behind ? 25 : 24), `${where}: the legs change`);
  }
  // Both arms show beside every pack that leaves them free on the masculine body.
  for (const pack of [...PACKS, ...EARNED_PACKS]) {
    const hands = (base: Avatar["base"]) => person(avatar({ base, pack, outfit: "climber", hair: "buzz" }), { behind: true }).grid[21].filter((key) => key === "s").length;
    if (hands("masculine") >= 2) assert.ok(hands("feminine") >= 2, `${pack} hides the arms`);
  }
});

test("COSMETIC-30: the feminine face has level brows, a lash beside each open eye and a narrower chin", () => {
  for (const skin of CHARACTER_OPTIONS.skin) for (const hairColour of CHARACTER_OPTIONS.hairColour) for (const hair of ["long", "bun"] as const) {
    const [him, her] = (["masculine", "feminine"] as const).map((base) => person(avatar({ base, skin, hairColour, hair })));
    const own = her.palette.s;
    const where = `${hair}, ${skin}, ${hairColour}`;
    for (const side of [(i: number) => i, (i: number) => 20 - i]) {
      // Two cells of one colour in one row, right over the two cells of the eye, and nothing dark between them.
      assert.deepEqual(at(her, 9, side(7)), at(her, 9, side(8)), where);
      assert.notDeepEqual(at(her, 9, side(7)), own, where);
      for (const i of [6, 7, 8, 9]) assert.deepEqual(at(her, 10, side(i)), own, `${where}: something slopes over the eye`);
      assert.ok(contrastRatio(at(her, 9, side(7)), own) < contrastRatio(at(him, 9, side(7)), own), `${where}: the brows are not lighter`);
      assert.ok(colourDistance(at(her, 11, side(6)), own) >= 12, `${where}: no lash`);
      assert.deepEqual(at(him, 11, side(6)), own, where);
      for (const [row, column] of [[14, 6], [15, 7]]) {
        assert.deepEqual(at(him, row, side(column)), own, where);
        assert.equal(her.grid[row][side(column)], "O", `${where}: the chin is as wide`);
      }
    }
  }
  // A beard keeps its shape, and a closed eye has its own line.
  const jaw = (look: Partial<Avatar>) => person(avatar({ hair: "bun", ...look })).grid.slice(13, 16).map((row) => row.map((key) => (key === "." ? "." : key === "O" ? "O" : "s")).join(""));
  assert.deepEqual(jaw({ base: "feminine", facialHair: "beard" }), jaw({ base: "masculine", facialHair: "beard" }));
  for (const [face, left, right] of [["wink", true, false], ["cheeky", false, true], ["sleepy", false, false], ["happy", false, false]] as const) {
    const drawn = person(avatar({ base: "feminine", hair: "long", face }));
    assert.deepEqual([11, 11].map((row, n) => drawn.grid[row][n ? 14 : 6] !== "s"), [left, right], face);
  }
});

test("COSMETIC-30: no part of the feminine character loses its outline, large and on the Map", () => {
  for (const hair of CHARACTER_OPTIONS.hair) for (const [n, outfit] of ALL_OUTFITS.entries()) {
    const look = avatar({ hair, outfit, pants: PANTS[n % PANTS.length], shoes: SHOES[n % SHOES.length] });
    for (const [kind, draw] of [["front", (one: Avatar) => person(one).grid], ["behind", (one: Avatar) => person(one, { behind: true }).grid], ["Map", (one: Avatar) => mapGrid(one)]] as const) {
      const open = (one: Avatar) => { try { assertOutlined(draw(one), kind); return ""; } catch (error) { return (error as Error).message; } };
      // Some hair and gowns reach the edge of the picture on both bodies.
      if (!open({ ...look, base: "masculine" })) assert.equal(open({ ...look, base: "feminine" }), "", `${hair}, ${outfit}`);
    }
  }
});

test("COSMETIC-30: on the Map the bodies differ in the eyes, the lips and the arms, on the same spot", () => {
  for (const skin of CHARACTER_OPTIONS.skin) for (const outfit of ALL_OUTFITS) {
    const [him, her] = (["masculine", "feminine"] as const).map((base) => avatar({ base, skin, outfit, hair: "buzz" }));
    const [small, hers] = [mapGrid(him), mapGrid(her)];
    const palette = characterPalette(her);
    assert.deepEqual([hers.length, hers[0].length], [15, 13]);
    assert.deepEqual(hers.slice(12), small.slice(12), `${outfit}: the feet stay where they are`);
    assert.deepEqual([hers[5][4], hers[5][8], hers[6][4], hers[6][8]], ["e", "e", "e", "e"], outfit);
    assert.equal(small[5][4], "s");
    assert.ok(colourDistance(palette[hers[7][6]], palette.s) >= 20, `${skin}: the lips vanish`);
    let narrower = 0;
    for (const j of [8, 9, 10]) {
      const [[a, b], [c, d]] = [ends(small[j]), ends(hers[j])];
      assert.ok(c >= a && d <= b, `${outfit}: wider in row ${j}`);
      if (c === a + 1 && d === b - 1) narrower++;
    }
    assert.ok(narrower >= 2, `${outfit}: ${narrower} rows are narrower`);
  }
});

test("COSMETIC-31: Feminine brings long hair only in place of the hair everyone starts with", () => {
  const saved = avatar({ hair: "crop" });
  assert.equal(withChanges(saved, { base: "feminine" }).hair, "long");
  assert.equal(withChanges(saved, { base: "masculine" }).hair, "crop");
  assert.equal(withChanges(saved, {}).hair, "crop");
  assert.equal(withChanges(saved, { base: "feminine", hair: "crop" }).hair, "crop", "picked in this visit");
  assert.equal(withChanges(saved, { base: "feminine", hair: "locs" }).hair, "locs");
  assert.equal(withChanges(avatar({ hair: "bob" }), { base: "feminine" }).hair, "bob");
  assert.equal(withChanges(avatar({ base: "feminine", hair: "crop" }), { skin: "deep" }).hair, "crop", "a saved feminine look keeps its crop");
});

test("COSMETIC-29: an outfit is put on with what was made for it, a single piece alone", () => {
  const jeans = avatar({ outfit: "ranger_coat", pants: "jeans", shoes: "sneakers" });
  const worn = (look: Avatar) => [look.outfit, look.pants, look.shoes];
  assert.deepEqual(worn(putOn(jeans, { slot: "outfit", itemId: "climber" })), ["climber", "climbing_pants", "climbing_shoes"]);
  assert.deepEqual(worn(putOn(jeans, { slot: "outfit", itemId: "meadow_dress" })), ["meadow_dress", "jeans", "sneakers"]);
  assert.deepEqual(worn(putOn(jeans, { slot: "shoes", itemId: "rain_boots" })), ["ranger_coat", "jeans", "rain_boots"]);
  // Pants wait under a dress, and picking any of them puts a shirt back on.
  const dress = avatar({ outfit: "meadow_dress", pants: "jeans" });
  assert.equal(wears(dress, { slot: "pants", itemId: "jeans" }), false);
  assert.deepEqual(worn(putOn(dress, { slot: "pants", itemId: "jeans" }, "climber")), ["climber", "jeans", "trail_boots"]);
  assert.deepEqual(worn(putOn(dress, { slot: "pants", itemId: "linen_pants" })), ["trail_jacket", "linen_pants", "trail_boots"]);
  // Putting on what they already wear changes nothing.
  const mixed = avatar({ outfit: "climber", pants: "jeans" });
  assert.deepEqual(worn(putOn(mixed, { slot: "outfit", itemId: "climber" })), ["climber", "jeans", "climbing_shoes"]);
  assert.notEqual(lookKey(jeans), lookKey(avatar({ outfit: "ranger_coat" })));
});
