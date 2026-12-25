// The layered character (design page 07b, D24): the base body, hair, face and the approved headwear, outfit and
// pack layers, composed on the 21 x 26 sprite grid at run time. person.ts puts them on the taller body people see. Pure TypeScript (no react-native).
// The layer data is generated from design/assets/cosmetics/source/character.py, and characterGolden.generated.json
// holds that script's own output for 460 appearances: character.test.ts requires this module to match it exactly.
import { CHARACTER_DATA as D } from "./characterData.generated.ts";
import { CLOTHES as C, CLOTHES_MOTION } from "./clothes.generated.ts";
import { EARNED_LAYERS as E } from "./earnedLayers.generated.ts";
import type { Rgb } from "./png.ts";

export const BASES = ["masculine", "feminine"] as const;
export const SKINS = ["porcelain", "peach", "honey", "tan", "brown", "deep"] as const;
/** In the order of the wardrobe's row: its groups one after another (HAIR_GROUPS). */
export const HAIRS = [
  "bob", "shag", "undercut", "crop", "sweep", "buzz", "waves", "fringe", "long", "afro", "coils", "puffs", "curls",
  "side_braid", "space_buns", "ponytail", "bun", "braids", "box_braids", "locs", "cornrows",
] as const;
export const HAIR_GROUPS = C.groups as Readonly<Record<"Short" | "Long" | "Textured" | "Tied" | "Protective", readonly (typeof HAIRS)[number][]>>;
export const HAIR_COLOURS = ["ink", "brown", "chestnut", "auburn", "ginger", "blond", "silver", "ocean"] as const;
export const EYE_COLOURS = ["umber", "hazel", "green", "blue", "grey"] as const;
export const FACIAL_HAIRS = ["none", "stubble", "moustache", "beard"] as const;
export const DETAILS = ["none", "glasses", "freckles", "blush"] as const;
/** How the player looks at the world, free for everyone. In the order of Customize; person.ts draws them. */
export const FACES = ["smile", "laugh", "happy", "wink", "cheeky", "smirk", "calm", "shy", "surprised", "sleepy", "sad", "angry"] as const;

export type Character = {
  base: (typeof BASES)[number];
  skin: (typeof SKINS)[number];
  hair: (typeof HAIRS)[number];
  hairColour: (typeof HAIR_COLOURS)[number];
  eyes: (typeof EYE_COLOURS)[number];
  facialHair: (typeof FACIAL_HAIRS)[number];
  detail: (typeof DETAILS)[number];
  face: (typeof FACES)[number];
};
type Rows = Readonly<Record<string, string>>;
type Pixels = readonly (readonly (string | number)[])[];
type HairLayers = { name: string; front: Rows; back: Rows; lower: Pixels };
/** What a hairstyle needs beside its bare self: its shape under a hat and its two map versions. */
type HairStates = { hatFront?: Rows; hatBack?: Rows; mini: Rows; miniHat?: Rows };
const NEW_HAIR = C.hairs as Readonly<Record<string, { name: string; front: Rows; back: Rows } & HairStates>>;
const hairLayers = (id: string): HairLayers => (id in NEW_HAIR ? { ...NEW_HAIR[id], lower: [] } : (D.hairs as unknown as Record<string, HairLayers>)[id]);
const hairStates = (id: string): HairStates => NEW_HAIR[id] ?? (C.approved as Readonly<Record<string, HairStates>>)[id];

/** What every existing player looks like: the shipped character. */
export const DEFAULT_CHARACTER: Readonly<Character> = Object.freeze({
  base: "masculine", skin: "peach", hair: "crop", hairColour: "ink", eyes: "umber", facialHair: "none", detail: "none", face: "smile",
});
export const CHARACTER_KEYS = Object.keys(DEFAULT_CHARACTER) as (keyof Character)[];

export const CHARACTER_OPTIONS = {
  base: BASES, skin: SKINS, hair: HAIRS, hairColour: HAIR_COLOURS, eyes: EYE_COLOURS, facialHair: FACIAL_HAIRS, detail: DETAILS, face: FACES,
} as const satisfies Record<keyof Character, readonly string[]>;

