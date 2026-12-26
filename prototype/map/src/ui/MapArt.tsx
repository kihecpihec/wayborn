// The Map's pixel symbols and boxes (design/places map): stickers that stand on the map without a panel, and the stepped
// navy and paper boxes behind its few words. Pictures come from tools/buildMapArt.py; one drawn pixel is 2 pt.
import type { ReactNode } from "react";
import { ActivityIndicator, Image, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import { AppText } from "./AppText";
import { haptics } from "./haptics";
import { Tap } from "./motion";
import { color, places } from "./tokens";

const pixelated = { imageRendering: "pixelated" } as object;

/** A picture at its drawn size. Always decorative: the words or the label beside it say the same. */
export function MapImage({ source, width, height, style }: { source: ImageSourcePropType; width: number; height: number; style?: object }) {
  return <Image source={source} resizeMode="stretch" accessibilityIgnoresInvertColors style={[{ width, height }, pixelated, style]} />;
}

const symbols = {
  play: { source: require("../../assets/places/map/play-big.png"), width: 70, height: 80 },
  pause: { source: require("../../assets/places/map/pause-big.png"), width: 74, height: 72 },
  finish: { source: require("../../assets/places/map/flag-big.png"), width: 62, height: 76 },
  check: { source: require("../../assets/places/map/check-big.png"), width: 80, height: 72 },
  /** The same mark in cream, beside a gold one that matters more. */
  checkQuiet: { source: require("../../assets/places/map/check-cream.png"), width: 80, height: 72 },
  trash: { source: require("../../assets/places/map/trash-big.png"), width: 60, height: 74 },
  cross: { source: require("../../assets/places/map/cross-big.png"), width: 64, height: 68 },
  retry: { source: require("../../assets/places/map/retry-big.png"), width: 72, height: 80 },
  gear: { source: require("../../assets/places/map/gear-big.png"), width: 72, height: 76 },
  bell: { source: require("../../assets/places/map/bell-big.png"), width: 72, height: 76 },
  pencil: { source: require("../../assets/places/map/pencil-big.png"), width: 68, height: 72 },
  goals: { source: require("../../assets/places/map/goals-big.png"), width: 68, height: 70 },
  style: { source: require("../../assets/places/map/style-big.png"), width: 54, height: 50 },
  locate: { source: require("../../assets/places/map/locate-big.png"), width: 50, height: 54 },
  // Customize and Collection (design/places/wardrobe, tools/buildWardrobeArt.py).
  undo: { source: require("../../assets/places/wardrobe/undo-big.png"), width: 68, height: 68 },
  turn: { source: require("../../assets/places/wardrobe/turn-big.png"), width: 51, height: 57 },
  /** What opens where a thing is earned: its achievement, the road of the levels, or the path's own symbol. */
  cup: { source: require("../../assets/places/wardrobe/cup-big.png"), width: 64, height: 72 },
  signpost: { source: require("../../assets/places/wardrobe/sign-big.png"), width: 68, height: 76 },
  loopkeeper: { source: require("../../assets/places/wardrobe/loopkeeper-big.png"), width: 57, height: 63 },
  pathfinder: { source: require("../../assets/places/wardrobe/pathfinder-big.png"), width: 57, height: 63 },
  wayfarer: { source: require("../../assets/places/wardrobe/wayfarer-big.png"), width: 57, height: 60 },
  /** Your clothes. */
  rail: { source: require("../../assets/places/wardrobe/rail-big.png"), width: 84, height: 82 },
} as const satisfies Record<string, { source: ImageSourcePropType; width: number; height: number }>;
export type MapSymbolName = keyof typeof symbols;

export type MapSymbolProps = {
  symbol: MapSymbolName;
  /** What the button does: read by screen readers, because the button shows only its symbol. */
  label: string;
  onPress: () => void;
  hint?: string;
  disabled?: boolean;
  loading?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
  /** A counter on the symbol's corner. */
  children?: ReactNode;
};

/** The symbols that carry the screen's main action. */
const main: ReadonlySet<MapSymbolName> = new Set(["play", "pause", "check", "retry", "gear", "bell"]);

/** A button of the Map: a pixel symbol without words. */
export function MapSymbol({ symbol, label, onPress, hint, disabled = false, loading = false, testID, style, children }: MapSymbolProps) {
  const { source, width, height } = symbols[symbol];
  const inactive = disabled || loading;
  return (
    <Tap testID={testID} press="control" accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint}
      accessibilityState={{ disabled: inactive, busy: loading }} disabled={inactive} hitSlop={6}
      onPress={() => {
        if (main.has(symbol)) haptics.primaryAction();
        else haptics.selection();
        onPress();
      }}
      style={[{ width, height }, inactive && styles.disabled, style]}>
      <MapImage source={source} width={width} height={height} />
      {loading ? <View style={styles.loading}><ActivityIndicator color={color.textPrimary} /></View> : null}
      {children}
    </Tap>
  );
}

/**
 * The symbols of one decision, side by side in the middle. `before` and `after` stand left and right of a single main symbol
 * and take no room of their own: when they come later, the main symbol stays where the finger is.
 */
