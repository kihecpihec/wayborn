import {
  Image,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from "react-native";
import { faceUri } from "../avatar/spriteUris";
import { AppText } from "./AppText";
import { XpBar } from "./Progress";
import { color, journeys } from "./tokens";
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
}: {
  /** The equipped look's map sprite. */
  source?: ImageSourcePropType;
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
      <Image
        source={source}
        resizeMode="stretch"
        style={{
          position: "absolute",
          left: s(8),
          top: s(14),
          width: s(33),
          height: s(38),
        }}
      />
    </View>
  );
}

export type PlayerChipProps = Omit<XpBarInput, "estimatedXp"> & {
  /** null while this device has no confirmed progress yet: no level or XP is drawn. */
  level: number | null;
  portrait?: ImageSourcePropType;
};

/**
 * `Native / Player chip`: portrait, level and confirmed XP. Shows confirmed values only;
 * estimates never reach it.
 */
export function PlayerChip({ level, portrait, ...xp }: PlayerChipProps) {
  const label =
    level === null
      ? "Level not loaded yet"
      : `Level ${level}, ${xp.confirmedXp.toLocaleString("en")} of ${xp.levelEndXp.toLocaleString("en")} XP`;
  return (
    <View style={styles.chip} accessible accessibilityLabel={label}>
      <AvatarPortrait size={40} source={portrait} well={journeys.portraitWell} />
      <View style={styles.chipText}>
        <AppText variant="chipLevel" chrome style={styles.chipLevel}>
          {level === null ? "Lv. –" : `Lv. ${level}`}
        </AppText>
        {level === null ? null : <XpBar size="compact" width={55} accessibilityLabel={label} {...xp} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  portrait: {
    overflow: "hidden",
    backgroundColor: color.avatarPortraitFill,
    borderColor: color.accent,
  },
  face: { width: "100%", height: "100%" },
  // design/journeys 05 "Level · Open standings": a 50 pt navy pill, a 40 pt portrait well 5 pt in,
  // "Lv. 19" (Inter ExtraBold 14, box 5–28) over a 55 × 5 track at 33.
  chip: {
    alignSelf: "flex-start",
    height: 50,
    borderRadius: 25,
    paddingLeft: 5,
    paddingRight: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: color.background,
  },
  chipText: { alignSelf: "stretch", paddingTop: 5 },
  chipLevel: { height: 23, lineHeight: 23, marginBottom: 5 },
});
