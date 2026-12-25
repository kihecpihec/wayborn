// The character as people see them (change 0062): the 21 x 26 layers of character.ts on a body of 21 x 30, with a face that
// shows. One row more in the face, two in the clothes and one in the legs; a smile, brows, brighter eyes, and beards,
// glasses and freckles that stand out from every skin. Clothes get a darker edge where they touch skin of nearly the same
// colour. The rules are those of design/places/characters/polish.py; personGolden.generated.json holds that script's own
// drawings and person.test.ts compares them. The small character on the Map is character.ts's mapGrid and stays as it is.
import { equippedGrid } from "../competition/art.ts";
import { characterPalette, contrastRatio, luminance, movingPieces, type Avatar, type Runs } from "./character.ts";
import type { Rgb } from "./png.ts";

export const BODY = { width: 21, height: 30 } as const;
/** Which row of the layers each row of the body starts from. */
const ROWS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 13, 14, 15, 16, 17, 17, 18, 19, 19, 20, 21, 22, 23, 23, 24, 25] as const;
/** The first row of the clothes. */
const NECK = 16;

type Grid = string[][];
type Palette = Record<string, Rgb>;
type Cells = Readonly<Record<number, readonly (readonly [number, string])[]>>;
export type Person = { grid: Grid; palette: Palette };

const EYES: Record<Avatar["eyes"], Rgb> = { umber: [92, 52, 34], hazel: [190, 128, 40], green: [54, 156, 92], blue: [58, 122, 226], grey: [124, 142, 168] };

/** To the nearest whole number, a half to the even one, as the design script rounds. */
const whole = (value: number) => {
  const down = Math.floor(value);
  return value - down > 0.5 || (value - down === 0.5 && down % 2) ? down + 1 : down;
};
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [whole(a[0] + (b[0] - a[0]) * t), whole(a[1] + (b[1] - a[1]) * t), whole(a[2] + (b[2] - a[2]) * t)];

/** The colour itself, or the nearest darker one that stands out; a lighter one when nothing darker does. */
function until(colour: Rgb, against: Rgb, minimum: number): Rgb {
  for (const aim of [[96, 44, 14], [20, 13, 14], [255, 240, 220]] as const) {
    for (let step = 0; step < 17; step++) {
      const next = mix(colour, aim, step / 20);
      if (contrastRatio(next, against) >= minimum) return next;
    }
  }
  return colour;
}

/** The layers' colours, and those made from this skin and hair. */
function colours(avatar: Avatar): Palette {
  const palette = characterPalette(avatar);
  const { s: skin, h: hair, H: light } = palette;
  const bright = luminance(skin);
  const eye = EYES[avatar.eyes];
  const beard = until(hair, skin, 1.75);
  const stubble = mix(skin, beard, 0.38);
  // Gold wire that shows on every skin.
  const wire: Rgb = bright > 0.4 ? [178, 114, 26] : bright > 0.2 ? [246, 202, 98] : [218, 166, 70];
  return {
    ...palette,
    e: eye, eyeTop: mix(eye, [18, 10, 14], 0.72),
    hairEdge: mix(hair, [16, 10, 18], 0.3),
    beard, beardLight: mix(beard, light, 0.45), brow: mix(beard, skin, 0.3), stubble,
    open: mix(skin, [60, 10, 20], 0.88), lips: mix(skin, [190, 34, 62], 0.9), tongue: [230, 96, 108], teeth: [255, 250, 242],
    freckle: bright > 0.2 ? mix(skin, [150, 70, 40], 0.4) : mix(skin, [20, 8, 8], 0.55),
    blush: mix(skin, [236, 92, 100], 0.45),
    r: mix(skin, palette.r, 0.4), // the shadow beside the ear, soft enough not to join the cheeks
    wire, wireSoft: mix(skin, wire, 0.5), lens: mix(skin, [208, 236, 255], 0.4),
  };
}

