// The shared character stage (design/backdrops, design/m10-1): terrain, ambient, contact shadow, equipment effects,
// the wearer, then native controls. One component for every host, so a saved backdrop and saved effects look the same
// everywhere. Motion stops on a hidden surface and with Reduce Motion; ambient also waits for entrances and recording.
import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { AppState, Image, StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import { useIsFocused } from "expo-router";
import { BARE_HEAD, normalizeAvatar } from "../avatar/appearance";
import { petSize, petUri, type PetId } from "../pets/art";
import { largeSprite, type Wearing } from "../avatar/sprites";
import type { Palettes } from "../avatar/character";
import { idleEffects } from "../progression/model";
import { BACKDROPS, BACKDROP_NAMES, type BackdropId } from "../progression/rules";
import { color, radius } from "../ui/tokens";
import { useReduceMotion } from "../ui/reduceMotion";
import { useRecording } from "../WalkSession";
import { BACKDROP_ART, EFFECT_ART } from "./art.generated";
import { STILL, motionAt, placeScene, type MotionState } from "./motion";
import { BACKDROP_STILLS } from "./sources.generated";

type Strip = { colours: readonly string[]; frames: readonly (readonly (readonly number[])[])[] };
type Effect = { entrance: Strip; idle: Strip | null };
const EFFECTS = EFFECT_ART as unknown as Record<string, Effect>;
type Scene = { frameMs: number; above: string; below: string; shadow: { colours: readonly string[]; runs: readonly (readonly number[])[] }; ambient: Strip };
const SCENES = BACKDROP_ART as unknown as Record<BackdropId, Scene>;

export const knownBackdrop = (id: unknown): BackdropId => (BACKDROPS.includes(id as BackdropId) ? (id as BackdropId) : "sunward");

/** Sparse pixel art drawn as whole rectangles, so no platform can smooth it. */
const Pixels = memo(function Pixels({ runs, colours, left, top, cell }: {
  runs: readonly (readonly number[])[]; colours: readonly string[]; left: number; top: number; cell: number;
}) {
  return (
    <>
      {runs.map(([x, y, w, c]) => (
        <View key={`${x}:${y}`} style={{ position: "absolute", left: left + x * cell, top: top + y * cell, width: w * cell, height: cell, backgroundColor: colours[c] }} />
      ))}
    </>
  );
});

function useAppActive() {
  const [active, setActive] = useState(AppState.currentState !== "background");
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => setActive(next === "active"));
    return () => subscription.remove();
  }, []);
  return active;
}

function useMotion(still: boolean, recording: boolean, entrance: string | null, ambientMs: number | null, replay: number) {
  const [state, setState] = useState<MotionState>(STILL);
  const started = useRef(0);
  useEffect(() => {
    if (still) return;
    started.current = Date.now();
    const step = () => {
      const next = motionAt(Date.now() - started.current, { still, recording, entrance: !!entrance, ambientMs });
      setState((old) => (old.entrance === next.entrance && old.idle === next.idle && old.ambient === next.ambient ? old : next));
    };
    step();
    const timer = setInterval(step, 25);
    return () => clearInterval(timer);
  }, [still, recording, entrance, ambientMs, replay]);
  return still ? STILL : state;
}

export type ShowcaseProps = {
  look: Wearing & { palettes?: Palettes };
  /** The subject's saved (or previewed) scene; an unknown id falls back to the starter. */
  backdrop?: string | null;
  height: number;
  /** Where the feet stand: points from the left (negative: from the right; default centre) and above the bottom edge. */
  footX?: number;
  footInset?: number;
  /** Off-centre feet: where the scene starts and finishes fading behind the text, in points from the feet. */
  fade?: readonly [number, number];
  /** Size of one sprite pixel in points. */
  cell?: number;
  /** The entrance to play once, from entranceLead. */
  entrance?: string | null;
  /** Change to play the entrance again. */
  replay?: number;
  /** Lists and small previews: no motion at all. */
  still?: boolean;
  bareHead?: boolean;
  /** The pet beside a centred character (design/pets 02, 03). Always a still. */
  pet?: PetId | null;
  /** false: the scene without a wearer (an item or emblem stage). */
  wearer?: boolean;
  /** false: the wearer and their effects only, over whatever is behind (design/places goals 22). */
  scenery?: boolean;
  shadow?: boolean;
  /** An item stage is dimmed behind its pieces unless this is false. */
  dim?: boolean;
  /** Describes the character for assistive technology. */
  label?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** Drawn on the scene and behind the wearer, such as a reward burst. */
  behind?: ReactNode;
  children?: ReactNode;
};

