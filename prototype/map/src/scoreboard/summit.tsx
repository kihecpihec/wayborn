// The mountain (design/places frontier): the podium in its weather, the peak for one result, the league ledges and the
// trail at its foot. Art: tools/buildFrontierArt.py. One drawn pixel is 3 pt in the camps and on the league mountain, 4 pt elsewhere.
import { useEffect, useState, type ReactNode } from "react";
import { Animated, Easing, Image, Platform, View, type ImageSourcePropType } from "react-native";
import { restAt } from "../guild/hall";
import type { EmblemId } from "../guild/types";
import { at } from "../places/Camp";
import { pixelated } from "../places/Paper";
import { useSceneScale, type PlaceArt } from "../places/PlaceScreen";
import { Piece, Standing, useBeat, useSceneMoves } from "../places/Standing";
import { Icon, LeagueBadge, color, places } from "../ui";
import { LEDGES, LEDGE_BADGES, LEDGE_STEP, SPOTS, STEPS, ledgeOf } from "./ledge";
import { ladderTiers, type LeagueLadder, type LeagueTier } from "./leagueTier";

const podiums = {
  sunset: { source: require("../../assets/places/frontier/podium-local.png"), above: places.summitTop.sunset },
  night: { source: require("../../assets/places/frontier/podium-national.png"), above: places.summitTop.night },
  dawn: { source: require("../../assets/places/frontier/podium-dawn.png"), above: places.summitTop.dawn },
  mist: { source: require("../../assets/places/frontier/podium-mist.png"), above: places.summitTop.sunset },
  clouds: { source: require("../../assets/places/frontier/podium-clouds.png"), above: places.summitTop.dusk },
  storm: { source: require("../../assets/places/frontier/podium-storm.png"), above: places.summitTop.storm },
} satisfies Record<string, { source: ImageSourcePropType; above: string }>;
/** Sunset for your town, night for your country; the rest follows the round. The words under the area always say it too. */
export type Weather = keyof typeof podiums;

const peaks = {
  sunset: { source: require("../../assets/places/frontier/peak.png"), above: places.summitTop.sunset },
  night: { source: require("../../assets/places/frontier/peak-night.png"), above: places.summitTop.night },
  plain: { source: require("../../assets/places/frontier/peak-plain.png"), above: places.summitTop.sunset },
  dusk: { source: require("../../assets/places/frontier/peak-dusk.png"), above: places.summitTop.dusk },
} satisfies Record<string, { source: ImageSourcePropType; above: string }>;

const trails = {
  meadow: require("../../assets/places/frontier/trailhead-low.png"),
  sign: require("../../assets/places/frontier/trailhead-sign.png"),
  away: require("../../assets/places/frontier/trailhead-away.png"),
} satisfies Record<string, ImageSourcePropType>;

const camps = {
  night: require("../../assets/places/frontier/camps-night.png"),
  nightTop: require("../../assets/places/frontier/camps-night-top.png"),
  nightBottom: require("../../assets/places/frontier/camps-night-bottom.png"),
  sunset: require("../../assets/places/frontier/camps-sunset.png"),
  sunsetTop: require("../../assets/places/frontier/camps-sunset-top.png"),
  sunsetBottom: require("../../assets/places/frontier/camps-sunset-bottom.png"),
} satisfies Record<string, ImageSourcePropType>;

const standards: Record<EmblemId, ImageSourcePropType> = {
  heron: require("../../assets/places/frontier/standard-heron.png"),
  mossgate: require("../../assets/places/frontier/standard-mossgate.png"),
  northgate: require("../../assets/places/frontier/standard-northgate.png"),
  ember: require("../../assets/places/frontier/standard-ember.png"),
  starfall: require("../../assets/places/frontier/standard-starfall.png"),
  riverbend: require("../../assets/places/frontier/standard-riverbend.png"),
};
const pieces = {
  ladder: require("../../assets/places/frontier/ladder.png"),
  mist: require("../../assets/places/frontier/mist.png"),
  clouds: require("../../assets/places/frontier/clouds.png"),
  snow: require("../../assets/places/frontier/snow.png"),
  flag: require("../../assets/places/frontier/flag.png"),
  shadow: require("../../assets/places/frontier/shadow.png"),
} satisfies Record<string, ImageSourcePropType>;

