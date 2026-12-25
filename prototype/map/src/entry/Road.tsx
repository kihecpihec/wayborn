// The road a new player walks (design/places onboarding): six stops from the gate at night to the hill in the morning. The
// road stays while the steps change, so moving on is one walk: the ground slides by, the light changes and the fog ahead
// thins out. With Reduce Motion the next stop is simply there. Everything is scenery; the steps say what the signs say.
// Art: tools/buildOnboardingArt.py. One drawn pixel is 4 pt.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Image, Platform, StyleSheet, View, useWindowDimensions, type ImageSourcePropType } from "react-native";
import { normalizeAvatar } from "../avatar/appearance";
import { largeSprite } from "../avatar/sprites";
import { restAt } from "../guild/hall";
import { pixelated } from "../places/Paper";
import { useSceneScale } from "../places/PlaceScreen";
import { Standing, useBeat, useSceneMoves } from "../places/Standing";
import { audio } from "../audio/audio";
import { AppText, color, places, useReduceMotion } from "../ui";
import { SCENE, signSize } from "./roadLayout";

const gates = {
  moon: require("../../assets/places/onboarding/gate-moon.png"),
  plain: require("../../assets/places/onboarding/gate.png"),
  letterbox: require("../../assets/places/onboarding/gate-letterbox.png"),
} satisfies Record<string, ImageSourcePropType>;
const grounds: ImageSourcePropType[] = [
  require("../../assets/places/onboarding/road-0.png"),
  require("../../assets/places/onboarding/road-1.png"),
  require("../../assets/places/onboarding/road-2.png"),
  require("../../assets/places/onboarding/road-3.png"),
  require("../../assets/places/onboarding/road-4.png"),
  require("../../assets/places/onboarding/road-5.png"),
];
const signs: ImageSourcePropType[] = [
  require("../../assets/places/onboarding/signs-0.png"),
  require("../../assets/places/onboarding/signs-1.png"),
  require("../../assets/places/onboarding/signs-2.png"),
  require("../../assets/places/onboarding/signs-3.png"),
  require("../../assets/places/onboarding/signs-4.png"),
  require("../../assets/places/onboarding/signs-5.png"),
];
/** The fog ahead of each stop, whole and then with ever more dots gone. */
const fogs: ImageSourcePropType[][] = [
  [require("../../assets/places/onboarding/fog-0.png"), require("../../assets/places/onboarding/fog-0-a.png"), require("../../assets/places/onboarding/fog-0-b.png"), require("../../assets/places/onboarding/fog-0-c.png")],
  [require("../../assets/places/onboarding/fog-1.png"), require("../../assets/places/onboarding/fog-1-a.png"), require("../../assets/places/onboarding/fog-1-b.png"), require("../../assets/places/onboarding/fog-1-c.png")],
  [require("../../assets/places/onboarding/fog-2.png"), require("../../assets/places/onboarding/fog-2-a.png"), require("../../assets/places/onboarding/fog-2-b.png"), require("../../assets/places/onboarding/fog-2-c.png")],
  [require("../../assets/places/onboarding/fog-3.png"), require("../../assets/places/onboarding/fog-3-a.png"), require("../../assets/places/onboarding/fog-3-b.png"), require("../../assets/places/onboarding/fog-3-c.png")],
  [require("../../assets/places/onboarding/fog-4.png"), require("../../assets/places/onboarding/fog-4-a.png"), require("../../assets/places/onboarding/fog-4-b.png"), require("../../assets/places/onboarding/fog-4-c.png")],
];
const beyond = require("../../assets/places/onboarding/beyond.png");
const shadow = require("../../assets/places/onboarding/shadow.png");

const PX = 4;
/** A stop is as wide as a phone, 98 drawn pixels; 32 more lead to the next one. */
const VIEW = 98;
const STEP = 130;
const LAST = 5;
/** The scene is a point wider than the frame on both sides. */
const LEFT = -1;
/** Where the player's left side is at each stop, in drawn pixels. */
const STANDS = [22, 9, 9, 9, 8, 12];
const FEET = 432;
const WALK_MS = 1200;
/** Nobody has chosen anything yet, so everyone sets out in the starter clothes. */
const STARTER = normalizeAvatar({ head: "gold_cap", outfit: "trail_jacket", pack: "daypack" });

