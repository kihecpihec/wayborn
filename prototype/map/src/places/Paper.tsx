// Paper, bars and signs of the Places (design/places). A paper is two drawn edges with its own colour between them, so it
// fits any width and grows with its text. One drawn pixel is 3 pt.
import type { ReactNode } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import { Fill, places, type PaperKind } from "../ui";

const PX = 3;
/** Points the edge art is wide (160 pixels); the board's column never gets wider. */
export const EDGE_WIDTH = 160 * PX;
/** What a paper needs around it: the pin above, the hard shadow to the right and below. */
export const PIN_SPACE = 3 * PX;
export const SHADOW = 2 * PX;

const edges: Record<PaperKind, readonly [ImageSourcePropType, ImageSourcePropType]> = {
  ready: [require("../../assets/places/goals/paper-ready-top.png"), require("../../assets/places/goals/paper-ready-bottom.png")],
  distance: [require("../../assets/places/goals/paper-distance-top.png"), require("../../assets/places/goals/paper-distance-bottom.png")],
  places: [require("../../assets/places/goals/paper-places-top.png"), require("../../assets/places/goals/paper-places-bottom.png")],
  loop: [require("../../assets/places/goals/paper-loop-top.png"), require("../../assets/places/goals/paper-loop-bottom.png")],
  days: [require("../../assets/places/goals/paper-days-top.png"), require("../../assets/places/goals/paper-days-bottom.png")],
  pinned: [require("../../assets/places/goals/paper-pinned-top.png"), require("../../assets/places/goals/paper-pinned-bottom.png")],
  closed: [require("../../assets/places/goals/paper-closed-top.png"), require("../../assets/places/goals/paper-closed-bottom.png")],
  plain: [require("../../assets/places/goals/paper-plain-top.png"), require("../../assets/places/goals/paper-plain-bottom.png")],
};

export const pixelated = { imageRendering: "pixelated" } as object;

