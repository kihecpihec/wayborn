// The cabinet with a trophy for each achievement: Statistics shows it, and in Collection every spot can be opened.
import { Image, type ImageSourcePropType } from "react-native";
import { at } from "../places/Camp";
import { pixelated } from "../places/Paper";
import { useSceneScale, type PlaceArt } from "../places/PlaceScreen";
import { TROPHY_ART } from "../places/ShelfArt";
import type { AchievementId } from "../progression/shelf";
import { places } from "../ui";
import { useEconomy } from "./EconomyProvider";

export const cabinet: PlaceArt = {
  source: require("../../assets/places/profile/cabinet.png"), above: places.cabinetTop, width: 392, height: 448, anchor: 144, scrolls: true,
  children: () => <Trophies />,
};

/** What each achievement puts in the cabinet, in its places from the top left (design/places profile 14); a shadow until it is earned. */
export const TROPHIES: readonly (readonly [id: AchievementId, shadow: ImageSourcePropType])[] = [
  ["first_steps", require("../../assets/places/profile/spot-shadow-steps.png")],
  ["regular", require("../../assets/places/profile/spot-shadow-regular.png")],
  ["first_loop", require("../../assets/places/profile/spot-shadow-loop.png")],
  ["ten_km", require("../../assets/places/profile/spot-shadow-ten-km.png")],
  ["first_run", require("../../assets/places/profile/spot-shadow-run.png")],
  ["first_ride", require("../../assets/places/profile/spot-shadow-ride.png")],
  ["level_5", require("../../assets/places/profile/spot-shadow-level-5.png")],
  ["level_10", require("../../assets/places/profile/spot-shadow-level-10.png")],
  ["veteran", require("../../assets/places/profile/spot-shadow-veteran.png")],
  ["trailblazer", require("../../assets/places/profile/spot-shadow-trailblazer.png")],
  ["cartographer", require("../../assets/places/profile/spot-shadow-cartographer.png")],
  ["hundred_km", require("../../assets/places/profile/spot-shadow-hundred-km.png")],
];

/** Where each stands in the frame. */
export const trophySpot = (i: number) => [(6 + 22 * (i % 4)) * 4 - 1, (42 + 21 * Math.floor(i / 4)) * 4, 80, 68] as const;

function Trophies() {
  const scale = useSceneScale();
  const earned = new Set<string>(useEconomy().achievements?.achievements.filter((a) => a.unlockedAt !== null).map((a) => a.id));
  return TROPHIES.map(([id, shadow], i) => (
    <Image key={id} testID={earned.has(id) ? `trophy-${id}` : undefined} source={earned.has(id) ? TROPHY_ART[id].source : shadow} resizeMode="stretch" accessibilityIgnoresInvertColors
      style={[at(scale, ...trophySpot(i)), pixelated]} />
  ));
}
