// The achievement "Firefly keeper" (design/places/clothes): every daily goal that is collected sends a firefly into the
// lantern, which gets brighter with each one, and the thirtieth lets them all out. Decoration only: the number is the
// server's, and with Reduce Motion everything is simply there.
import { memo, useEffect, useState } from "react";
import { Animated, Easing, Image, Platform, StyleSheet, View } from "react-native";
import { LANTERNS } from "../avatar/clothesSources.generated";
import { pngDataUri } from "../avatar/png";
import { Sheet } from "../avatar/Sheet";
import { pixelated } from "../places/Paper";
import { useSceneScale } from "../places/PlaceScreen";
import { useBeat, useSceneMoves } from "../places/Standing";
import { AppText } from "../ui";
import { FIREFLIES } from "./model";

const nativeDriver = Platform.OS !== "web";
/** A frame of the lantern with a clear pixel round it. The lantern stands in its middle with the hook at the top. */
const FRAME = { width: 37, height: 39 } as const;
const FRAMES = 8;
const BEAT = 300;

/** `caught`: how many shine in it. It sleeps below 8. `cheers`: a new one has just come. */
function Lantern({ caught, cell, left, top, cheers = false, wakes = false }: {
  caught: number; cell: number; left: number; top: number; cheers?: boolean;
  /** The cheer will be needed: it stays ready, so it never loads late. */
  wakes?: boolean;
}) {
  const frame = useBeat(useSceneMoves(), BEAT) % FRAMES;
  const n = Math.max(0, Math.min(FIREFLIES, caught));
  const sheet = (key: string, shown: boolean) => (
    <Sheet key={key} source={LANTERNS[key]} frame={frame} columns={4} frames={FRAMES} size={FRAME} cell={cell} left={left} top={top} shown={shown} />
  );
  return (
    <>
      {sheet(String(n), !(cheers && n))}
      {wakes && n ? sheet(`${n}-new`, cheers) : null}
    </>
  );
}

const CHAIN = pngDataUri(Array.from({ length: 80 }, (_, y) => [...(y % 2 ? ".G." : "OOO")]), { O: [33, 20, 22], G: [152, 105, 29] }, 2);
/** From the top of the screen to the lantern's hook. `middle` of the chain, in points from the left. */
function Chain({ middle, cell, from, to }: { middle: number; cell: number; from: number; to: number }) {
  return (
    <View style={{ position: "absolute", left: middle - 1.5 * cell, top: from, width: 3 * cell, height: to - from, overflow: "hidden", justifyContent: "flex-end" }}>
      <Image source={{ uri: CHAIN }} resizeMode="stretch" accessibilityIgnoresInvertColors style={[{ width: 3 * cell, height: 80 * cell }, pixelated]} />
    </View>
  );
}

/** Beside the title of Statistics. Its row in the list says the number, so this is silent. */
export function StatisticsLantern({ caught, inset }: { caught: number; inset: number }) {
  const scale = useSceneScale();
  const middle = 338 * scale;
  return (
    <View testID="firefly-lantern" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <Chain middle={middle} cell={2} from={0} to={inset - 4} />
      <Lantern caught={caught} cell={2} left={middle - 37} top={inset - 19} />
    </View>
  );
}

/** The lantern alone, for its row: 19 x 22 of its pixels in the middle. */
export function LanternArt({ caught, cell = 2 }: { caught: number; cell?: number }) {
  return (
    <View style={{ width: 19 * cell, height: 22 * cell, overflow: "hidden" }}>
      <Lantern caught={caught} cell={cell} left={-9 * cell} top={-8 * cell} />
    </View>
  );
}

const Firefly = memo(function Firefly({ px }: { px: number }) {
  return (
    <View style={{ width: 3 * px, height: 3 * px }}>
      <View style={[styles.glow, { left: 0, top: px, width: 3 * px, height: px }]} />
      <View style={[styles.glow, { left: px, top: 0, width: px, height: 3 * px }]} />
      <View style={[styles.light, { left: px, top: px, width: px, height: px }]} />
    </View>
  );
});

const FLY_MS = 1300;
const CHEER_MS = 900;
const STEPS = Array.from({ length: 27 }, (_, i) => i / 26);
/**
 * Goal collected: the firefly leaves the coin and the lantern at the top right takes it in. `caught` counts it already.
 * `coin`: the middle of the coin and `top` of the lantern's picture, in points of the scrolled content.
 */
