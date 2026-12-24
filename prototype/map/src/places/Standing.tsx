// People standing in a scene (design/places guild and frontier): they breathe and blink, never two at the same moment.
import { useEffect, useState } from "react";
import { Image, type ImageSourcePropType } from "react-native";
import { useIsFocused } from "expo-router";
import { normalizeAvatar } from "../avatar/appearance";
import { Character } from "../avatar/Character";
import { BEAT_MS, type Rest } from "../guild/hall";
import { useReduceMotion } from "../ui";
import { useRecording } from "../WalkSession";
import { Figure, at } from "./Camp";
import { pixelated } from "./Paper";
import { useSceneScale } from "./PlaceScreen";

/** A scene moves only while it is on screen, without an adventure recording and without Reduce Motion. */
export const useSceneMoves = () => [useIsFocused(), !useReduceMotion(), !useRecording()].every(Boolean);

/** Counts the scene's beats while it moves. */
export function useBeat(moving: boolean, ms = BEAT_MS) {
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    if (!moving) return;
    const timer = setInterval(() => setBeat((now) => now + 1), ms);
    return () => clearInterval(timer);
  }, [moving, ms]);
  return beat;
}

/** A piece of a scene, at frame coordinates. */
export function Piece({ source, box, shown = true }: { source: ImageSourcePropType; box: readonly [number, number, number, number]; shown?: boolean }) {
  const scale = useSceneScale();
  return <Image source={source} resizeMode="stretch" accessibilityIgnoresInvertColors style={[at(scale, ...box), pixelated, !shown && { opacity: 0 }]} />;
}

/** One person. `x` is their middle; every pose stays mounted while the scene moves, so none loads late. */
export function Standing({ look: worn, x, feet, px, rest, moving }: { look: unknown; x: number; feet: number; px: number; rest: Rest; moving: boolean }) {
  const look = normalizeAvatar(worn ?? {});
  return <Figure look={look} x={x} feet={feet} px={px} drawWearer={(box) => <Character look={look} {...box} pose={rest} alive={moving} />} />;
}
