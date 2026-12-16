// The layered character (design page 07b, D24): the base body, hair, face and the approved headwear, outfit and
// pack layers, composed on the 21 x 26 sprite grid at run time. Pure TypeScript (no react-native).
// The layer data is generated from design/assets/cosmetics/source/character.py, and characterGolden.generated.json
// holds that script's own output for 460 appearances: character.test.ts requires this module to match it exactly.
import { CHARACTER_DATA as D } from "./characterData.generated.ts";
import { EARNED_LAYERS as E } from "./earnedLayers.generated.ts";
import type { Rgb } from "./png.ts";

export const BASES = ["masculine", "feminine"] as const;
export const SKINS = ["porcelain", "peach", "honey", "tan", "brown", "deep"] as const;
export const HAIRS = ["crop", "buzz", "sweep", "curls", "long", "ponytail", "bun", "braids"] as const;
export const HAIR_COLOURS = ["ink", "brown", "chestnut", "auburn", "ginger", "blond", "silver", "ocean"] as const;
export const EYE_COLOURS = ["umber", "hazel", "green", "blue", "grey"] as const;
export const FACIAL_HAIRS = ["none", "stubble", "moustache", "beard"] as const;
export const DETAILS = ["none", "glasses", "freckles", "blush"] as const;

export type Character = {
  base: (typeof BASES)[number];
  skin: (typeof SKINS)[number];
  hair: (typeof HAIRS)[number];
  hairColour: (typeof HAIR_COLOURS)[number];
  eyes: (typeof EYE_COLOURS)[number];
  facialHair: (typeof FACIAL_HAIRS)[number];
  detail: (typeof DETAILS)[number];
};
/** What every existing player looks like: the shipped character. */
export const DEFAULT_CHARACTER: Readonly<Character> = Object.freeze({
  base: "masculine", skin: "peach", hair: "crop", hairColour: "ink", eyes: "umber", facialHair: "none", detail: "none",
});
export const CHARACTER_KEYS = Object.keys(DEFAULT_CHARACTER) as (keyof Character)[];

export const CHARACTER_OPTIONS = {
  base: BASES, skin: SKINS, hair: HAIRS, hairColour: HAIR_COLOURS, eyes: EYE_COLOURS, facialHair: FACIAL_HAIRS, detail: DETAILS,
} as const satisfies Record<keyof Character, readonly string[]>;

/** Display names of the options, from the approved artwork. */
export const OPTION_NAMES = {
  base: { masculine: "Masculine", feminine: "Feminine" },
  skin: Object.fromEntries(SKINS.map((id) => [id, D.skins[id].name])),
  hair: Object.fromEntries(HAIRS.map((id) => [id, D.hairs[id].name])),
  hairColour: Object.fromEntries(HAIR_COLOURS.map((id) => [id, D.hairColours[id].name])),
  eyes: Object.fromEntries(EYE_COLOURS.map((id) => [id, D.eyeColours[id].name])),
  facialHair: Object.fromEntries(FACIAL_HAIRS.map((id) => [id, D.facial[id].name])),
  detail: Object.fromEntries(DETAILS.map((id) => [id, D.details[id].name])),
} as const satisfies Record<keyof Character, Record<string, string>>;

/** The swatch colour of a skin tone, hair colour or eye colour. */
export function swatch(kind: "skin" | "hairColour" | "eyes", id: string): Rgb {
  if (kind === "skin") return (D.skins as Record<string, { s: Rgb }>)[id].s;
  if (kind === "hairColour") return (D.hairColours as Record<string, { h: Rgb }>)[id].h;
  return (D.eyeColours as Record<string, { e: Rgb }>)[id].e;
}

const record = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};

export function isCharacter(value: unknown): value is Character {
  const given = record(value);
  return CHARACTER_KEYS.every((key) => (CHARACTER_OPTIONS[key] as readonly string[]).includes(given[key] as string));
}