/** The ground colour below every scene. */
export const summitGround = places.summit;
/**
 * The y of the header's lower edge in frames 01 to 40: with a switch, with the title alone, and on a pushed screen. Those
 * frames had the Scoreboard and Leagues tabs in the header; now they stand over the tab bar (switch/A1, A2), so the scene
 * and its words are 44 pt higher on the phone than in the frame.
 */
export const HEADER = { switched: 190, titled: 142, pushed: 100, pushedSwitch: 144 } as const;

const tall = { width: 392, height: 848, top: -2, scrolls: true, fades: true } as const;
const wide = { width: 390, height: 846, top: -1, scrolls: true, fades: true } as const;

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

export type PodiumPlace = { name: string; points: number; look: unknown; mine: boolean };

/** The podium. Without players its steps are empty. `climbed`: you gained the place you stand on. */
export function podiumArt(weather: Weather, header: number, players: readonly PodiumPlace[] = [], climbed = false): PlaceArt {
  return {
    ...tall, ...podiums[weather], anchor: header,
    children: weather === "mist" || weather === "clouds" ? () => <Drift source={pieces[weather]} />
      : weather === "storm" ? () => <Snow />
        : players.length ? () => <Podium key={players.map(({ name }) => name).join("\n")} players={players} climbed={climbed} /> : undefined,
  };
}

function Podium({ players, climbed }: { players: readonly PodiumPlace[]; climbed: boolean }) {
  const scale = useSceneScale();
  const moving = useSceneMoves();
  const beat = useBeat(moving);
  return (
    <>
      <View style={[at(scale, 180, 237, 30, 30), { alignItems: "center", justifyContent: "center" }]}><Icon name="crown" size={30 * scale} color={color.accent} /></View>
      {players.slice(0, STEPS.length).map((player, place) => {
        const { x, feet } = STEPS[place];
        return (
          <Climber key={player.name} on={climbed && player.mine} feet={feet}>
            <Standing look={player.look} x={x} feet={feet} px={4} rest={moving ? restAt(place, beat) : "still"} moving={moving} />
          </Climber>
        );
      })}
    </>
  );
}

/** Banks of mist or cloud pass by, one drawn pixel at a time. The picture ends with its own mirror image, so it goes around. */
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

