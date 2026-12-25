// Sprite images as data URIs, for the map page and for composed (non-default) characters.
// The 100 shipped looks with the default character keep their shipped PNGs, so existing players see no change.
// Everything else is composed from the layers (character.ts) and cached. Pure; no react-native.
import {equippedGrid} from "../competition/art.ts";
import { BARE_HEAD, PACKS, HEADS, OUTFITS, avatarKey, coversShoes, lookKey, normalizeAvatar } from "./appearance.ts";
import { CHARACTER_DATA } from "./characterData.generated.ts";
import { MOTION, PIECES, characterPalette, isDefaultCharacter, movingPieces, ownPants, ownShoes, type Avatar } from "./character.ts";
import { MAP_FRAME, mapFrames } from "./mapFrames.ts";
import { miniDataUris } from "./miniDataUris.generated.ts";
import { faceGrid, person, portraitGrid, shirtAlone } from "./person.ts";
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
  isDefaultCharacter(avatar) && HEADS.includes(avatar.head) && OUTFITS.includes(avatar.outfit) && PACKS.includes(avatar.pack) && avatar.pants === ownPants(avatar.outfit) && avatar.shoes === ownShoes(avatar.outfit);

/** Full character without the parts that move beside it, 336 x 480 px. */
export const composedLargeUri = (value: unknown) => {
  const avatar = normalizeAvatar(value);
  return remember(`l:${avatarKey(avatar)}`, () => {
    const { grid, palette } = person(avatar);
    return pngDataUri(grid, palette, 16);
  });
};

/** The character turned around, with the pack on their back. */
export const behindUri = (value: unknown) => {
  const avatar = normalizeAvatar(value);
  return remember(`k:${avatarKey(avatar)}`, () => {
    const { grid, palette } = person(avatar, { behind: true });
    return pngDataUri(grid, palette, 8);
  });
};

/** Which cells of the 21 x 30 a tile of Customize shows of a shirt and of a pack. Long tops need all of them. */
export const SHIRT_TILE = { x: 3, y: 16, width: 15, height: 8 } as const;
export const LONG_TILE = { x: 0, y: 16, width: 21, height: 14 } as const;
export const PACK_TILE = { x: 0, y: 12, width: 21, height: 13 } as const;
type Tile = { x: number; y: number; width: number; height: number };
const cut = (grid: string[][], { x, y, width, height }: Tile) => grid.slice(y, y + height).map((row) => row.slice(x, x + width));
export const shirtTile = (outfit: string): Tile => (PIECES.long[outfit] ? LONG_TILE : SHIRT_TILE);
/** The shirt alone, with the player's own hands. */
export const shirtUri = (value: unknown) => {
  const avatar = normalizeAvatar(value);
  return remember(`t:${avatarKey(avatar)}`, () => {
    const { grid, palette } = shirtAlone(avatar);
    return pngDataUri(cut(grid, shirtTile(avatar.outfit)), palette, 4);
  });
};
/** The pack on their back, from the neck to the hips. */
export const packUri = (value: unknown) => {
  const avatar = normalizeAvatar(value);
  return remember(`q:${avatarKey(avatar)}`, () => {
    const { grid, palette } = person(avatar, { behind: true });
    return pngDataUri(cut(grid, PACK_TILE), palette, 4);
  });
};

/** The same picture with what moves held still, as far as it fits in the 21 x 30 cells. */
export const stillUri = (avatar: Avatar) => remember(`f:${avatarKey(avatar)}`, () => {
  const { grid, palette } = person(avatar, { held: true });
  return pngDataUri(grid, palette, 8);
});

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
export const CLOTH = { from: 16, rows: 14, gutter: 1 } as const;
/**
 * What changes on the cloth itself, over the still character: one frame under the other, with a clear row round each. Hair
 * and straps that lie over the outfit stay as they are. null when the cloth never changes.
 */