/** Unknown or missing values fall back to the shipped character, option by option. */
export function normalizeCharacter(value: unknown): Character {
  const given = record(value);
  const result: Record<string, string> = {};
  for (const key of CHARACTER_KEYS) {
    const options = CHARACTER_OPTIONS[key] as readonly string[];
    result[key] = options.includes(given[key] as string) ? (given[key] as string) : DEFAULT_CHARACTER[key];
  }
  return result as unknown as Character;
}

export const sameCharacter = (a: Character, b: Character) => CHARACTER_KEYS.every((key) => a[key] === b[key]);
export const isDefaultCharacter = (character: Character) => sameCharacter(character, DEFAULT_CHARACTER);
export const characterKey = (character: Character) => CHARACTER_KEYS.map((key) => character[key]).join(".");

export const FOUNDERS_CROWN = "founders_crown";
type Wearing = { head: string; outfit: string; pack: string };
/** M10.1 alternate colours of signature items: item id to the drawn style (see PALETTES). */
export type Palettes = Readonly<Record<string, string>>;
export type Avatar = Wearing & Character & { palettes?: Palettes };
/** The one alternate palette of each signature item. */
export const PALETTES: Readonly<Record<string, string>> = { meridian_mantle: "solstice", northlight_pack: "aurora", windrunner_hood: "jetstream" };
const drawn = (avatar: Avatar, id: string) => (avatar.palettes?.[id] === PALETTES[id] && PALETTES[id]) || id;

type Grid = string[][];
const W: number = D.width;
const H: number = D.height;
const palette = (character: Character): Record<string, Rgb> => {
  const skin = D.skins[character.skin];
  const hair = D.hairColours[character.hairColour];
  return {
    ...(D.palette as unknown as Record<string, Rgb>),
    ...(E.palette as unknown as Record<string, Rgb>),
    s: skin.s as unknown as Rgb, k: skin.k as unknown as Rgb, r: skin.r as unknown as Rgb,
    h: hair.h as unknown as Rgb, H: hair.H as unknown as Rgb, e: D.eyeColours[character.eyes].e as unknown as Rgb,
  };
};
export { palette as characterPalette };

const pixels = (rows: Record<string, string>): [number, number, string][] =>
  Object.entries(rows).flatMap(([j, text]) => [...text].flatMap((c, i): [number, number, string][] => (c === "." ? [] : [[Number(j), i, c]])));
const paint = (grid: Grid, list: readonly (readonly [number, number, string] | readonly (string | number)[])[]) => {
  for (const [j, i, c] of list) grid[j as number][i as number] = c as string;
};

type Pixels = readonly (readonly (string | number)[])[];
const HAT_LAYERS: Record<string, readonly string[] | undefined> = { ...(D.hats as Record<string, readonly string[]>), ...E.hats };
const OUTFIT_LAYERS: Record<string, { rows: Record<string, string>; extra: Pixels; poncho: boolean } | undefined> = {
  ...(D.outfits as unknown as Record<string, { rows: Record<string, string>; extra: Pixels; poncho: boolean }>),
  ...(E.outfits as unknown as Record<string, { rows: Record<string, string>; extra: Pixels; poncho: boolean }>),
};
const PACK_LAYERS: Record<string, { front: Pixels; back: Pixels } | undefined> = {
  ...(D.packs as unknown as Record<string, { front: Pixels; back: Pixels }>),
  ...(E.packs as unknown as Record<string, { front: Pixels; back: Pixels }>),
};
/** Map-sprite grids by head and outfit: the shipped set plus every pairing with a new head or outfit. */
const MINI_GRIDS: Record<string, Record<string, readonly string[]>> = {};
for (const set of [D.mini.grids, E.miniGrids] as unknown as Record<string, Record<string, readonly string[]>>[]) {
  for (const [head, outfits] of Object.entries(set)) MINI_GRIDS[head] = { ...MINI_GRIDS[head], ...outfits };
}
const MINI_STRAPS: Record<string, string> = { ...(D.mini.straps as Record<string, string>), ...E.straps };

