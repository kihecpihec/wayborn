import { useEffect, useRef, useState, type ComponentRef } from "react";
import { AccessibilityInfo, Animated, Easing, Modal, Platform, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { AppText, Icon, color, haptics, journeys, useReduceMotion, type IconName } from "../ui";
import type { ActivityMode } from "../activityMode";

export type Filter = "all" | ActivityMode;
const labels = { all: "All activities", walk: "Walk", run: "Run", cycle: "Cycle" };
/** The pill's symbol (S01 footprints) and the menu's (S04 layers, walker, runner, bike). */
const pillGlyphs: Record<Filter, IconName> = { all: "walk", walk: "walker", run: "run", cycle: "cycle" };
const menuGlyphs: Record<Filter, IconName> = { all: "layers", walk: "walker", run: "run", cycle: "cycle" };
const modes = Object.keys(labels) as Filter[];

/** The menu grows from the pill in 160 ms and leaves in 120 ms; Reduce Motion keeps only the fade. */
const OPEN_MS = 160;
const CLOSE_MS = 120;
const nativeDriver = Platform.OS !== "web";

type Anchor = { top: number; right: number };
type Focusable = ComponentRef<typeof View>;

/** Moves the screen reader to a view. The web has no equivalent, so it keeps the browser's focus. */
function focus(target: Focusable | null) {
  if (target && Platform.OS !== "web") AccessibilityInfo.sendAccessibilityEvent(target, "focus");
}

/**
 * design/journeys S01: the activity pill beside the area, 141 × 42. On every platform it opens the S04 menu under the
 * pill over a dimmed board. While open, the pill takes the raised fill and its chevron points up.
 */
export function ActivityFilter({ value, select }: { value: Filter; select: (mode: Filter) => void }) {
  // `anchor` is where the menu sits while the modal is mounted; `open` is whether it is showing or on its way out.
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [open, setOpen] = useState(false);
  const pill = useRef<Focusable>(null);
  const chosen = useRef<Focusable>(null);
  const [progress] = useState(() => new Animated.Value(0));
  const reduceMotion = useReduceMotion();
  const window = useWindowDimensions();

  useEffect(() => {
    if (!anchor) return;
    const motion = Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: open ? OPEN_MS : CLOSE_MS,
      easing: open ? Easing.out(Easing.cubic) : Easing.in(Easing.quad),
      useNativeDriver: nativeDriver,
    });
    motion.start(({ finished }) => {
      if (!finished) return;
      if (open) focus(chosen.current);
      else {
        setAnchor(null);
        focus(pill.current);
      }
    });
    return () => motion.stop();
  }, [anchor, open, progress]);

  const show = () => {
    pill.current?.measureInWindow((x, y, width, height) => {
      progress.setValue(0);
      setAnchor({ top: y + height, right: window.width - x - width });
      setOpen(true);
    });
  };
  const close = () => setOpen(false);
  const pick = (mode: Filter) => {
    haptics.selection();
    close();
    if (mode !== value) select(mode);
  };

  const scale = reduceMotion ? 1 : progress.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] });
  const lift = reduceMotion ? 0 : progress.interpolate({ inputRange: [0, 1], outputRange: [-4, 0] });
  const dim = progress.interpolate({ inputRange: [0, 1], outputRange: [0, 0.62] });
  const flip = progress.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] });

  return (
    <View style={styles.wrap}>
      <Pressable
        ref={pill}
        testID="standings-filter"
        accessibilityRole="button"
        accessibilityLabel={`Activity: ${labels[value]}`}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={open ? close : show}
        style={({ pressed }) => [styles.pill, open && styles.pillOpen, pressed && styles.pressed]}
      >
        <Icon name={pillGlyphs[value]} size={17} color={color.textSecondary} />
        <AppText variant="filterLabel" numberOfLines={1} style={styles.label}>{labels[value]}</AppText>
        <Animated.View style={{ transform: [{ rotate: reduceMotion ? (open ? "180deg" : "0deg") : flip }] }}>
          <Icon name="chevronDown" size={14} color={color.textSecondary} />
        </Animated.View>
      </Pressable>
      <Modal visible={!!anchor} transparent animationType="none" onRequestClose={close}>
        {anchor ? (
          <View style={StyleSheet.absoluteFill}>
            {/* Above the dim the pill stays visible; a tap there (the pill included) closes the menu. */}
            <Pressable
              testID="standings-filter-close"
              accessible={false}
              onPress={close}
              style={[styles.above, { height: anchor.top + 11 }]}
            />
            {/* S04: the board dims from just under the pill; tapping it closes the menu. */}
            <Animated.View style={[styles.dim, { top: anchor.top + 11, opacity: dim }]}>
              <Pressable accessibilityRole="button" accessibilityLabel="Close activities" onPress={close} style={StyleSheet.absoluteFill} />
            </Animated.View>
            <Animated.View
              style={[
                styles.menu,
                { top: anchor.top + 13, right: anchor.right - 1, opacity: progress, transform: [{ translateY: lift }, { scale }] },
              ]}
              accessibilityViewIsModal
              onAccessibilityEscape={close}
              accessibilityRole="radiogroup"
              accessibilityLabel="Activities"
            >
              {modes.map((m, i) => {
                const on = m === value;
                return (
                  <Pressable
                    key={m}
                    ref={on ? chosen : undefined}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    aria-checked={on}
                    accessibilityLabel={labels[m]}
                    onPress={() => pick(m)}
                    style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
                  >
                    <Icon name={menuGlyphs[m]} size={20} color={on ? color.success : color.textSecondary} />
                    <AppText variant="link" tone={on ? "textSuccess" : "textPrimary"} style={styles.optionLabel}>{labels[m]}</AppText>
                    {on ? <Icon name="check" size={18} color={color.success} /> : null}
                    {i < modes.length - 1 ? <View style={styles.optionRule} /> : null}
                  </Pressable>
                );
              })}
            </Animated.View>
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
  // Not in S04 (approved 21 December 2026): the open pill takes the raised fill.
  pillOpen: { backgroundColor: journeys.raised },
  label: { flex: 1, marginLeft: 7, marginRight: 4 },
  pressed: { opacity: 0.65 },
  above: { position: "absolute", top: 0, left: 0, right: 0 },
  // S04: the dim from 221, the menu 204 wide at 223, rows of 52 with the icon at 15, the label at 47, the check at 170.
  dim: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: journeys.background },
  menu: {
    position: "absolute",
    width: 204,
    borderRadius: 17,
    backgroundColor: journeys.surface,
    overflow: "hidden",
    // The menu grows from the pill's corner: its right edge sits under the chevron.
    transformOrigin: "85% 0%",
  },
  option: { height: 52, flexDirection: "row", alignItems: "center", paddingLeft: 15, paddingRight: 16 },
  optionPressed: { backgroundColor: journeys.rule },
  optionLabel: { flex: 1, marginLeft: 12 },
  optionRule: { position: "absolute", left: 47, right: 0, bottom: 0, height: 1, backgroundColor: journeys.rule },
});
