// Sprite images as data URIs, for the map page and for composed (non-default) characters.
// The 100 shipped looks with the default character keep their shipped PNGs, so existing players see no change.
// Everything else is composed from the layers (character.ts) and cached. Pure; no react-native.
import { avatarKey, lookKey, normalizeAvatar } from "./appearance.ts";
import { characterPalette, composeGrid, isDefaultCharacter, miniGrid, portraitGrid, FOUNDERS_CROWN, type Avatar } from "./character.ts";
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
export const isShipped = (avatar: Avatar) => isDefaultCharacter(avatar) && avatar.head !== FOUNDERS_CROWN;

/** Full character, 336 x 416 px. */
export const composedLargeUri = (value: unknown) => {
  const avatar = normalizeAvatar(value);
  return remember(`l:${avatarKey(avatar)}`, () => pngDataUri(composeGrid(avatar), characterPalette(avatar), 16));
};

/** Map-scale character, 130 x 150 px. */
export function miniUri(value: unknown): string {
  const avatar = normalizeAvatar(value);
  if (isShipped(avatar)) return miniDataUris[lookKey(avatar)];
  return remember(`m:${avatarKey(avatar)}`, () => pngDataUri(miniGrid(avatar), characterPalette(avatar), 10));
}

/** Head and shoulders, 17 x 17 cells, for option tiles and territory owner labels. */
export const portraitUri = (value: unknown, scale = 4) => {
  const avatar = normalizeAvatar(value);
  return remember(`p${scale}:${avatarKey(avatar)}`, () => pngDataUri(portraitGrid(avatar), characterPalette(avatar), scale));
};