export function SymbolRow({ children, before, after, style }: { children: ReactNode; before?: ReactNode; after?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.row, style]}>
      {before ? <View style={[styles.beside, styles.before]} pointerEvents="box-none">{before}</View> : null}
      {children}
      {after ? <View style={[styles.beside, styles.after]} pointerEvents="box-none">{after}</View> : null}
    </View>
  );
}

const colours = places.boxes;
const boxes = {
  navy: { face: color.surfaceRaised, top: places.map.boxTop, edge: places.map.boxEdge },
  gold: { face: color.accent, top: null, edge: places.map.goldEdge },
  paper: { face: places.map.bubble, top: null, edge: places.map.bubbleEdge },
  plum: colours.plum, lit: colours.lit, shop: colours.shop, buy: colours.buy, customize: colours.customize, stats: colours.stats, collection: colours.collection,
} as const satisfies Record<string, { face: string; top: string | null; edge: string }>;
export type PixelBoxKind = keyof typeof boxes;

/** A box with stepped pixel corners that fits its content: ink outside, a lit line on top and a darker lower edge. */
export function PixelBox({ kind = "navy", outline = kind === "navy" || kind === "gold" || kind === "paper" ? places.ink : colours.outline, style, children }: {
  kind?: PixelBoxKind; outline?: string; style?: StyleProp<ViewStyle>; children?: ReactNode;
}) {
  const { face, top, edge } = boxes[kind];
  // Three rectangles for each colour make the two steps of every corner.
  const steps = (inset: number, colour: string) => [0, 2, 4].map((step) => (
    <View key={`${colour}${step}`} style={{ position: "absolute", top: inset + step, bottom: inset + step, left: inset + 4 - step, right: inset + 4 - step, backgroundColor: colour }} />
  ));
  return (
    <View style={style}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {steps(0, outline)}
        {steps(2, face)}
        {top ? <View style={[styles.boxTop, { backgroundColor: top }]} /> : null}
        <View style={[styles.boxEdge, { backgroundColor: edge }]} />
      </View>
      {children}
    </View>
  );
}

const mini = {
  coin: { source: require("../../assets/places/wardrobe/coin-mini.png"), width: 36, height: 36 },
  shop: { source: require("../../assets/places/wardrobe/market-mini.png"), width: 36, height: 32 },
} as const satisfies Record<string, { source: ImageSourcePropType; width: number; height: number }>;

/** A button that is a box in its own colour, with its symbol and its word (design/places/wardrobe). */
export function PixelButton({ kind, art, word, label, hint, onPress, disabled = false, loading = false, testID, height = 52, style }: {
  kind: PixelBoxKind; art: keyof typeof mini; word: string;
  /** The whole sentence for screen readers. */
  label: string;
  hint?: string; onPress: () => void; disabled?: boolean; loading?: boolean; testID?: string; height?: number; style?: StyleProp<ViewStyle>;
}) {
  const inactive = disabled || loading;
  return (
    <Tap testID={testID} press="control" accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive} hitSlop={4}
      onPress={() => {
        haptics.primaryAction();
        onPress();
      }}
      style={[disabled && styles.disabled, style]}>
      <PixelBox kind={kind} style={[styles.button, { minHeight: height }]}>
        {loading ? <ActivityIndicator color={color.textPrimary} /> : (
          <>
            <MapImage {...mini[art]} />
            <AppText variant="noteTitle" chrome numberOfLines={1}>{word}</AppText>
          </>
        )}
      </PixelBox>
    </Tap>
  );
}

/** The bubble's tail towards whoever speaks: a pixel triangle, 14 pt wide. */
export function BubbleTail() {
  return (
    <View style={styles.tail} pointerEvents="none">
      {[1, 3, 5, 7, 9, 11, 13].map((rows, i) => <View key={rows} style={{ position: "absolute", left: i * 2, top: 15 - rows, width: 2, height: rows * 2, backgroundColor: places.ink }} />)}
      {[1, 3, 5, 7, 9, 11].map((rows, i) => <View key={rows} style={{ position: "absolute", left: 4 + i * 2, top: 15 - rows, width: 2, height: rows * 2, backgroundColor: places.map.bubble }} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  disabled: { opacity: 0.45 },
  loading: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 24 },
  // Half of Play and a gap of 12 from the middle.
  beside: { position: "absolute", top: 0, bottom: 0, justifyContent: "center" },
  before: { right: "50%", marginRight: symbols.play.width / 2 + 12 },
  after: { left: "50%", marginLeft: symbols.play.width / 2 + 12 },
  // The lower edge is 4 pt, so what is in the box stands a little higher.
  button: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingHorizontal: 8, paddingBottom: 2 },
  boxTop: { position: "absolute", top: 2, left: 8, right: 8, height: 2 },
  boxEdge: { position: "absolute", bottom: 2, left: 6, right: 6, height: 4 },
  tail: { position: "absolute", left: -12, top: "50%", marginTop: -15, width: 16, height: 30 },
});