const span = (from: number, to: number, key: string) => Array.from({ length: to - from + 1 }, (_, i): [number, string] => [from + i, key]);
const BEARDS: Record<Avatar["facialHair"], Cells> = {
  none: {},
  stubble: { 13: [[5, "stubble"], [15, "stubble"]], 14: span(6, 14, "stubble"), 15: span(7, 13, "stubble") },
  moustache: { 13: span(7, 13, "beard") },
  beard: {
    12: [[5, "beard"], [15, "beard"]], 13: [...span(5, 6, "beard"), ...span(8, 12, "beard"), ...span(14, 15, "beard")],
    14: span(6, 14, "beard"), 15: [[7, "beard"], ...span(8, 9, "beardLight"), ...span(10, 13, "beard")],
  },
};
// Nothing on the cheeks touches the mouth: that would widen it to a grin.
const FRECKLES: Cells = { 13: [[5, "freckle"], [7, "freckle"], [13, "freckle"], [15, "freckle"]] };
/** The two outermost cells of each cheek that hair leaves free. */
const blush = (grid: Grid): Cells => ({
  13: [[5, 6, 7], [15, 14, 13]].flatMap((side) => side.filter((i) => grid[13][i] === "s").slice(0, 2).map((i): [number, string] => [i, "blush"])),
});
/** Round wire glasses, softer beside the nose so that the wire looks thin. */
const GLASSES: Cells = {
  10: [...span(7, 8, "wire"), ...span(12, 13, "wire")],
  11: [[6, "wire"], [9, "wireSoft"], [10, "wire"], [11, "wireSoft"], [14, "wire"]],
  12: [[6, "wire"], [9, "wireSoft"], [11, "wireSoft"], [14, "wire"]],
  13: [...span(7, 8, "wire"), ...span(12, 13, "wire")],
};
const FACE = new Set(["s", "k", "r", "w", "e", "P", "stubble", "beard", "beardLight"]);

function tall(layers: Grid): Grid {
  const grid = ROWS.map((row) => [...layers[row]]);
  // The added face row is as wide as the one above it, without the ears.
  for (const [ear, beside, inside] of [[5, 3, 6], [15, 17, 14]]) if (grid[13][ear] === "O" && grid[13][beside] === "." && grid[13][inside] === "s") grid[13][ear] = "s";
  // A wide hem keeps one row of outline: in the added leg row only the outline beside the legs stays.
  const legs = [...grid[27]];
  const drawn = (key: string | undefined) => key !== undefined && key !== "O" && key !== ".";
  legs.forEach((key, i) => {
    if (key === "O" && grid[26][i] === "O" && grid[28][i] === "." && !drawn(legs[i - 1]) && !drawn(legs[i + 1])) grid[27][i] = ".";
  });
  return grid;
}

function face(grid: Grid, avatar: Avatar) {
  if (avatar.hair === "crop") { // a strand hung into the eye
    if ("Oh".includes(grid[11][9])) grid[11][9] = "s";
    if (grid[11][8] === "O") grid[11][8] = "e";
  }
  // A strand just above an eye would read as part of it.
  for (const i of [8, 12]) if (grid[10][i] === "O" && [grid[10][i - 1], grid[10][i + 1]].includes("s") && ["e", "w"].includes(grid[11][i])) grid[10][i] = "s";
  // Hats and hair stay in front of the face.
  const put = (layer: Cells) => {
    for (const [row, cells] of Object.entries(layer)) for (const [i, key] of cells) if (FACE.has(grid[Number(row)][i])) grid[Number(row)][i] = key;
  };
  const feminine = avatar.base === "feminine";
  if (avatar.detail === "freckles") put(FRECKLES);
  if (avatar.detail === "blush") put(blush(grid));
  put(BEARDS[avatar.facialHair]);
  // Everyone smiles. In a beard an open mouth gets lost, so teeth show there.
  if (avatar.facialHair === "beard") {
    put({ 14: span(9, 11, "teeth") });
    if (feminine) put({ 15: span(9, 11, "lips") });
  } else put({ 14: span(9, 11, feminine ? "lips" : "open"), 15: [[10, "tongue"]] });
  for (const i of [8, 12]) if (grid[11][i] === "e") grid[11][i] = "eyeTop";
  if ([7, 8, 12, 13].every((i) => grid[9][i] === "s")) put({ 9: [...span(7, 8, "brow"), ...span(12, 13, "brow")] });
  if (avatar.detail === "glasses") {
    for (const [row, cells] of Object.entries(GLASSES)) for (const [i, key] of cells) grid[Number(row)][i] = key;
    for (const row of [11, 12]) for (const i of [7, 8, 12, 13]) if (grid[row][i] === "s") grid[row][i] = "lens";
  }
  // A darker lower edge, so the shape of the hair reads.
  for (let j = 0; j < 26; j++) grid[j].forEach((key, i) => { if (key === "h" && grid[j + 1][i] === "O") grid[j][i] = "hairEdge"; });
}