/** The full 21 x 26 sprite: the same layer order as the design script. */
export function composeGrid(avatar: Avatar): Grid {
  const character = normalizeCharacter(avatar);
  const hair = D.hairs[character.hair];
  const grid: Grid = D.bases[character.base].map((row) => [...row]);
  const outfit = OUTFIT_LAYERS[drawn(avatar, avatar.outfit)] ?? D.outfits.trail_jacket;
  const pack = PACK_LAYERS[drawn(avatar, avatar.pack)] ?? D.packs.daypack;
  for (const [j, text] of Object.entries(outfit.rows)) grid[Number(j)] = [...text];
  paint(grid, outfit.extra);
  if (!outfit.poncho) paint(grid, pack.front);
  paint(grid, pixels(D.details[character.detail].rows));
  paint(grid, pixels(D.facial[character.facialHair].rows));
  const hat = HAT_LAYERS[drawn(avatar, avatar.head)];
  const covered = hat !== undefined; // a hat hides hair above its brim; the crown and a bare head do not
  paint(grid, pixels(hair.front).filter(([j]) => j >= (covered ? 9 : 0)));
  paint(grid, hair.lower);
  // Behind the body: hair first, then the pack (a pack pixel listed twice keeps its first colour, as in the shipped
  // sprites), and the pack shows above the hat rows wherever the hat is transparent.
  const hairBehind = pixels(hair.back).filter(([j, i]) => i >= 0 && i < W && j < H && grid[j][i] === ".");
  const packBehind = new Map<string, [number, number, string]>();
  for (const [j, i, c] of pack.back as readonly (readonly [number, number, string])[]) {
    if (i >= 0 && i < W && j < H && grid[j][i] === "." && !packBehind.has(`${j},${i}`)) packBehind.set(`${j},${i}`, [j, i, c]);
  }
  paint(grid, hairBehind);
  paint(grid, [...packBehind.values()]);
  if (covered) {
    hat.forEach((text, j) => (grid[j] = [...text]));
    paint(grid, [...packBehind.values()].filter(([j, i]) => j < 9 && grid[j][i] === "."));
  }
  else if (avatar.head === FOUNDERS_CROWN) paint(grid, pixels(D.crown));
  return grid;
}

/** Head and shoulders (rows 0 to 16, columns 2 to 18): option tiles and territory owner labels. */
export const portraitGrid = (avatar: Avatar): Grid => composeGrid(avatar).slice(0, 17).map((row) => row.slice(2, 19));

/**
 * The face portrait of the circular avatar chips: rows 5 to 17 and columns 4 to 16 (13 x 13), the lower hat or hair,
 * the whole face (rows 9 to 15, so glasses and beards are inside) and the collar, centred on the eyes. The head
 * and shoulders crop above is for the option tiles, where the top of the hair must show.
 */
export const FACE_ROWS = [5, 18] as const;
export const FACE_COLUMNS = [4, 17] as const;
export const facePortraitGrid = (avatar: Avatar): Grid =>
  composeGrid(avatar).slice(FACE_ROWS[0], FACE_ROWS[1]).map((row) => row.slice(FACE_COLUMNS[0], FACE_COLUMNS[1]));

/** The 13 x 15 map sprite, outlined like the shipped one. */
export function miniGrid(avatar: Avatar): Grid {
  const character = normalizeCharacter(avatar);
  const crown = avatar.head === FOUNDERS_CROWN;
  const worn = drawn(avatar, avatar.head);
  const grids = MINI_GRIDS[crown || !(worn in MINI_GRIDS) ? "gold_cap" : worn];
  const rows = (grids[drawn(avatar, avatar.outfit)] ?? grids.trail_jacket).map((row) => [...row]);
  if (crown) D.mini.crown.forEach((text, j) => (rows[j] = [...text]));
  const face = D.mini.faces[character.hair];
  face.rows.forEach((text, k) => (rows[4 + k] = [...text]));
  for (const [j, i] of face.extra) rows[j][i] = "h";
  const strap = MINI_STRAPS[drawn(avatar, avatar.pack)] ?? D.mini.straps.daypack;
  for (const j of [7, 8]) rows[j][2] = rows[j][8] = strap;
  const width = rows[0].length;
  const padded: Grid = [Array(width + 2).fill("."), ...rows.map((row) => [".", ...row, "."]), Array(width + 2).fill(".")];
  const result = padded.map((row) => [...row]);
  for (let j = 0; j < padded.length; j++) {
    for (let i = 0; i < padded[0].length; i++) {
      if (padded[j][i] !== ".") continue;
      for (const [dj, di] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (padded[j + dj]?.[i + di] !== undefined && padded[j + dj][i + di] !== ".") {
          result[j][i] = "O";
          break;
        }
      }
    }
  }
  return result;
}

