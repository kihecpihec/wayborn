// Original Dawnwatch artwork. Indexed pixels use the same encoder as the equipped avatar.
import { normalizeAvatar } from "../avatar/appearance.ts";
import { characterPalette, composeGrid, mapGrid, type Parts } from "../avatar/character.ts";
import { pngDataUri, type Rgb } from "../avatar/png.ts";

function valley(night: boolean) {
  const grid = Array.from({ length: 96 }, () => Array<string>(160).fill("."));
  let seed = 338;
  const random = (n: number) => {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((seed * n) / 2147483647);
  };
  function block(x: number, y: number, w: number, h: number, c: string) {
    for (let j = Math.max(0, y); j < Math.min(96, y + h); j++) grid[j].fill(c, Math.max(0, x), Math.max(0, x + w));
  }
  const colors = night
    ? "101c39 192c54 243966 354980 4a6499 6d91bd 9abddb e9f6ff 607fb0 425a8a 304875 23365c 1a2949 121e37 0a1224 a6dfff"
    : "273966 494f85 796199 b06f98 d68389 f8a475 ffd589 fff4be d7807c 9a6380 664f79 3b426b 24365b 182643 101932 ffe59e";
  const palette: Record<string, Rgb> = {};
  colors.split(" ").forEach((value, i) => {
    palette[i] = [0, 2, 4].map((k) => parseInt(value.slice(k, k + 2), 16)) as unknown as Rgb;
  });
  for (let i = 0; i < 7; i++) block(0, [0, 9, 16, 24, 31, 37, 44][i], 160, 16, String(i));
  for (let i = 0; i < 82; i++) {
    const x = random(160),
      y = random(29);
    block(x, y, 1, 1, i % 4 ? "5" : "7");
    if (i % 17 === 0) {
      block(x - 1, y, 3, 1, "7");
      block(x, y - 1, 1, 3, "7");
    }
  }
  for (let y = -13; y <= 13; y++) {
    const w = Math.round(Math.sqrt(178 - y * y));
    block(80 - w, 37 + y, w * 2 + 1, 1, "7");
  }
  for (let i = 0; i < 24; i++) {
    const x = random(180) - 10,
      y = 16 + random(29),
      w = 4 + random(20);
    block(x, y, w, 1, "6");
    block(x + 3, y - 1, w >> 1, 1, "5");
  }
  for (let x = 0; x < 160; x++) {
    const ridge = Math.floor(
      38 + Math.sin(x * 0.15) * 5 + Math.cos(x * 0.34) * 2 + random(3) + 10 * Math.sin(x * 0.041),
    );
    block(x, ridge, 1, 64 - ridge, "8");
    block(x, ridge, 1, random(4), "6");
  }
  for (const [peak, y, width] of [
    [43, 32, 28],
    [116, 30, 30],
    [20, 22, 32],
    [144, 25, 34],
  ]) {
    for (let x = peak - width; x <= peak + width; x++) {
      const d = Math.abs(peak - x),
        r = y + Math.floor(d * 1.03 + random(3) + Math.sin(x) * 1.6);
      block(x, r, 1, 64 - r, "10");
      if (x < peak === peak > 80) block(x, r, 1, random(10) + 4, "9");
      if (d < 10) block(x, r, 1, random(5) + 1, d < 6 ? "7" : "5");
    }
  }
  block(0, 59, 160, 37, "9");
  for (let i = 0; i < 270; i++) {
    const x = random(160),
      y = 59 + random(34);
    block(x, y, random(8) + 1, 1, Math.abs(x - 78) < random(17) ? "15" : i % 2 ? "8" : "10");
  }
  function pine(x: number, y: number, h: number, c: string) {
    block(x, y - h, 1, h, c);
    for (let j = 2; j < h; j++) {
      const w = Math.floor(j * 0.22 * (j % 4 === 0 ? 0.68 : 1));
      block(x - w, y - h + j, 2 * w + 1, 1, c);
    }
  }
  for (let side = 0; side < 2; side++) {
    const at = (x: number) => (side ? 159 - x : x);
    for (let n = 0; n < 3; n++)
      for (let i = 0; i < 65 - 9 * n; i++) {
        const y = Math.floor(37 + 10 * n + i * 0.46 + Math.sin(i * 0.18) * 2 + random(2));
        block(at(i), y, 1, 29, String(11 + n));
        if (random(4) === 1) pine(at(i), y + 1, random(9) + 3, String(11 + n));
      }
    // Watchtowers, gold windows and forked standards.
    for (const [x, y] of [
      [31, 35],
      [24, 41],
      [37, 44],
    ]) {
      block(at(x) - 3, y, 7, 17, "12");
      block(at(x) - 4, y, 9, 3, "12");
      for (let j = -4; j <= 4; j += 4) block(at(x) + j, y - 2, 2, 2, "12");
      block(at(x), y + 3, 1, 3, "6");
      if (x === 31) {
        block(at(x), y - 13, 1, 13, "13");
        for (let i = 1; i < 11; i++) block(at(x + i), y - 12 + Math.floor(i / 5), 1, i > 7 ? 3 : 5, "6");
      }
    }
    for (const [x, y, h] of [
      [1, 80, 54],
      [10, 78, 40],
      [18, 82, 32],
      [25, 84, 24],
      [37, 86, 13],
      [44, 85, 11],
    ])
      pine(at(x), y, h + random(6), "14");
  }
  for (let x = 0; x < 160; x++) block(x, Math.floor(85 - Math.abs(80 - x) * 0.15 + random(3)), 1, 30, "14");
  return pngDataUri(grid, palette, 2);
}
export const dawn = valley(false),
  dusk = valley(true);
