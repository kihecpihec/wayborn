// The giant is never quite still: his hands rise and sink and his head goes from side to side. What he holds and the words
// cut into him lie in other layers of the screen, so everything that belongs together reads the same clock.
import { useEffect, type ReactNode } from "react";
import { Animated, Easing, Platform, StyleSheet } from "react-native";
import { useSceneScale } from "../places/PlaceScreen";
import { useSceneMoves } from "../places/Standing";
import { IDLE, idleAt, type IdlePart } from "./giant";

const clock = new Animated.Value(0);
let users = 0;
let running: Animated.CompositeAnimation | null = null;
function useClock(moves: boolean) {
  useEffect(() => {
    if (!moves) return;
    if (users++ === 0) {
      clock.setValue(0);
      running = Animated.loop(Animated.timing(clock, { toValue: 1, duration: IDLE.ms, easing: Easing.linear, useNativeDriver: Platform.OS !== "web" }));
      running.start();
    }
    return () => {
      if (--users > 0) return;
      running?.stop();
      running = null;
    };
  }, [moves]);
}

const TIMES = Array.from({ length: 97 }, (_, i) => i / 96);
/** Holds a part of him, or words on it, and moves with it. Still with Reduce Motion, during an adventure and off screen. */
export function Idle({ part, children }: { part: IdlePart; children: ReactNode }) {
  const scale = useSceneScale();
  const moves = useSceneMoves();
  useClock(moves);
  const offset = moves ? clock.interpolate({ inputRange: TIMES, outputRange: TIMES.map((t) => idleAt(part, t) * 3 * scale) }) : 0;
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transform: [part === "head" ? { translateX: offset } : { translateY: offset }] }]}>{children}</Animated.View>;
}
