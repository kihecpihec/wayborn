// Equipment › Flag (design/places map 41): six colors for the ground the player captured, and how the shown one looks on the
// map. Everyone sees it there.
import { Image, StyleSheet, View } from "react-native";
import { useSceneScale } from "../places/PlaceScreen";
import { at } from "../places/Camp";
import { FLAGS, FLAG_NAMES, groundColour, type FlagId, type GroundColour } from "../territory/flags";
import { FLAG_SIZE, flagUri } from "../territory/flagArt";
import { Appear, AppText, Tap, color, flagFill, flags, haptics, places, placeThemes } from "../ui";

const pixelated = { imageRendering: "pixelated" } as object;
const map = {
  ground: require("../../assets/places/flag/ground.png"),
  cells: require("../../assets/places/flag/cells.png"),
  edges: require("../../assets/places/flag/edges.png"),
};

export function Flag({ colour, size }: { colour: GroundColour; size: number }) {
  return <Image source={{ uri: flagUri(colour) }} resizeMode="stretch" accessibilityIgnoresInvertColors style={[{ width: FLAG_SIZE.width * size, height: FLAG_SIZE.height * size }, pixelated]} />;
}

/** The flag stands beside the player in their tent, nine points a drawn pixel. */
export function FlagInTent({ flag, headerEnd }: { flag: FlagId; headerEnd: number }) {
  const scale = useSceneScale();
  return (
    <View testID="flag-in-tent" pointerEvents="none" style={at(scale, 270, 246 - headerEnd, 99, 126)}>
      <Flag colour={flags[flag]} size={9 * scale} />
    </View>
  );
}

export function FlagSection({ shown, saved, onShow }: { shown: FlagId; saved: FlagId; onShow: (flag: FlagId) => void }) {
  const colour = groundColour(shown, "mine");
  return (
    <Appear key="flag">
      <View style={styles.row}>
        {FLAGS.map((id) => {
          const chosen = id === shown;
          return (
            <Tap key={id} testID={`flag-${id}`} press="control" accessibilityRole="button" accessibilityState={{ selected: chosen }} aria-selected={chosen}
              accessibilityLabel={`${FLAG_NAMES[id]}${id === saved ? ", Your flag" : chosen ? ", Preview" : ""}`}
              onPress={() => {
                haptics.selection();
                onShow(id);
              }} style={styles.choice}>
              <View style={[styles.swatch, { backgroundColor: flags[id].fill }]}>{chosen ? <View style={styles.ring} /> : null}</View>
              <AppText variant="captionStrong" tone={chosen ? "textAccent" : "textPrimary"} align="center" numberOfLines={1} chrome style={styles.name}>{FLAG_NAMES[id]}</AppText>
            </Tap>
          );
        })}
      </View>
      <View testID="flag-on-map" accessible accessibilityRole="image" accessibilityLabel={`Your ground on the map in ${FLAG_NAMES[shown].toLowerCase()}. Everyone sees this color.`} style={styles.map}>
        <Image source={map.ground} resizeMode="cover" accessibilityIgnoresInvertColors style={[StyleSheet.absoluteFill, styles.fill, pixelated]} />
        <Image source={map.cells} resizeMode="cover" accessibilityIgnoresInvertColors tintColor={colour.fill} style={[StyleSheet.absoluteFill, styles.fill, { opacity: flagFill }]} />
        <Image source={map.edges} resizeMode="cover" accessibilityIgnoresInvertColors tintColor={colour.edge} style={[StyleSheet.absoluteFill, styles.fill]} />
        <View style={[styles.tag, { backgroundColor: colour.edge }]}>
          <Flag colour={colour} size={1} />
          <AppText variant="noteExtra" chrome style={styles.you}>YOU</AppText>
        </View>
      </View>
    </Appear>
  );
}

// The frame's y: the colors 480, their names 532, the map 562 to 666.
const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", marginTop: 14 },
  choice: { width: 58, alignItems: "center", marginHorizontal: -3 },
  swatch: { width: 46, height: 46, borderRadius: 14, borderWidth: 3, borderColor: places.ink },
  ring: { position: "absolute", left: -8, right: -8, top: -8, bottom: -8, borderRadius: 19, borderWidth: 3, borderColor: color.accent, pointerEvents: "none" },
  name: { marginTop: 6 },
  map: { height: 104, marginTop: 14, borderRadius: 14, borderWidth: 2, borderColor: placeThemes.camp.button, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  fill: { width: "100%", height: "100%" },
  tag: { flexDirection: "row", alignItems: "center", gap: 6, height: 24, borderRadius: 5, paddingLeft: 8, paddingRight: 10 },
  you: { color: color.textPrimary },
});
