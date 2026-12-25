// The character as people see them (change 0062): the 21 x 26 layers of character.ts on a body of 21 x 30, with a face that
// shows. One row more in the face, two in the clothes and one in the legs; a smile, brows, brighter eyes, and beards,
// glasses and freckles that stand out from every skin. Clothes get a darker edge where they touch skin of nearly the same
// colour. Since change 0064 the shirt, the pants and the shoes are separate pieces, there are twelve faces, and the
// character can turn around. Since change 0065 the feminine body has its own chin, lashes, brows, arms and waist. The rules are those of design/places/characters/polish.py and wear.py;
// personGolden.generated.json holds those scripts' own drawings and person.test.ts compares them. The small character on
// the Map is character.ts's mapGrid.
import { equippedGrid } from "../competition/art.ts";
import { MOTION, PALETTES, PIECES, characterPalette, contrastRatio, luminance, movingPieces, ownPants, ownShoes, type Avatar, type Runs } from "./character.ts";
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

export const EYES: Record<Avatar["eyes"], Rgb> = { umber: [92, 52, 34], hazel: [190, 128, 40], green: [54, 156, 92], blue: [58, 122, 226], grey: [124, 142, 168] };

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
  const around = avatar.facialHair === "beard" ? beard : avatar.facialHair === "stubble" ? stubble : skin;
  const full = avatar.facialHair === "beard" ? mix(skin, [214, 84, 84], 0.5) : avatar.base === "feminine" ? mix(skin, [196, 44, 70], 0.85) : mix(skin, [150, 42, 48], 0.74);
  const line: Rgb = bright > 0.12 ? mix(hair, palette.O, 0.55) : [16, 8, 12];
  return {
    ...palette,
    e: eye, eyeTop: mix(eye, [18, 10, 14], 0.72),
    hairEdge: mix(hair, [16, 10, 18], 0.3),
    beard, beardLight: mix(beard, light, 0.45), brow: mix(beard, skin, avatar.base === "feminine" ? 0.55 : 0.3), stubble,
    mouth: mix(around, full, 0.85), corner: mix(around, full, 0.45), line, lineEnd: mix(skin, line, 0.55), lash: mix(skin, [18, 10, 14], 0.5), tear: [64, 150, 240], tearLight: [132, 204, 255],
    open: mix(skin, [60, 10, 20], 0.88), lips: mix(skin, [190, 34, 62], 0.9), tongue: [230, 96, 108], teeth: [255, 250, 242],
    freckle: bright > 0.2 ? mix(skin, [150, 70, 40], 0.4) : mix(skin, [20, 8, 8], 0.55),
    blush: mix(skin, [236, 92, 100], 0.45),
    r: mix(skin, palette.r, 0.4), // the shadow beside the ear, soft enough not to join the cheeks
    lens: mix(skin, [150, 206, 240], 0.62),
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
/** Round black glasses. A pale strip of lens beside each eye keeps the frame apart from the eye, also on dark skin and hair. */
const GLASSES: Cells = {
  10: [...span(6, 8, "frame"), ...span(12, 14, "frame")],
  11: [[5, "frame"], [6, "lens"], ...span(9, 11, "frame"), [14, "lens"], [15, "frame"]],
  12: [[5, "frame"], [6, "lens"], [9, "frame"], [11, "frame"], [14, "lens"], [15, "frame"]],
  13: [...span(6, 8, "frame"), ...span(12, 14, "frame")],
};
/** The mouth of every face. "lips" is an open mouth, with red lips on the feminine body. */
const SMILE: Cells = { 14: span(9, 11, "lips"), 15: [[10, "tongue"]] };
const MOUTHS: Record<Avatar["face"], Cells> = {
  smile: SMILE, wink: SMILE, happy: SMILE,
  laugh: { 14: span(8, 12, "teeth"), 15: [[9, "open"], [10, "tongue"], [11, "open"]] },
  cheeky: { 14: span(9, 11, "mouth"), 15: span(10, 11, "tongue") },
  smirk: { 14: [[12, "mouth"]], 15: span(9, 11, "mouth") },
  calm: { 14: span(9, 11, "mouth") },
  shy: { 15: span(10, 11, "mouth") },
  surprised: { 14: span(9, 11, "open"), 15: span(9, 11, "open") },
  sleepy: { 14: [[10, "open"]], 15: [[10, "open"]] },
  sad: { 15: [[9, "corner"], [10, "mouth"], [11, "corner"]] },
  angry: { 15: span(9, 11, "mouth") },
};
const skinAt = (...columns: number[]): Cells => ({ 11: columns.map((i) => [i, "s"]), 12: columns.map((i) => [i, "s"]) });
/** Eyes drawn again over the open ones: first the skin, then small arcs or lines. */
const LINES: Partial<Record<Avatar["face"], readonly Cells[]>> = {
  happy: [skinAt(7, 8, 12, 13), { 11: [...span(7, 8, "line"), ...span(12, 13, "line")], 12: [[6, "lineEnd"], [9, "lineEnd"], [11, "lineEnd"], [14, "lineEnd"]] }],
  wink: [skinAt(12, 13), { 12: span(11, 13, "line") }],
  cheeky: [skinAt(7, 8), { 12: span(7, 9, "line") }],
  sleepy: [skinAt(7, 8, 12, 13), { 12: [...span(7, 9, "line"), ...span(11, 13, "line")] }],
  shy: [{ 11: [[7, "eyeTop"], [12, "eyeTop"], [8, "w"], [13, "w"]], 12: [[7, "e"], [12, "e"], [8, "w"], [13, "w"]] }],
  smirk: [{ 11: [...span(7, 8, "line"), ...span(12, 13, "line")] }],
};
/** Angry brows lie over the hair and glasses too. */
const ANGRY: Cells = { 10: [...span(6, 7, "line"), ...span(13, 14, "line")], 11: [...span(8, 9, "line"), ...span(11, 12, "line")] };
const TEARS: Cells = { 13: [[7, "tearLight"], [13, "tearLight"]], 14: [[7, "tear"], [13, "tear"]] };
const FACE = new Set(["s", "k", "r", "w", "e", "P", "stubble", "beard", "beardLight"]);
const each = (layer: Cells, visit: (j: number, i: number, key: string) => void) => {
  for (const [row, cells] of Object.entries(layer)) for (const [i, key] of cells) visit(Number(row), i, key);
};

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
  const put = (layer: Cells) => each(layer, (j, i, key) => { if (FACE.has(grid[j][i])) grid[j][i] = key; });
  const mood = avatar.face;
  const [feminine, bearded] = [avatar.base === "feminine", avatar.facialHair === "beard"];
  if (avatar.detail === "freckles") put(FRECKLES);
  if (avatar.detail === "blush") put(blush(grid));
  put(BEARDS[avatar.facialHair]);
  // In a beard an open mouth gets lost, so teeth show there; the beard goes on under a low mouth.
  const smiles = MOUTHS[mood] === SMILE;
  const mouth: Cells = bearded && smiles ? { 14: span(9, 11, "teeth"), 15: feminine ? span(9, 11, "lips") : [] } : MOUTHS[mood];
  const up = bearded && ["shy", "smirk", "sad", "angry"].includes(mood) ? 1 : 0;
  const cells = new Set<string>();
  each(mouth, (j, i, key) => {
    cells.add(`${j - up},${i}`);
    put({ [j - up]: [[i, key === "lips" && !feminine ? "open" : key]] });
  });
  for (const j of [12, 13, 14]) {
    grid[j].forEach((key, i) => {
      if ((key === "freckle" || key === "blush") && [-1, 0, 1].some((y) => [-1, 0, 1].some((x) => cells.has(`${j + y},${i + x}`)))) grid[j][i] = "s";
    });
  }
  for (const i of [8, 12]) if (grid[11][i] === "e") grid[11][i] = "eyeTop";
  const free = (row: number) => [7, 8, 12, 13].every((i) => grid[row][i] === "s");
  if (mood === "sad" && free(8) && free(9)) put({ 9: [...span(6, 7, "brow"), ...span(13, 14, "brow")], 8: [...span(8, 9, "brow"), ...span(11, 12, "brow")] });
  else if (mood !== "angry" && free(9)) put({ [mood === "surprised" && free(8) ? 8 : 9]: [...span(7, 8, "brow"), ...span(12, 13, "brow")] });
  // A fringe that ends on the closed eyes would hide their shape.
  if (mood === "happy") for (const i of [7, 8, 12, 13]) if ("Oh".includes(grid[10][i]) && ["w", "e", "eyeTop", "s"].includes(grid[11][i])) grid[10][i] = "s";
  // What a later line covers was skin or eye before the first.
  const eyes = new Set(["w", "e", "eyeTop", "s"]);
  const drawn = new Map<string, [number, number, string]>();
  for (const layer of LINES[mood] ?? []) each(layer, (j, i, key) => drawn.set(`${j},${i}`, [j, i, key]));
  for (const [j, i, key] of drawn.values()) if (eyes.has(grid[j][i])) grid[j][i] = key;
  if (mood === "shy" && !bearded) put(blush(grid));
  if (mood === "sad") each(TEARS, (j, i, key) => (grid[j][i] = key));
  if (avatar.detail === "glasses") {
    each(GLASSES, (j, i, key) => (grid[j][i] = key));
    for (const row of [11, 12]) for (const i of [7, 8, 12, 13]) if (grid[row][i] === "s") grid[row][i] = "lens";
    // The dark top of the eye would melt into the frame.
    for (const i of [8, 12]) if (grid[11][i] === "eyeTop") grid[11][i] = "e";
  }
  if (mood === "angry") each(ANGRY, (j, i, key) => (grid[j][i] = key));
  if (feminine) soften(grid, avatar);
  // A darker lower edge, so the shape of the hair reads.
  for (let j = 0; j < 26; j++) grid[j].forEach((key, i) => { if (key === "h" && grid[j + 1][i] === "O") grid[j][i] = "hairEdge"; });
}

