import { useEffect, useRef, useState, type ComponentRef } from "react";
import { AccessibilityInfo, Animated, Easing, Modal, Platform, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { AppText, Icon, color, haptics, placeThemes, useReduceMotion, type IconName } from "../ui";
import type { ActivityMode } from "../activityMode";

export type Filter = "all" | ActivityMode;
const labels = { all: "All activities", walk: "Walk", run: "Run", cycle: "Cycle" };
const { summit, summitHeader } = placeThemes;
/** The pill's symbol (footprints) and the menu's (layers, walker, runner, bike). */
const pillGlyphs: Record<Filter, IconName> = { all: "walk", walk: "walker", run: "run", cycle: "cycle" };
const menuGlyphs: Record<Filter, IconName> = { all: "layers", walk: "walker", run: "run", cycle: "cycle" };
const modes = Object.keys(labels) as Filter[];

/** The menu grows from the pill in 160 ms and leaves in 120 ms; Reduce Motion keeps only the fade. */
const OPEN_MS = 160;
const CLOSE_MS = 120;
const nativeDriver = Platform.OS !== "web";

type Anchor = { top: number; right: number; pillTop: number; width: number };
type Focusable = ComponentRef<typeof View>;

/** Moves the screen reader to a view. The web has no equivalent, so it keeps the browser's focus. */
function focus(target: Focusable | null) {
  if (target && Platform.OS !== "web") AccessibilityInfo.sendAccessibilityEvent(target, "focus");
}

/**
 * The activity pill beside the area (design/places frontier 01), at least 148 × 44. On every platform it opens the menu
 * under the pill over a dimmed board (06). While open, the pill's chevron points up.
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
      setAnchor({ top: y + height, right: window.width - x - width, pillTop: y, width });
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
  const dim = progress.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });
  const flip = progress.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] });

  const face = (
    <>
      <Icon name={pillGlyphs[value]} size={17} color={color.textPrimary} />
      <AppText variant="filterLabel" numberOfLines={1} chrome style={styles.label}>{labels[value]}</AppText>
      <Animated.View style={{ transform: [{ rotate: reduceMotion ? (open ? "180deg" : "0deg") : flip }] }}>
        <Icon name="chevronDown" size={15} color={color.textPrimary} />
      </Animated.View>
    </>
  );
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
        style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
      >
        {face}
      </Pressable>
      <Modal visible={!!anchor} transparent animationType="none" onRequestClose={close}>
        {anchor ? (
          <View style={StyleSheet.absoluteFill}>
            {/* The whole board dims and the pill stays bright over it; a tap anywhere outside the menu closes it. */}
            <Animated.View style={[StyleSheet.absoluteFill, styles.dim, { opacity: dim }]} />
            <View style={[styles.pill, styles.pillOver, { top: anchor.pillTop, right: anchor.right, width: anchor.width }]}>{face}</View>
            <Pressable testID="standings-filter-close" accessibilityRole="button" accessibilityLabel="Close activities" onPress={close} style={StyleSheet.absoluteFill} />
            <Animated.View
              style={[
                styles.menu,
                { top: anchor.top + 8, right: anchor.right, opacity: progress, transform: [{ translateY: lift }, { scale }] },
              ]}
              accessibilityViewIsModal
              onAccessibilityEscape={close}
              accessibilityRole="radiogroup"
              accessibilityLabel="Activities"
            >
              {modes.map((m) => {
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
                    <Icon name={menuGlyphs[m]} size={22} color={on ? color.success : summit.textSecondary} />
                    <AppText variant="rowLabel" tone={on ? "textSuccess" : "textPrimary"} style={styles.optionLabel}>{labels[m]}</AppText>
                    {on ? <Icon name="check" size={20} color={color.success} /> : null}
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
  pill: {
    minWidth: 148,
    height: 44,
    marginTop: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 11,
    gap: 7,
    borderRadius: 22,
    backgroundColor: summitHeader.surface,
  },
  label: { flexShrink: 1 },
  pressed: { opacity: 0.65 },
  pillOver: { position: "absolute", marginTop: 0 },
  dim: { backgroundColor: summit.sheet.scrim },
  // 06: 204 wide, 8 pt under the pill; four rows of 50 with 8 pt around them.
  menu: {
    position: "absolute",
    width: 204,
    borderRadius: 18,
    padding: 8,
    backgroundColor: summit.sheet.background,
    overflow: "hidden",
    // The menu grows from the pill's corner: its right edge sits under the chevron.
    transformOrigin: "85% 0%",
  },
  option: { minHeight: 50, flexDirection: "row", alignItems: "center", paddingHorizontal: 12, borderRadius: 12 },
  optionPressed: { backgroundColor: summit.button },
  optionLabel: { flex: 1, marginLeft: 12 },
});
