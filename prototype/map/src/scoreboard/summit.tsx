// The mountain (design/places frontier): the peak for one result, clouds, and the season's first morning. Art:
// tools/buildFrontierArt.py. One drawn pixel is 4 pt.
import { useEffect, useState, type ReactNode } from "react";
import { Animated, Easing, Image, Platform, View, type ImageSourcePropType } from "react-native";
import { restAt } from "../guild/hall";
import type { EmblemId } from "../guild/types";
import { at } from "../places/Camp";
import { pixelated } from "../places/Paper";
import { useSceneScale, type PlaceArt } from "../places/PlaceScreen";
import { Piece, Standing, useBeat, useSceneMoves } from "../places/Standing";
import { LeagueBadge, places } from "../ui";
import type { LeagueLadder } from "./leagueTier";

const peaks = {
  sunset: { source: require("../../assets/places/frontier/peak.png"), above: places.summitTop.sunset },
  night: { source: require("../../assets/places/frontier/peak-night.png"), above: places.summitTop.night },
  plain: { source: require("../../assets/places/frontier/peak-plain.png"), above: places.summitTop.sunset },
  dusk: { source: require("../../assets/places/frontier/peak-dusk.png"), above: places.summitTop.dusk },
} satisfies Record<string, { source: ImageSourcePropType; above: string }>;

const standards: Record<EmblemId, ImageSourcePropType> = {
  heron: require("../../assets/places/frontier/standard-heron.png"),
  mossgate: require("../../assets/places/frontier/standard-mossgate.png"),
  northgate: require("../../assets/places/frontier/standard-northgate.png"),
  ember: require("../../assets/places/frontier/standard-ember.png"),
  starfall: require("../../assets/places/frontier/standard-starfall.png"),
  riverbend: require("../../assets/places/frontier/standard-riverbend.png"),
};
const pieces = {
  dusk: require("../../assets/places/frontier/podium-clouds.png"),
  clouds: require("../../assets/places/frontier/clouds.png"),
  flag: require("../../assets/places/frontier/flag.png"),
  shadow: require("../../assets/places/frontier/shadow.png"),
} satisfies Record<string, ImageSourcePropType>;

/** The ground colour below every scene. */
export const summitGround = places.summit;
/** The y of the header's lower edge on a pushed screen. */
export const HEADER = { pushed: 100 } as const;

const tall = { width: 392, height: 848, top: -2, scrolls: true, fades: true } as const;

const CLIMB_MS = 600;
/** Comes up from below, once. `by`: how far, in points. */
export function Climb({ on, by, children }: { on: boolean; by: number; children: ReactNode }) {
  const moves = useSceneMoves();
  const [from] = useState(() => (on && moves ? by : 0));
  const [y] = useState(() => new Animated.Value(from));
  useEffect(() => {
    const motion = Animated.timing(y, { toValue: 0, duration: moves ? CLIMB_MS : 0, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== "web" });
    motion.start();
    return () => motion.stop();
  }, [y, moves]);
  return <Animated.View style={{ transform: [{ translateY: y }] }}>{children}</Animated.View>;
}

/** Someone who has just climbed comes up from behind the edge they now stand on. */
function Climber({ on, feet, children }: { on: boolean; feet: number; children: ReactNode }) {
  const scale = useSceneScale();
  return (
    <View style={{ position: "absolute", left: 0, right: 0, top: 0, height: feet * scale, overflow: "hidden" }}>
      <Climb on={on} by={104 * scale}><View style={{ height: feet * scale }}>{children}</View></Climb>
    </View>
  );
}

/** The dark evening behind a screen that can't be read. */
export function cloudsArt(header: number): PlaceArt {
  return { ...tall, source: pieces.dusk, above: places.summitTop.dusk, anchor: header, children: () => <Drift source={pieces.clouds} /> };
}

/** Banks of cloud pass by, one drawn pixel at a time. The picture ends with its own mirror image, so it goes around. */
function Drift({ source }: { source: ImageSourcePropType }) {
  const scale = useSceneScale();
  const beat = useBeat(useSceneMoves(), 900);
  const left = (beat % 196) * 4 * scale;
  return (
    <View style={[at(scale, -1, 294, 392, 280), { overflow: "hidden" }]}>
      {[0, 784].map((next) => (
        <Image key={next} source={source} resizeMode="stretch" accessibilityIgnoresInvertColors style={[at(scale, next, 0, 784, 280), { transform: [{ translateX: -left }] }, pixelated]} />
      ))}
    </View>
  );
}

