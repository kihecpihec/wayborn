// Pixel-world artwork for account entry and onboarding (design page 05). Every image
// is canonical art copied unchanged from design/assets; positions come from the
// 390 pt frames and scale with the screen width so the composition stays intact.
import React from "react";
import { Image, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { AvatarWorldPresence, color } from "../ui";

export const entryArt = {
  firstTrail: require("../../assets/onboarding/first-trail.png"),
  mountains: require("../../assets/onboarding/band-mountains.png"),
  village: require("../../assets/onboarding/band-village.png"),
  forest: require("../../assets/onboarding/band-forest.png"),
  stage: require("../../assets/onboarding/stage-detail.png"),
  mail: require("../../assets/onboarding/mail.png"),
  introFog: require("../../assets/onboarding/intro-fog.png"),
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

/**
 * Image drawn like Pencil's "cover" fill: scaled to cover the box and centred.
 * React Native's `cover` resize mode does the same.
 */
export function CoverImage({
  source,
  width,
  height,
}: {
  source: ImageSourcePropType;
  width: number;
  height: number;
}) {
  return <Image source={source} resizeMode="cover" style={{ width, height }} />;
}

const styles = StyleSheet.create({
  spark: { position: "absolute", backgroundColor: color.accent },
});
