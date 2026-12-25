// The whole character wherever they stand (change 0060): the body, and behind and in front of it what moves of the clothes.
// Every place in the app draws them with this, so a cape hangs and a cloud rains the same everywhere. They hold still on a
// hidden screen, while an adventure records and with Reduce Motion.
import { useEffect, useState } from "react";
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useIsFocused } from "expo-router";
import { useReduceMotion } from "../ui/reduceMotion";
import { places } from "../ui/tokens";
import { useRecording } from "../WalkSession";
import { BARE_HEAD, normalizeAvatar } from "./appearance";
import { movingPieces, type Motion } from "./character";
import { MOTION_SHEETS } from "./clothesSources.generated";
import { MAP_FRAME } from "./mapFrames";
import { BODY } from "./person";
import { Sheet } from "./Sheet";
import { largeSprite, miniSprite } from "./sprites";
import { BLINK, CLOTH, behindUri, blinkUri, breathUri, clothUri, wideMiniUri } from "./spriteUris";

const pixelated = { imageRendering: "pixelated" } as object;
/** A frame of a sheet: 41 x 40 cells and a clear one on every side, with the character at 11, 10. */
const SHEET = { width: 43, height: 42, x: 11, y: 10 } as const;

/** The frame of a loop at this moment. All loops run on one clock, so what belongs together stays together. */
function useFrame(motion: Motion | undefined, moving: boolean): number {
  const { frames = 1, ms = 1000, still = 0 } = motion ?? {};
  const now = () => Math.floor(Date.now() / ms) % frames;
  const [frame, setFrame] = useState(still);
  const plays = moving && frames > 1;
  useEffect(() => {
    if (!plays) return;
    const timer = setInterval(() => setFrame(now()), ms);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `now` only reads `ms` and `frames`
  }, [plays, ms, frames]);
  return plays ? frame % frames : still;
}

export type CharacterProps = {
  look: unknown;
  /** Points of one drawn pixel: the character is 21 x 30 of them. */
  cell: number;
  /** Where they stand; without it they take their own room in the layout. */
  left?: number;
  top?: number;
  /** Never moves: lists, portraits and small previews. */
  still?: boolean;
  bareHead?: boolean;
  /** Turned around, with the pack on their back. */
  behind?: boolean;
  /** People in a scene breathe and blink (places/Standing.tsx). Both poses stay mounted while `alive`. */
  pose?: "still" | "breath" | "blink";
  alive?: boolean;
  label?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
};

export function Character({ look, cell, left, top, still = false, bareHead = false, behind = false, pose = "still", alive = false, label, testID, style }: CharacterProps) {
  const [focused, reduce, recording] = [useIsFocused(), useReduceMotion(), useRecording()];
  const worn = normalizeAvatar(look);
  const avatar = bareHead ? { ...worn, head: BARE_HEAD } : worn;
  const pieces = movingPieces(avatar);
  const moving = !still && focused && !reduce && !recording;
  const of = (slot: Motion["slot"]) => pieces.find((piece) => piece.slot === slot);
  const frames = { pack: useFrame(of("pack"), moving), shoes: useFrame(of("shoes"), moving), outfit: useFrame(of("outfit"), moving), head: useFrame(of("head"), moving) };
  // The shirt and the shoes that move by themselves keep the same time: one strip holds both.
  const own = of("outfit")?.body ? of("outfit") : of("shoes")?.body ? of("shoes") : undefined;
  const cloth = own && !behind ? clothUri(avatar) : null;
  // Cloth that moves by itself doesn't also sink with a breath.
  const breathes = alive && !cloth && !behind;
  const sunk = breathes && pose === "breath";
  const whole = { position: "absolute" as const, left: 0, top: 0, width: BODY.width * cell, height: BODY.height * cell };
  // From behind, wings, a lantern and a cape are part of the drawing; what floats over the head and burns at the feet stays.
  const side = (which: "back" | "front") => pieces.filter((piece) => piece[which] && (!behind || piece.slot === "head" || piece.slot === "shoes")).map((piece) => (
    <Sheet key={`${piece.id}-${which}`} source={MOTION_SHEETS[`${piece.id}-${which}`]} frame={frames[piece.slot]} columns={piece.columns} frames={piece.frames} size={SHEET} cell={cell}
      left={-SHEET.x * cell} top={((sunk && piece.slot === "head" ? 1 : 0) - SHEET.y) * cell} />
  ));
  return (
    <View testID={testID} accessible={!!label} accessibilityRole={label ? "image" : undefined} accessibilityLabel={label}
      style={[{ width: BODY.width * cell, height: BODY.height * cell }, left !== undefined && { position: "absolute", left, top }, style]}>
      {side("back")}
      <Image source={behind ? { uri: behindUri(avatar) } : largeSprite(avatar)} resizeMode="stretch" accessibilityIgnoresInvertColors style={[whole, pixelated, sunk && styles.gone]} />
      {breathes ? <Image source={{ uri: breathUri(avatar) }} resizeMode="stretch" accessibilityIgnoresInvertColors style={[whole, pixelated, !sunk && styles.gone]} /> : null}
      {alive && !behind ? (
        <Image source={{ uri: blinkUri(avatar) }} resizeMode="stretch" accessibilityIgnoresInvertColors
          style={[{ position: "absolute", left: BLINK.x * cell, top: BLINK.y * cell, width: BLINK.width * cell, height: BLINK.height * cell }, pixelated, pose !== "blink" && styles.gone]} />
      ) : null}
      {cloth ? (
        <View style={{ position: "absolute", left: 0, top: (CLOTH.from - CLOTH.gutter) * cell, width: BODY.width * cell, height: CLOTH_ROWS * cell, overflow: "hidden" }}>
          <Image source={{ uri: cloth }} resizeMode="stretch" accessibilityIgnoresInvertColors
            style={[{ width: BODY.width * cell, height: CLOTH_ROWS * own!.frames * cell, transform: [{ translateY: -frames[own!.slot] * CLOTH_ROWS * cell }] }, pixelated]} />
        </View>
      ) : null}
      {side("front")}
    </View>
  );
}
const CLOTH_ROWS = CLOTH.rows + 2 * CLOTH.gutter;

/** The character as the map shows them, held still. `width` is that of the 13 x 15 cells; wings and capes reach past it. */
export function MiniCharacter({ look, width, style }: { look: unknown; width: number; style?: StyleProp<ViewStyle> }) {
  const avatar = normalizeAvatar(look);
  const wide = wideMiniUri(avatar);
  const cell = width / 13;
  return (
    <View style={[{ width, height: 15 * cell }, style]}>
      <Image source={wide ? { uri: wide } : miniSprite(avatar)} resizeMode="stretch" accessibilityIgnoresInvertColors
        style={[wide ? { position: "absolute", left: -MAP_FRAME.x * cell, top: -MAP_FRAME.y * cell, width: MAP_FRAME.width * cell, height: MAP_FRAME.height * cell } : { width, height: 15 * cell }, pixelated]} />
    </View>
  );
}

/** "On the map": the small picture of a look on its grass. Wings and flames make the character a little smaller, so they fit. */
export function MapTile({ look }: { look: unknown }) {
  return (
    <View style={styles.tile}>
      <MiniCharacter look={look} width={movingPieces(normalizeAvatar(look)).length ? 28.6 : 36} style={styles.standing} />
    </View>
  );
}

const styles = StyleSheet.create({
  gone: { opacity: 0 },
  tile: { width: 48, height: 48, borderRadius: 12, overflow: "hidden", alignItems: "center", justifyContent: "flex-end", backgroundColor: places.mapGrass },
  standing: { marginBottom: 3 },
});
