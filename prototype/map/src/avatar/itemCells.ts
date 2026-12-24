// How many art pixels an item's square icon has across, so places can draw every item at the same pixel size.
// itemCells.test.ts checks these against the images.
import { CLOTHES_CELLS } from "./clothes.generated.ts";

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