export function CharacterShowcase({
  look, backdrop, height, footX, footInset = 30, fade = [30, 90], cell = 6, entrance = null, replay = 0, still = false,
  bareHead = false, pet = null, wearer = true, scenery = true, shadow = true, dim = true, label = "Your character", style, testID, behind, children,
}: ShowcaseProps) {
  const [width, setWidth] = useState(0);
  const focused = useIsFocused();
  const active = useAppActive();
  const reduce = useReduceMotion();
  const recording = useRecording();
  const slug = knownBackdrop(backdrop);
  const scene = SCENES[slug];
  const avatar = normalizeAvatar(look);
  const idle = wearer ? idleEffects(avatar) : [];
  const lead = wearer && entrance && EFFECTS[entrance] ? entrance : null;
  const motion = useMotion(still || reduce || !focused || !active, recording, lead, scene.ambient ? scene.frameMs : null, replay);

  const measure = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);
  const feetX = footX === undefined ? width / 2 : footX < 0 ? width + footX : footX;
  const feetY = height - footInset;
  const placed = placeScene(width || 1, height, feetX, feetY);
  // With a pet the two share the stage: the character steps 8 pixels aside and the pet starts right of the middle.
  const companion = wearer && footX === undefined ? pet : null;
  const mini = petSize("mini");
  const charLeft = feetX - (companion ? 18.5 : 10.5) * cell;
  const charTop = feetY - 26 * cell;
  const effectAt = { left: charLeft - 10 * cell, top: charTop - 4 * cell, cell };
  // Text sits on the open side of an off-centre character: fade to the card colour before the scene's edge.
  const textSide = !width ? null : feetX < width * 0.4 ? "right" : feetX > width * 0.6 ? "left" : null;
  const edge = textSide === "right" ? placed.left + placed.width - feetX - 1 : feetX - placed.left - 1;
  const fadeTo = Math.min(fade[1], edge);
  const fromStage = (textSide === "right" ? feetX : width - feetX) + Math.min(fade[0], fadeTo);
  const toStage = (textSide === "right" ? feetX : width - feetX) + fadeTo;

  return (
    <View style={[styles.stage, !scenery && styles.bare, { height }, style]} onLayout={measure} testID={testID}>
      {width ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {scenery && placed.top > 0 ? <View style={{ position: "absolute", left: placed.left, top: 0, width: placed.width, height: placed.top + 1, backgroundColor: scene.above }} /> : null}
          {scenery ? <View style={{ position: "absolute", left: placed.left, top: placed.top + placed.height - 1, width: placed.width, bottom: 0, backgroundColor: scene.below }} /> : null}
          {scenery ? <Image source={BACKDROP_STILLS[slug]} resizeMode="stretch" style={{ position: "absolute", left: placed.left, top: placed.top, width: placed.width, height: placed.height }} accessibilityIgnoresInvertColors /> : null}
          {scenery && motion.ambient !== null ? <Pixels runs={scene.ambient.frames[motion.ambient]} colours={scene.ambient.colours} left={placed.left} top={placed.top} cell={placed.scale} /> : null}
          {scenery && textSide ? <View style={[StyleSheet.absoluteFill, { backgroundImage: `linear-gradient(${textSide === "right" ? "90deg" : "270deg"}, ${color.backgroundDeep}00 ${fromStage}px, ${color.backgroundDeep} ${toStage}px)` }]} /> : null}
          {!wearer && dim ? <View style={[StyleSheet.absoluteFill, styles.dim]} /> : null}
          {scenery && wearer && shadow ? <Pixels runs={scene.shadow.runs} colours={scene.shadow.colours} left={placed.left} top={placed.top} cell={placed.scale} /> : null}
          {lead && motion.entrance !== null ? <Pixels runs={EFFECTS[lead].entrance.frames[motion.entrance]} colours={EFFECTS[lead].entrance.colours} {...effectAt} /> : null}
          {motion.idle !== null ? idle.map((variant) => {
            const strip = EFFECTS[variant]?.idle;
            return strip ? <Pixels key={variant} runs={strip.frames[motion.idle!]} colours={strip.colours} {...effectAt} /> : null;
          }) : null}
        </View>
      ) : null}
      {behind}
      {width && wearer ? (
        <Image
          source={largeSprite(bareHead ? { ...avatar, head: BARE_HEAD } : avatar)}
          resizeMode="stretch"
          accessibilityRole="image"
          accessibilityLabel={scenery ? `${label}. ${BACKDROP_NAMES[slug]} backdrop` : label}
          style={{ position: "absolute", left: charLeft, top: charTop, width: 21 * cell, height: 26 * cell }}
          accessibilityIgnoresInvertColors
        />
      ) : null}
      {width && companion ? (
        <Image
          source={{ uri: petUri("mini", { scale: 12 }) }}
          resizeMode="stretch"
          accessibilityRole="image"
          accessibilityLabel="Unicorn"
          testID="showcase-pet"
          style={[{ position: "absolute", left: feetX + 0.6 * cell, top: feetY - mini.height * cell, width: mini.width * cell, height: mini.height * cell }, pixelated]}
          accessibilityIgnoresInvertColors
        />
      ) : null}
      {children}
    </View>
  );
}

const pixelated = { imageRendering: "pixelated" } as object;
const styles = StyleSheet.create({
  stage: { borderRadius: radius.panel, overflow: "hidden", backgroundColor: color.backgroundDeep, borderWidth: 1, borderColor: color.strokeSheet },
  bare: { borderRadius: 0, borderWidth: 0, backgroundColor: "transparent", overflow: "visible" },
  dim: { backgroundColor: "#12203a42" },
});