/** Display names of the options, from the approved artwork. */
export const OPTION_NAMES = {
  base: { masculine: "Masculine", feminine: "Feminine" },
  skin: Object.fromEntries(SKINS.map((id) => [id, D.skins[id].name])),
  hair: Object.fromEntries(HAIRS.map((id) => [id, hairLayers(id).name])),
  hairColour: Object.fromEntries(HAIR_COLOURS.map((id) => [id, D.hairColours[id].name])),
  eyes: Object.fromEntries(EYE_COLOURS.map((id) => [id, D.eyeColours[id].name])),
  facialHair: Object.fromEntries(FACIAL_HAIRS.map((id) => [id, D.facial[id].name])),
  detail: Object.fromEntries(DETAILS.map((id) => [id, D.details[id].name])),
  face: Object.fromEntries(FACES.map((id) => [id, id[0].toUpperCase() + id.slice(1)])),
} as const satisfies Record<keyof Character, Record<string, string>>;

/** The swatch colour of a skin tone, hair colour or eye colour. */
export function swatch(kind: "skin" | "hairColour", id: string): Rgb {
  if (kind === "skin") return (D.skins as Record<string, { s: Rgb }>)[id].s;
  return (D.hairColours as Record<string, { h: Rgb }>)[id].h;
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
export type Wearing = { head: string; outfit: string; pants: string; shoes: string; pack: string };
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
    ...(C.palette as unknown as Record<string, Rgb>),
    s: skin.s as unknown as Rgb, k: skin.k as unknown as Rgb, r: skin.r as unknown as Rgb,
    frame: [24, 20, 28], lens: [176, 214, 236], // glasses
    lip: (skin.s as unknown as Rgb).map((value, i) => Math.round(value + ([196, 44, 70][i] - value) * 0.75)) as unknown as Rgb,
    h: hair.h as unknown as Rgb, H: hair.H as unknown as Rgb, e: D.eyeColours[character.eyes].e as unknown as Rgb,
  };
};
export { palette as characterPalette };

const pixels = (rows: Rows): [number, number, string][] =>
  Object.entries(rows).flatMap(([j, text]) => [...text].flatMap((c, i): [number, number, string][] => (c === "." ? [] : [[Number(j), i, c]])));
const paint = (grid: Grid, list: readonly (readonly [number, number, string] | readonly (string | number)[])[]) => {
  for (const [j, i, c] of list) grid[j as number][i as number] = c as string;
};

const HAT_LAYERS: Record<string, readonly string[] | undefined> = { ...(D.hats as Record<string, readonly string[]>), ...E.hats };
type OutfitLayers = { rows: Rows; extra: Pixels; poncho: boolean; /** Its own map rows, for the clothes of change 0060. */ mini?: readonly string[] };
const OUTFIT_LAYERS: Record<string, OutfitLayers | undefined> = {
  ...(D.outfits as unknown as Record<string, OutfitLayers>),
  ...(E.outfits as unknown as Record<string, OutfitLayers>),
  ...Object.fromEntries(Object.entries(C.outfits).map(([id, { rows, mini, covers }]) => [id, { rows: rows as Rows, extra: [], poncho: covers, mini }])),
};
/** Headwear that is no hat: a crown of flowers on the hair, and a scarf that covers all of it. */
const HEADWEAR = C.headwear as Readonly<Record<string, { front: Rows; mini: Rows; covers: boolean } | undefined>>;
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

