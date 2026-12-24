// Sprite images as data URIs, for the map page and for composed (non-default) characters.
// The 100 shipped looks with the default character keep their shipped PNGs, so existing players see no change.
// Everything else is composed from the layers (character.ts) and cached. Pure; no react-native.
import {equippedGrid} from "../competition/art.ts";
import { BARE_HEAD, PACKS, HEADS, OUTFITS, avatarKey, lookKey, normalizeAvatar } from "./appearance.ts";
import { CHARACTER_DATA } from "./characterData.generated.ts";
import { MOTION, characterPalette, isDefaultCharacter, movingPieces, type Avatar, type Runs } from "./character.ts";
import { MAP_FRAME, mapFrames } from "./mapFrames.ts";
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

/**
 * The character with what moves held still, for pictures that are cut from the 21 x 26 cells: portraits and faces. The
 * whole character is drawn by avatar/Character.tsx, where wings and capes have room.
 */
export function stillGrid(avatar: Avatar): string[][] {
  const grid = equippedGrid(avatar);
  const paint = (runs: Runs = [], behind = false) => {
    for (const [x, y, keys] of runs) [...keys].forEach((key, i) => { if (!behind || grid[y][x + i] === ".") grid[y][x + i] = key; });
  };
  const pieces = movingPieces(avatar);
  [...pieces].reverse().forEach((piece) => paint(piece.backStill, true));
  pieces.forEach((piece) => paint(piece.frontStill));
  return grid;
}

/** Full character without the parts that move beside it, 336 x 416 px. */
export const composedLargeUri = (value: unknown) => {
  const avatar = normalizeAvatar(value);
  return remember(`l:${avatarKey(avatar)}`, () => pngDataUri(equippedGrid(avatar), characterPalette(avatar), 16));
};

/** The same picture with what moves held still, as far as it fits in the 21 x 26 cells. */
export const stillUri = (avatar: Avatar) => remember(`f:${avatarKey(avatar)}`, () => pngDataUri(stillGrid(avatar), characterPalette(avatar), 8));

/** Map-scale character, 130 x 150 px. */
export function miniUri(value: unknown): string {
  const avatar = normalizeAvatar(value);
  if (isShipped(avatar)) return miniDataUris[lookKey(avatar)];
  return remember(`m:${avatarKey(avatar)}`, () => pngDataUri(equippedGrid(avatar,true), characterPalette(avatar), 10));
}

/** The still map character with room for wings, a cape or a cloud: MAP_FRAME cells of 10 px. null when 13 x 15 cells are enough. */
export function wideMiniUri(value: unknown): string | null {
  const avatar = normalizeAvatar(value);
  if (!movingPieces(avatar).length) return null;
  return remember(`w:${avatarKey(avatar)}`, () => pngDataUri(mapFrames(avatar, undefined, true).frames[0], characterPalette(avatar), 10));
}

/** What the map document plays: every frame beside the next one with a clear column between, one pixel a cell. `pitch`: from
 * one frame to the next, in frames. One frame when `still`, null when nothing moves. */
export function mapSheet(value: unknown, still: boolean): { uri: string; frames: number; ms: number; pitch: number } | null {
  const avatar = normalizeAvatar(value);
  if (!movingPieces(avatar).length) return null;
  const { frames, ms } = mapFrames(avatar, undefined, still);
  return {
    uri: remember(`s${still ? 0 : 1}:${avatarKey(avatar)}`, () => pngDataUri(frames[0].map((_, y) => frames.flatMap((frame) => [...frame[y], "."])), characterPalette(avatar), 1)),
    frames: frames.length, ms, pitch: (MAP_FRAME.width + 1) / MAP_FRAME.width,
  };
}

/** The rows an outfit moves on: from the shoulders to the boots. */
export const CLOTH = { from: 15, rows: 11, gutter: 1 } as const;
/**
 * What changes on the cloth itself, over the still character: one frame under the other, with a clear row round each. Hair
 * and straps that lie over the outfit stay as they are. null when the cloth never changes.
 */
export function clothUri(value: unknown): string | null {
  const avatar = normalizeAvatar(value);
  const motion = MOTION[avatar.outfit];
  if (!motion?.body) return null;
  return remember(`c:${avatarKey(avatar)}`, () => {
    const still = equippedGrid(avatar);
    const clear = still[0].map(() => ".");
    return pngDataUri(motion.body!.flatMap((_, frame) => {
      const grid = equippedGrid(avatar, false, frame);
      const cloth = grid.slice(CLOTH.from, CLOTH.from + CLOTH.rows).map((row, y) => row.map((key, x) => (key === still[CLOTH.from + y][x] ? "." : key)));
      return [clear, ...cloth, clear];
    }), characterPalette(avatar), 8);
  });
}

/** Head and shoulders, 17 x 17 cells, for option tiles and territory owner labels. */
export const portraitUri = (value: unknown, scale = 4) => {
  const avatar = normalizeAvatar(value);
  return remember(`p${scale}:${avatarKey(avatar)}`, () => pngDataUri(stillGrid(avatar).slice(0,17).map(row=>row.slice(2,19)), characterPalette(avatar), scale));
};

/** The bare head and shoulders, all 21 cells wide so big hair isn't cut, 17 tall. Nothing that hangs beside them. */
export const hairUri = (value: unknown, scale = 3) => {
  const avatar: Avatar = { ...normalizeAvatar(value), head: BARE_HEAD };
  return remember(`h${scale}:${avatarKey(avatar)}`, () => pngDataUri(equippedGrid(avatar).slice(0, 17), characterPalette(avatar), scale));
};

/** The face of the circular chips (Friends, Find, Inbox, feed, territory tags, Profile): 13 x 13 cells centred on the eyes. */
export const faceUri = (value: unknown, scale = 12) => {
  const avatar = normalizeAvatar(value);
  return remember(`f${scale}:${avatarKey(avatar)}`, () => pngDataUri(stillGrid(avatar).slice(5,18).map(row=>row.slice(4,17)), characterPalette(avatar), scale));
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
