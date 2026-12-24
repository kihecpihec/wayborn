// Adventure mode selection (design/places map 03), over the Map in the evening: Walk, Run or Cycle as pixel figures,
// preselected from the saved specialization. The choice applies to this adventure only and is fixed once it starts (D13).
import { StyleSheet, View, type ImageSourcePropType } from "react-native";
import { AppText } from "./AppText";
import { Tap } from "./motion";
import { MapImage, PixelBox } from "./MapArt";
import { haptics } from "./haptics";
import { ACTIVITY_MODES, modeLabel, type ActivityMode } from "../activityMode";

const figures: Record<ActivityMode, { source: ImageSourcePropType; width: number; height: number }> = {
  walk: { source: require("../../assets/places/map/mode-walk.png"), width: 56, height: 88 },
  run: { source: require("../../assets/places/map/mode-run.png"), width: 68, height: 88 },
  cycle: { source: require("../../assets/places/map/mode-cycle.png"), width: 92, height: 84 },
};
/** What Play says once a mode is chosen. */
export const startLabel: Record<ActivityMode, string> = { walk: "Start walk", run: "Start run", cycle: "Start ride" };

export function ModeChoices({ selected, defaultMode, onSelect }: {
  selected: ActivityMode;
  /** The mode the saved specialization preselects; said to screen readers. */
  defaultMode: ActivityMode;
  onSelect: (mode: ActivityMode) => void;
}) {
  return (
    <View accessibilityRole="radiogroup" style={styles.options}>
      {ACTIVITY_MODES.map((mode) => {
        const active = mode === selected;
        return (
          <Tap
            key={mode}
            testID={`mode-option-${mode}`}
            accessibilityRole="radio"
            press="card"
            aria-checked={active}
            accessibilityState={{ checked: active }}
            accessibilityLabel={`${modeLabel(mode)}${mode === defaultMode ? ", saved default" : ""}`}
            onPress={() => {
              haptics.selection();
              onSelect(mode);
            }}
            style={styles.option}
          >
            <MapImage {...figures[mode]} />
            <PixelBox kind={active ? "gold" : "navy"} style={styles.name}>
              <AppText variant="noteTitle" tone={active ? "textOnGold" : "textPrimary"} align="center" numberOfLines={1} chrome>{modeLabel(mode)}</AppText>
            </PixelBox>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  options: { flexDirection: "row", justifyContent: "center", alignItems: "flex-end", gap: 10 },
  option: { width: 104, alignItems: "center", gap: 8 },
  name: { minWidth: 80, minHeight: 28, justifyContent: "center", paddingHorizontal: 10, paddingBottom: 2 },
});