/** What moves of a piece: whole frames behind and in front of the character, and rows of the outfit itself. */
export type Motion = {
  slot: "head" | "outfit" | "shoes" | "pack"; frames: number; ms: number; still: number; columns: number; back: boolean; front: boolean;
  /** The still frame in palette keys, as far as it lies on the 21 x 30 body: [x, y, keys]. */
  backStill?: Runs; frontStill?: Runs;
  /** The rows that differ from the still, by frame: of an outfit on the 26-row sprite, of shoes on the body; and on the map. */
  body?: readonly Rows[]; mini?: readonly Rows[];
  map: { back?: readonly Runs[]; front?: readonly Runs[] };
};
export type Runs = readonly (readonly [number, number, string])[];
export const MOTION = CLOTHES_MOTION as unknown as Readonly<Record<string, Motion | undefined>>;
const SLOTS = ["pack", "shoes", "outfit", "head"] as const;
/** Pants, shoes and what the older outfits came with: design/places/characters/wear.py. */
export const PIECES = C.pieces as unknown as {
  readonly pants: Readonly<Record<string, Rows>>; readonly shoes: Readonly<Record<string, Rows>>; readonly bare: Rows;
  readonly onePiece: readonly string[]; readonly coversPants: readonly string[]; readonly coversShoes: readonly string[];
  /** The columns a long top keeps for itself, by row of the body. */
  readonly long: Readonly<Record<string, Readonly<Record<string, number>> | undefined>>;
  readonly redrawn: Readonly<Record<string, Rows | undefined>>;
  readonly own: Readonly<Record<string, { readonly pants?: string; readonly shoes?: string } | undefined>>;
  readonly backs: Readonly<Record<string, Rows | undefined>>;
  readonly onBack: Readonly<Record<string, { readonly row: number; readonly column: number; readonly rows: readonly string[] } | undefined>>;
  readonly hatBehind: Readonly<Record<string, Readonly<Record<string, string>> | undefined>>; readonly onHair: readonly string[]; readonly apart: readonly string[];
  readonly mini: {
    readonly pants: Readonly<Record<string, readonly string[]>>; readonly shoes: Readonly<Record<string, string>>;
    readonly long: Readonly<Record<string, { readonly pants?: string; readonly shoes?: string } | undefined>>; readonly redrawn: Readonly<Record<string, Rows | undefined>>;
  };
};
/** What an outfit came with before its pieces were separate, and what it is worn with until the player picks others. */
export const ownPants = (outfit: string) => PIECES.own[outfit]?.pants ?? "khaki_pants";
export const ownShoes = (outfit: string) => PIECES.own[outfit]?.shoes ?? "trail_boots";
/** The worn pieces that move, from the back to the front of what lies in front of the character. */
export const movingPieces = (avatar: Wearing): (Motion & { id: string })[] => SLOTS.flatMap((slot) => {
  const motion = MOTION[avatar[slot]];
  // Under a coat to the ground the shoes aren't seen.
  return motion && !(slot === "shoes" && PIECES.coversShoes.includes(avatar.outfit)) ? [{ ...motion, id: avatar[slot] }] : [];
});

/** For the separate pieces: `cloth` stands for the whole outfit ("." leaves it out), and a pack without its straps or its back. */
export type Parts = { cloth?: "." | "#"; straps?: boolean; back?: boolean };

/** The full 21 x 26 sprite: the same layer order as the design script. `frame`: of an outfit whose cloth itself moves. */
export function composeGrid(avatar: Avatar, frame?: number, { cloth, straps = true, back = true }: Parts = {}): Grid {
  const character = normalizeCharacter(avatar);
  const hair = hairLayers(character.hair);
  const grid: Grid = D.bases[character.base].map((row) => [...row]);
  const outfit: OutfitLayers = OUTFIT_LAYERS[drawn(avatar, avatar.outfit)] ?? (D.outfits.trail_jacket as unknown as OutfitLayers);
  const pack = PACK_LAYERS[drawn(avatar, avatar.pack)] ?? D.packs.daypack;
  const moved = frame === undefined ? undefined : MOTION[avatar.outfit]?.body?.[frame];
  if (cloth) for (let j = 15; j < H; j++) grid[j] = Array<string>(W).fill(cloth);
  else {
    for (const [j, text] of Object.entries({ ...outfit.rows, ...moved })) grid[Number(j)] = [...text];
    paint(grid, outfit.extra);
  }
  // On the newer clothes a strap lies on cloth only, never on a bare arm or an outline.
  if (straps && !outfit.poncho) paint(grid, outfit.mini ? pack.front.filter(([j, i]) => !"Osk".includes(grid[j as number][i as number])) : pack.front);
  paint(grid, pixels(D.details[character.detail].rows));
  paint(grid, pixels(D.facial[character.facialHair].rows));
  const hat = HAT_LAYERS[drawn(avatar, avatar.head)];
  const covered = hat !== undefined; // a hat hides hair above its brim; the crown and a bare head do not
  const scarf = HEADWEAR[avatar.head]?.covers === true;
  const under = covered ? hairStates(character.hair) : undefined;
  if (!scarf) {
    paint(grid, under?.hatFront ? pixels(under.hatFront) : pixels(hair.front).filter(([j]) => j >= (covered ? 9 : 0)));
    paint(grid, hair.lower);
  }
  // Behind the body: hair first, then the pack (a pack pixel listed twice keeps its first colour, as in the shipped
  // sprites), and the pack shows above the hat rows wherever the hat is transparent.
  const behind = scarf ? [] : pixels(under?.hatBack ?? hair.back);
  const hairBehind = behind.filter(([j, i]) => i >= 0 && i < W && j < H && grid[j][i] === ".");
  const packBehind = new Map<string, [number, number, string]>();
  for (const [j, i, c] of (back ? pack.back : []) as readonly (readonly [number, number, string])[]) {
    if (i >= 0 && i < W && j < H && grid[j][i] === "." && !packBehind.has(`${j},${i}`)) packBehind.set(`${j},${i}`, [j, i, c]);
  }
  paint(grid, hairBehind);
  paint(grid, [...packBehind.values()]);
  if (covered) {
    hat.forEach((text, j) => (grid[j] = [...text]));
    // Hair wider than the hat shows beside it.
    if (under?.hatBack || character.hair in NEW_HAIR) paint(grid, behind.filter(([j, i]) => j < 9 && grid[j][i] === "."));
    paint(grid, [...packBehind.values()].filter(([j, i]) => j < 9 && grid[j][i] === "."));
  }
  else if (avatar.head === FOUNDERS_CROWN) paint(grid, pixels(D.crown));
  else paint(grid, pixels(HEADWEAR[avatar.head]?.front ?? {}));
  return grid;
}

