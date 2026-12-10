// Avatar appearance ids. Pure TypeScript (no react-native), so node tests can load it.
// The ids match tools/buildAvatarSprites.py; avatarSprites.test.ts checks every combination.

export type Slot = "head" | "outfit" | "pack";
export type Look = { head: string; outfit: string; pack: string };

export const HEADS: readonly string[] = ["gold_cap", "straw_hat", "star_beanie", "goggle_cap", "ranger_hat"];
export const OUTFITS: readonly string[] = ["trail_jacket", "rain_slicker", "rust_poncho", "star_coat", "ranger_coat"];
export const PACKS: readonly string[] = ["daypack", "map_tube_pack", "lantern_pack", "bedroll"];

export const DEFAULT_LOOK: Readonly<Look> = Object.freeze({ head: "gold_cap", outfit: "trail_jacket", pack: "daypack" });

/** Every wearable combination. */
export const LOOKS: readonly Look[] = HEADS.flatMap((head) =>
  OUTFITS.flatMap((outfit) => PACKS.map((pack) => ({ head, outfit, pack }))),
);

const record = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
const known = (list: readonly string[], id: unknown): id is string => typeof id === "string" && list.includes(id);

export function isLook(value: unknown): value is Look {
  const { head, outfit, pack } = record(value);
  return known(HEADS, head) && known(OUTFITS, outfit) && known(PACKS, pack);
}

export const lookKey = (look: Look): string => `${look.head}__${look.outfit}__${look.pack}`;

/** Unknown or missing ids fall back to the default, slot by slot. */
export function normalizeLook(value: unknown): Look {
  const { head, outfit, pack } = record(value);
  return {
    head: known(HEADS, head) ? head : DEFAULT_LOOK.head,
    outfit: known(OUTFITS, outfit) ? outfit : DEFAULT_LOOK.outfit,
    pack: known(PACKS, pack) ? pack : DEFAULT_LOOK.pack,
  };
}