/** Colours closer than this (CIE76 in Lab) read as one shape. */
const APART = 20;
function lab(colour: Rgb): Rgb {
  const [r, g, b] = colour.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const f = (t: number) => (t > 0.008856 ? t ** (1 / 3) : 7.787 * t + 16 / 116);
  const [x, y, z] = [f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), f(0.2126 * r + 0.7152 * g + 0.0722 * b), f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089)];
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export const colourDistance = (a: Rgb, b: Rgb) => {
  const [p, q] = [lab(a), lab(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};

/** Where clothes touch skin of nearly the same colour, their edge gets darker until the two read apart. */
function seam(grid: Grid, palette: Palette) {
  const edges: [number, number, string][] = [];
  for (let j = NECK; j < BODY.height; j++) {
    for (let i = 0; i < BODY.width; i++) {
      const key = grid[j][i];
      if ("Osk.".includes(key) || !palette[key]) continue;
      const skins = [[j, i + 1], [j, i - 1], [j + 1, i], [j - 1, i]]
        .flatMap(([y, x]) => (y >= NECK - 1 && y < BODY.height && x >= 0 && x < BODY.width && "sk".includes(grid[y][x]) ? [palette[grid[y][x]]] : []));
      const reads = (colour: Rgb) => skins.every((skin) => colourDistance(colour, skin) >= APART);
      if (reads(palette[key])) continue;
      const darker = [2, 3, 4, 5, 6, 7, 8].map((t) => mix(palette[key], palette.O, t / 10)).find(reads) ?? palette.O;
      edges.push([j, i, `edge ${darker.join(" ")}`]);
      palette[`edge ${darker.join(" ")}`] = darker;
    }
  }
  for (const [j, i, key] of edges) grid[j][i] = key;
}

/**
 * The whole character, 21 x 30 cells, in keys of their own palette. `frame`: of an outfit whose cloth itself moves.
 * `held`: with what moves held still, as far as it lies on these cells, for pictures that are cut out of them.
 */
export function person(avatar: Avatar, { frame, held = false }: { frame?: number; held?: boolean } = {}): Person {
  // The face is drawn here, so the layers come without one.
  const grid = tall(equippedGrid({ ...avatar, base: "masculine", facialHair: "none", detail: "none" }, false, frame));
  if (held) {
    const paint = (runs: Runs = [], behind = false) => {
      for (const [x, y, keys] of runs) [...keys].forEach((key, i) => { if (!behind || grid[y][x + i] === ".") grid[y][x + i] = key; });
    };
    const pieces = movingPieces(avatar);
    [...pieces].reverse().forEach((piece) => paint(piece.backStill, true));
    pieces.forEach((piece) => paint(piece.frontStill));
  }
  const palette = colours(avatar);
  face(grid, avatar);
  seam(grid, palette);
  return { grid, palette };
}

/** The face in the round chips: 13 x 13 cells centred on the eyes, from the lower hat or hair to the collar. */
export const faceGrid = ({ grid }: Person): Grid => grid.slice(5, 18).map((row) => row.slice(4, 17));
/** Head and shoulders with the whole hat, 17 x 17 cells. */
export const portraitGrid = ({ grid }: Person): Grid => grid.slice(0, 17).map((row) => row.slice(2, 19));
