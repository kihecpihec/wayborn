// The unicorn's meadow (design/places profile 23, 26, 27): its barn, a rainbow, and the unicorn unless it is on a trip.
// Before level 5 only its outline stands there, with a lock.
import { StyleSheet, View } from "react-native";
import { useSceneScale, type PlaceArt } from "../places/PlaceScreen";
import { Icon, color, placeThemes, places } from "../ui";
import { LivingPet, PetImage } from "./PetArt";

export const meadowGround = places.meadow;

export const meadow = (unicorn: "home" | "away" | "locked" = "home"): PlaceArt => ({
  source: require("../../assets/places/profile/meadow.png"), above: places.meadowSky, width: 390, height: 420, anchor: 100, scrolls: true,
  children: (scale) => {
    const at = { position: "absolute", left: 115 * scale, top: 250 * scale } as const;
    if (unicorn === "away") return null;
    if (unicorn === "home") return <LivingPet hops art="big" cell={5 * scale} style={at} />;
    return (
      <>
        <PetImage art="big" cell={5 * scale} off="meadow" style={at} />
        <View style={[styles.lock, { left: 185 * scale - 22, top: 320 * scale - 22 }]}><Icon name="lock" size={21} color={color.accent} /></View>
      </>
    );
  },
});

/** Names the unicorn in the scene for assistive technology: the picture itself is silent. */
export function Meadow({ label }: { label: string | null }) {
  const scale = useSceneScale();
  return label === null ? null : (
    <View testID="meadow-pet" accessible accessibilityRole="image" accessibilityLabel={label} pointerEvents="none"
      style={{ position: "absolute", left: 115 * scale, top: 150 * scale, width: 140 * scale, height: 135 * scale }} />
  );
}

const styles = StyleSheet.create({
  lock: { position: "absolute", width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: placeThemes.meadow.button },
});
