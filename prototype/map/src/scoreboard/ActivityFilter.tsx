import { useEffect, useRef, useState, type ComponentRef } from "react";
import { AccessibilityInfo, Animated, Easing, Modal, Platform, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { AppText, Icon, color, haptics, placeThemes, useReduceMotion, type IconName } from "../ui";
import type { ActivityMode } from "../activityMode";

export type Filter = "all" | ActivityMode;
const labels = { all: "All activities", walk: "Walk", run: "Run", cycle: "Cycle" };
const { summit } = placeThemes;
/** The button's symbol (footprints until you choose) and the menu's (layers, walker, runner, bike). */
const buttonGlyphs: Record<Filter, IconName> = { all: "walk", walk: "walker", run: "run", cycle: "cycle" };
const menuGlyphs: Record<Filter, IconName> = { all: "layers", walk: "walker", run: "run", cycle: "cycle" };
const modes = Object.keys(labels) as Filter[];

/** The menu grows from the button in 160 ms and leaves in 120 ms; Reduce Motion keeps only the fade. */
const OPEN_MS = 160;
const CLOSE_MS = 120;
const nativeDriver = Platform.OS !== "web";

type Anchor = { top: number; right: number; buttonTop: number };
type Focusable = ComponentRef<typeof View>;

/** Moves the screen reader to a view. The web has no equivalent, so it keeps the browser's focus. */
function focus(target: Focusable | null) {
  if (target && Platform.OS !== "web") AccessibilityInfo.sendAccessibilityEvent(target, "focus");
}

/**
 * The round button beside the board's name (design/places frontier/giant 1). It opens the menu under it over a dimmed board
 * (design/places frontier 06). Its symbol is the chosen activity, in mint while the board shows only one.
 */
export function ActivityFilter({ value, select, ground }: { value: Filter; select: (mode: Filter) => void; ground: string }) {
  // `anchor` is where the menu sits while the modal is mounted; `open` is whether it is showing or on its way out.
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [open, setOpen] = useState(false);
  const button = useRef<Focusable>(null);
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
        focus(button.current);
      }
    });
    return () => motion.stop();
  }, [anchor, open, progress]);

  const show = () => {
    button.current?.measureInWindow((x, y, width, height) => {
      progress.setValue(0);
      setAnchor({ top: y + height, right: window.width - x - width, buttonTop: y });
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
  const face = <Icon name={buttonGlyphs[value]} size={22} color={value === "all" ? color.textPrimary : color.success} />;
  const fill = { backgroundColor: ground };
  return (
    <View>
      <Pressable
        ref={button}
        testID="standings-filter"
        accessibilityRole="button"
        accessibilityLabel={`Activity: ${labels[value]}`}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={open ? close : show}
        style={({ pressed }) => [styles.button, fill, pressed && styles.pressed]}
      >
        {face}
      </Pressable>
      <Modal visible={!!anchor} transparent animationType="none" onRequestClose={close}>
        {anchor ? (
          <View style={StyleSheet.absoluteFill}>
            {/* The whole board dims and the button stays bright over it; a tap anywhere outside the menu closes it. */}
            <Animated.View style={[StyleSheet.absoluteFill, styles.dim, { opacity: dim }]} />
            <View style={[styles.button, fill, styles.over, { top: anchor.buttonTop, right: anchor.right }]}>{face}</View>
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
  button: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.65 },
  over: { position: "absolute" },
  dim: { backgroundColor: summit.sheet.scrim },
  // 06: 204 wide, 8 pt under the button; four rows of 50 with 8 pt around them.
  menu: {
    position: "absolute",
    width: 204,
    borderRadius: 18,
    padding: 8,
    backgroundColor: summit.sheet.background,
    overflow: "hidden",
    // The menu grows from the button's corner.
    transformOrigin: "90% 0%",
  },
  option: { minHeight: 50, flexDirection: "row", alignItems: "center", paddingHorizontal: 12, borderRadius: 12 },
  optionPressed: { backgroundColor: summit.button },
  optionLabel: { flex: 1, marginLeft: 12 },
});
