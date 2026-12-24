// People standing in a scene (design/places guild and frontier): they breathe and blink, never two at the same moment.
import { useEffect, useState } from "react";
import { Image, type ImageSourcePropType } from "react-native";
import { useIsFocused } from "expo-router";
import { normalizeAvatar } from "../avatar/appearance";
import { largeSprite } from "../avatar/sprites";
import { BLINK, blinkUri, breathUri } from "../avatar/spriteUris";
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
  return (
    <Figure look={look} x={x} feet={feet} px={px} drawWearer={({ left, top, cell }) => {
      const whole = { position: "absolute" as const, left, top, width: 21 * cell, height: 26 * cell };
      const eyes = { position: "absolute" as const, left: left + BLINK.x * cell, top: top + BLINK.y * cell, width: BLINK.width * cell, height: BLINK.height * cell };
      return (
        <>
          <Image source={largeSprite(look)} resizeMode="stretch" accessibilityIgnoresInvertColors style={[whole, pixelated, rest === "breath" && { opacity: 0 }]} />
          {moving ? <Image source={{ uri: breathUri(look) }} resizeMode="stretch" accessibilityIgnoresInvertColors style={[whole, pixelated, rest !== "breath" && { opacity: 0 }]} /> : null}
          {moving ? <Image source={{ uri: blinkUri(look) }} resizeMode="stretch" accessibilityIgnoresInvertColors style={[eyes, pixelated, rest !== "blink" && { opacity: 0 }]} /> : null}
        </>
      );
    }} />
  );
}
