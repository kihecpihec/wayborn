// Avatar appearance ids. Pure TypeScript (no react-native), so node tests can load it.
// Cosmetic slots (head, outfit, pack) are here; the personal character options are in character.ts.
// The ids match tools/buildAvatarSprites.py; avatarSprites.test.ts checks every combination.

import { FOUNDERS_CROWN, PALETTES, characterKey, isDefaultCharacter, normalizeCharacter, type Avatar } from "./character.ts";

export type Slot = "head" | "outfit" | "pack";
export type Look = { head: string; outfit: string; pack: string };

export const HEADS: readonly string[] = ["gold_cap", "straw_hat", "star_beanie", "goggle_cap", "ranger_hat"];
export const OUTFITS: readonly string[] = ["trail_jacket", "rain_slicker", "rust_poncho", "star_coat", "ranger_coat"];
export const PACKS: readonly string[] = ["daypack", "map_tube_pack", "lantern_pack", "bedroll"];

/** M10.1 level and mastery pieces. Drawable like any item, owned only through a server grant. */
export const EARNED_HEADS: readonly string[] = ["ridgeline_hat", "surveyor_visor", "nightfall_hood", "windrunner_hood"];
export const EARNED_OUTFITS: readonly string[] = ["ridgeline_jacket", "surveyor_vest", "nightfall_cloak", "atlas_mantle", "meridian_mantle"];
export const EARNED_PACKS: readonly string[] = ["field_satchel", "ridgeline_pack", "surveyor_frame_pack", "nightfall_pack", "northlight_pack"];

/** Clothes, change 0059. Everyone owns "none" (no hat), the headscarf and the Trail skirt. */
export const CLOTHES_HEADS: readonly string[] = ["headscarf", "flower_crown", "rain_cloud", "ember_crown"];
export const CLOTHES_OUTFITS: readonly string[] = [
  "trail_skirt", "breeze_set", "overalls", "climber", "meadow_dress", "puffer", "duster", "starlight_gown", "galaxy_coat", "spark_runner", "wind_cape", "map_poncho",
];
export const CLOTHES_PACKS: readonly string[] = ["glider_wings", "firefly_lantern"];
/** No hat: the hair as it is. A choice like any hat, and what a picture of hair or a face is drawn with. */
export const BARE_HEAD = "none";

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
    head: known(HEADS, head) || known(EARNED_HEADS, head) || known(CLOTHES_HEADS, head) || head === BARE_HEAD ? head as string : DEFAULT_LOOK.head,
    outfit: known(OUTFITS, outfit) || known(EARNED_OUTFITS, outfit) || known(CLOTHES_OUTFITS, outfit) ? outfit : DEFAULT_LOOK.outfit,
    pack: known(PACKS, pack) || known(EARNED_PACKS, pack) || known(CLOTHES_PACKS, pack) || (typeof pack==="string" && /^s[1-9]\d*_pennant$/.test(pack)) ? pack : DEFAULT_LOOK.pack,
  };
}

/** The Founder's Crown is wearable by anyone who is shown wearing it, but it is only ever owned through a server grant. */
export const WEARABLE_HEADS: readonly string[] = [...HEADS, ...EARNED_HEADS, ...CLOTHES_HEADS, FOUNDERS_CROWN];
/** What a sprite can be drawn with: any wearable head, or none at all. */
const DRAWABLE_HEADS: readonly string[] = [...WEARABLE_HEADS, BARE_HEAD];

/** A complete appearance as the server stores it and other players see it: cosmetics plus the character. */
export function normalizeAvatar(value: unknown): Avatar {
  const given = record(value);
  const look = normalizeLook({ ...given, head: known(DRAWABLE_HEADS, given.head) ? HEADS[0] : given.head });
  const avatar: Avatar = {
    ...normalizeCharacter(given),
    ...look,
    head: known(DRAWABLE_HEADS, given.head) || (typeof given.head==="string" && /^s[1-9]\d*_(cap|laurel)$/.test(given.head)) ? (given.head as string) : look.head,
  };
  // Only the palette of a worn signature piece matters for drawing.
  const chosen = record(given.palettes);
  const palettes = Object.fromEntries(
    [avatar.head, avatar.outfit, avatar.pack].filter((id) => PALETTES[id] && chosen[id] === PALETTES[id]).map((id) => [id, PALETTES[id]]),
  );
  return Object.keys(palettes).length ? { ...avatar, palettes } : avatar;
}

export const avatarKey = (avatar: Avatar): string => {
  const base = isDefaultCharacter(avatar) ? lookKey(avatar) : `${lookKey(avatar)}__${characterKey(avatar)}`;
  return avatar.palettes ? `${base}__${Object.values(avatar.palettes).sort().join(".")}` : base;
};
