// The unicorn's meadow (design/places profile 23, 26, 27): its barn, a rainbow, and the unicorn unless it is on a trip.
import { View } from "react-native";
import { useSceneScale, type PlaceArt } from "../places/PlaceScreen";
import { places } from "../ui";
import { LivingPet } from "./PetArt";

export const meadowGround = places.meadow;

export const meadow = (away = false): PlaceArt => ({
  source: require("../../assets/places/profile/meadow.png"), above: places.meadowSky, width: 390, height: 420, anchor: 100, scrolls: true,
  children: (scale) => (away ? null : <LivingPet hops art="big" cell={5 * scale} style={{ position: "absolute", left: 115 * scale, top: 250 * scale }} />),
});

/** Names the unicorn in the scene for assistive technology: the picture itself is silent. */
export function Meadow({ label }: { label: string | null }) {
  const scale = useSceneScale();
  return label === null ? null : (
    <View testID="meadow-pet" accessible accessibilityRole="image" accessibilityLabel={label} pointerEvents="none"
      style={{ position: "absolute", left: 115 * scale, top: 150 * scale, width: 140 * scale, height: 135 * scale }} />
  );
}
