// The unicorn in a scene: beside the character (design/pets 02, 03) or alone (01, 04, 05).
import { useEffect, useMemo, useState } from "react";
import { Image, StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from "react-native";
import { useIsFocused } from "expo-router";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { Icon, color, useReduceMotion } from "../ui";
import { useRecording } from "../WalkSession";
import { petSize, petUri, type PetArt } from "./art";
import { idleRound } from "./idle";

const pixelated = { imageRendering: "pixelated" } as object;

/** One still at `cell` points per art pixel. Decorative unless it has a label. */
export function PetImage({ art, cell, off, label, style }: { art: PetArt; cell: number; off?: boolean; label?: string; style?: StyleProp<ImageStyle> }) {
  const { width, height } = petSize(art);
  return (
    <Image
      source={{ uri: petUri(art, { off, scale: 12 }) }}
      resizeMode="stretch"
      accessible={!!label}
      accessibilityRole={label ? "image" : undefined}
      accessibilityLabel={label}
      accessibilityElementsHidden={!label}
      importantForAccessibility={label ? "yes" : "no"}
      accessibilityIgnoresInvertColors
      style={[{ width: width * cell, height: height * cell }, pixelated, style]}
    />
  );
}

/**
 * The unicorn at rest: it blinks, looks around and swishes its tail, and hops with `hops`. The approved still while the
 * screen is hidden, an adventure records or Reduce Motion is on. Every pose stays mounted, so none loads late.
 */
export function LivingPet({ art, cell, hops = false, label, style }: { art: "big" | "mini"; cell: number; hops?: boolean; label?: string; style?: StyleProp<ViewStyle> }) {
  const moving = [useIsFocused(), !useReduceMotion(), !useRecording()].every(Boolean);
  const poses = useMemo(() => idleRound(art, hops), [art, hops]);
  const drawn = useMemo(() => [...new Set(poses.map((pose) => pose.art))], [poses]);
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!moving) return;
    const timer = setTimeout(() => setStep((now) => (now + 1) % poses.length), poses[step % poses.length].ms);
    return () => clearTimeout(timer);
  }, [moving, poses, step]);
  const now = moving ? poses[step % poses.length] : { art, lift: 0 };
  const { width, height } = petSize(art);
  return (
    <View testID="living-pet" accessible={!!label} accessibilityRole={label ? "image" : undefined} accessibilityLabel={label}
      accessibilityElementsHidden={!label} importantForAccessibility={label ? "yes" : "no-hide-descendants"} style={[{ width: width * cell, height: height * cell }, style]}>
      {drawn.map((pose) => (
        <PetImage key={pose} art={pose} cell={cell} style={[styles.pose, { top: -now.lift * cell }, pose !== now.art && styles.gone]} />
      ))}
    </View>
  );
}

/** design/pets 01, 04, 05: the unicorn alone on the player's own scene, 6 pt a pixel in a 390 pt scene. */
export function PetHero({ backdrop, locked = false }: { backdrop: string; locked?: boolean }) {
  return (
    <SceneShowcase bleed look={{ head: "gold_cap", outfit: "trail_jacket", pack: "daypack" }} backdrop={backdrop} wearer={false} dim={false}>
      <View style={styles.hero}>
        <View style={styles.shadow} />
        {locked ? <PetImage art="big" cell={6} off label="Unicorn, locked" /> : <LivingPet art="big" cell={6} label="Your unicorn" />}
        {locked ? (
          <View style={styles.lock}>
            <Icon name="lock" size={22} color={color.accent} />
          </View>
        ) : null}
      </View>
    </SceneShowcase>
  );
}

const styles = StyleSheet.create({
  pose: { position: "absolute", left: 0 },
  gone: { opacity: 0 },
  // From the bottom of the 243.75 pt scene: the hooves at 27.75, the shadow 203 to 219.
  hero: { position: "absolute", left: 0, right: 0, bottom: "11.4%", alignItems: "center" },
  shadow: { position: "absolute", bottom: -3, width: 134, height: 16, borderRadius: "50%", backgroundColor: "#0a12248c" },
  lock: { position: "absolute", top: 59, width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", backgroundColor: color.background },
});
