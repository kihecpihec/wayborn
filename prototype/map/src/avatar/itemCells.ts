// How many art pixels an item's square icon has across, so places can draw every item at the same pixel size, and how much
// of it is drawn, so things hang and stand where they should. itemCells.test.ts checks these against the images.
import { CLOTHES_CELLS, CLOTHES_DRAWN } from "./clothes.generated.ts";

const CELLS: Record<string, number> = {
  ...CLOTHES_CELLS,
  trail_jacket: 15, rain_slicker: 15, star_coat: 15, ranger_coat: 15,
  daypack: 18, map_tube_pack: 19, lantern_pack: 19, bedroll: 20,
  ranger_hat: 21, ridgeline_hat: 21, ridgeline_jacket: 21, surveyor_visor: 21, surveyor_vest: 21,
  nightfall_hood: 21, nightfall_cloak: 21, atlas_mantle: 21,
  meridian_mantle: 21, solstice: 21, windrunner_hood: 21, jetstream: 21,
  straw_hat: 23,
};
export const itemCells = (id: string) => CELLS[id] ?? 17;

/** Drawn pixels across, where it isn't the icon's own width without a clear pixel on both sides. */
const WIDE: Record<string, number> = {
  bedroll: 17, daypack: 15, map_tube_pack: 16, field_satchel: 11, ridgeline_pack: 11, surveyor_frame_pack: 11, nightfall_pack: 11, northlight_pack: 11, aurora: 11,
  ridgeline_jacket: 13, surveyor_vest: 13, surveyor_visor: 17, nightfall_hood: 17, nightfall_cloak: 15, atlas_mantle: 15, meridian_mantle: 15, solstice: 15,
};
export const itemWidth = (id: string) => CLOTHES_DRAWN[id]?.[0] ?? WIDE[id] ?? itemCells(id) - 2;
/** Drawn pixels from top to bottom. The things from before the clothes stand like the Gold cap. */
export const itemHeight = (id: string) => CLOTHES_DRAWN[id]?.[1] ?? 8;

/** The size of a drawn pixel for something in `room` points: `cell`, or smaller by halves for wings and a cape. */
export const cellFor = (id: string, cell: number, room: number) => Math.min(cell, Math.max(1, Math.floor((room / itemWidth(id)) * 2) / 2));

/** Room for the widest thing on a rail: the Glider wings, at 2.5 points a pixel. */
const HOOK_ROOM = 95;
export const hangingCell = (id: string) => cellFor(id, 4, HOOK_ROOM);

/** The tent's rail has two hooks, 56 points apart. */
const HOOKS_APART = 56;
/** What hangs there, the first of `ids` before all: a second thing only when it fits beside it. */
export function onRail(ids: readonly string[]): string[] {
  const [first, ...others] = ids;
  if (!first) return [];
  const half = (id: string) => (itemWidth(id) * hangingCell(id)) / 2;
  // Two of the older things may touch, as they always have.
  const second = others.find((id) => half(first) + half(id) <= HOOKS_APART + 8);
  return second ? [first, second] : [first];
}
/** Clothes hang from the hook itself; the older things have a little string of their own under it. */
export const isClothes = (id: string) => Object.hasOwn(CLOTHES_DRAWN, id);