export function FireflyCaught({ caught, coin, top }: { caught: number; coin: { x: number; y: number }; top: number }) {
  const moves = useSceneMoves();
  const scale = useSceneScale();
  const [way] = useState(() => new Animated.Value(0));
  const [stage, setStage] = useState<"flying" | "cheering" | "home">(moves ? "flying" : "home");
  // Leaving the screen or turning motion off finishes it.
  if (!moves && stage !== "home") setStage("home");
  useEffect(() => {
    if (stage === "home") return;
    if (stage === "cheering") {
      const timer = setTimeout(() => setStage("home"), CHEER_MS);
      return () => clearTimeout(timer);
    }
    const motion = Animated.timing(way, { toValue: 1, delay: 350, duration: FLY_MS, easing: Easing.linear, useNativeDriver: nativeDriver });
    motion.start(({ finished }) => finished && setStage("cheering"));
    return () => motion.stop();
  }, [stage, way]);
  const cell = 4;
  const middle = 331 * scale;
  const glass = { x: middle, y: top + 19.5 * cell };
  const flying = stage === "flying";
  const shown = flying ? caught - 1 : caught;
  const flight = (late: number, opacity: number) => {
    const at = STEPS.map((t) => Math.max(0, t - late));
    const start = Math.max(0.02, late);
    return (
      <Animated.View key={late} style={[styles.fly, {
        opacity: way.interpolate({ inputRange: [0, start, 0.99, 1], outputRange: [0, opacity, opacity, 0] }),
        transform: [
          { translateX: way.interpolate({ inputRange: STEPS, outputRange: at.map((s) => coin.x + (glass.x - coin.x) * s + 26 * Math.sin(s * 7) * (1 - s ** 6) - 6) }) },
          { translateY: way.interpolate({ inputRange: STEPS, outputRange: at.map((s) => coin.y + (glass.y - coin.y) * s - 34 * Math.sin(s * Math.PI) - 6) }) },
        ],
      }]}><Firefly px={cell} /></Animated.View>
    );
  };
  return (
    <View testID="firefly-caught" pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Chain middle={middle} cell={3} from={-40} to={top + 7 * cell} />
      <Lantern caught={shown} cell={cell} left={middle - 18.5 * cell} top={top} />
      <View style={stage === "cheering" ? undefined : styles.gone}><Lantern caught={caught} cell={cell} left={middle - 18.5 * cell} top={top} cheers wakes /></View>
      <View style={[styles.count, { left: middle - 50, top: top + 32 * cell }]} accessible accessibilityLabel={`${caught} of ${FIREFLIES} fireflies in the lantern`}>
        <AppText variant="noteTitle" align="center" tone={stage === "cheering" ? "textAccent" : "textPrimary"} chrome>{`${shown} / ${FIREFLIES}`}</AppText>
      </View>
      {flying ? [flight(0.12, 0.25), flight(0.06, 0.5), flight(0, 1)] : null}
    </View>
  );
}

/** A loop of the night, in which every firefly goes round once. */
const NIGHT_MS = 7200;
const TURN = Array.from({ length: 25 }, (_, k) => k / 24);
const GLOW = pngDataUri(Array.from({ length: 61 }, (_, y) => Array.from({ length: 98 }, (_, x) => {
  const far = Math.hypot(x - 61, y - 24);
  return far < 26 || (far < 34 && (x + y) % 2) ? "g" : ".";
})), { g: [255, 200, 90] }, 2);

function useNightfall() {
  const moves = useSceneMoves();
  const [night] = useState(() => new Animated.Value(moves ? 0 : 1));
  useEffect(() => {
    if (!moves) {
      night.setValue(1);
      return;
    }
    const motion = Animated.timing(night, { toValue: 1, delay: 500, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: nativeDriver });
    motion.start();
    return () => motion.stop();
  }, [moves, night]);
  return { night, moves };
}

/** The reward: night falls over the scene behind the player. */
export function Nightfall() {
  const { night } = useNightfall();
  const scale = useSceneScale();
  return (
    <View testID="nightfall" pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.dark, { opacity: night.interpolate({ inputRange: [0, 1], outputRange: [0, 0.66] }) }]} />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: night.interpolate({ inputRange: [0, 1], outputRange: [0, 0.2] }) }]}>
        <Image source={{ uri: GLOW }} resizeMode="stretch" accessibilityIgnoresInvertColors style={[{ width: 392 * scale, height: 244 * scale }, pixelated]} />
      </Animated.View>
    </View>
  );
}

/** And all thirty come out. They fly round the player, never over the face. */
export function AllFireflies() {
  const { night, moves } = useNightfall();
  const scale = useSceneScale();
  const [turn] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!moves) return;
    const motion = Animated.loop(Animated.timing(turn, { toValue: 1, duration: NIGHT_MS, easing: Easing.linear, useNativeDriver: nativeDriver }));
    motion.start();
    return () => motion.stop();
  }, [moves, turn]);
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: night }]}>
      {Array.from({ length: FIREFLIES }, (_, i) => {
        const [rx, ry] = [70 + ((i * 37) % 105), 30 + ((i * 23) % 70)];
        const at = TURN.map((k) => {
          const t = 2 * Math.PI * (k + (i / FIREFLIES) * 3);
          return [195 + rx * Math.cos(t), 125 + ry * Math.sin(t + i)] as const;
        });
        const seen = at.map(([x, y], k) => (y < 9 || y > 236 || (x > 136 && x < 254 && y > 73 && y < 209) || ((k % 24) + i * 5) % 24 < 4 ? 0 : 1));
        const px = (i % 3 ? 3 : 4) * scale;
        return (
          <Animated.View key={i} style={[styles.fly, {
            opacity: turn.interpolate({ inputRange: TURN, outputRange: seen }),
            transform: [
              { translateX: turn.interpolate({ inputRange: TURN, outputRange: at.map(([x]) => x * scale - 1.5 * px) }) },
              { translateY: turn.interpolate({ inputRange: TURN, outputRange: at.map(([, y]) => y * scale - 1.5 * px) }) },
            ],
          }]}><Firefly px={px} /></Animated.View>
        );
      })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  glow: { position: "absolute", backgroundColor: "rgba(196, 240, 96, 0.42)" },
  light: { position: "absolute", backgroundColor: "#fff7c8" },
  fly: { position: "absolute", left: 0, top: 0 },
  gone: { opacity: 0 },
  count: { position: "absolute", width: 100 },
  dark: { backgroundColor: "#0b1138" },
});