export function Paper({ kind, pinned = true, style, children }: {
  kind: PaperKind;
  /** The pin through its top edge. A note that came loose has none. */
  pinned?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const { fill, shade } = places.paper[kind];
  const [top, bottom] = edges[kind];
  const topHeight = PX;
  return (
    <View style={style}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={styles.shadowRight} />
        <View style={styles.shadowBelow} />
        <View style={[styles.fill, { top: topHeight, backgroundColor: fill }]} />
        <View style={[styles.edge, { top: 0, height: topHeight }]}>
          <Image source={top} style={[styles.edgeArt, { left: 0, height: topHeight }, pixelated]} accessibilityIgnoresInvertColors />
        </View>
        <View style={[styles.edge, { bottom: 0, height: 5 * PX }]}>
          <Image source={bottom} style={[styles.edgeArt, { right: 0, height: 5 * PX }, pixelated]} accessibilityIgnoresInvertColors />
        </View>
        <View style={[styles.shade, { top: topHeight, backgroundColor: shade }]} />
        {pinned ? <PaperPin colour={places.pin[kind]} /> : null}
      </View>
      {children}
    </View>
  );
}

/** Rows of the drawn tear: its teeth reach this far up into the paper. */
export const TEAR = 14 * PX;
/** Each kind of goal tears along its own line; the days hang in a frame and have none. */
export type TearLine = "distance" | "places" | "loop";
const tears: Record<TearLine, { stays: ImageSourcePropType; falls: ImageSourcePropType }> = {
  distance: { stays: require("../../assets/places/goals/week/torn-note-distance.png"), falls: require("../../assets/places/goals/week/fallen-note-distance.png") },
  places: { stays: require("../../assets/places/goals/week/torn-note-places.png"), falls: require("../../assets/places/goals/week/fallen-note-places.png") },
  loop: { stays: require("../../assets/places/goals/week/torn-note-loop.png"), falls: require("../../assets/places/goals/week/fallen-note-loop.png") },
};

/** The upper half of a collected note: it hangs on its pin with a torn lower edge (design/places/goals/week 6). */
export function TornPaper({ line, style, children }: { line: TearLine; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const { fill, shade } = places.paper.plain;
  return (
    <View style={style}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={[styles.shadowRight, { bottom: TEAR - SHADOW }]} />
        <View style={[styles.fill, { top: PX, bottom: TEAR - 1, backgroundColor: fill }]} />
        <View style={[styles.edge, { top: 0, height: PX }]}>
          <Image source={edges.plain[0]} style={[styles.edgeArt, { left: 0, height: PX }, pixelated]} accessibilityIgnoresInvertColors />
        </View>
        <View style={[styles.shade, { top: PX, bottom: TEAR, backgroundColor: shade }]} />
        {/* The drawing holds the shadow under the tear, so it is two pixels wider and taller than the paper. */}
        <View style={[styles.edge, { right: -SHADOW, bottom: -SHADOW, height: TEAR + SHADOW }]}>
          <Image source={tears[line].stays} style={[styles.edgeArt, { right: 0, width: EDGE_WIDTH + SHADOW, height: TEAR + SHADOW }, pixelated]} accessibilityIgnoresInvertColors />
        </View>
        <PaperPin colour={places.pin.plain} />
      </View>
      {children}
    </View>
  );
}

/** The lower half, from the tear down, still gold. */
export function FallenPaper({ line, style, children }: { line: TearLine; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return (
    <View style={style}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={[styles.edge, { top: 0, height: TEAR }]}>
          <Image source={tears[line].falls} style={[styles.edgeArt, { right: 0, height: TEAR }, pixelated]} accessibilityIgnoresInvertColors />
        </View>
        <View style={[styles.fill, { top: TEAR - 1, backgroundColor: places.paper.ready.fill }]} />
        <View style={[styles.edge, { bottom: 0, height: 5 * PX }]}>
          <Image source={edges.ready[1]} style={[styles.edgeArt, { right: 0, height: 5 * PX }, pixelated]} accessibilityIgnoresInvertColors />
        </View>
      </View>
      {children}
    </View>
  );
}

/** The pin through a paper's top edge: a 4 × 4 head with one light pixel and its shade on the paper. */
function PaperPin({ colour }: { colour: string }) {
  return (
    <View style={styles.pin}>
      <View style={[styles.pinHead, { backgroundColor: colour }]} />
      <View style={styles.pinLight} />
      <View style={[styles.pinShade, { backgroundColor: colour }]}><View style={styles.pinDark} /></View>
    </View>
  );
}

/** The pin that marks the pinned path on its sign. */
export function LoosePin({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style} pointerEvents="none">
      <Image source={require("../../assets/places/goals/pin.png")} style={[styles.loosePin, pixelated]} accessibilityIgnoresInvertColors />
    </View>
  );
}

/** Progress on paper or wood. `pending` waits to sync: a dashed end that is never counted. */
export function PaperTrack({ value, max, pending = 0, colour, track = places.track, height = 8, label }: {
  value: number;
  max: number;
  pending?: number;
  colour: string;
  track?: string;
  height?: number;
  label: string;
}) {
  const share = (n: number) => (max > 0 ? Math.min(1, Math.max(0, n / max)) : 0);
  const done = share(value);
  const waiting = share(value + pending) - done;
  return (
    <View
      style={[styles.track, { height, backgroundColor: track }]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max, now: Math.min(value, max) }}
    >
      <Fill share={done} style={{ height, borderRadius: 2, backgroundColor: colour, minWidth: value > 0 ? 4 : 0 }} />
      {waiting > 0 ? (
        <View style={[styles.waiting, { left: `${done * 100}%`, width: `${waiting * 100}%` }]} testID="track-waiting">
          {Array.from({ length: 60 }, (_, i) => <View key={i} style={[styles.dash, { backgroundColor: colour }]} />)}
        </View>
      ) : null}
    </View>
  );
}

const arm = {
  point: require("../../assets/places/goals/arm-point.png"),
  middle: require("../../assets/places/goals/arm-middle.png"),
  end: require("../../assets/places/goals/arm-end.png"),
};
const POINT = 11 * PX;
const END = 2 * PX;

/** One arm of the signpost, pointing left or right. Its height follows the text on it. */
export function SignArm({ to, style, children }: { to: "left" | "right"; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <View style={style}>
      <View style={[styles.arm, to === "right" && styles.mirrored]} pointerEvents="none">
        <Image source={arm.point} resizeMode="stretch" style={[styles.armPoint, pixelated]} accessibilityIgnoresInvertColors />
        <View style={styles.armMiddle}>
          <Image source={arm.middle} resizeMode="stretch" style={[styles.armGrain, pixelated]} accessibilityIgnoresInvertColors />
        </View>
        <Image source={arm.end} resizeMode="stretch" style={[styles.armEnd, pixelated]} accessibilityIgnoresInvertColors />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  shadowRight: { position: "absolute", left: "100%", top: SHADOW, bottom: -SHADOW, width: SHADOW, backgroundColor: places.paperShadow },
  shadowBelow: { position: "absolute", left: SHADOW, right: 0, top: "100%", height: SHADOW, backgroundColor: places.paperShadow },
  // One point under the lower edge, so no gap shows where a height falls between two pixels.
  fill: { position: "absolute", left: 0, right: 0, bottom: 5 * PX - 1 },
  edge: { position: "absolute", left: 0, right: 0, overflow: "hidden" },
  edgeArt: { position: "absolute", top: 0, width: EDGE_WIDTH },
  shade: { position: "absolute", right: 0, bottom: 5 * PX, width: PX },
  pin: { position: "absolute", left: "50%", top: -PIN_SPACE, marginLeft: -2 * PX, width: 4 * PX, height: 5 * PX },
  pinHead: { position: "absolute", left: 0, right: 0, top: 0, height: 4 * PX },
  pinLight: { position: "absolute", left: PX, top: PX, width: PX, height: PX, backgroundColor: "#fff0e6" },
  pinShade: { position: "absolute", left: 0, right: 0, top: 4 * PX, height: PX },
  pinDark: { flex: 1, backgroundColor: "#140a1480" },
  loosePin: { width: 8 * PX, height: 8 * PX },
  track: { borderRadius: 2, overflow: "hidden" },
  waiting: { position: "absolute", top: 0, bottom: 0, paddingLeft: 2, flexDirection: "row", gap: 3, overflow: "hidden" },
  dash: { width: 4, flexShrink: 0 },
  arm: { position: "absolute", left: 0, right: 0, top: 0, bottom: -SHADOW, flexDirection: "row" },
  mirrored: { transform: [{ scaleX: -1 }] },
  armPoint: { width: POINT, height: "100%" },
  armMiddle: { flex: 1, overflow: "hidden" },
  armGrain: { position: "absolute", left: 0, top: 0, width: EDGE_WIDTH, height: "100%" },
  armEnd: { width: END, height: "100%" },
});