/** Other pants or shoes than the outfit's own, on the marker's rows (11 wide, without the outline yet). */
function dressMini(rows: Grid, { outfit, pants, shoes }: Wearing, frame?: number) {
  const M = PIECES.mini;
  const newPants = pants !== ownPants(outfit) && !PIECES.coversPants.includes(outfit);
  const newShoes = shoes !== ownShoes(outfit) && !PIECES.coversShoes.includes(outfit);
  const long = M.long[outfit];
  if (long) {
    const recolour = (from: string | undefined, to: string) => { if (from) for (const j of [10, 11, 12]) rows[j] = rows[j].map((key) => (key === from ? to : key)); };
    if (newPants) recolour(long.pants, M.pants[pants][0].replaceAll(".", "")[0]);
    if (newShoes) recolour(long.shoes, M.shoes[shoes].replaceAll(".", "").slice(-1));
    return;
  }
  if (newPants) {
    [rows[10], rows[11]] = M.pants[pants].map((text) => [...text]);
    for (const [j, text] of Object.entries(M.redrawn[outfit] ?? {})) rows[Number(j)] = [...text];
  }
  const glow = frame === undefined || PIECES.coversShoes.includes(outfit) ? undefined : MOTION[shoes]?.mini?.[frame]?.[5];
  if (newPants || newShoes || glow) {
    rows[12] = [...(glow ?? M.shoes[shoes])];
    if (pants === "linen_pants") rows[12][1] = rows[12][9] = "c";
  }
}

