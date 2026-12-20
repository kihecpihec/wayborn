// Pixel-world artwork for account entry and onboarding (design page 05). Every image
// is canonical art copied unchanged from design/assets; positions come from the
// 390 pt frames and scale with the screen width so the composition stays intact.
import React from "react";
import { Image, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { AppText, AvatarWorldPresence, color } from "../ui";

export const entryArt = {
  firstTrail: require("../../assets/onboarding/first-trail.png"),
  mountains: require("../../assets/onboarding/band-mountains.png"),
  village: require("../../assets/onboarding/band-village.png"),
  forest: require("../../assets/onboarding/band-forest.png"),
  stage: require("../../assets/onboarding/stage-detail.png"),
  mail: require("../../assets/onboarding/mail.png"),
  introFog: require("../../assets/onboarding/intro-fog.png"),
  introCapture: require("../../assets/onboarding/intro-capture.png"),
  character: require("../../assets/ui/char-default.png"),
} satisfies Record<string, ImageSourcePropType>;

/** Design frames are 390 pt wide. */
export const DESIGN_WIDTH = 390;

const hidden = {
  accessibilityElementsHidden: true,
  importantForAccessibility: "no-hide-descendants" as const,
  pointerEvents: "none" as const,
};

/** Decorative layer: never focusable, never touchable. */
export function ArtLayer({ children, style }: { children: React.ReactNode; style?: object }) {
  return (
    <View {...hidden} style={[StyleSheet.absoluteFill, style]}>
      {children}
    </View>
  );
}

/** The gold pixel "Capture Spark" (12-unit plus, path M4 0h4v4h4v4h-4v4h-4v-4h-4v-4h4z). */
export function Spark({ x, y, size }: { x: number; y: number; size: number }) {
  const u = size / 12;
  return (
    <View style={{ position: "absolute", left: x, top: y, width: size, height: size }}>
      <View style={[styles.spark, { left: 4 * u, width: 4 * u, height: size }]} />
      <View style={[styles.spark, { top: 4 * u, width: size, height: 4 * u }]} />
    </View>
  );
}

/** Sparks given in design coordinates, scaled by k. */
export function Sparks({ points, k }: { points: [number, number, number][]; k: number }) {
  return (
    <>
      {points.map(([x, y, size]) => (
        <Spark key={`${x}:${y}`} x={x * k} y={y * k} size={size * k} />
      ))}
    </>
  );
}

/** `Avatar / World presence` at a design position. */
export function PlacedAvatar({ x, y, k }: { x: number; y: number; k: number }) {
  return (
    <View style={{ position: "absolute", left: x * k, top: y * k }}>
      <AvatarWorldPresence scale={k} decorative />
    </View>
  );
}

/** Vertical gradient between design colour stops ("Fade to navy", "Status fade"). */
export function Fade({
  top,
  height,
  stops,
}: {
  top: number;
  height: number;
  stops: [string, number][];
}) {
  const gradient = stops.map(([c, at]) => `${c} ${Math.round(at * 100)}%`).join(", ");
  return (
    <View
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top,
        height,
        backgroundImage: `linear-gradient(180deg, ${gradient})`,
      }}
    />
  );
}

/**
 * design/journeys A00, A01: the first trail (390 × 521, cropped to fill) under the wordmark,
 * fading from navy at the top and into navy at its foot, with the explorer on the trail.
 * Placed from the screen's top edge, under the status bar.
 */
export function WelcomeHero({ children }: { children?: React.ReactNode }) {
  return (
    <View style={heroStyles.hero}>
      <ArtLayer>
        <Image source={entryArt.firstTrail} resizeMode="cover" style={[heroStyles.art, { imageRendering: "pixelated" } as object]} />
        <Fade top={0} height={168} stops={[[color.background, 0], [`${color.background}0d`, 1]]} />
        <Fade top={398} height={127} stops={[[`${color.background}00`, 0], [color.background, 1]]} />
        {/* "Equipped · me": the explorer's standing figure (62.4 × 77), not the map marker. */}
        <Image source={entryArt.character} resizeMode="stretch" style={[heroStyles.avatar, { imageRendering: "pixelated" } as object]} />
      </ArtLayer>
      <View accessible accessibilityRole="header" accessibilityLabel="Wayborn. The world is still full of wonders." style={heroStyles.brand}>
        <AppText variant="brandTitle" tone="textAccent" align="center" numberOfLines={1} style={heroStyles.wordmark}>
          WAYBORN
        </AppText>
        <AppText variant="explanation" align="center" numberOfLines={1} adjustsFontSizeToFit style={heroStyles.tagline}>
          The world is still full of wonders
        </AppText>
      </View>
      {children}
    </View>
  );
}

const heroStyles = StyleSheet.create({
  // The next block starts at 503, over the art's fade.
  hero: { height: 503 },
  art: { position: "absolute", left: 0, top: 0, width: "100%", height: 521 },
  avatar: { position: "absolute", left: "50%", marginLeft: -31.2, top: 352, width: 62.4, height: 77 },
  // WAYBORN in Pixelify 48 at 80; the promise in Inter Medium 15 at 151.
  brand: { marginTop: 80, paddingHorizontal: 16 },
  wordmark: { lineHeight: 64 },
  tagline: { lineHeight: 31, marginTop: 7 },
});

const navy = color.background;
/** Band fade used under every artwork band: clear, 88% navy at 62%, navy. */
export const bandFadeStops: [string, number][] = [
  [`${navy}00`, 0],
  [`${navy}e0`, 0.62],
  [navy, 1],
];
/** Darkens the status bar area over artwork. */
export const statusFadeStops: [string, number][] = [
  [`${navy}cc`, 0],
  [`${navy}00`, 1],
];
export const toNavyStops: [string, number][] = [
  [`${navy}00`, 0],
  [navy, 1],
];

const styles = StyleSheet.create({
  spark: { position: "absolute", backgroundColor: color.accent },
});
