// The unicorn as PNG data URIs, for React Native and the map document. Pure; no react-native.
import { pngDataUri, type Rgb } from "../avatar/png.ts";
import { UNICORN } from "./art.generated.ts";

export type PetId = "unicorn";
/** Only pets this app can draw. A newer one stays hidden until the app is updated; the player's right is untouched. */
export const knownPet = (id: unknown): PetId | null => (id === "unicorn" ? id : null);

export type PetArt = keyof typeof UNICORN;
/** Art size in pixels of its own grid; `mini` shares the character's grid. */
export const petSize = (art: PetArt) => ({ width: UNICORN[art].rows[0].length, height: UNICORN[art].rows.length });

/** One trot, in order: legs out, legs down, legs together. */
export const TROT: readonly PetArt[] = ["stride", "mini", "gather"];

/** Navy, or the shade of its meadow. */
const OFF = { navy: [50, 71, 100], meadow: [18, 48, 44] } as const satisfies Record<string, Rgb>;
export type Outline = keyof typeof OFF;
const cache = new Map<string, string>();
/** `off` draws only the silhouette: a used capture, or a pet that is still locked. */
export function petUri(art: PetArt, { scale = 8, off = false }: { scale?: number; off?: false | Outline } = {}): string {
  const key = `${art}:${scale}:${off}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const { palette, rows } = UNICORN[art];
  const colours = Object.fromEntries(Object.entries(palette).map(([id, rgb]) => [id, off ? OFF[off] : (rgb as unknown as Rgb)]));
  const uri = pngDataUri(rows.map((row) => [...row]), colours, scale);
  cache.set(key, uri);
  return uri;
}
