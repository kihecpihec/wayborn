// The drawn pixels of the campfire's sky: the player's own route as a constellation, and captured ground (design/places
// activity 01 to 05, 11, M01). Decorative; the text under the scene says the same.
import { useEffect, useMemo, useState } from "react";
import { Animated, Easing, Image, Platform, StyleSheet, View } from "react-native";
import { pngDataUri, type Rgb } from "../avatar/png";
import { places, useReduceMotion } from "../ui";
import { pixelated } from "../places/Paper";
import { zoneInStars, type Constellation, type RouteLook, type Run, type Star, type Zone } from "./constellation";

const DRAW_MS = 900;
const sky = places.sky;

function Runs({ runs, px, color, shade }: { runs: readonly Run[]; px: number; color: string; shade?: string }) {
  return runs.map(({ x, y, w }, i) => (
    <View key={i} style={{ position: "absolute", left: x * px, top: y * px, width: w * px, height: px * (shade ? 2 : 1), backgroundColor: color, ...(shade ? { borderBottomWidth: px, borderBottomColor: shade } : null) }} />
  ));
}
function Stars({ stars, px, color }: { stars: readonly Star[]; px: number; color: string }) {
  const cross = (arm: number, opacity: number) => (
    <>
      <View style={{ position: "absolute", left: (2 - arm) * px, top: 2 * px, width: (2 * arm + 1) * px, height: px, backgroundColor: color, opacity }} />
      <View style={{ position: "absolute", left: 2 * px, top: (2 - arm) * px, width: px, height: (2 * arm + 1) * px, backgroundColor: color, opacity }} />
    </>
  );
  return stars.map(({ x, y, big }, i) => (
    <View key={i} style={{ position: "absolute", left: (x - 2) * px, top: (y - 2) * px, width: 5 * px, height: 5 * px }}>
      {big ? cross(2, 0.59) : null}
      {cross(1, 1)}
      <View style={{ position: "absolute", left: 2 * px, top: 2 * px, width: px, height: px, backgroundColor: sky.star }} />
    </View>
  ));
}

const line: Record<RouteLook, { color: string; shade?: string }> = {
  confirmed: { color: sky.route, shade: sky.routeShade },
  pending: { color: sky.pending },
  refused: { color: sky.refused },
};

/** `draws`: the route draws itself once, from its start to its end. With Reduce Motion it is there at once. */
export function RouteInStars({ route, look, px, draws, ms = DRAW_MS, onDrawn }: { route: Constellation; look: RouteLook; px: number; draws: boolean; ms?: number; onDrawn?: () => void }) {
  const still = useReduceMotion() || !draws;
  const [progress] = useState(() => new Animated.Value(still ? 1 : 0));
  const [drawing, setDrawing] = useState(!still);
  useEffect(() => {
    if (still) {
      progress.setValue(1);
      return;
    }
    const motion = Animated.timing(progress, { toValue: 1, duration: ms, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== "web" });
    motion.start(({ finished }) => {
      if (!finished) return;
      setDrawing(false);
      onDrawn?.();
    });
    return () => motion.stop();
    // The route draws once per mount; the parent mounts one per adventure.
  }, [progress, still, ms, onDrawn]);
  const { color, shade } = line[look];
  const { slices, fill } = route;
  const n = slices.length;
  const moving = drawing && !still;
  const shown = (from: number) => progress.interpolate({ inputRange: [from, Math.min(1, from + 0.001)], outputRange: [0, 1], extrapolate: "clamp" });
  const stops = [0, ...slices.map((_, i) => (i + 1) / n)];
  const heads = [slices[0].head, ...slices.map(({ head }) => head)];
  return (
    <View style={StyleSheet.absoluteFill} testID="sky-route">
      {fill.length ? (
        <Animated.View style={{ opacity: moving ? progress.interpolate({ inputRange: [0, 0.8, 1], outputRange: [0, 0, 1] }) : 1 }}>
          <Runs runs={fill} px={px} color={sky.routeFill} />
        </Animated.View>
      ) : null}
      {slices.map((slice, i) => (
        <View key={i} style={StyleSheet.absoluteFill}>
          {/* What is still ahead: its stars, faintly. */}
          {moving ? <Stars stars={slice.stars.map((star) => ({ ...star, big: false }))} px={px} color={sky.ahead} /> : null}
          <Animated.View style={[StyleSheet.absoluteFill, moving && { opacity: shown(i / n) }]}>
            <Runs runs={slice.runs} px={px} color={color} shade={shade} />
          </Animated.View>
        </View>
      ))}
      {/* Stars lie over every line, also where the route crosses itself. */}
      {slices.map((slice, i) => (
        <Animated.View key={`stars-${i}`} style={[StyleSheet.absoluteFill, moving && { opacity: shown(i / n) }]}>
          <Stars stars={slice.stars} px={px} color={color} />
        </Animated.View>
      ))}
      {moving && n > 1 ? (
        <Animated.View style={[styles.head, {
          width: 5 * px, height: 5 * px, marginLeft: -2 * px, marginTop: -2 * px, borderWidth: px,
          transform: [
            { translateX: progress.interpolate({ inputRange: stops, outputRange: heads.map(([x]) => x * px) }) },
            { translateY: progress.interpolate({ inputRange: stops, outputRange: heads.map(([, y]) => y * px) }) },
          ],
        }]} />
      ) : null}
    </View>
  );
}

