// The giant's pictures. Art: tools/buildGiantArt.py.
import type { ImageSourcePropType } from "react-native";
import type { GiantId, Metal } from "./giant";
import type { LeagueTierId } from "./leagueTier";

type Parts = {
  sky: ImageSourcePropType; shoulders: ImageSourcePropType; left: ImageSourcePropType; right: ImageSourcePropType; end: ImageSourcePropType;
  /** His head, bare or with metal on top: asleep, awake, looking up. */
  head: ImageSourcePropType; metal?: Record<Metal, ImageSourcePropType>;
  /** A league's head for two players: asleep, awake, looking left, looking right. */
  duel?: ImageSourcePropType;
};
export const giants: Record<GiantId, Parts> = {
  maribor: {
    sky: require("../../assets/places/giant/sky-maribor.png"), shoulders: require("../../assets/places/giant/shoulders-maribor.png"), left: require("../../assets/places/giant/left-maribor.png"), right: require("../../assets/places/giant/right-maribor.png"), end: require("../../assets/places/giant/end-maribor.png"),
    head: require("../../assets/places/giant/head-maribor.png"),
    metal: { gold: require("../../assets/places/giant/head-maribor-gold.png"), silver: require("../../assets/places/giant/head-maribor-silver.png"), bronze: require("../../assets/places/giant/head-maribor-bronze.png") },
  },
  slovenia: {
    sky: require("../../assets/places/giant/sky-slovenia.png"), shoulders: require("../../assets/places/giant/shoulders-slovenia.png"), left: require("../../assets/places/giant/left-slovenia.png"), right: require("../../assets/places/giant/right-slovenia.png"), end: require("../../assets/places/giant/end-slovenia.png"),
    head: require("../../assets/places/giant/head-slovenia.png"),
    metal: { gold: require("../../assets/places/giant/head-slovenia-gold.png"), silver: require("../../assets/places/giant/head-slovenia-silver.png"), bronze: require("../../assets/places/giant/head-slovenia-bronze.png") },
  },
  bronze: {
    sky: require("../../assets/places/giant/sky-bronze.png"), shoulders: require("../../assets/places/giant/shoulders-bronze.png"), left: require("../../assets/places/giant/left-bronze.png"), right: require("../../assets/places/giant/right-bronze.png"), end: require("../../assets/places/giant/end-bronze.png"),
    head: require("../../assets/places/giant/head-bronze.png"), duel: require("../../assets/places/giant/duel-bronze.png"),
  },
  silver: {
    sky: require("../../assets/places/giant/sky-silver.png"), shoulders: require("../../assets/places/giant/shoulders-silver.png"), left: require("../../assets/places/giant/left-silver.png"), right: require("../../assets/places/giant/right-silver.png"), end: require("../../assets/places/giant/end-silver.png"),
    head: require("../../assets/places/giant/head-silver.png"), duel: require("../../assets/places/giant/duel-silver.png"),
  },
  gold: {
    sky: require("../../assets/places/giant/sky-gold.png"), shoulders: require("../../assets/places/giant/shoulders-gold.png"), left: require("../../assets/places/giant/left-gold.png"), right: require("../../assets/places/giant/right-gold.png"), end: require("../../assets/places/giant/end-gold.png"),
    head: require("../../assets/places/giant/head-gold.png"), duel: require("../../assets/places/giant/duel-gold.png"),
  },
  platinum: {
    sky: require("../../assets/places/giant/sky-platinum.png"), shoulders: require("../../assets/places/giant/shoulders-platinum.png"), left: require("../../assets/places/giant/left-platinum.png"), right: require("../../assets/places/giant/right-platinum.png"), end: require("../../assets/places/giant/end-platinum.png"),
    head: require("../../assets/places/giant/head-platinum.png"), duel: require("../../assets/places/giant/duel-platinum.png"),
  },
  diamond: {
    sky: require("../../assets/places/giant/sky-diamond.png"), shoulders: require("../../assets/places/giant/shoulders-diamond.png"), left: require("../../assets/places/giant/left-diamond.png"), right: require("../../assets/places/giant/right-diamond.png"), end: require("../../assets/places/giant/end-diamond.png"),
    head: require("../../assets/places/giant/head-diamond.png"), duel: require("../../assets/places/giant/duel-diamond.png"),
  },
  master: {
    sky: require("../../assets/places/giant/sky-master.png"), shoulders: require("../../assets/places/giant/shoulders-master.png"), left: require("../../assets/places/giant/left-master.png"), right: require("../../assets/places/giant/right-master.png"), end: require("../../assets/places/giant/end-master.png"),
    head: require("../../assets/places/giant/head-master.png"), duel: require("../../assets/places/giant/duel-master.png"),
  },
  legend: {
    sky: require("../../assets/places/giant/sky-legend.png"), shoulders: require("../../assets/places/giant/shoulders-legend.png"), left: require("../../assets/places/giant/left-legend.png"), right: require("../../assets/places/giant/right-legend.png"), end: require("../../assets/places/giant/end-legend.png"),
    head: require("../../assets/places/giant/head-legend.png"), duel: require("../../assets/places/giant/duel-legend.png"),
  },
};
/** The shell that breaks when you leave a league upwards. */
export const shells: Partial<Record<LeagueTierId, ImageSourcePropType>> = {
  bronze: require("../../assets/places/giant/shell-bronze.png"),
  silver: require("../../assets/places/giant/shell-silver.png"),
  gold: require("../../assets/places/giant/shell-gold.png"),
  platinum: require("../../assets/places/giant/shell-platinum.png"),
  diamond: require("../../assets/places/giant/shell-diamond.png"),
  master: require("../../assets/places/giant/shell-master.png"),
};
export const pieces = {
  beamsWarm: require("../../assets/places/giant/beams-warm.png"),
  beamsCool: require("../../assets/places/giant/beams-cool.png"),
  tree: require("../../assets/places/giant/tree.png"),
  crown: require("../../assets/places/giant/crown.png"),
  cracks: require("../../assets/places/giant/cracks.png"),
  tower: require("../../assets/places/giant/tower.png"),
  towerAwake: require("../../assets/places/giant/tower-awake.png"),
  town: require("../../assets/places/giant/pic-town.png"),
  mountain: require("../../assets/places/giant/pic-mountain.png"),
  rule: require("../../assets/places/giant/tile-rule.png"),
  round: require("../../assets/places/giant/tile-round.png"),
  next: require("../../assets/places/giant/tile-next.png"),
  now: require("../../assets/places/giant/tile-now.png"),
};
/** The first three places in the info sheet. */
export const plates = [require("../../assets/places/giant/tile-1.png"), require("../../assets/places/giant/tile-2.png"), require("../../assets/places/giant/tile-3.png")] as const;
/** The four stones above the tab bar: as they lie, and lit. */
export const slabs = [
  [require("../../assets/places/giant/slab-1.png"), require("../../assets/places/giant/slab-1-on.png")],
  [require("../../assets/places/giant/slab-2.png"), require("../../assets/places/giant/slab-2-on.png")],
  [require("../../assets/places/giant/slab-3.png"), require("../../assets/places/giant/slab-3-on.png")],
  [require("../../assets/places/giant/slab-4.png"), require("../../assets/places/giant/slab-4-on.png")],
] as const;
