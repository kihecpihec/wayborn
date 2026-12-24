import type { ReactNode } from "react";
import {
  Image,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from "react-native";
import { faceUri } from "../avatar/spriteUris";
import { color } from "./tokens";
import type { XpBarInput } from "./xpBar";

// Canonical artwork copied unchanged from design/assets (default look). Callers pass
// the equipped sources (M5); appearance never changes gameplay.
const art = {
  identity: require("../../assets/ui/profile-player-v2.png"),
  worldPresence: require("../../assets/ui/mini-default.png"),
};

/**
 * Circular face of the equipped character with a gold ring (player chip, settings identity card, friends, inbox,
 * feed). `source` is the 13 x 13 face crop from `faceSprite`/`faceUri` (centred on the eyes), drawn to fill the
 * circle; `size` is the outer diameter. Without a source it shows the shipped default character.
 */
export function AvatarPortrait({
  size = 40,
  source,
  well,
}: {
  size?: number;
  source?: ImageSourcePropType;
  /** A plain coloured well without the gold ring (design/journeys map chip). */
  well?: string;
}) {
  const k = size / 40;
  return (
    <View
      style={[
        styles.portrait,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: well ? 0 : Math.max(2, 2 * k),
        },
        well ? { backgroundColor: well } : null,
      ]}
    >
      <Image
        source={source ?? { uri: faceUri({}) }}
        resizeMode="stretch"
        style={[styles.face, { imageRendering: "pixelated" } as object]}
      />
    </View>
  );
}

/** `Avatar / Equipped identity` (uRuve): the full equipped sprite, contained. */
export function AvatarIdentity({
  width = 128,
  height = 180,
  source = art.identity,
  accessibilityLabel = "Your character",
}: {
  width?: number;
  height?: number;
  source?: ImageSourcePropType;
  accessibilityLabel?: string;
}) {
  return (
    <Image
      source={source}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={{ width, height }}
    />
  );
}

/**
 * `Avatar / World presence` (nX5nw): the gameplay-scale sprite on a ground ellipse,
 * used as the player marker. Drawn natively here for UI surfaces; the WebView map
 * renders the same artwork (plan step 1).
 */
export function AvatarWorldPresence({
  source = art.worldPresence,
  scale = 1,
  decorative = false,
  children,
}: {
  /** The equipped look's map sprite. */
  source?: ImageSourcePropType;
  /** Draws them instead of `source`, on the same 33 x 38 points. */
  children?: ReactNode;
  scale?: number;
  /** Illustration only (onboarding art): hidden from screen readers. */
  decorative?: boolean;
}) {
  const s = (v: number) => v * scale;
  return (
    <View
      style={{ width: s(48), height: s(60) }}
      {...(decorative
        ? {
            accessibilityElementsHidden: true,
            importantForAccessibility: "no-hide-descendants" as const,
          }
        : {
            accessible: true,
            accessibilityRole: "image" as const,
            accessibilityLabel: "Your position",
          })}
    >
      <View
        style={{
          position: "absolute",
          left: s(6),
          top: s(45),
          width: s(36),
          height: s(11),
          // A true ellipse, as drawn (a pixel radius would give a capsule).
          borderRadius: "50%",
          backgroundColor: color.avatarGroundBase,
          borderWidth: 2,
          borderColor: color.avatarGroundStroke,
        }}
      />
      <View style={{ position: "absolute", left: s(8), top: s(14), width: s(33), height: s(38) }}>
        {children ?? <Image source={source} resizeMode="stretch" style={{ width: s(33), height: s(38) }} />}
      </View>
    </View>
  );
}

export type PlayerChipProps = Omit<XpBarInput, "estimatedXp"> & {
  /** null while this device has no confirmed progress yet: no level or XP is drawn. */
  level: number | null;
  portrait?: ImageSourcePropType;
};

/** What a level says aloud. */
export const levelLabel = (level: number | null, confirmedXp: number, levelEndXp: number) =>
  level === null ? "Level not loaded yet" : `Level ${level}, ${confirmedXp.toLocaleString("en")} of ${levelEndXp.toLocaleString("en")} XP`;

const styles = StyleSheet.create({
  portrait: {
    overflow: "hidden",
    backgroundColor: color.avatarPortraitFill,
    borderColor: color.accent,
  },
  face: { width: "100%", height: "100%" },
});