/**
 * Face details on the map sprite's three face rows (inner rows 4 to 6 of the 11 x 13 sprite, eyes at row 5, columns 3
 * and 7). Each is a few whole pixels in the same palette keys as the large sprite, so nothing is smoothed or enlarged:
 * glasses are two dark rings round the eyes joined by a bridge, a beard fills the chin row and hangs onto the collar,
 * a moustache is two dashes, stubble alternates the darker skin shade (coordinates only; the colour is chosen below), freckles and blush mark the cheeks.
 */
export const MINI_DETAILS: Record<"glasses" | "freckles" | "blush", readonly (readonly [number, number])[]> = {
  glasses: [[4, 3], [4, 7], [5, 2], [5, 4], [5, 5], [5, 6], [5, 8], [6, 3], [6, 7]],
  freckles: [[6, 3], [6, 5], [6, 7]],
  blush: [[6, 2], [6, 3], [6, 7], [6, 8]],
};
export const MINI_FACIAL_HAIR: Record<"stubble" | "moustache" | "beard", readonly (readonly [number, number])[]> = {
  stubble: [[6, 2], [6, 4], [6, 6], [6, 8], [5, 2], [5, 8]],
  moustache: [[6, 3], [6, 4], [6, 6], [6, 7]],
  beard: [[5, 2], [5, 8], [6, 2], [6, 3], [6, 4], [6, 5], [6, 6], [6, 7], [6, 8], [7, 4], [7, 5], [7, 6]],
};

const luminance = ([r, g, b]: Rgb) => {
  const lin = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
export const contrastRatio = (a: Rgb, b: Rgb) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/** The first palette key that stands out from the skin at the sprite's size, else the one that stands out most. */
function legible(colours: Record<string, Rgb>, keys: readonly string[], skin: Rgb, minimum: number): string {
  let best = keys[0];
  for (const key of keys) {
    if (contrastRatio(colours[key], skin) >= minimum) return key;
    if (contrastRatio(colours[key], skin) > contrastRatio(colours[best], skin)) best = key;
  }
  return best;
}

/**
 * The map sprite with the saved face details: what the World Map draws for the player. `miniGrid` is the bare design
 * sprite. A detail whose design colour would vanish against the chosen skin or hair (dark frames on deep skin, an
 * auburn beard on a brown face) takes the next legible shade of the same palette instead.
 */
export function mapGrid(avatar: Avatar): Grid {
  const character = normalizeCharacter(avatar);
  const grid = miniGrid(avatar);
  const colours = palette(character);
  const skin = colours.s;
  const put = (list: readonly (readonly [number, number])[], key: string) => {
    for (const [j, i] of list) if (grid[j + 1][i + 1] !== "." && grid[j + 1][i + 1] !== "O") grid[j + 1][i + 1] = key;
  };
  const choose = {
    glasses: () => legible(colours, ["d", "z", "w"], skin, 3),
    freckles: () => legible(colours, ["r", "O"], skin, 1.6),
    blush: () => legible(colours, ["P", "x", "w"], skin, 1.5),
    stubble: () => "k",
    moustache: () => legible(colours, ["h", "H", "O", "z"], skin, 1.5),
    beard: () => legible(colours, ["h", "H", "O", "z"], skin, 1.5),
  };
  if (character.detail !== "none") put(MINI_DETAILS[character.detail], choose[character.detail]());
  if (character.facialHair !== "none") put(MINI_FACIAL_HAIR[character.facialHair], choose[character.facialHair]());
  return grid;
}