const zoneColors = {
  /** The player's own captured ground. */
  own: sky.ownZone,
  friend: sky.friendZone,
  lost: sky.lostZone,
} as const;
export type ZoneOwner = keyof typeof zoneColors;

export function ZoneInSky({ zone, owner, px, label, testID }: { zone: Zone; owner: ZoneOwner; px: number; label?: string; testID?: string }) {
  const { edge, fill } = zoneColors[owner];
  return (
    <View testID={testID} style={{ width: zone.width * px, height: zone.height * px }} accessible={!!label} accessibilityRole={label ? "image" : undefined} accessibilityLabel={label}>
      <View style={[StyleSheet.absoluteFill, { opacity: 0.43 }]}><Runs runs={zone.fill} px={px} color={fill} /></View>
      <Runs runs={zone.edge} px={px} color={edge} />
      <Runs runs={zone.stars.map(([x, y]) => ({ x, y, w: 1 }))} px={px} color={sky.star} />
    </View>
  );
}

const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
const mix = (a: string, b: string, share: number): Rgb => rgb(a).map((v, i) => Math.round(v * share + rgb(b)[i] * (1 - share))) as unknown as Rgb;

/** The same shape beside a row, at most 60 x 40 pt. One small image, because a list has many. */
export function MiniZone({ rows, label, ground }: { rows: readonly (readonly boolean[])[]; label: string; ground: string }) {
  const image = useMemo(() => {
    const zone = zoneInStars(rows, 32, 20, 2);
    if (!zone) return null;
    const grid = Array.from({ length: zone.height }, () => Array<string>(zone.width).fill("."));
    for (const { x, y, w } of zone.fill) for (let i = 0; i < w; i++) grid[y][x + i] = "f";
    for (const { x, y, w } of zone.edge) for (let i = 0; i < w; i++) grid[y][x + i] = "e";
    for (const [x, y] of zone.stars) grid[y][x] = "s";
    const { edge, fill } = zoneColors.friend;
    return { uri: pngDataUri(grid, { f: mix(fill, ground, 0.43), e: rgb(edge), s: rgb(sky.star) }, 6), width: zone.width * 2, height: zone.height * 2 };
  }, [rows, ground]);
  if (!image) return null;
  const { uri, ...size } = image;
  return <Image source={{ uri }} style={[size, pixelated]} resizeMode="stretch" accessible accessibilityRole="image" accessibilityLabel={label} accessibilityIgnoresInvertColors testID="zone-mini" />;
}

const styles = StyleSheet.create({
  head: { position: "absolute", left: 0, top: 0, backgroundColor: sky.star, borderColor: sky.head },
});
