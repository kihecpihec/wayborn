// The shell of a tab that is a place (design/places): its scene behind, the title and section switch fixed on top, the
// content scrolling between them. The active-adventure banner stays above the tab bar, as on every tab.
import { useEffect, useState, type ComponentRef, type ReactNode, type Ref } from "react";
import { Animated, Easing, Image, Platform, ScrollView, StyleSheet, View, useWindowDimensions, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import { useIsFocused, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { bannerInTabBarAccessory } from "../navigation/AdventureBanner";
import { BannerSlot } from "../navigation/TabScreen";
import { HeaderIconButton, LargeTitleHeader, NavHeader, PlaceThemeProvider, Pop, color, layout, useReduceMotion, type IconName, type PlaceName } from "../ui";
import { pixelated } from "./Paper";

/** The frames are 390 pt wide; scenes keep their proportions on every phone. */
const FRAME = 390;
export const useSceneScale = () => useWindowDimensions().width / FRAME;

/**
 * Text this large needs one column: two notes side by side would break words (design/places goals 11).
 * The browser has no text size setting, so a development test can state one.
 */
export function useLargeText() {
  const { fontScale } = useWindowDimensions();
  const stated = __DEV__ ? (globalThis as { __waybornTestLargeText?: boolean }).__waybornTestLargeText : undefined;
  return stated ?? fontScale >= 1.25;
}

export type PlaceArt = {
  source: ImageSourcePropType;
  /** Size in the frame, in points. */
  width: number;
  height: number;
  /** The frame's y that meets the lower edge of the header, whatever the phone's status bar height is. None: the top of the screen. */
  anchor?: number;
  /** The frame's y at the lower edge of the status bar instead, for a scene that stands still under controls of its own. */
  status?: number;
  /** The frame's y of the scene's upper edge, when it starts above the frame. */
  top?: number;
  /** Another scene of the same size takes its place in 300 ms instead of at once. */
  fades?: boolean;
  /** Above the scene on a phone with a taller status bar. */
  above: string;
  /** The scene moves with the content; its upper part stays behind the header. */
  scrolls?: boolean;
  /** Still layers over the picture that also lie behind the header (rays of light). */
  layers?: ReactNode;
  /** Drawn in the scene at frame coordinates (the player's character). */
  children?: (scale: number) => ReactNode;
};

export type PlaceBottom = {
  /** The safe area under the content, with the tab bar where content runs behind it. */
  inset: number;
  /** The height of the active-adventure banner and the screen's own footer, or 0. */
  banner: number;
};

export function PlaceScreen({ testID, place = "navy", headerPlace, ground, art, header, contentKey, footer, scroller, onScrolled, children }: {
  testID: string;
  place?: PlaceName;
  /** The title's controls and the switch, in the place's own colours. Every screen names them, so none falls back to navy. */
  headerPlace: PlaceName;
  /** Under and below the scene. */
  ground: string;
  art: PlaceArt;
  header: ReactNode;
  /** Change it when the content is replaced, so the new content starts at its top. */
  contentKey?: string;
  /** Stays over the tab bar, under the adventure banner; the content ends above it. */
  footer?: ReactNode;
  /** For a screen that brings something into view: its list, and how far it is scrolled. */
  scroller?: Ref<ComponentRef<typeof ScrollView>>;
  onScrolled?: (y: number) => void;
  children: (bottom: PlaceBottom) => ReactNode;
}) {
  const focused = useIsFocused();
  // From iOS 26 the tab bar carries the banner itself; a place above the tabs still needs its own.
  const inTabBar = (useSegments() as string[]).includes("(tabs)") && bannerInTabBarAccessory;
  const insets = useSafeAreaInsets();
  const scale = useSceneScale();
  const [headerHeight, setHeaderHeight] = useState(insets.top + 100);
  const [banner, setBanner] = useState(0);
  const top = art.status !== undefined ? insets.top - art.status * scale : art.anchor === undefined ? 0 : headerHeight - art.anchor * scale;
  const scene = (from: number, life = true) => (
    <View style={[styles.scene, { top: from }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Backdrop art={art} scale={scale} />
      {art.layers}
      {life ? art.children?.(scale) : null}
    </View>
  );
  return (
    <PlaceThemeProvider place={place}>
      <View testID={testID} style={[styles.screen, { backgroundColor: ground, paddingLeft: insets.left, paddingRight: insets.right }]}>
        {focused && <StatusBar style="light" />}
        {top > 0 ? <View style={[styles.above, { height: top + 1, backgroundColor: art.above }]} /> : null}
        {art.scrolls ? null : scene(top)}
        <View style={[styles.header, { paddingTop: insets.top }]} onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}>
          {/* Nobody stands behind the header, so the moving parts are drawn once. */}
          {art.scrolls ? scene(top, false) : null}
          <PlaceThemeProvider place={headerPlace}>{header}</PlaceThemeProvider>
        </View>
        <ScrollView key={contentKey} ref={scroller} scrollEventThrottle={onScrolled ? 16 : undefined} onScroll={onScrolled ? (event) => onScrolled(event.nativeEvent.contentOffset.y) : undefined} style={styles.scroll} contentContainerStyle={styles.content} alwaysBounceVertical={false}>
          {art.scrolls ? scene(top - headerHeight) : null}
          {children({ inset: insets.bottom, banner })}
        </ScrollView>
        <View style={[styles.banner, { bottom: insets.bottom }]} pointerEvents="box-none" onLayout={(event) => setBanner(event.nativeEvent.layout.height)}>
          {inTabBar ? null : <View style={footer ? styles.overFooter : null}><BannerSlot /></View>}
          {footer}
        </View>
      </View>
    </PlaceThemeProvider>
  );
}

function Backdrop({ art, scale }: { art: PlaceArt; scale: number }) {
  const reduce = useReduceMotion();
  const [shown, setShown] = useState<{ art: PlaceArt; before: PlaceArt | null }>({ art, before: null });
  if (shown.art.source !== art.source) setShown({ art, before: art.fades && !reduce && shown.art.height === art.height ? shown.art : null });
  const { before } = shown;
  const [level] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!before) return;
    level.setValue(0);
    const motion = Animated.timing(level, { toValue: 1, duration: 300, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== "web" });
    motion.start(({ finished }) => finished && setShown((now) => ({ ...now, before: null })));
    return () => {
      motion.stop();
      level.setValue(1);
    };
  }, [before, level]);
  const box = ({ width, height, top = 0 }: PlaceArt) => ({ width: width * scale, height: height * scale, marginLeft: ((FRAME - width) / 2) * scale, marginTop: top * scale });
  return (
    <>
      {before ? <Image source={before.source} resizeMode="stretch" style={[styles.before, box(before), pixelated]} accessibilityIgnoresInvertColors /> : null}
      <Animated.Image source={art.source} resizeMode="stretch" style={[box(art), pixelated, { opacity: level }]} accessibilityIgnoresInvertColors />
    </>
  );
}