export function clothUri(value: unknown): string | null {
  const avatar = normalizeAvatar(value);
  // Shirt and shoes that move have the same number of frames.
  const motion = [MOTION[avatar.outfit], coversShoes(avatar.outfit) ? undefined : MOTION[avatar.shoes]].find((piece) => piece?.body);
  if (!motion) return null;
  return remember(`c:${avatarKey(avatar)}`, () => {
    const still = person(avatar);
    const clear = still.grid[0].map(() => ".");
    const palette = { ...still.palette };
    const rows = motion.body!.flatMap((_, frame) => {
      const moved = person(avatar, { frame });
      Object.assign(palette, moved.palette);
      const cloth = moved.grid.slice(CLOTH.from, CLOTH.from + CLOTH.rows).map((row, y) => row.map((key, x) => (key === still.grid[CLOTH.from + y][x] ? "." : key)));
      return [clear, ...cloth, clear];
    });
    return pngDataUri(rows, palette, 8);
  });
}

/** Head and shoulders, 17 x 17 cells, for option tiles and the player on the Map's own screens. */
export const portraitUri = (value: unknown, scale = 4) => {
  const avatar = normalizeAvatar(value);
  return remember(`p${scale}:${avatarKey(avatar)}`, () => {
    const drawn = person(avatar, { held: true });
    return pngDataUri(portraitGrid(drawn), drawn.palette, scale);
  });
};

/** Their whole upper body as they are dressed, for the two bodies of Customize. */
export const BODY_TILE = { x: 0, y: 0, width: 21, height: 24 } as const;
export const bodyTileUri = (value: unknown) => {
  const avatar = normalizeAvatar(value);
  return remember(`d:${avatarKey(avatar)}`, () => {
    const { grid, palette } = person(avatar);
    return pngDataUri(cut(grid, BODY_TILE), palette, 4);
  });
};

/** The bare head and shoulders, all 21 cells wide so big hair isn't cut, 17 tall. Nothing that hangs beside them. */
export const hairUri = (value: unknown, scale = 3) => {
  const avatar: Avatar = { ...normalizeAvatar(value), head: BARE_HEAD };
  return remember(`h${scale}:${avatarKey(avatar)}`, () => {
    const { grid, palette } = person(avatar);
    return pngDataUri(grid.slice(0, 17), palette, scale);
  });
};

/** The bare face on a tile of Customize, from the fringe to the collar. */
export const FACE_TILE = { x: 4, y: 7, width: 13, height: 11 } as const;
export const faceTileUri = (value: unknown) => {
  const avatar: Avatar = { ...normalizeAvatar(value), head: BARE_HEAD };
  return remember(`i:${avatarKey(avatar)}`, () => {
    const { grid, palette } = person(avatar);
    return pngDataUri(cut(grid, FACE_TILE), palette, 6);
  });
};

/** The face of the circular chips (Friends, Find, Inbox, feed, territory tags, Profile): 13 x 13 cells centred on the eyes. */
export const faceUri = (value: unknown, scale = 12) => {
  const avatar = normalizeAvatar(value);
  return remember(`f${scale}:${avatarKey(avatar)}`, () => {
    const drawn = person(avatar, { held: true });
    return pngDataUri(faceGrid(drawn), drawn.palette, scale);
  });
};

/** The second of two equal rows at the hips: without it, everything above stands one drawn pixel lower. */
const BREATH_ROW = 22;
/** Breathing in. The whole character, 21 x 30 cells. */
export const breathUri = (value: unknown) => {
  const avatar = normalizeAvatar(value);
  return remember(`b:${avatarKey(avatar)}`, () => {
    const { grid, palette } = person(avatar);
    return pngDataUri([grid[0].map(() => "."), ...grid.slice(0, BREATH_ROW), ...grid.slice(BREATH_ROW + 1)], palette, 12);
  });
};

/** Closed eyes, to lay over the face: cells 6 to 14 of rows 11 and 12. */
export const BLINK = { x: 6, y: 11, width: 9, height: 2 } as const;
export const blinkUri = (value: unknown) => {
  const avatar = normalizeAvatar(value);
  return remember(`e:${avatarKey(avatar)}`, () => {
    const { grid, palette } = person(avatar);
    const eyes = grid.slice(BLINK.y, BLINK.y + BLINK.height).map((row) => row.slice(BLINK.x, BLINK.x + BLINK.width));
    return pngDataUri(eyes.map((row, y) => row.map((key) => (!["e", "eyeTop", "w"].includes(key) ? "." : y ? "eyeTop" : "s"))), palette, 12);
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