const pixels = (rows: string[]) => rows.map((r) => [...r]);
const ink = characterPalette(normalizeAvatar({}));
export const crown = pngDataUri(
  pixels([
    ".......O.......",
    "......OqO......",
    "OO...OqggO...OO",
    "OqO.OgggggO.OqO",
    "OqgOggqggggOggO",
    ".OgggqwwqggggO.",
    ".OqgggqqggggGO.",
    ".OGGGGGGGGGGGO.",
    ".OqqqqgggggggO.",
    "..OOOOOOOOOOO..",
  ]),
  ink,
  4,
);
export const items = ["Participation cap", "Podium pennant", "Champion laurel"] as const;
const hats = [
  [
    "........OOO..........",
    "......OOgqgOOO.......",
    ".....OiaaaaaAAO......",
    "....OiaaaaqqAAAO.....",
    "....OaaaaqqqqAAAO....",
    "....OaAAAAggAAAnO....",
    "....OnnOOOOOOOnnO....",
    "...OOggqqqqgggggOO...",
    "...OGGGOOOOOOOGGGO...",
  ],
  [],
  [
    ".....................",
    "...OO...........OO...",
    "...OqO.........OqO...",
    "...OgqO.......OqgO...",
    "..OOGgO.O...O.OgGOO..",
    "..OqOggOgO.OgOggOqO..",
    "...OqGOgqOgqgOGgqO...",
    "....OggggOaOggggO....",
    ".....OOOGGqGGOOO.....",
  ],
];
const minis = [
  ["....OqgOO....", "...OiaaaaO...", "..OiaaaqAAO..", ".OaaaaqqqAO..", ".OgggggggggO."],
  [],
  [".OqOOOOOOOqO.", ".OggOhhhOggO.", ".OqggOhOggqO.", "..OgqgagqgO..", "...OOGgGOO..."],
];
const flag = [
  "..O.......",
  ".OqO......",
  "..OOOOOOO.",
  "..OiaaaaAO",
  "..OaaqaaO.",
  "..OaqqqO..",
  "..OAaqaaO.",
  "..OAAAAAAO",
  "..OOOOOOO.",
  "..Ob......",
  "..Ob......",
  "..Ob......",
  "..Ob......",
  "..Ob......",
  "..Ob......",
  "..Ob......",
];
export const relics = [hats[0], flag, hats[2]].map((rows) => pngDataUri(pixels(rows), ink, 6));
export function seasonIcon(id: string) {
  const slot = /^s[1-9]\d*_(cap|pennant|laurel)$/.exec(id)?.[1];
  return slot ? relics[["cap", "pennant", "laurel"].indexOf(slot)] : null;
}
export function equippedGrid(a: ReturnType<typeof normalizeAvatar>, mini = false, frame?: number, parts?: Parts) {
  const item = a.head.endsWith("_cap") && a.head.startsWith("s") ? 0 : a.head.endsWith("_laurel") ? 2 : -1;
  const base = { ...a, head: item === 2 ? "none" : item === 0 ? "gold_cap" : a.head };
  const grid = mini ? mapGrid(base, frame) : composeGrid(base, frame, parts);
  if (a.pack.endsWith("_pennant") && parts?.back !== false) {
    const rows = mini ? ["OqOOO", "OaaAO", "OaqO.", "OAAAO", "OOOO.", "Ob...", "Ob...", "Ob...", "Ob..."] : flag;
    const x = mini ? 11 : 15;
    grid.forEach((row) => {
      while (row.length < x + rows[0].length) row.push(".");
    });
    rows.forEach((r, j) =>
      [...r].forEach((p, i) => {
        if (p !== "." && grid[j + 2][x + i] === ".") grid[j + 2][x + i] = p;
      }),
    );
  }
  if (item >= 0) {
    (mini ? minis : hats)[item].forEach((row, j) =>
      [...row].forEach((p, i) => {
        if (p !== "." || item === 0) grid[j][i] = p;
      }),
    );
  }
  return grid;
}