const native = Platform.OS !== "web";
const hidden = { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" as const, pointerEvents: "none" as const };

/** A piece of the road, in drawn pixels. */
function useCells() {
  const scale = useSceneScale();
  return (x: number, y: number, width: number, height: number) => ({ position: "absolute" as const, left: x * PX * scale, top: y * PX * scale, width: width * PX * scale, height: height * PX * scale });
}

/**
 * The gate (01, 07 to 14): one still picture, so it also stands behind the launch screen, before there is any navigation.
 * `end`: the y on the screen where the scene ends. `empty`: only the road is in view, too little for the player.
 */
export function Gate({ look, end, empty = false }: { look: keyof typeof gates; end: number; empty?: boolean }) {
  const scale = useSceneScale();
  const cells = useCells();
  const top = end - SCENE * scale;
  return (
    <>
    {top > 0 ? <View {...hidden} style={[styles.nightTop, { height: top + 1 }]} /> : null}
    <View {...hidden} style={[styles.gate, { top, left: LEFT * scale, width: VIEW * PX * scale, height: SCENE * scale }]}>
      <Image source={gates[look]} resizeMode="stretch" accessibilityIgnoresInvertColors style={[StyleSheet.absoluteFill, styles.whole, pixelated]} />
      {empty ? null : (
        <>
          <Image source={shadow} resizeMode="stretch" accessibilityIgnoresInvertColors style={[cells(STANDS[0] + 2, 105, 17, 5), pixelated]} />
          <Image source={largeSprite(STARTER)} resizeMode="stretch" accessibilityIgnoresInvertColors style={[cells(STANDS[0], 78, 21, 30), pixelated]} />
        </>
      )}
    </View>
    </>
  );
}

type Signs = { name: string; town: string };
type RoadControls = {
  /** How far the step on screen has been scrolled: the scene goes with it. */
  scroll: Animated.Value;
  /** The scene moves up when there is less room for it. */
  lift: (points: number) => void;
  /** What the name board and the town's sign say. */
  write: (words: Partial<Signs>) => void;
};
const Road = createContext<RoadControls | null>(null);
export function useRoad() {
  const road = useContext(Road);
  if (!road) throw new Error("RoadStage is missing");
  return road;
}

/** Holds the road behind the onboarding's steps. `stop`: 1 to 5. */
export function RoadStage({ stop, children }: { stop: number; children: ReactNode }) {
  const reduce = useReduceMotion();
  const scale = useSceneScale();
  const { width } = useWindowDimensions();
  // A new player sets out from the gate; anyone who comes back stands where they stopped.
  const [way, setWay] = useState({ from: stop === 1 && !reduce ? 0 : stop, to: stop, walking: stop === 1 && !reduce });
  if (way.to !== stop) {
    const walks = !reduce && stop - way.to === 1;
    // Someone in a hurry goes on from where they are.
    setWay({ from: !walks ? stop : way.walking ? way.from : way.to, to: stop, walking: walks });
  }
  // Night turns into morning as the player walks (AUDIO).
  useEffect(() => audio.road(stop), [stop]);
  const [at] = useState(() => new Animated.Value(way.from));
  const [scroll] = useState(() => new Animated.Value(0));
  const [raised] = useState(() => new Animated.Value(0));
  const [words, setWords] = useState<Signs>({ name: "", town: "" });
  useEffect(() => {
    if (!way.walking) {
      at.setValue(way.to);
      return;
    }
    audio.play("road-steps");
    const walk = Animated.timing(at, { toValue: way.to, duration: WALK_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: native });
    walk.start(({ finished }) => finished && setWay((now) => ({ ...now, from: now.to, walking: false })));
    return () => walk.stop();
  }, [at, way]);
  const placed = useRef(false);
  const lift = useCallback((points: number) => {
    // The first step is placed at once; later changes, such as the keyboard, are followed.
    if (!placed.current || reduce) raised.setValue(points);
    else Animated.timing(raised, { toValue: points, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: native }).start();
    placed.current = true;
  }, [raised, reduce]);
  const write = useCallback((next: Partial<Signs>) => setWords((now) => ({ ...now, ...next })), []);
  const controls = useMemo<RoadControls>(() => ({ scroll, lift, write }), [scroll, lift, write]);
  const up = useMemo(() => Animated.multiply(Animated.add(scroll, raised), -1), [scroll, raised]);
  // The stops on the way, and the one after them, so it is ready when the player sets out again.
  const shown = [0, 1, 2, 3, 4, 5].filter((i) => i >= way.from && i <= Math.min(LAST, way.to + 1));
  const camera = at.interpolate({ inputRange: [0, LAST], outputRange: [LEFT * scale, (LEFT - LAST * STEP * PX) * scale] });
  return (
    <Road.Provider value={controls}>
      <View style={[styles.stage, { backgroundColor: places.road.pages[way.from] }]}>
        {shown.filter((i) => i > way.from && i <= way.to).map((i) => (
          <Animated.View key={i} {...hidden} style={[StyleSheet.absoluteFill, { backgroundColor: places.road.pages[i], opacity: at.interpolate({ inputRange: [i - 1, i], outputRange: [0, 1], extrapolate: "clamp" }) }]} />
        ))}
        <Animated.View {...hidden} testID="road" style={[styles.scene, { width, height: SCENE * scale, transform: [{ translateY: up }] }]}>
          <Animated.View style={[styles.world, { transform: [{ translateX: camera }] }]}>
            {shown.map((i) => <Ground key={i} stop={i} />)}
            {shown.filter((i) => i < LAST).map((i) => <Fog key={i} stop={i} at={at} thinning={way.walking && i < way.to} />)}
            {shown.includes(LAST) ? <Beyond at={at} /> : null}
            {shown.map((i) => <Props key={i} stop={i} />)}
            {shown.includes(1) ? <Words text={words.name} variant="boardName" box={[STEP * PX + 144, 264, 184, 68]} ink={places.ink} /> : null}
            {shown.includes(4) ? <Words text={words.town} variant="sheetFigure" box={[4 * STEP * PX + 128, 268, 148, 56]} ink={places.road.townSign} /> : null}
          </Animated.View>
          <Walker at={at} walking={way.walking} />
        </Animated.View>
        {children}
      </View>
    </Road.Provider>
  );
}

function Ground({ stop }: { stop: number }) {
  const cells = useCells();
  const box = cells(stop * STEP, 0, stop === LAST ? VIEW : STEP, SCENE / PX);
  // Half a point more, so no line shows between two pieces while they move.
  return <Image source={grounds[stop]} resizeMode="stretch" accessibilityIgnoresInvertColors style={[box, { width: box.width + 0.5 }, pixelated]} />;
}

function Props({ stop }: { stop: number }) {
  const cells = useCells();
  return <Image source={signs[stop]} resizeMode="stretch" accessibilityIgnoresInvertColors style={[cells(stop * STEP, 44, stop === LAST ? VIEW : STEP, 64), pixelated]} />;
}

/** From here on each picture of the thinning fog is the one to see. */
const THINS = [0, 0.2, 0.42, 0.65, 0.9];
function Fog({ stop, at, thinning }: { stop: number; at: Animated.Value; thinning: boolean }) {
  const cells = useCells();
  const scale = useSceneScale();
  const box = [cells(stop * STEP + 60, 27, STEP - 60, 90), pixelated];
  const drift = at.interpolate({ inputRange: [stop, stop + 0.8, stop + 1], outputRange: [0, 70 * PX * scale, 70 * PX * scale], extrapolate: "clamp" });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: drift }] }]}>
      {fogs[stop].map((source, i) => {
        if (i > 0 && !thinning) return null;
        const [from, to] = [stop + THINS[i], stop + THINS[i + 1]];
        const opacity = i === 0
          ? at.interpolate({ inputRange: [to, to + 0.001], outputRange: [1, 0], extrapolate: "clamp" })
          : at.interpolate({ inputRange: [from, from + 0.001, to, to + 0.001], outputRange: [0, 1, 1, 0], extrapolate: "clamp" });
        return <Animated.Image key={i} source={source} resizeMode="stretch" accessibilityIgnoresInvertColors style={[box, { opacity }]} />;
      })}
    </Animated.View>
  );
}

