// The hairstyles (design/places/avatar-options 04): one row of 21, so nothing hides behind a filter. The names of the five
// groups jump to their place in it, and the one that is lit is the one in view.
import { useRef, useState, type ComponentRef } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { HAIRS, HAIR_GROUPS, OPTION_NAMES, type Avatar, type Character } from "../avatar/character";
import { hairUri } from "../avatar/spriteUris";
import { AppText, Appear, OptionTile, Tap, color, haptics, placeThemes, useReduceMotion } from "../ui";

type Hair = Character["hair"];
type Group = keyof typeof HAIR_GROUPS;
const GROUPS = Object.keys(HAIR_GROUPS) as Group[];
/** A 79 pt tile and the 10 pt after it. */
const STEP = 89;
const EDGE = 20;
const groupOf = (hair: Hair) => GROUPS.find((group) => HAIR_GROUPS[group].includes(hair)) ?? GROUPS[0];
const startOf = (group: Group) => HAIRS.indexOf(HAIR_GROUPS[group][0]) * STEP;

export function HairRow({ look, onChoose }: { look: Avatar; onChoose: (hair: Hair) => void }) {
  const reduce = useReduceMotion();
  const row = useRef<ComponentRef<typeof ScrollView>>(null);
  // Opened with the player's own hair in view.
  const [opened] = useState(() => groupOf(look.hair));
  const [shown, setShown] = useState<Group>(opened);
  const width = useRef(0);
  const placed = useRef(false);
  const jump = (group: Group, animated: boolean) => row.current?.scrollTo({ x: startOf(group), animated });
  return (
    <Appear>
      <View style={styles.groups} accessibilityRole="tablist" accessibilityLabel="Hair groups">
        {GROUPS.map((group) => (
          <Tap key={group} testID={`hair-group-${group.toLowerCase()}`} accessibilityRole="tab" accessibilityLabel={`${group} hair`} accessibilityState={{ selected: group === shown }} aria-selected={group === shown}
            style={styles.group} onPress={() => {
              haptics.selection();
              setShown(group);
              jump(group, !reduce);
            }}>
            <AppText variant="headNote" tone={group === shown ? "textAccent" : "textSecondary"} chrome>{group}</AppText>
            <View style={[styles.here, group === shown && styles.lit]} />
          </Tap>
        ))}
      </View>
      <ScrollView ref={row} testID="hair-row" horizontal showsHorizontalScrollIndicator={false} style={styles.row} contentContainerStyle={styles.tiles} scrollEventThrottle={32}
        onLayout={(event) => { width.current = event.nativeEvent.layout.width; }}
        onContentSizeChange={() => {
          if (placed.current) return;
          placed.current = true;
          jump(opened, false);
        }}
        onScroll={(event) => {
          const { x } = event.nativeEvent.contentOffset;
          // The last group can't reach the left edge on a wide phone.
          const end = x + width.current >= event.nativeEvent.contentSize.width - 2;
          setShown(end ? GROUPS.at(-1)! : groupOf(HAIRS[Math.max(0, Math.min(HAIRS.length - 1, Math.round(x / STEP)))]));
        }}>
        {HAIRS.map((id) => (
          <OptionTile key={id} testID={`hair-${id}`} source={{ uri: hairUri({ ...look, hair: id }) }} label={OPTION_NAMES.hair[id]} selected={look.hair === id} onPress={() => onChoose(id)} />
        ))}
      </ScrollView>
    </Appear>
  );
}

const styles = StyleSheet.create({
  // 04: the names at 468, 44 tall, the tiles at 514.
  groups: { flexDirection: "row", justifyContent: "space-between", marginTop: 2, paddingHorizontal: 9 },
  group: { height: 44, alignItems: "center", justifyContent: "center", gap: 3 },
  here: { height: 3, alignSelf: "stretch", marginHorizontal: 1, borderRadius: 2, backgroundColor: placeThemes.camp.background },
  lit: { backgroundColor: color.accent },
  row: { marginHorizontal: -EDGE, marginTop: 2, flexGrow: 0 },
  tiles: { gap: STEP - 79, paddingHorizontal: EDGE },
});
