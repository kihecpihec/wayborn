// Sprite images as data URIs, for the map page and for composed (non-default) characters.
// The 100 shipped looks with the default character keep their shipped PNGs, so existing players see no change.
// Everything else is composed from the layers (character.ts) and cached. Pure; no react-native.
import {equippedGrid} from "../competition/art.ts";
import { PACKS, HEADS, OUTFITS, avatarKey, lookKey, normalizeAvatar } from "./appearance.ts";
import { CHARACTER_DATA } from "./characterData.generated.ts";
import { characterPalette, isDefaultCharacter, type Avatar } from "./character.ts";
import { miniDataUris } from "./miniDataUris.generated.ts";
import { pngDataUri } from "./png.ts";

const cache = new Map<string, string>();
const LIMIT = 200;
function remember(key: string, make: () => string): string {
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const value = make();
  if (cache.size >= LIMIT) cache.delete(cache.keys().next().value as string);
  cache.set(key, value);
  return value;
}

/** Looks that are exactly one of the shipped sprites. */
export const isShipped = (avatar: Avatar) =>
  isDefaultCharacter(avatar) && HEADS.includes(avatar.head) && OUTFITS.includes(avatar.outfit) && PACKS.includes(avatar.pack);

/** Full character, 336 x 416 px. */
export const composedLargeUri = (value: unknown) => {
  const avatar = normalizeAvatar(value);
  return remember(`l:${avatarKey(avatar)}`, () => pngDataUri(equippedGrid(avatar), characterPalette(avatar), 16));
};

/** Map-scale character, 130 x 150 px. */
export function miniUri(value: unknown): string {
  const avatar = normalizeAvatar(value);
  if (isShipped(avatar)) return miniDataUris[lookKey(avatar)];
  return remember(`m:${avatarKey(avatar)}`, () => pngDataUri(equippedGrid(avatar,true), characterPalette(avatar), 10));
}

/** Head and shoulders, 17 x 17 cells, for option tiles and territory owner labels. */
export const portraitUri = (value: unknown, scale = 4) => {
  const avatar = normalizeAvatar(value);
  return remember(`p${scale}:${avatarKey(avatar)}`, () => pngDataUri(equippedGrid(avatar).slice(0,17).map(row=>row.slice(2,19)), characterPalette(avatar), scale));
};

/** The face of the circular chips (Friends, Find, Inbox, feed, territory tags, Profile): 13 x 13 cells centred on the eyes. */
export const faceUri = (value: unknown, scale = 12) => {
  const avatar = normalizeAvatar(value);
  return remember(`f${scale}:${avatarKey(avatar)}`, () => pngDataUri(equippedGrid(avatar).slice(5,18).map(row=>row.slice(4,17)), characterPalette(avatar), scale));
};

/** Breathing in: everything above the belt stands one art pixel lower. The whole character, 21 x 26 cells. */
export const breathUri = (value: unknown) => {
  const avatar = normalizeAvatar(value);
  return remember(`b:${avatarKey(avatar)}`, () => {
    const grid = equippedGrid(avatar);
    return pngDataUri([grid[0].map(() => "."), ...grid.slice(0, 21), ...grid.slice(22)], characterPalette(avatar), 12);
  });
};

/** Closed eyes, to lay over the face: cells 6 to 14 of rows 11 and 12. */
export const BLINK = { x: 6, y: 11, width: 9, height: 2 } as const;
export const blinkUri = (value: unknown) => {
  const avatar = normalizeAvatar(value);
  return remember(`e:${avatarKey(avatar)}`, () => {
    const face = equippedGrid(avatar).slice(BLINK.y, BLINK.y + BLINK.height).map((row) => row.slice(BLINK.x, BLINK.x + BLINK.width));
    const eye = (cell: string) => cell === "e" || cell === "w";
    return pngDataUri(face.map((row, y) => row.map((cell) => (!eye(cell) ? "." : y ? "e" : "s"))), characterPalette(avatar), 12);
  });
};

/** The Founder's Crown alone, for the small mark beside a founder's name on the map. */
export const crownIconUri = () =>
  remember("crown-icon", () => {
    const rows = Object.entries(CHARACTER_DATA.crown).map(([, text]) => [...text]);
    const used = rows.flatMap((row) => row.flatMap((c, i) => (c === "." ? [] : [i])));
    const [left, right] = [Math.min(...used), Math.max(...used)];
    return pngDataUri(rows.map((row) => row.slice(left, right + 1)), characterPalette(normalizeAvatar({})), 2);
  });
