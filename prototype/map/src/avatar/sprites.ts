// Bundled avatar and item art for native and web screens. Metro needs static requires,
// which tools/buildAvatarSprites.py writes into spriteSources.generated.ts.
import {seasonIcon} from "../competition/art";
import type { ImageSourcePropType } from "react-native";
import { DEFAULT_LOOK, lookKey, normalizeAvatar, normalizeLook, type Look } from "./appearance";
import { movingPieces, type Character } from "./character";
import { composedLargeUri, faceUri, portraitUri, isShipped, miniUri, stillUri } from "./spriteUris";
import { CLOTHES_ICONS } from "./clothesSources.generated";
import { itemSources, largeSources, miniSources } from "./spriteSources.generated";
import { EARNED_ICONS } from "../showcase/sources.generated";

/** A look, with the personal character when it is not the shipped one. Without pants and shoes: those of the outfit. */
export type Wearing = Pick<Look, "head" | "outfit" | "pack"> & Partial<Look & Character>;

/** Full character, 336 x 480 px, without what moves beside it. Screens draw it with avatar/Character.tsx. */
export const largeSprite = (look: Wearing): ImageSourcePropType => {
  const avatar = normalizeAvatar(look);
  return isShipped(avatar) ? largeSources[lookKey(normalizeLook(avatar))] : { uri: composedLargeUri(avatar) };
};

/** The character held still and cut to their 21 x 30 cells, for the round portraits. */
export const stillSprite = (look: Wearing): ImageSourcePropType => {
  const avatar = normalizeAvatar(look);
  return movingPieces(avatar).length ? { uri: stillUri(avatar) } : largeSprite(avatar);
};

/** Map-scale character, 130 x 150 px. */
export const miniSprite = (look: Wearing): ImageSourcePropType => {
  const avatar = normalizeAvatar(look);
  return isShipped(avatar) ? miniSources[lookKey(normalizeLook(avatar))] : { uri: miniUri(avatar) };
};

/** Head and shoulders with the whole hat (17 x 17 cells): the player beside a bubble and in the Map's level box. */
export const portraitSprite = (look: Wearing): ImageSourcePropType => ({ uri: portraitUri(look, 12) });

/** The face crop of the circular chips (13 x 13 cells centred on the eyes), for every look, shipped or composed. */
export const faceSprite = (look: Wearing): ImageSourcePropType => ({ uri: faceUri(look) });

/** Square wardrobe/shop icon; an unknown id shows the default hat. */
export const itemIcon = (itemId: string): ImageSourcePropType =>
  Object.hasOwn(itemSources, itemId) ? itemSources[itemId] : Object.hasOwn(CLOTHES_ICONS, itemId) ? CLOTHES_ICONS[itemId] : Object.hasOwn(EARNED_ICONS, itemId) ? EARNED_ICONS[itemId] : seasonIcon(itemId) ? {uri:seasonIcon(itemId)!} : itemSources[DEFAULT_LOOK.head];
