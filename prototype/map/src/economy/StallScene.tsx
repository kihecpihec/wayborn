// The market stall and everything that moves in it (design/places shop 01 to 24, M01): the old trader and what he says, you
// in his mirror, the thing on its way between its hook and you, his coins and the shutter. With Reduce Motion all of it is
// simply there.
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Image, Platform, StyleSheet, Text, View, type ImageSourcePropType } from "react-native";
import { hangingCell, itemCells } from "../avatar/itemCells";
import { Character } from "../avatar/Character";
import { itemIcon, type Wearing } from "../avatar/sprites";
import { at } from "../places/Camp";
import { pixelated } from "../places/Paper";
import { useSceneScale, type PlaceArt } from "../places/PlaceScreen";
import { Piece, useBeat, useSceneMoves } from "../places/Standing";
import { AppText, places, useReduceMotion } from "../ui";
import type { Face } from "./stall";
import type { CosmeticSlot } from "./types";

const scenes = {
  open: require("../../assets/places/shop/stall.png"),
  opening: require("../../assets/places/shop/stall-opening.png"),
  closed: require("../../assets/places/shop/stall-closed.png"),
  till: require("../../assets/places/shop/till.png"),
  tillEmpty: require("../../assets/places/shop/till-empty.png"),
} satisfies Record<string, ImageSourcePropType>;
const pieces = {
  shutter: require("../../assets/places/shop/shutter.png"),
  valance: require("../../assets/places/shop/valance.png"),
  blink: require("../../assets/places/shop/trader-blink.png"),
  coin: require("../../assets/ui/coin.png"),
} satisfies Record<string, ImageSourcePropType>;
const bubbles = [require("../../assets/places/shop/bubble.png"), require("../../assets/places/shop/bubble-3.png")] as const;
const faces: Record<Face, ImageSourcePropType> = {
  calm: require("../../assets/places/shop/trader-calm.png"),
  talk: require("../../assets/places/shop/trader-talk.png"),
  happy: require("../../assets/places/shop/trader-happy.png"),
  worried: require("../../assets/places/shop/trader-worried.png"),
};
const FACES = Object.keys(faces) as Face[];
const nativeDriver = Platform.OS !== "web";

/** The lower edge of the header in the frames, with and without the switch. */
export const HEADER_END = 144;
export const PLAIN_HEADER_END = 100;

export function stallArt({ stall, look, face, says, hops }: {
  stall: "open" | "opening" | "closed"; look: Wearing; face: Face; says: string;
  /** Goes up by one each time a look is saved: you hop once in the mirror. */
  hops: number;
}): PlaceArt {
  return {
    source: scenes[stall], above: places.marketTop, width: 392, height: 548, anchor: stall === "open" ? HEADER_END : PLAIN_HEADER_END, scrolls: true,
    children: stall === "open" ? () => (
      <>
        <InTheMirror look={look} hops={hops} />
        <Trader face={face} says={says} box={[290, 332]} />
      </>
    ) : undefined,
  };
}

export const tillArt = (empty: boolean, face: Face): PlaceArt => ({
  source: empty ? scenes.tillEmpty : scenes.till, above: places.tillTop, width: 392, height: 320, anchor: PLAIN_HEADER_END, scrolls: true,
  children: () => <Trader face={face} box={[276, 128]} />,
});

function InTheMirror({ look, hops }: { look: Wearing; hops: number }) {
  const scale = useSceneScale();
  const reduce = useReduceMotion();
  const [up] = useState(() => new Animated.Value(0));
  const seen = useRef(hops);
  useEffect(() => {
    if (seen.current === hops) return;
    seen.current = hops;
    if (reduce) return;
    const to = (toValue: number, easing: (t: number) => number) => Animated.timing(up, { toValue, duration: 120, easing, useNativeDriver: nativeDriver });
    const hop = Animated.sequence([to(-12 * scale, Easing.out(Easing.quad)), to(0, Easing.in(Easing.quad))]);
    hop.start();
    return () => {
      hop.stop();
      up.setValue(0);
    };
  }, [hops, reduce, scale, up]);
  return (
    <Animated.View testID="in-the-mirror" style={[at(scale, 55, 388, 84, 120), { transform: [{ translateY: up }] }]}>
      <Character look={look} cell={4 * scale} />
    </Animated.View>
  );
}

