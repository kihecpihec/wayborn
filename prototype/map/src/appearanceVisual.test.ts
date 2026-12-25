import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { normalizeAvatar } from "./avatar/appearance.ts";
import {
  CHARACTER_OPTIONS, DEFAULT_CHARACTER, characterPalette, contrastRatio, mapGrid, miniGrid, type Avatar,
} from "./avatar/character.ts";
import { faceGrid, person } from "./avatar/person.ts";
import { faceUri, miniUri } from "./avatar/spriteUris.ts";

// Visual regression for the personal character at small sizes (M6 hotfix): the circular face chips and the map sprite.
// Expected map pixels were reviewed as images (docs/m6-screenshots/hotfix-*.png) and are stored in appearanceGolden.json;
// person.test.ts compares the whole character, faces included, with the approved drawings of change 0062;
// the other cases state the requirement itself and never reuse a production helper to derive the expectation.
const HEADS = ["gold_cap", "straw_hat", "star_beanie", "goggle_cap", "ranger_hat", "founders_crown", "none"] as const;
const avatar = (over: Partial<Avatar>): Avatar => normalizeAvatar({ ...DEFAULT_CHARACTER, head: "gold_cap", outfit: "trail_jacket", pack: "daypack", ...over });

test("the face chip shows the face, not the headwear, for both bases, every hairstyle and every head", () => {
  for (const base of CHARACTER_OPTIONS.base) {
    for (const hair of CHARACTER_OPTIONS.hair) {
      for (const head of HEADS) {
        const look = avatar({ base, hair, head });
        const crop = faceGrid(person(look));
        const label = `${base}/${hair}/${head}`;
        assert.deepEqual([crop.length, crop[0].length], [13, 13], label);
        const flat = crop.flat();
        // Skin and both eyes are in the crop; the headwear and hair fill less than half of it.
        // The fringe covers the forehead on purpose.
        assert.ok(flat.filter((c) => c === "s").length >= (hair === "fringe" ? 24 : 30), `${label}: not enough face`);
        assert.ok(flat.filter((c) => c === "e" || c === "eyeTop").length >= 2, `${label}: eyes hidden`);
        const eyeRow = crop.findIndex((row) => row.includes("e") || row.includes("eyeTop"));
        assert.ok(eyeRow >= 4 && eyeRow <= 8, `${label}: the eyes are not near the middle (row ${eyeRow})`);
        const covering = flat.filter((c) => "gGqcyYTBVvLgaiAdXx".includes(c) && c !== "s").length;
        assert.ok(covering < 169 / 2, `${label}: headwear fills the chip`);
      }
    }
  }
});

test("glasses, beard, stubble and freckles of the saved character are inside the face chip", () => {
  const full = (over: Partial<Avatar>) => faceGrid(person(avatar(over))).map((row) => row.join(""));
  const bare = full({});
  for (const detail of ["glasses", "freckles", "blush"] as const) assert.notDeepEqual(full({ detail }), bare, detail);
  for (const facialHair of ["stubble", "moustache", "beard"] as const) assert.notDeepEqual(full({ facialHair }), bare, facialHair);
  // The chin of the beard (row 15 of the body) is inside the crop, not cut off, and the collar shows below it.
  const chin = faceGrid(person(avatar({ facialHair: "beard", hairColour: "ocean" })))[10];
  assert.ok(chin.includes("beard") && chin.includes("beardLight"));
});

test("the map sprite keeps the shipped size, outline and anchor; only the face rows change", () => {
  for (const base of CHARACTER_OPTIONS.base) {
    for (const head of HEADS) {
      const look = avatar({ base, head, hair: "curls", detail: "glasses", facialHair: "beard" });
      const bare = miniGrid(look);
      const drawn = mapGrid(look);
      assert.deepEqual([drawn.length, drawn[0].length], [15, 13]);
      for (let j = 0; j < 15; j++) {
        for (let i = 0; i < 13; i++) {
          // Transparency and outline never move: the sprite is not enlarged and the map anchor is unchanged.
          if (base === "feminine" && j > 7 && j < 12) {
            // Her arms are narrower, down to the edge under the hands (COSMETIC-30), and nothing is wider.
            assert.ok(drawn[j][i] === "." || bare[j][i] !== ".", `${head} ${j},${i} is wider`);
            continue;
          }
          assert.equal(drawn[j][i] === "." , bare[j][i] === ".", `${head} ${j},${i}`);
          assert.equal(drawn[j][i] === "O", bare[j][i] === "O", `${head} ${j},${i}`);
          if (j < 5 || j > 8) assert.equal(drawn[j][i], bare[j][i], `${head} ${j},${i} outside the face`);
        }
      }
    }
  }
  assert.deepEqual(mapGrid(avatar({})), miniGrid(avatar({})), "the default character has no extra details");
  assert.match(miniUri(avatar({ detail: "glasses" })), /^data:image\/png;base64,/);
});

