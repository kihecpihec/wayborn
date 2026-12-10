// Bundled avatar and item art for native and web screens. Metro needs static requires,
// which tools/buildAvatarSprites.py writes into spriteSources.generated.ts.
import type { ImageSourcePropType } from "react-native";
import { DEFAULT_LOOK, lookKey, normalizeLook, type Look } from "./appearance";
import { itemSources, largeSources, miniSources } from "./spriteSources.generated";

/** Full character, 336 x 416 px. */
export const largeSprite = (look: Look): ImageSourcePropType => largeSources[lookKey(normalizeLook(look))];

/** Map-scale character, 130 x 150 px. */
export const miniSprite = (look: Look): ImageSourcePropType => miniSources[lookKey(normalizeLook(look))];

/** Square wardrobe/shop icon; an unknown id shows the default hat. */
export const itemIcon = (itemId: string): ImageSourcePropType =>
  Object.hasOwn(itemSources, itemId) ? itemSources[itemId] : itemSources[DEFAULT_LOOK.head];
