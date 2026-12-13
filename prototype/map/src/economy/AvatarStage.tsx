// The pixel stage with the character and the "On map" tile (COS-01, COS-04).
import React, { type ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";
import { BARE_HEAD } from "../avatar/appearance";
import type { Wearing } from "../avatar/sprites";
import { largeSprite, miniSprite } from "../avatar/sprites";
import { AppText, AvatarWorldPresence, Capsule, color, radius, type IconName } from "../ui";

// Geometry of the COS-01 stage (VNqMN) and the COS-04 try-on stage (X9BuA).
const stages = {
  wardrobe: { art: require("../../assets/ui/stage-wardrobe.png"), height: 290, top: -10, artHeight: 306, character: 186, feet: 46 },
  detail: { art: require("../../assets/ui/stage-sheet.png"), height: 218, top: -4, artHeight: 226, character: 171, feet: 27 },
};

export function AvatarStage({
  look,
  bareHead = false,
  stage = "wardrobe",
  chip,
  children,
}: {
  look: Wearing;
  /** Appearance (COS-05 to COS-07) shows the head bare so hair and face can be judged; the map tile still wears the head item. */
  bareHead?: boolean;
  stage?: keyof typeof stages;
  /** Only a state worth noticing (preview, unsaved, just saved); the normal saved state shows none. */
  chip?: { label: string; icon: IconName } | null;
  children?: ReactNode;
}) {
  const { art, height, top, artHeight, character, feet } = stages[stage];
  return (
    <View style={[styles.stage, { height }]}>
      <Image source={art} resizeMode="cover" style={[styles.art, { top, height: artHeight }]} accessibilityIgnoresInvertColors />
      <Image
        source={largeSprite(bareHead ? { ...look, head: BARE_HEAD } : look)}
        resizeMode="contain"
        accessibilityRole="image"
        accessibilityLabel="Your character"
        style={{ height: character, width: Math.round((character * 21) / 26), marginBottom: feet }}
      />
      {chip ? <Capsule tone="gold" label={chip.label} icon={chip.icon} testID="stage-chip" style={styles.chip} /> : null}
      <View style={styles.onMap} accessible accessibilityRole="image" accessibilityLabel="On map">
        <AvatarWorldPresence source={miniSprite(look)} decorative />
        <AppText variant="captionStrong" tone="textSecondary" chrome>
          On map
        </AppText>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    borderRadius: radius.panel,
    overflow: "hidden",
    backgroundColor: color.backgroundDeep,
    borderWidth: 1,
    borderColor: color.strokeSheet,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  art: { position: "absolute", left: 0, width: "100%" },
  chip: { position: "absolute", left: 12, top: 12 },
  onMap: {
    position: "absolute",
    right: 12,
    top: 12,
    width: 62,
    alignItems: "center",
    paddingBottom: 6,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: color.strokeSheet,
    backgroundColor: color.surfaceGlass,
  },
});