test("every face detail changes the map sprite for every skin tone and hair colour, and the options differ from each other", () => {
  for (const skin of CHARACTER_OPTIONS.skin) {
    for (const hairColour of CHARACTER_OPTIONS.hairColour) {
      const text = (over: Partial<Avatar>) => mapGrid(avatar({ skin, hairColour, ...over })).map((row) => row.join("")).join("\n");
      const bare = text({});
      const seen = new Set([bare]);
      for (const over of [{ detail: "glasses" }, { detail: "freckles" }, { detail: "blush" }, { facialHair: "stubble" }, { facialHair: "moustache" }, { facialHair: "beard" }] as Partial<Avatar>[]) {
        const next = text(over);
        assert.ok(!seen.has(next), `${skin}/${hairColour}/${JSON.stringify(over)} looks like another option`);
        seen.add(next);
      }
      assert.notEqual(text({ detail: "glasses", facialHair: "beard" }), text({ detail: "glasses" }));
    }
  }
});

test("glasses, beard and moustache stand out from every skin tone at the map sprite's size", () => {
  for (const skin of CHARACTER_OPTIONS.skin) {
    for (const hairColour of CHARACTER_OPTIONS.hairColour) {
      const look = avatar({ skin, hairColour, detail: "glasses", facialHair: "beard" });
      const colours = characterPalette(look);
      const glassesOnly = mapGrid(avatar({ skin, hairColour, detail: "glasses" }));
      const [frame, lens] = [glassesOnly[5 + 1][5 + 1], glassesOnly[5 + 1][4 + 1]]; // the bridge between the eyes, and beside it
      // Black on every skin. On dark skin the pale lenses show the glasses.
      assert.ok(Math.max(...colours[frame]) < 40, `${skin}: black frame`);
      assert.ok(Math.max(contrastRatio(colours[frame], colours.s), contrastRatio(colours[lens], colours.s)) >= 3, `${skin}: glasses`);
      assert.ok(contrastRatio(colours[frame], colours[lens]) >= 7, `${skin}: frame against lens`);
      const both = mapGrid(look);
      assert.deepEqual([both[6][3], both[6][5], both[6][7], both[6][9]], ["lens", "lens", "lens", "lens"], "a beard leaves the lenses free");
      const beard = mapGrid(avatar({ skin, hairColour, facialHair: "beard" }))[8][6];
      assert.ok(contrastRatio(colours[beard], colours.s) >= 1.5, `${skin}/${hairColour}: beard ${contrastRatio(colours[beard], colours.s)}`);
    }
  }
});

test("hair colour and style reach the map sprite", () => {
  const grid = (over: Partial<Avatar>) => mapGrid(avatar({ ...over })).map((row) => row.join("")).join("\n");
  for (const hair of CHARACTER_OPTIONS.hair.filter((id) => id !== "crop")) assert.notEqual(grid({ hair }), grid({}), hair);
  const palette = (over: Partial<Avatar>) => characterPalette(avatar(over));
  assert.notDeepEqual(palette({ hairColour: "ginger" }).h, palette({}).h);
  assert.notDeepEqual(palette({ skin: "deep" }).s, palette({}).s);
});

test("map sprites match the reviewed images for representative appearances", () => {
  const golden: { look: Partial<Avatar>; map: string[] }[] = JSON.parse(readFileSync(new URL("./avatar/appearanceGolden.json", import.meta.url), "utf8"));
  assert.ok(golden.length >= 12);
  for (const { look, map } of golden) {
    const wearing = avatar(look);
    assert.deepEqual(mapGrid(wearing).map((row) => row.join("")), map, `map ${JSON.stringify(look)}`);
  }
});

test("a face chip is a nearest-neighbour image of whole pixels at a fixed size", () => {
  const uri = faceUri(avatar({ detail: "glasses" }), 12);
  const bytes = Buffer.from(uri.split(",")[1], "base64");
  assert.equal(bytes.readUInt32BE(16), 13 * 12);
  assert.equal(bytes.readUInt32BE(20), 13 * 12);
});