/** His words come in ten steps, half a second in all. */
const STEPS = 10;
const STEP_MS = 50;
function useSpoken(says: string, animate: boolean): number {
  const [said, setSaid] = useState({ says, steps: animate ? 0 : STEPS });
  if (said.says !== says) setSaid({ says, steps: animate ? 0 : STEPS });
  const { steps } = said;
  useEffect(() => {
    if (steps >= STEPS) return;
    const timer = setTimeout(() => setSaid((now) => ({ ...now, steps: now.steps + 1 })), STEP_MS);
    return () => clearTimeout(timer);
  }, [steps, says]);
  return steps;
}

/** He blinks about every five seconds. */
const BLINK_BEATS = 33;
function Trader({ face, says = "", box: [x, y] }: { face: Face; says?: string; box: readonly [number, number] }) {
  const reduce = useReduceMotion();
  const steps = useSpoken(says, !reduce && !!says);
  const beat = useBeat(useSceneMoves());
  const speaking = steps < STEPS;
  const shown: Face = speaking && steps % 4 < 2 ? "talk" : speaking && face === "talk" ? "calm" : face;
  const blinking = beat % BLINK_BEATS === BLINK_BEATS - 1 && shown !== "happy";
  return (
    <>
      {/* Every face stays mounted, so none loads late. */}
      {FACES.map((name) => <Piece key={name} source={faces[name]} box={[x, y, 96, 112]} shown={name === shown} />)}
      <Piece source={pieces.blink} box={[x + 16, y + 52, 44, 8]} shown={blinking} />
      {says ? <Bubble says={says} share={steps / STEPS} /> : null}
    </>
  );
}

/** Three lines need the taller bubble. Its words are read with the plain text under the stall, never here. */
function Bubble({ says, share }: { says: string; share: number }) {
  const scale = useSceneScale();
  const [height, setHeight] = useState(0);
  const tall = height > 60 * scale;
  const cut = Math.round(says.length * share);
  return (
    <View testID="trader-says" style={at(scale, 136, 352, 160, tall ? 88 : 68)}>
      <Image source={bubbles[tall ? 1 : 0]} resizeMode="stretch" accessibilityIgnoresInvertColors style={[StyleSheet.absoluteFill, styles.fill, pixelated]} />
      <View style={[styles.words, { width: 148 * scale, height: (tall ? 86 : 66) * scale }]}>
        <AppText variant="sheetRowStrong" tone="textInk" align="center" numberOfLines={3} maxFontSizeMultiplier={1.15} onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
          {says.slice(0, cut)}
          <Text style={styles.unsaid}>{says.slice(cut)}</Text>
        </AppText>
      </View>
    </View>
  );
}