/** Around the last stop the rest of the world still waits in the mist. */
function Beyond({ at }: { at: Animated.Value }) {
  const cells = useCells();
  return <Animated.Image source={beyond} resizeMode="stretch" accessibilityIgnoresInvertColors
    style={[cells(LAST * STEP, 56, VIEW, 24), pixelated, { opacity: at.interpolate({ inputRange: [LAST - 0.4, LAST], outputRange: [0, 1], extrapolate: "clamp" }) }]} />;
}

function Words({ text, variant, box: [left, top, width, height], ink }: { text: string; variant: "boardName" | "sheetFigure"; box: readonly [number, number, number, number]; ink: string }) {
  const scale = useSceneScale();
  const { size, lines } = signSize(text, variant === "boardName" ? 27 : 23, width - 16);
  return (
    <View style={[styles.words, { left: left * scale, top: top * scale, width: width * scale, height: height * scale }]}>
      <AppText variant={variant} align="center" allowFontScaling={false} numberOfLines={lines} style={{ color: ink, fontSize: size * scale, lineHeight: size * 1.25 * scale }}>{text}</AppText>
    </View>
  );
}

function Walker({ at, walking }: { at: Animated.Value; walking: boolean }) {
  const scale = useSceneScale();
  const cells = useCells();
  const moving = useSceneMoves();
  const beat = useBeat(moving);
  const along = at.interpolate({ inputRange: STANDS.map((_, i) => i), outputRange: STANDS.map((x) => (LEFT + x * PX) * scale) });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: along }] }]}>
      <Image source={shadow} resizeMode="stretch" accessibilityIgnoresInvertColors style={[cells(2, 105, 17, 5), pixelated]} />
      {/* A step up and down in whole drawn pixels, as everywhere else. */}
      <View style={{ transform: [{ translateY: walking && beat % 2 ? -PX * scale : 0 }] }}>
        <Standing look={STARTER} x={10.5 * PX} feet={FEET} px={PX} rest={moving && !walking ? restAt(0, beat) : "still"} moving={moving} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  gate: { position: "absolute" },
  nightTop: { position: "absolute", top: 0, left: 0, right: 0, backgroundColor: places.road.nightTop },
  whole: { width: "100%", height: "100%" },
  stage: { flex: 1, overflow: "hidden", backgroundColor: color.background },
  scene: { position: "absolute", left: 0, top: 0, overflow: "hidden" },
  world: { ...StyleSheet.absoluteFill },
  words: { position: "absolute", alignItems: "center", justifyContent: "center" },
});