const BARE_FACE = ["..sssssss..", "..sessses..", "..sssssss.."];
/** The 13 x 15 map sprite, outlined like the shipped one. */
export function miniGrid(avatar: Avatar, frame?: number): Grid {
  const character = normalizeCharacter(avatar);
  const crown = avatar.head === FOUNDERS_CROWN;
  const worn = drawn(avatar, avatar.head);
  const hatted = crown || worn in MINI_GRIDS;
  const outfit: OutfitLayers = OUTFIT_LAYERS[drawn(avatar, avatar.outfit)] ?? (D.outfits.trail_jacket as unknown as OutfitLayers);
  const own = outfit.mini;
  const grids = MINI_GRIDS[crown || !hatted ? "gold_cap" : worn];
  const rows = (grids[drawn(avatar, avatar.outfit)] ?? grids.trail_jacket).map((row) => [...row]);
  if (crown) D.mini.crown.forEach((text, j) => (rows[j] = [...text]));
  if (!hatted) for (let j = 0; j < 4; j++) rows[j] = j < 3 ? Array(11).fill(".") : [...BARE_FACE[0]];
  const moved = frame === undefined ? undefined : MOTION[avatar.outfit]?.mini?.[frame];
  own?.forEach((text, j) => (rows[7 + j] = [...(moved?.[j] ?? text)]));
  const strap = MINI_STRAPS[drawn(avatar, avatar.pack)] ?? D.mini.straps.daypack;
  if (!own || !outfit.poncho) for (const j of [7, 8]) for (const i of [2, 8]) if (!own || !".s".includes(rows[j][i])) rows[j][i] = strap;
  dressMini(rows, avatar, frame);
  const states = hairStates(character.hair);
  const face = (D.mini.faces as unknown as Record<string, { rows: readonly string[]; extra: Pixels } | undefined>)[character.hair];
  if (hatted && face && !states.miniHat) {
    face.rows.forEach((text, k) => (rows[4 + k] = [...text]));
    for (const [j, i] of face.extra) rows[j as number][i as number] = "h";
  } else {
    BARE_FACE.forEach((text, k) => (rows[4 + k] = [...text]));
    const scarf = HEADWEAR[avatar.head]?.covers;
    if (hatted) paint(rows, states.miniHat ? pixels(states.miniHat) : pixels(states.mini).filter(([j]) => j >= 4));
    else if (!scarf) paint(rows, pixels(states.mini));
  }
  paint(rows, pixels(HEADWEAR[avatar.head]?.mini ?? {}));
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
 * glasses are two black frames above pale lenses, a beard fills the chin row and hangs onto the collar,
 * a moustache is two dashes, stubble alternates the darker skin shade (coordinates only; the colour is chosen below), freckles and blush mark the cheeks.
 */
export const MINI_DETAILS: Record<"freckles" | "blush", readonly (readonly [number, number])[]> = {
  freckles: [[6, 3], [6, 5], [6, 7]],
  blush: [[6, 2], [6, 3], [6, 7], [6, 8]],
};
const MINI_GLASSES: Record<"frame" | "lens", readonly (readonly [number, number])[]> = {
  frame: [[4, 2], [4, 3], [4, 4], [4, 6], [4, 7], [4, 8], [5, 5]],
  lens: [[5, 2], [5, 4], [5, 6], [5, 8]],
};
export const MINI_FACIAL_HAIR: Record<"stubble" | "moustache" | "beard", readonly (readonly [number, number])[]> = {
  stubble: [[6, 2], [6, 4], [6, 6], [6, 8], [5, 2], [5, 8]],
  moustache: [[6, 3], [6, 4], [6, 6], [6, 7]],
  beard: [[5, 2], [5, 8], [6, 2], [6, 3], [6, 4], [6, 5], [6, 6], [6, 7], [6, 8], [7, 4], [7, 5], [7, 6]],
};

export const luminance = ([r, g, b]: Rgb) => {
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
 * sprite. A detail whose design colour would vanish against the chosen skin or hair (an auburn beard on a brown face) takes the next legible shade of the same palette instead.
 */
export function mapGrid(avatar: Avatar, frame?: number): Grid {
  const character = normalizeCharacter(avatar);
  const grid = miniGrid(avatar, frame);
  const colours = palette(character);
  const skin = colours.s;
  const put = (list: readonly (readonly [number, number])[], key: string) => {
    // A beard grows round the glasses.
    for (const [j, i] of list) if (![".", "O", "lens"].includes(grid[j + 1][i + 1])) grid[j + 1][i + 1] = key;
  };
  const choose = {
    freckles: () => legible(colours, ["r", "O"], skin, 1.6),
    blush: () => legible(colours, ["P", "x", "w"], skin, 1.5),
    stubble: () => "k",
    moustache: () => legible(colours, ["h", "H", "O", "z"], skin, 1.5),
    beard: () => legible(colours, ["h", "H", "O", "z"], skin, 1.5),
  };
  if (character.detail === "glasses") for (const key of ["frame", "lens"] as const) put(MINI_GLASSES[key], key);
  if (character.detail === "freckles" || character.detail === "blush") put(MINI_DETAILS[character.detail], choose[character.detail]());
  if (character.facialHair !== "none") put(MINI_FACIAL_HAIR[character.facialHair], choose[character.facialHair]());
  if (character.base === "feminine") feminineMini(grid, character.facialHair === "beard");
  return grid;
}
/** The feminine body at the marker's size: taller eyes, red lips, and one pixel less on each arm that hair leaves free. */
function feminineMini(grid: Grid, bearded: boolean) {
  for (const i of [4, 8]) if (grid[5][i] === "s" && grid[6][i] === "e") grid[5][i] = "e";
  if (!bearded) grid[7][6] = "lip";
  for (const j of [8, 9, 10]) {
    const row = grid[j];
    const first = row.findIndex((key) => key !== ".");
    const last = row.findLastIndex((key) => key !== ".");
    if ([row[first + 1], row[last - 1]].some((key) => key === "h" || key === "H")) continue;
    const gone = j === 8 ? 1 : 2; // on the shoulders the strap of the pack stays
    const kept = row.slice(first, last + 1).filter((_, i) => i !== gone && i !== last - first - gone);
    grid[j] = row.map((_, i) => kept[i - first - 1] ?? ".");
  }
  // Hair that ended on the wider shoulders and the hands keep their outline, and none is left where the arms were.
  const beside = (j: number, i: number) => [grid[j - 1][i], grid[j + 1][i], grid[j][i - 1], grid[j][i + 1]].some((key) => key !== undefined && !"O.".includes(key));
  for (const j of [8, 9, 10, 11]) {
    grid[j].forEach((key, i) => {
      if (key === "." && beside(j, i)) grid[j][i] = "O";
      else if (key === "O" && (i < 3 || i > 9) && !beside(j, i)) grid[j][i] = ".";
    });
  }
}
