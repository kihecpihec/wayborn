// The flag itself (design/places map 36, 41): 11 x 14 drawn pixels on a dark pole, in the color of someone's ground.
import { pngDataUri, type Rgb } from "../avatar/png.ts";
import { places } from "../ui/tokens.ts";
import type { GroundColour } from "./flags.ts";

export const FLAG_SIZE = { width: 11, height: 14 } as const;
const ROWS = [
  "kk.........", "kwkkkkk....", "kwccccckkk.", "kwcccccccck", "kwccccccdk.", "kwcccccdk..", "kwccccccck.",
  "kwddcccccck", "kwkkddddddk", "kwk.kkkkkk.", "kwk........", "kwk........", "kwk........", "kkk........",
].map((row) => [...row]);
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
const drawn = new Map<string, string>();

export function flagUri({ fill, edge }: GroundColour): string {
  let uri = drawn.get(fill);
  if (!uri) drawn.set(fill, (uri = pngDataUri(ROWS, { k: rgb(places.ink), w: rgb("#f3ead9"), c: rgb(fill), d: rgb(edge) }, 8)));
  return uri;
}