export type HeaderAction = {
  icon: IconName;
  label: string;
  onPress: () => void;
  testID?: string;
  /** A gold dot: something new is behind it. The label says so too. */
  marked?: boolean;
};

function Actions({ actions }: { actions: readonly HeaderAction[] }) {
  return (
    <View style={styles.actions}>
      {actions.map(({ label, marked = false, ...action }) => (
        <View key={action.icon}>
          <HeaderIconButton filled size={21} accessibilityLabel={label} {...action} />
          <Pop show={marked} style={styles.markAt}><View style={styles.mark} /></Pop>
        </View>
      ))}
    </View>
  );
}

/** A tab's own title over its scene, with round actions and the section switch under it. */
export function PlaceTabHeader({ title, actions = [], accessory, children }: { title: string; actions?: readonly HeaderAction[]; accessory?: ReactNode; children?: ReactNode }) {
  return (
    <View style={styles.tabHeader}>
      <LargeTitleHeader title={title} accessory={accessory ?? <Actions actions={actions} />} />
      {children ? <View style={styles.switch}>{children}</View> : null}
    </View>
  );
}

/** The same scene, still: `status` is the frame's y at the lower edge of the status bar. */
export const standing = (art: PlaceArt, status: number): PlaceArt => ({ ...art, anchor: undefined, status, scrolls: false });

/**
 * What stands under a scene: `from` is where it starts in the frame, and `headerEnd` where the frame's header ends. The
 * scene's part grows with the phone; the text keeps its size.
 */
export function UnderScene({ from, headerEnd, bottom, children, style }: { from: number; headerEnd: number; bottom: PlaceBottom; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const scale = useSceneScale();
  return <View style={[styles.under, { paddingTop: (from - headerEnd) * scale, paddingBottom: bottom.inset + bottom.banner + 16 }, style]}>{children}</View>;
}

/** A screen pushed inside the place: the shared back button and title, and a switch when it has one. */
export function PlaceNavHeader({ title, playerName, titleAction, onBack, actions, accessory, tight = false, children }: {
  title: string; titleAction?: ReactNode; playerName?: boolean; onBack: () => void; actions?: readonly HeaderAction[]; accessory?: ReactNode; children?: ReactNode;
  /** The switch right under the title: frame y 100 to 144 (design/places profile 14 to 22). */
  tight?: boolean;
}) {
  return (
    <View>
      <NavHeader title={title} playerName={playerName} titleAction={titleAction} onBack={onBack} accessory={<View style={styles.navActions}>{accessory ?? (actions ? <Actions actions={actions} /> : null)}</View>} />
      {children ? <View style={[styles.switch, tight && styles.switchTight]}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: "hidden" },
  above: { position: "absolute", left: 0, right: 0, top: 0 },
  // Ends with its content, so a scene longer than the screen adds nothing to scroll.
  scene: { position: "absolute", left: 0, right: 0, bottom: 0, overflow: "hidden" },
  before: { position: "absolute", left: 0, top: 0 },
  header: { overflow: "hidden" },
  scroll: { flex: 1 },
  content: { flexGrow: 1 },
  overFooter: { marginBottom: -11 },
  banner: { position: "absolute", left: 0, right: 0 },
  actions: { flexDirection: "row", gap: 8 },
  // Round buttons end at the margin; the shared header leaves 7 pt less for a bare icon.
  navActions: { marginRight: 7 },
  markAt: { position: "absolute", left: 30, top: 8, pointerEvents: "none" },
  mark: { width: 9, height: 9, borderRadius: 5, backgroundColor: color.accent },
  // design/places goals 01: the title row 56 to 100, the switch 108 to 152 under a 52 pt status bar.
  tabHeader: { paddingTop: 4 },
  under: { flexGrow: 1, paddingHorizontal: layout.screenMargin },
  switchTight: { marginTop: 0 },
  switch: { marginTop: 8, marginHorizontal: layout.screenMargin },
});
