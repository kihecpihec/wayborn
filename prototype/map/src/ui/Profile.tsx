// Profile and Settings components (page 07 PRF-01, page 11 SET-01, SET-04, SET-08). Presentational:
// they take display strings and callbacks only and read no session, sync or progress state.
import React from "react";
import { Image, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { AppText } from "./AppText";
import { Tap } from "./motion";
import { AvatarPortrait } from "./Avatar";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { usePlaceTheme } from "./placeTheme";
import { color, radius } from "./tokens";

// Canonical artwork copied unchanged from design/assets (PRF-01 hero stage, SET-04 previews).
const art = {
  stage: require("../../assets/ui/profile-stage.png"),
  character: require("../../assets/ui/char-default.png"),
  // design/journeys K03 "phone-z18" and "hero-z18", copied unchanged from design/assets.
  pixelPreview: require("../../assets/ui/map-style-pixel-z18.png"),
  standardPreview: require("../../assets/ui/map-style-standard-z18.png"),
};

export type HeroStat = { value: string; label: string; accessibilityLabel?: string };

/** PRF-01 hero card (FewRP): the saved character on its stage with up to three Jersey 20 stats. */
export function ProfileHeroCard({
  stats,
  testID,
  character = art.character,
  chip,
  scene,
}: {
  /** The character's showcase, drawn in place of the stage art and sprite. */
  scene?: React.ReactNode;
  stats: HeroStat[];
  testID?: string;
  /** The saved (equipped) look. */
  character?: ImageSourcePropType;
  /** An optional transient state badge; Profile shows none, since the saved look is the normal state. */
  chip?: React.ReactNode;
}) {
  return (
    <View style={styles.hero} testID={testID}>
      {scene ?? (
        <>
          <Image source={art.stage} resizeMode="cover" style={styles.stage} accessibilityIgnoresInvertColors />
          <Image
            source={character}
            resizeMode="stretch"
            accessibilityRole="image"
            accessibilityLabel="Your character"
            style={styles.character}
          />
          <View style={styles.scrim} pointerEvents="none" />
        </>
      )}
      {chip ? <View style={styles.chip}>{chip}</View> : null}
      <View style={styles.stats}>
        {stats.map((stat, i) => (
          <View
            key={stat.label}
            style={[styles.stat, i > 0 && styles.statDivider]}
            accessible
            accessibilityLabel={stat.accessibilityLabel ?? `${stat.label}: ${stat.value}`}
          >
            <AppText variant="stat" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.tabular}>
              {stat.value}
            </AppText>
            <AppText variant="caption" tone="textSecondary" numberOfLines={2}>
              {stat.label}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

/** SET-01 account identity card (kTs2D): portrait, title and detail, opens Account. */
export function IdentityCard({
  portrait,
  title,
  detail,
  onPress,
  testID,
}: {
  portrait?: ImageSourcePropType;
  title: string;
  detail: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Tap
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`Account, ${title}, ${detail}`}
      onPress={onPress}
      style={styles.identity}
    >
      <AvatarPortrait size={60} source={portrait} />
      <View style={styles.identityText}>
        <AppText variant="cardTitle" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
          {title}
        </AppText>
        <AppText variant="subtitle" tone="textSecondary" numberOfLines={1}>
          {detail}
        </AppText>
      </View>
      <Icon name="chevronRight" size={20} color={color.textTertiary} />
    </Tap>
  );
}

/** Map style card (design/journeys K03): the style's map art, its name and a gold check when chosen. */
export function MapStyleOption({
  kind,
  label,
  selected,
  onPress,
}: {
  kind: "pixel" | "standard";
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const place = usePlaceTheme();
  return (
    <Tap
      press="control"
      accessibilityRole="radio"
      accessibilityLabel={`${label} map`}
      aria-checked={selected}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.option, selected && styles.optionSelected, place && { backgroundColor: selected ? place.button : place.surface }]}
    >
      <View style={styles.preview}>
        {/* Centred and cropped to fill 158 × 114, as drawn (the art keeps its aspect). */}
        <Image
          source={kind === "pixel" ? art.pixelPreview : art.standardPreview}
          resizeMode="stretch"
          style={[kind === "pixel" ? styles.pixelArt : styles.standardArt, { imageRendering: "pixelated" } as object]}
        />
      </View>
      <View style={styles.optionFoot}>
        <AppText variant="rowLabel" style={styles.grow}>
          {label}
        </AppText>
        {selected ? <Icon name="confirmed" size={20} color={color.accent} /> : null}
      </View>
    </Tap>
  );
}

/** SET-08 pending-work card (poK09): gold-outlined notice inside a sheet. */
export function SheetNotice({
  icon,
  title,
  body,
  tone = "accent",
  testID,
}: {
  icon: IconName;
  title: string;
  body: string;
  tone?: "accent" | "danger";
  testID?: string;
}) {
  return (
    <View testID={testID} style={[styles.notice, tone === "danger" && styles.noticeDanger]} accessible accessibilityLabel={`${title}. ${body}`}>
      <Icon name={icon} size={22} color={tone === "danger" ? color.danger : color.accent} />
      <View style={styles.grow}>
        <AppText variant="noticeTitle">{title}</AppText>
        <AppText variant="noticeBody" tone="textSecondary" style={styles.noticeBody}>
          {body}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    height: 224,
    borderRadius: radius.panel,
    overflow: "hidden",
    backgroundColor: color.backgroundDeep,
    borderWidth: 1,
    borderColor: color.strokeSheet,
  },
  stage: { position: "absolute", left: 0, right: 0, top: -62, height: 306, width: "100%" },
  character: { position: "absolute", left: 12, top: 34, width: 140, height: 174 },
  scrim: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: 190,
    backgroundImage: "linear-gradient(90deg, #0a122400 0%, #0a1224d9 35%, #0a1224e6 100%)",
  },
  stats: { position: "absolute", left: 164, right: 20, top: 18, bottom: 14, justifyContent: "space-between" },
  stat: { flex: 1, justifyContent: "center", gap: 0 },
  statDivider: { borderTopWidth: 1, borderTopColor: color.progressTrack },
  tabular: { fontVariant: ["tabular-nums"] },
  chip: { position: "absolute", left: 12, top: 12 },
  identity: {
    minHeight: 88,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: radius.card,
    backgroundColor: color.surfaceRaised,
  },
  identityText: { flex: 1, gap: 4 },
  // design/journeys K03: a 170 × 174 card, the art 158 × 114 inset 6, the name in a 50 pt line from 122.
  option: { flex: 1, height: 174, padding: 6, borderRadius: 16, backgroundColor: color.surfaceRaised },
  optionSelected: { backgroundColor: color.surfaceSelected },
  preview: { height: 114, borderRadius: 12, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  // phone-z18 is 128 × 248 and hero-z18 600 × 560: both fill the card's 158 pt width.
  pixelArt: { width: 158, height: 306.1 },
  standardArt: { width: 158, height: 147.5 },
  optionFoot: { flexDirection: "row", alignItems: "center", height: 50, marginTop: 2, paddingLeft: 10, paddingRight: 13 },
  grow: { flex: 1 },
  notice: {
    flexDirection: "row",
    gap: 12,
    padding: 16,
    borderRadius: radius.notice,
    backgroundColor: "#ffcc4314",
    borderWidth: 1,
    borderColor: "#ffcc4359",
  },
  noticeDanger: { backgroundColor: color.dangerTint, borderColor: "#ff8a7366" },
  noticeBody: { marginTop: 4 },
});