export type OnPeak = {
  /** You, or your guild's standard. */
  look?: unknown;
  emblem?: EmblemId | null;
  /** The league this result ends in, beside you. */
  badge?: { ladder: LeagueLadder; tier: number; size: number; y: number };
  /** The result is new on this phone: you come up and the flag opens, once. */
  fresh?: boolean;
};
/** One result on its own peak. The gold ones have a flag. Nobody else ever stands here. */
export function peakArt(kind: keyof typeof peaks, header: number, on: OnPeak = {}): PlaceArt {
  const flag = kind === "sunset" || kind === "night";
  return { ...tall, ...peaks[kind], anchor: header, children: () => <Peak key={String(on.badge?.tier)} {...on} flag={flag} /> };
}

function Peak({ look, emblem, badge, fresh = false, flag }: OnPeak & { flag: boolean }) {
  const scale = useSceneScale();
  const moving = useSceneMoves();
  const beat = useBeat(moving);
  // Beside a badge you stand further to the left.
  const x = badge ? 158 : 195;
  // The cloth opens after you arrive: 11 drawn pixels in four beats.
  const open = flag && fresh && moving && beat < 9 ? Math.max(0, beat - 4) / 4 : 1;
  return (
    <>
      {flag ? (
        <View style={[at(scale, 259, 262, 48, 80), { overflow: "hidden" }]}>
          <Image source={pieces.flag} resizeMode="stretch" accessibilityIgnoresInvertColors style={[at(scale, 0, 0, 96, 80), pixelated]} />
        </View>
      ) : null}
      {flag ? (
        <View style={[at(scale, 259, 262, 8 + Math.round(10 * Math.min(1, open)) * 4, 80), { overflow: "hidden" }]}>
          <Image source={pieces.flag} resizeMode="stretch" accessibilityIgnoresInvertColors style={[at(scale, -48, 0, 96, 80), pixelated]} />
        </View>
      ) : null}
      {emblem ? <Piece source={standards[emblem]} box={[badge && badge.size < 72 ? 132 : 116, 242, 66, 102]} /> : null}
      {look !== undefined ? (
        <Climber on={fresh} feet={350}>
          <Piece source={pieces.shadow} box={[x - 42, 330, 84, 20]} />
          <Standing look={look} x={x} feet={342} px={4} rest={moving ? restAt(0, beat) : "still"} moving={moving} />
        </Climber>
      ) : null}
      {badge ? <Badge ladder={badge.ladder} tier={badge.tier} box={[look !== undefined ? 187 : badge.size < 72 ? 204 : 188, badge.y, badge.size]} /> : null}
    </>
  );
}

function Badge({ ladder, tier, box: [left, top, size], faded = false }: { ladder: LeagueLadder; tier: number; box: readonly [number, number, number]; faded?: boolean }) {
  const scale = useSceneScale();
  return <View style={[at(scale, left, top, size, size), faded && { opacity: 0.4 }]}><LeagueBadge ladder={ladder} tier={tier} size={size * scale} label={false} /></View>;
}

/** The middle of each league's badge on the morning's trail, Bronze first (41, 42), and its size. */
const MORNING_BADGES = [[68, 308, 46], [156, 288, 46], [232, 260, 46], [164, 224, 46], [236, 188, 46], [176, 152, 46], [210, 104, 58]] as const;
/**
 * The first morning of a season: the whole way up, and you on the road the onboarding ended on. With leagues to point
 * out, the others step back. It scrolls with the words under it.
 */
export function morningArt(header: number, look: unknown, marked: readonly number[]): PlaceArt {
  return { source: require("../../assets/places/frontier/season-morning.png"), width: 392, height: 456, top: -20, anchor: header, above: places.morningTop, scrolls: true, children: () => <Morning look={look} marked={marked} /> };
}
function Morning({ look, marked }: { look: unknown; marked: readonly number[] }) {
  const moving = useSceneMoves();
  const beat = useBeat(moving);
  return (
    <>
      {MORNING_BADGES.map(([x, y, size], i) => <Badge key={i} ladder="player" tier={i + 1} box={[x - size / 2, y - size / 2, size]} faded={marked.length > 0 && !marked.includes(i + 1)} />)}
      <Piece source={pieces.shadow} box={[285, 388, 84, 20]} />
      <Standing look={look} x={327} feet={401} px={4} rest={moving ? restAt(0, beat) : "still"} moving={moving} />
    </>
  );
}
/** Where a word of 50 × 20 stands at a badge of the morning: under the league you start in, beside your best one. */
export const morningWord = (tier: number, word: "Start" | "Best") => {
  const [x, y, size] = MORNING_BADGES[tier - 1];
  if (word === "Start") return { left: x - 26, top: y + size / 2 + 1 };
  // Outwards, where no other badge is.
  return { left: x > 195 ? x + size / 2 + 3 : x - size / 2 - 53, top: y - 28 };
};
