// The art of the things on a shelf: emblems, crest and patches (15 cells of 4 pt), trophies (80 × 68, standing on their
// lower edge) and league badges (64). The same art stands on the camp's shelf, on the honors shelf and in the picker.
import { Image, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { shelfThing, type AchievementId, type Shelf, type ShelfThing } from "../progression/shelf";
import { SYMBOL_ICONS } from "../showcase/sources.generated";
import { leagueArt } from "../ui/LeagueBadge";
import { pixelated } from "./Paper";

/** Each trophy with the middle of what is drawn in its 80 × 68 picture. */
export const TROPHY_ART: Record<AchievementId, { source: ImageSourcePropType; middle: readonly [number, number] }> = {
  first_steps: { source: require("../../assets/places/profile/trophy-steps.png"), middle: [40, 46] },
  regular: { source: require("../../assets/places/profile/trophy-regular.png"), middle: [38, 48] },
  first_loop: { source: require("../../assets/places/profile/trophy-loop.png"), middle: [38, 44] },
  ten_km: { source: require("../../assets/places/profile/trophy-ten-km.png"), middle: [38, 40] },
  first_run: { source: require("../../assets/places/profile/trophy-run.png"), middle: [38, 40] },
  first_ride: { source: require("../../assets/places/profile/trophy-ride.png"), middle: [38, 42] },
  level_5: { source: require("../../assets/places/profile/trophy-level-5.png"), middle: [38, 46] },
  level_10: { source: require("../../assets/places/profile/trophy-level-10.png"), middle: [38, 56] },
  veteran: { source: require("../../assets/places/profile/trophy-veteran.png"), middle: [38, 48] },
  trailblazer: { source: require("../../assets/places/profile/trophy-trailblazer.png"), middle: [38, 42] },
  cartographer: { source: require("../../assets/places/profile/trophy-cartographer.png"), middle: [38, 46] },
  hundred_km: { source: require("../../assets/places/profile/trophy-hundred-km.png"), middle: [38, 34] },
};

/** Size in a scene, and how far the picture reaches below the board it stands on. */
const inScene = { symbol: [60, 60, 0], trophy: [80, 68, 0], badge: [64, 64, 5] } as const;
const sourceOf = (thing: ShelfThing) =>
  thing.kind === "symbol" ? SYMBOL_ICONS[thing.symbol] : thing.kind === "trophy" ? TROPHY_ART[thing.achievement].source : leagueArt("player", thing.tier);

/** Things standing in a scene. Each place is the middle of its spot and the board under it, in frame points. */
export function ShelfThings({ shelf, places, scale }: { shelf: Shelf; places: readonly (readonly [middle: number, board: number])[]; scale: number }) {
  return places.map(([middle, board], i) => {
    const thing = shelfThing(shelf[i]);
    if (!thing) return null;
    const [width, height, below] = inScene[thing.kind];
    return (
      <Image key={i} testID={`shelf-spot-${i}`} source={sourceOf(thing)} resizeMode="stretch" accessibilityIgnoresInvertColors
        style={[{ position: "absolute", left: (middle - width / 2) * scale, top: (board - height + below) * scale, width: width * scale, height: height * scale }, pixelated]} />
    );
  });
}

/** One thing on a tile of the picker: what is drawn is in the middle, whatever empty space its picture has. */
export function ShelfTileArt({ thing }: { thing: ShelfThing }) {
  if (thing.kind !== "trophy") {
    const size = thing.kind === "badge" ? 48 : 45;
    return <Image source={sourceOf(thing)} resizeMode="contain" accessibilityIgnoresInvertColors style={[{ width: size, height: size }, pixelated]} />;
  }
  const [x, y] = TROPHY_ART[thing.achievement].middle;
  return (
    <View style={styles.trophy}>
      <Image source={sourceOf(thing)} resizeMode="stretch" accessibilityIgnoresInvertColors style={[styles.trophyArt, { left: (40 - x) * 0.75, top: (34 - y) * 0.75 }, pixelated]} />
    </View>
  );
}

const styles = StyleSheet.create({
  trophy: { width: 60, height: 51 },
  trophyArt: { position: "absolute", width: 60, height: 51 },
});