const JAW = new Set(["s", "k", "r", "stubble", "freckle", "blush"]);
/** The feminine face: a lash beside each open eye and a narrower chin. */
function soften(grid: Grid, avatar: Avatar) {
  for (const at of [(i: number) => i, (i: number) => BODY.width - 1 - i]) {
    if (avatar.face !== "angry" && ["w", "e", "eyeTop"].includes(grid[11][at(7)]) && grid[11][at(6)] === "s") {
      // Beside a bare ear a full lash would run into the outline of the face.
      grid[11][at(6)] = ["s", "r"].includes(grid[11][at(4)]) ? "lash" : "line";
    }
    if (avatar.facialHair === "beard") continue;
    for (const [j, i] of [[14, 6], [15, 7]]) if (JAW.has(grid[j][at(i)])) grid[j][at(i)] = "O";
    // The outline that nothing is left beside.
    for (const j of [14, 15]) {
      for (let i = 0; i < 10; i++) {
        if (grid[j][at(i)] === ".") continue;
        const beside = [grid[j][at(i - 1)], grid[j][at(i + 1)], grid[j - 1][at(i)], grid[j + 1][at(i)]];
        if (grid[j][at(i)] !== "O" || beside.some((key) => key !== undefined && key !== "O" && key !== ".")) break;
        grid[j][at(i)] = ".";
      }
    }
  }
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

// ---------------------------------------------------------------------------------------------- shirt, pants and shoes
const SMOOTH = { facialHair: "none", detail: "none", base: "masculine" } as const; // the face and the body are drawn here, on layers without them
const empty = (): Grid => Array.from({ length: BODY.height }, () => Array<string>(BODY.width).fill("."));
const lay = (grid: Grid, rows: Readonly<Record<string, string>> = {}) => {
  for (const [j, text] of Object.entries(rows)) [...text].forEach((key, i) => { if (key !== ".") grid[Number(j)][i] = key; });
};
/** The drawn colour of a signature piece shares the shape and the rules of the piece itself. */
const drawnAs = (avatar: Avatar, id: string) => (avatar.palettes?.[id] === PALETTES[id] && PALETTES[id]) || id;

/** The clothes on the feminine body: one column less on each arm, and a waist. From the front and from behind. */
function fitted(grid: Grid, { base }: Avatar): Grid {
  if (base !== "feminine") return grid;
  for (let j = NECK; j < 24; j++) {
    const row = grid[j];
    const first = row.findIndex((key) => key !== ".");
    if (first < 0 || first > 6) continue;
    let last = row.findLastIndex((key) => key !== ".");
    if (row[first] === "O" && last === BODY.width - 2 - first) row[++last] = "O"; // the Trail jacket's open right sleeve
    const gone = j < 18 ? 1 : 2; // above the arms the strap of the pack stays
    const kept = row.slice(first, last + 1).filter((_, i) => i !== gone && i !== last - first - gone);
    grid[j] = row.map((_, i) => kept[i - first - 1] ?? ".");
  }
  for (const j of [20, 21, 22]) {
    const row = grid[j];
    if (row[4] === "." && row[6] !== "." && ![row[7], row[8], row[12], row[13]].includes("O")) row[7] = row[13] = "O";
  }
  // A hem that is wider than the row above it stays outlined.
  for (let j = NECK; j < 24; j++) grid[j].forEach((key, i) => { if (key === "." && !"O.".includes(grid[j + 1][i])) grid[j][i] = "O"; });
  return grid;
}

/** What lay beside the wider arms, such as hair, gets an outline where they were. */
function closed(grid: Grid, { base }: Avatar) {
  if (base !== "feminine") return;
  const drawn = (j: number, i: number) => grid[j][i] !== undefined && !"O.".includes(grid[j][i]);
  const open: [number, number][] = [];
  for (let j = NECK; j < 24; j++) for (let i = 0; i < BODY.width; i++)
    if (grid[j][i] === "." && (drawn(j - 1, i) || drawn(j + 1, i) || drawn(j, i - 1) || drawn(j, i + 1))) open.push([j, i]);
  for (const [j, i] of open) grid[j][i] = "O";
}

/** The shirt alone, sleeves and hands included. `frame`: of cloth that moves. */
function shirt(avatar: Avatar, frame?: number): Grid {
  const layers = tall(equippedGrid({ ...avatar, ...SMOOTH, hair: "buzz", head: "none" }, false, frame, { back: false }));
  const [grid, long] = [empty(), PIECES.long[avatar.outfit] ?? {}];
  for (let j = NECK; j < BODY.height; j++) {
    const row = PIECES.redrawn[avatar.outfit]?.[j] ?? layers[j];
    const edge = j > 23 ? long[j] ?? -1 : 10;
    for (let i = 0; i < BODY.width; i++) if (i <= edge || i >= BODY.width - 1 - edge) grid[j][i] = row[i];
  }
  return grid;
}

/** The clothes on an empty grid, from the shoes up. */
function dressed(avatar: Avatar, top: Grid, frame?: number): Grid {
  const { outfit } = avatar;
  // Under a coat to the ground nothing else may stick out.
  const pants = PIECES.coversPants.includes(outfit) ? ownPants(outfit) : avatar.pants;
  const shoes = PIECES.coversShoes.includes(outfit) ? ownShoes(outfit) : avatar.shoes;
  const grid = empty();
  const whole = PIECES.onePiece.includes(outfit);
  const legs = whole ? (outfit === "meadow_dress" ? PIECES.bare : {}) : PIECES.pants[pants];
  lay(grid, legs);
  lay(grid, PIECES.shoes[shoes]);
  if (frame !== undefined) lay(grid, MOTION[shoes]?.body?.[frame]);
  // Wide legs and a skirt fall over the boots.
  if (!whole && pants === "linen_pants") lay(grid, legs);
  if (!whole && pants === "swing_skirt") lay(grid, Object.fromEntries(Object.entries(legs).filter(([j]) => Number(j) < 27)));
  top.forEach((row, j) => row.forEach((key, i) => { if (key !== ".") grid[j][i] = key; }));
  if (!whole && pants === "swing_skirt" && !PIECES.long[outfit]) lay(grid, { 23: legs[23] });
  return grid;
}

/** From the front: what lies behind the clothes, the clothes, and the hair and straps in front of them. */
function front(avatar: Avatar, frame?: number): Grid {
  const bare = { ...avatar, ...SMOOTH };
  const grid = tall(equippedGrid(bare, false, undefined, { cloth: ".", straps: false }));
  const over = tall(equippedGrid(bare, false, undefined, { cloth: "#", straps: false }));
  const clothes = fitted(dressed(avatar, shirt(avatar, frame), frame), avatar);
  for (let j = NECK; j < BODY.height; j++) {
    for (let i = 0; i < BODY.width; i++) {
      if (over[j][i] !== "#") { if (over[j][i] !== ".") grid[j][i] = over[j][i]; }
      else if (clothes[j][i] !== ".") grid[j][i] = clothes[j][i];
    }
  }
  closed(grid, avatar);
  return grid;
}

// ---------------------------------------------------------------------------------------------- from behind
const hair = (key: string) => key === "h" || key === "H";
/** The head from behind: the front's outline, mirrored and full of hair or of the scarf. */
function headBehind(avatar: Avatar): Grid {
  const worn = drawnAs(avatar, avatar.head);
  const swap = PIECES.hatBehind[worn] ?? {};
  const grid = tall(equippedGrid({ ...avatar, ...SMOOTH }, false, undefined, { cloth: ".", straps: false, back: false }))
    .map((row, j) => row.slice(0, BODY.width).reverse().map((key) => (j < 9 && swap[key]) || key));
  const columns = (row: string[], is: (key: string) => boolean) => row.flatMap((key, i) => (is(key) ? [i] : []));
  if (worn === "headscarf") {
    for (let j = 6; j < BODY.height; j++) {
      const cloth = columns(grid[j], (key) => "123".includes(key));
      for (let i = cloth[0] + 1; i < cloth[cloth.length - 1]; i++) {
        if (!"13".includes(grid[j][i]) || (j < 16 && grid[j][i] !== "3")) grid[j][i] = (i === 8 || i === 12) && j > 11 ? "2" : "1";
      }
    }
    return grid;
  }
  // A crown, a cloud or nothing: the hair goes on under it.
  const bare = worn === "none" || PIECES.onHair.includes(worn) || worn.endsWith("_laurel") || MOTION[worn] !== undefined;
  for (let j = 5; j < 14; j++) {
    const inside = columns(grid[j], (key) => key !== ".");
    for (let i = Math.max(5, inside[0] + 1); i < Math.min(16, inside[inside.length - 1]); i++) {
      if (j > 8 || worn === "none" || (bare && "hHskrewbO".includes(grid[j][i]))) grid[j][i] = "h";
    }
  }
  for (let i = 6; i < 15; i++) grid[14][i] = i > 6 && i < 14 ? "s" : "O";
  // Loose hair falls together behind; braids, tails and buns stay apart.
  const long = PIECES.apart.includes(avatar.hair) ? [] : Array.from({ length: BODY.height - 14 }, (_, n) => 14 + n)
    .filter((j) => columns(grid[j], hair).length > 1 && grid[j].slice(0, 8).some(hair) && grid[j].slice(13).some(hair));
  const spans = long.map((j) => { const found = columns(grid[j], hair); return [j, found[0], found[found.length - 1]] as const; });
  spans.forEach(([j, from, to], n) => {
    for (let i = from; i <= to; i++) {
      grid[j][i] = "h";
      if (n === spans.length - 1) grid[j + 1][i] = "O";
    }
  });
  const strands = [[9, 8], [10, 12], [11, 7], [11, 10], [12, 13], [13, 9], [13, 12], [13, 6], [13, 14], ...long.flatMap((j) => [[j, 7 + (j % 2)], [j, 12 + (j % 2)]])];
  for (const [j, i] of strands) if (grid[j][i] === "h") grid[j][i] = "hairEdge";
  return grid;
}

/** A pack as wide as the shoulders would hide the feminine arms, so it loses the column beside each edge.
 *  What is wider, like a bedroll, keeps its width, and the pack below it keeps its rails and loses the column after them. */
function slim(rows: readonly string[], column: number): readonly string[] {
  const [a, b] = [5 - column, 15 - column];
  if (a < 0 || b >= rows[0].length) return rows;
  const whole = a === 0 && rows[0].length === 11;
  const k = whole ? 1 : 2;
  return rows.map((text) => {
    const drawn = [...text].flatMap((key, i) => (key === "." ? [] : [i]));
    if (!whole && !(drawn[0] === a && drawn[drawn.length - 1] === b)) return text;
    return `${text.slice(0, a)}.${text.slice(a, a + k)}${text.slice(a + k + 1, b - k)}${text.slice(b - k + 1, b + 1)}.${text.slice(b + 1)}`;
  });
}

/** The whole character from behind, with the pack on their back. */
function back(avatar: Avatar): Grid {
  const grid = headBehind(avatar);
  const top = empty();
  lay(top, PIECES.backs[drawnAs(avatar, avatar.outfit)]);
  const clothes = fitted(dressed(avatar, top), avatar);
  for (let j = NECK; j < BODY.height; j++) for (let i = 0; i < BODY.width; i++) if (clothes[j][i] !== "." && ".O".includes(grid[j][i])) grid[j][i] = clothes[j][i];
  closed(grid, avatar);
  if (!grid[15].slice(8, 13).some((key) => key === "h" || key === "hairEdge")) grid[15] = grid[15].map((key, i) => ("sk".includes(key) && i > 5 && i < 15 ? "s" : key));
  const { row, column, rows } = PIECES.onBack[drawnAs(avatar, avatar.pack)] ?? PIECES.onBack.daypack!;
  (avatar.base === "feminine" ? slim(rows, column) : rows).forEach((text, y) => {
    const drawn = [...text].flatMap((key, i) => (key === "." ? [] : [i]));
    for (const i of drawn) {
      const [j, x] = [row + y, column + i];
      // Where the pack ends on a sleeve, the sleeve is its edge.
      const sleeve = !".O".includes(clothes[j][x]) && grid[j][x] === clothes[j][x];
      if (!(sleeve && text[i] === "O" && (i === drawn[0] || i === drawn[drawn.length - 1]))) grid[j][x] = text[i];
    }
  });
  return grid;
}

export type Drawing = {
  /** Of clothes that move by themselves. */
  frame?: number;
  /** With what moves held still, as far as it lies on these cells, for pictures that are cut out of them. */
  held?: boolean;
  behind?: boolean;
};
/** The whole character, 21 x 30 cells, in keys of their own palette. */
export function person(avatar: Avatar, { frame, held = false, behind = false }: Drawing = {}): Person {
  const palette = colours(avatar);
  const grid = behind ? back(avatar) : front(avatar, frame);
  if (held && !behind) {
    const paint = (runs: Runs = [], under = false) => {
      for (const [x, y, keys] of runs) [...keys].forEach((key, i) => { if (!under || grid[y][x + i] === ".") grid[y][x + i] = key; });
    };
    const pieces = movingPieces(avatar);
    [...pieces].reverse().forEach((piece) => paint(piece.backStill, true));
    pieces.forEach((piece) => paint(piece.frontStill));
  }
  if (!behind) face(grid, avatar);
  seam(grid, palette);
  return { grid, palette };
}

/** One piece for a tile of Customize: the shirt with the player's own hands. Pants and shoes are pictures of their own. */
export function shirtAlone(avatar: Avatar): Person {
  const palette = colours(avatar);
  const grid = fitted(shirt(avatar), avatar);
  seam(grid, palette);
  return { grid, palette };
}

/** The face in the round chips: 13 x 13 cells centred on the eyes, from the lower hat or hair to the collar. */
export const faceGrid = ({ grid }: Person): Grid => grid.slice(5, 18).map((row) => row.slice(4, 17));
/** Head and shoulders with the whole hat, 17 x 17 cells. */
export const portraitGrid = ({ grid }: Person): Grid => grid.slice(0, 17).map((row) => row.slice(2, 19));
