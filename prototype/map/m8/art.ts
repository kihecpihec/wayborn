import { normalizeAvatar } from "../src/avatar/appearance";
import { characterPalette } from "../src/avatar/character";
import { pngDataUri } from "../src/avatar/png";
import { equippedGrid } from "../src/competition/art";
export * from "../src/competition/art";
export function outfit(item: number, feminine: boolean, mini: boolean, both = false) {
  const avatar = normalizeAvatar({
    ...(feminine
      ? { base: "feminine", skin: "brown", hair: "braids", hairColour: "chestnut", outfit: "rust_poncho" }
      : {}),
    head: both || item === 0 ? "s1_cap" : item === 2 ? "s1_laurel" : "gold_cap",
    pack: item === 1 ? "s1_pennant" : "daypack",
  });
  return pngDataUri(equippedGrid(avatar, mini), characterPalette(avatar), 6);
}