const BODY: Record<CosmeticSlot, readonly [number, number]> = { head: [97, 426], outfit: [97, 472], pants: [97, 488], shoes: [97, 500], pack: [97, 466] };
const FLY_MS = 200;
/** A thing between its hook and you, over everything in the stall. `hook`: the middle of the thing on its hook, in points. */
export function Flight({ id, slot, hook, back, onEnd }: { id: string; slot: CosmeticSlot; hook: { x: number; y: number }; back: boolean; onEnd: () => void }) {
  const scale = useSceneScale();
  const [way] = useState(() => new Animated.Value(back ? 1 : 0));
  const done = useRef(onEnd);
  useEffect(() => {
    done.current = onEnd;
  });
  useEffect(() => {
    const motion = Animated.timing(way, { toValue: back ? 0 : 1, duration: FLY_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: nativeDriver });
    motion.start(({ finished }) => finished && done.current());
    return () => motion.stop();
  }, [way, back]);
  const size = itemCells(id) * hangingCell(id) * scale;
  const [x, y] = [BODY[slot][0] * scale, (BODY[slot][1] - HEADER_END) * scale];
  return (
    <Animated.Image source={itemIcon(id)} resizeMode="contain" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" accessibilityIgnoresInvertColors
      style={[styles.flying, pixelated, {
        left: hook.x - size / 2, top: hook.y - size / 2, width: size, height: size,
        transform: [
          { translateX: way.interpolate({ inputRange: [0, 1], outputRange: [0, x - hook.x] }) },
          { translateY: way.interpolate({ inputRange: [0, 1], outputRange: [0, y - hook.y] }) },
        ],
      }]} />
  );
}

/** Three coins hop from the counter into his box, once a purchase is confirmed. Mount it with a new key each time. */
export function CoinsIn() {
  const scale = useSceneScale();
  const reduce = useReduceMotion();
  const [time] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduce) return;
    const motion = Animated.timing(time, { toValue: 1, duration: 400, easing: Easing.linear, useNativeDriver: nativeDriver });
    motion.start();
    return () => motion.stop();
  }, [time, reduce]);
  if (reduce) return null;
  return [0, 1, 2].map((i) => {
    const from = i * 0.2;
    const inputRange = [from, from + 0.3, from + 0.6];
    return (
      <Animated.Image key={i} source={pieces.coin} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" accessibilityIgnoresInvertColors
        style={[at(scale, 256 + i * 6, 428 - HEADER_END, 16, 16), styles.flying, pixelated, {
          opacity: time.interpolate({ inputRange: [from, from + 0.01, from + 0.59, from + 0.6].map((t) => Math.min(t, 1)), outputRange: [0, 1, 1, 0], extrapolate: "clamp" }),
          transform: [
            { translateX: time.interpolate({ inputRange, outputRange: [0, -30 * scale, (-57 - i * 6) * scale], extrapolate: "clamp" }) },
            { translateY: time.interpolate({ inputRange, outputRange: [0, -36 * scale, -10 * scale], extrapolate: "clamp" }) },
          ],
        }]} />
    );
  });
}

const SHUTTER = { top: 192, height: 312 };
/** The shutter rolls up when the shop has loaded: from half way while it was opening, from the ground after no answer. */
export function Shutter({ from, onEnd }: { from: "half" | "down"; onEnd: () => void }) {
  const scale = useSceneScale();
  const reduce = useReduceMotion();
  const [up] = useState(() => new Animated.Value(from === "half" ? 136 : 0));
  const done = useRef(onEnd);
  useEffect(() => {
    done.current = onEnd;
  });
  useEffect(() => {
    if (reduce) return done.current();
    const motion = Animated.timing(up, { toValue: SHUTTER.height, duration: 400, easing: Easing.inOut(Easing.quad), useNativeDriver: nativeDriver });
    motion.start(({ finished }) => finished && done.current());
    return () => motion.stop();
  }, [up, reduce]);
  const top = SHUTTER.top - HEADER_END;
  return (
    <View style={[at(scale, 0, top, 390, SHUTTER.height), styles.shutter]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.Image source={pieces.shutter} resizeMode="stretch" accessibilityIgnoresInvertColors
        style={[at(scale, 27, 0, 336, SHUTTER.height), pixelated, { transform: [{ translateY: Animated.multiply(up, -scale) }] }]} />
      <Image source={pieces.valance} resizeMode="stretch" accessibilityIgnoresInvertColors style={[at(scale, -1, 0, 392, 20), pixelated]} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { width: "100%", height: "100%" },
  words: { alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  unsaid: { color: "transparent" },
  flying: { position: "absolute", pointerEvents: "none" },
  shutter: { overflow: "hidden", pointerEvents: "none" },
});
