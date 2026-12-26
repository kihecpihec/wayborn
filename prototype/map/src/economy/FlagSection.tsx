// The player's flag (design/places map 41, design/places/wardrobe): the color of the ground they captured, and how the shown one
// looks on the map. Everyone sees it there.
import { Image, StyleSheet, View } from "react-native";
import { FLAG_NAMES, groundColour, type FlagId, type GroundColour } from "../territory/flags";
import { FLAG_SIZE, flagUri } from "../territory/flagArt";
import { AppText, color, flagFill, placeThemes } from "../ui";

const pixelated = { imageRendering: "pixelated" } as object;
const map = {
  ground: require("../../assets/places/flag/ground.png"),
  cells: require("../../assets/places/flag/cells.png"),
  edges: require("../../assets/places/flag/edges.png"),
};

export function Flag({ colour, size }: { colour: GroundColour; size: number }) {
  return <Image source={{ uri: flagUri(colour) }} resizeMode="stretch" accessibilityIgnoresInvertColors style={[{ width: FLAG_SIZE.width * size, height: FLAG_SIZE.height * size }, pixelated]} />;
}

export function FlagOnMap({ shown }: { shown: FlagId }) {
  const colour = groundColour(shown, "mine");
  return (
    <View testID="flag-on-map" accessible accessibilityRole="image" accessibilityLabel={`Your ground on the map in ${FLAG_NAMES[shown].toLowerCase()}. Everyone sees this color.`} style={styles.map}>
      <Image source={map.ground} resizeMode="cover" accessibilityIgnoresInvertColors style={[StyleSheet.absoluteFill, styles.fill, pixelated]} />
      <Image source={map.cells} resizeMode="cover" accessibilityIgnoresInvertColors tintColor={colour.fill} style={[StyleSheet.absoluteFill, styles.fill, { opacity: flagFill }]} />
      <Image source={map.edges} resizeMode="cover" accessibilityIgnoresInvertColors tintColor={colour.edge} style={[StyleSheet.absoluteFill, styles.fill]} />
      <View style={[styles.tag, { backgroundColor: colour.edge }]}>
        <Flag colour={colour} size={1} />
        <AppText variant="noteExtra" chrome style={styles.you}>YOU</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  map: { height: 88, marginTop: 12, borderRadius: 12, borderWidth: 2, borderColor: placeThemes.camp.button, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  fill: { width: "100%", height: "100%" },
  tag: { flexDirection: "row", alignItems: "center", gap: 6, height: 24, borderRadius: 5, paddingLeft: 8, paddingRight: 10 },
  you: { color: color.textPrimary },
});
