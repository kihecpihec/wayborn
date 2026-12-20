import { useRef, useState, type ComponentRef } from "react";
import { ActionSheetIOS, Modal, Platform, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { AppText, Icon, color, haptics, journeys, type IconName } from "../ui";
import type { ActivityMode } from "../activityMode";

export type Filter = "all" | ActivityMode;
const labels = { all: "All activities", walk: "Walk", run: "Run", cycle: "Cycle" };
/** The pill's symbol (S01 footprints) and the menu's (S04 layers, walker, runner, bike). */
const pillGlyphs: Record<Filter, IconName> = { all: "walk", walk: "walker", run: "run", cycle: "cycle" };
const menuGlyphs: Record<Filter, IconName> = { all: "layers", walk: "walker", run: "run", cycle: "cycle" };
const modes = Object.keys(labels) as Filter[];

/**
 * design/journeys S01: the activity pill beside the area, 141 × 42. iOS opens the native action sheet; Android and
 * the web draw the S04 menu under the pill over a dimmed board.
 */
export function ActivityFilter({ value, select }: { value: Filter; select: (mode: Filter) => void }) {
  const [anchor, setAnchor] = useState<{ top: number; right: number } | null>(null);
  const pill = useRef<ComponentRef<typeof View>>(null);
  const window = useWindowDimensions();
  const show = () => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [...modes.map((m) => labels[m]), "Cancel"], cancelButtonIndex: modes.length },
        (i) => {
          if (modes[i]) select(modes[i]);
        },
      );
      return;
    }
    pill.current?.measureInWindow((x, y, width, height) => setAnchor({ top: y + height, right: window.width - x - width }));
  };
  const close = () => setAnchor(null);
  return (
    <View style={styles.wrap}>
      <Pressable
        ref={pill}
        testID="standings-filter"
        accessibilityRole="button"
        accessibilityLabel={`Activity: ${labels[value]}`}
        accessibilityState={{ expanded: !!anchor }}
        onPress={show}
        style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
      >
        <Icon name={pillGlyphs[value]} size={17} color={color.textSecondary} />
        <AppText variant="filterLabel" numberOfLines={1} style={styles.label}>{labels[value]}</AppText>
        <Icon name="chevronDown" size={14} color={color.textSecondary} />
      </Pressable>
      <Modal visible={!!anchor} transparent animationType="fade" onRequestClose={close}>
        {anchor ? (
          <View style={StyleSheet.absoluteFill}>
            {/* S04: the board dims from just under the pill; tapping it closes the menu. */}
            <Pressable accessibilityLabel="Close activities" onPress={close} style={[styles.dim, { top: anchor.top + 11 }]} />
            <View style={[styles.menu, { top: anchor.top + 13, right: anchor.right - 1 }]} accessibilityRole="radiogroup" accessibilityLabel="Activities">
              {modes.map((m, i) => {
                const on = m === value;
                return (
                  <Pressable
                    key={m}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    aria-checked={on}
                    accessibilityLabel={labels[m]}
                    onPress={() => {
                      haptics.selection();
                      close();
                      select(m);
                    }}
                    style={({ pressed }) => [styles.option, pressed && styles.pressed]}
                  >
                    <Icon name={menuGlyphs[m]} size={20} color={on ? color.success : color.textSecondary} />
                    <AppText variant="link" tone={on ? "textSuccess" : "textPrimary"} style={styles.optionLabel}>{labels[m]}</AppText>
                    {on ? <Icon name="check" size={18} color={color.success} /> : null}
                    {i < modes.length - 1 ? <View style={styles.optionRule} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "flex-end" },
  // S01: the icon at 12, the label at 36, the chevron ending 10 pt from the edge.
  pill: {
    minWidth: 141,
    height: 42,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 12,
    paddingRight: 10,
    borderRadius: 21,
    backgroundColor: journeys.surface,
  },
  label: { flex: 1, marginLeft: 7, marginRight: 4 },
  pressed: { opacity: 0.65 },
  // S04: the dim from 221, the menu 204 wide at 223, rows of 52 with the icon at 15, the label at 47, the check at 170.
  dim: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: journeys.background, opacity: 0.62 },
  menu: { position: "absolute", width: 204, borderRadius: 17, backgroundColor: journeys.surface, overflow: "hidden" },
  option: { height: 52, flexDirection: "row", alignItems: "center", paddingLeft: 15, paddingRight: 16 },
  optionLabel: { flex: 1, marginLeft: 12 },
  optionRule: { position: "absolute", left: 47, right: 0, bottom: 0, height: 1, backgroundColor: journeys.rule },
});