function Snow() {
  const scale = useSceneScale();
  const beat = useBeat(useSceneMoves(), 300);
  const down = (beat % 72) * 4 * scale;
  return (
    <View style={[at(scale, -1, 246, 392, 288), { overflow: "hidden" }]}>
      {[0, -288].map((next) => (
        <Image key={next} source={pieces.snow} resizeMode="stretch" accessibilityIgnoresInvertColors style={[at(scale, 0, next, 392, 288), { transform: [{ translateY: down }] }, pixelated]} />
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

/** The foot of the mountain. `x`: your middle; the emblems stand from left to right, the last one in front. */
export function trailArt(kind: keyof typeof trails, header: number, on: { look?: unknown; x?: number; emblems?: readonly EmblemId[]; children?: ReactNode } = {}): PlaceArt {
  return { ...tall, source: trails[kind], above: places.summitTop.sunset, anchor: header, children: () => <Trail {...on} /> };
}

function Trail({ look, x = 195, emblems = [], children }: { look?: unknown; x?: number; emblems?: readonly EmblemId[]; children?: ReactNode }) {
  const moving = useSceneMoves();
  const beat = useBeat(moving);
  return (
    <>
      {children}
      {emblems.map((emblem, i) => <Piece key={emblem} source={standards[emblem]} box={emblems.length === 1 ? [162, 320, 66, 102] : [56 + 106 * i, i === 1 ? 320 : 316, 66, 102]} />)}
      {look !== undefined ? (
        <>
          <Piece source={pieces.shadow} box={[x - 42, 408, 84, 20]} />
          <Standing look={look} x={x} feet={420} px={4} rest={moving ? restAt(0, beat) : "still"} moving={moving} />
        </>
      ) : null}
    </>
  );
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

export type OnLedge = { key: string; look?: unknown; emblem?: EmblemId | null };
/** Your league's ledge with the one above and the one below. `standing`: best place first, beside the ladder. */
export function campsArt(ladder: LeagueLadder, tier: LeagueTier | null, header: number, standing: readonly OnLedge[]): PlaceArt {
  const look = ladder === "guild" ? "sunset" : "night";
  const end = tier?.rank === 7 ? "Top" : tier?.rank === 1 ? "Bottom" : "";
  return { ...wide, source: camps[`${look}${end}` as const], above: places.summitTop[look], anchor: header, children: () => <Camps ladder={ladder} tier={tier} standing={standing} /> };
}

function Camps({ ladder, tier, standing }: { ladder: LeagueLadder; tier: LeagueTier | null; standing: readonly OnLedge[] }) {
  const moving = useSceneMoves();
  const beat = useBeat(moving);
  return (
    <>
      {tier && tier.rank < 7 ? <Badge ladder={ladder} tier={tier.rank + 1} box={[325, 280, 58]} /> : null}
      {tier && tier.rank > 1 ? <Badge ladder={ladder} tier={tier.rank - 1} box={[4, 417, 54]} /> : null}
      {standing.map(({ key, look, emblem }, i) => {
        const left = SPOTS[i];
        if (ladder === "guild") return emblem ? <Piece key={key} source={standards[emblem]} box={[left, 342, 66, 102]} /> : null;
        return (
          <View key={key} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}>
            <Piece source={pieces.shadow} box={[left, 433, 63, 15]} />
            <Standing look={look} x={left + 31.5} feet={441} px={3} rest={moving ? restAt(i, beat) : "still"} moving={moving} />
          </View>
        );
      })}
    </>
  );
}

/** Where a league's ledge is in the frame, Legend first. */
const LEDGE_TOP = 227;
/** All seven leagues on one mountain. You stand on yours; without a confirmed league nobody stands anywhere. */
export function ladderArt(ladder: LeagueLadder, current: LeagueTier | null, me: { look?: unknown; emblem?: EmblemId | null }): PlaceArt {
  return { ...wide, source: pieces.ladder, above: places.summitTop.sunset, anchor: HEADER.pushedSwitch, children: () => <Ladder ladder={ladder} current={current} {...me} /> };
}

function Ladder({ ladder, current, look, emblem }: { ladder: LeagueLadder; current: LeagueTier | null; look?: unknown; emblem?: EmblemId | null }) {
  const scale = useSceneScale();
  const moving = useSceneMoves();
  const beat = useBeat(moving);
  const mine = current ? ledgeOf(current) : null;
  const [left, width] = mine === null ? [0, 0] : LEDGES[mine];
  const top = LEDGE_TOP + LEDGE_STEP * (mine ?? 0);
  return (
    <>
      {ladderTiers().map((tier, i) => <Badge key={tier.id} ladder={ladder} tier={tier.rank} box={[LEDGE_BADGES[i], 166 + LEDGE_STEP * i, 62]} />)}
      {current ? <View style={[at(scale, left, top, width, 6), { backgroundColor: current.tone }]} /> : null}
      {current && ladder === "player" && look !== undefined ? (
        <Standing look={look} x={left + width - 39.5} feet={top + 2} px={3} rest={moving ? restAt(0, beat) : "still"} moving={moving} />
      ) : null}
      {current && ladder === "guild" && emblem ? <Piece source={standards[emblem]} box={[left + width - 73, top + 3 - 102, 66, 102]} /> : null}
    </>
  );
}
