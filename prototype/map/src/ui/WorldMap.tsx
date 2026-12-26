// What stands over the World Map (design/places map): the navy boxes with the level, the season and the adventure's figures,
// the Goals board, the round of pixel symbols at the bottom and the bubble in which the player's character says what is
// going on. Nothing here is a panel, so the map stays in view. Presentational: strings and callbacks in, no session state.
import { type ComponentRef, type ReactNode, type Ref } from "react";
import { Linking, StyleSheet, View, useWindowDimensions, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import type { ActivityMode } from "../activityMode";
import { mapCredits } from "../map/credits";
import { AppText } from "./AppText";
import { Tap } from "./motion";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { haptics } from "./haptics";
import { levelLabel, type PlayerChipProps } from "./Avatar";
import { BubbleTail, MapImage, MapSymbol, PixelBox } from "./MapArt";
import { ModeArt } from "./ModeArt";
import { color, places, rainbow } from "./tokens";
import { typography } from "./typography";

const tabular = { fontVariant: ["tabular-nums" as const] };
/** A box beside other boxes grows with the text only as far as the row has room. */
const BOX_TEXT = 1.2;

export type MapHudProps = {
  distance: string;
  activeTime: string;
  /** The mode the adventure was started with. */
  mode: ActivityMode;
  modeLabel: string;
  /** GPS as three bars; the label is what a screen reader says. */
  gps?: { bars: 0 | 1 | 2 | 3; label: string } | null;
  /** The player's flag and the cells of this adventure (design/places map 36 to 40); absent when it doesn't capture. `fresh`: just now. */
  captured?: { cells: number; flag: ImageSourcePropType; fresh: boolean } | null;
  testID?: string;
};

/** How wide Jersey 20 writes these figures, in font sizes. */
const figuresWidth = (text: string) => [...text].reduce((sum, letter) => sum + (/\d/.test(letter) ? 0.56 : letter === "m" ? 0.74 : letter === "k" ? 0.49 : 0.25), 0);
/** The box's own parts at their drawn size, and closer together when the figures need the room. */
const HUD_PARTS = { drawn: { line: 109, captured: 45 }, close: { line: 87, captured: 31 } } as const;

/** The adventure's figures (design/places map 05): distance, how you move, active time and the GPS in one navy box. */
export function MapHud({ distance, activeTime, mode, modeLabel, gps, captured, testID }: MapHudProps) {
  const count = captured?.cells.toLocaleString("en") ?? "";
  // A long ride with hours on the clock and thousands of cells still fits beside the edges, on a narrow phone too.
  const { width, fontScale } = useWindowDimensions();
  const drawn = typography.setupTitle.fontSize;
  const fit = (parts: { line: number; captured: number }) =>
    (width - 28 - parts.line - (captured ? parts.captured : 0)) / figuresWidth(distance + activeTime + count) / Math.min(fontScale, BOX_TEXT);
  const full = fit(HUD_PARTS.drawn) < drawn;
  const value = [styles.hudValue, tabular, full && { fontSize: Math.min(drawn, Math.floor(fit(HUD_PARTS.close))) }];
  const figure = (text: string, label: string) => (
    <View accessible accessibilityLabel={`${label}: ${text}`}>
      <AppText variant="setupTitle" maxFontSizeMultiplier={BOX_TEXT} numberOfLines={1} style={value}>{text}</AppText>
    </View>
  );
  return (
    <PixelBox style={styles.hud}>
      <View style={[styles.hudLine, full && styles.hudFull]} testID={testID}>
        {figure(distance, "Distance")}
        <View testID="map-hud-status" accessible accessibilityRole="text" accessibilityLabel={modeLabel}><ModeArt mode={mode} size={full ? 26 : 34} /></View>
        {figure(activeTime, "Active time")}
        {captured ? (
          <View testID="hud-captured" accessible accessibilityRole="text" accessibilityLabel={`Captured: ${count} ${captured.cells === 1 ? "cell" : "cells"}`} style={styles.hudFlag}>
            {full ? null : <View style={styles.hudRule} />}
            <MapImage source={captured.flag} width={19} height={24} />
            <AppText variant="setupTitle" tone={captured.fresh ? "textAccent" : captured.cells ? "textPrimary" : "textTertiary"} maxFontSizeMultiplier={BOX_TEXT} numberOfLines={1} style={value}>{count}</AppText>
          </View>
        ) : null}
        {gps ? (
          <View style={styles.bars} testID="gps-status" accessible accessibilityRole="text" accessibilityLabel={gps.label} accessibilityLiveRegion="polite">
            {[6, 11, 16].map((height, i) => (
              <View key={height} style={{ width: 5, height, backgroundColor: i >= gps.bars ? places.map.barOff : gps.bars === 3 ? color.success : color.accent }} />
            ))}
          </View>
        ) : null}
      </View>
    </PixelBox>
  );
}

/** The player's face and level (design/places map 01). */
export function MapLevelBox({ level, portrait, ...xp }: PlayerChipProps) {
  return (
    <PixelBox>
      <View style={styles.level} accessible accessibilityLabel={levelLabel(level, xp.confirmedXp, xp.levelEndXp)}>
        {portrait ? <MapImage source={portrait} width={34} height={34} /> : null}
        <AppText variant="cardReward" maxFontSizeMultiplier={BOX_TEXT} numberOfLines={1}>{level === null ? "Lv. –" : `Lv. ${level}`}</AppText>
      </View>
    </PixelBox>
  );
}

/** What is left of the season (design/places map 01): an hourglass and "2d 6h". */
export function MapCountdownBox({ value, label, onPress, accessibilityHint, testID }: {
  value: string; label: string; onPress: () => void; accessibilityHint?: string; testID?: string;
}) {
  return (
    <Tap testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityHint={accessibilityHint} press="control" hitSlop={6}
      onPress={() => {
        haptics.selection();
        onPress();
      }}>
      <PixelBox>
        <View style={styles.countdown}>
          <MapImage source={require("../../assets/places/map/hourglass.png")} width={20} height={26} />
          <AppText variant="cardReward" maxFontSizeMultiplier={BOX_TEXT} numberOfLines={1}>{value}</AppText>
        </View>
      </PixelBox>
    </Tap>
  );
}

function Badge({ count, tone, style }: { count: number; tone: "red" | "gold" | "empty"; style: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.badge, { backgroundColor: { red: places.map.counter, gold: color.accent, empty: color.surfaceSelected }[tone] }, style]}>
      <AppText variant="captionStrong" tone={tone === "gold" ? "textOnGold" : "textPrimary"} align="center" chrome style={styles.badgeText}>{String(count)}</AppText>
    </View>
  );
}

/** Goals (design/places map 01, 05): the village's notice board, with a red counter of rewards that are ready to collect. */
export function MapGoals({ ready, onPress, testID }: { ready: number; onPress: () => void; testID?: string }) {
  return (
    <MapSymbol testID={testID} symbol="goals" onPress={onPress}
      label={ready ? `Goals, ${ready} ${ready === 1 ? "reward" : "rewards"} ready to collect` : "Goals"}>
      {ready ? <Badge count={ready} tone="red" style={styles.goalsBadge} /> : null}
    </MapSymbol>
  );
}

/** Who the map comes from, in one line over the tab bar. Each name opens the provider's page. */
export function MapCredits({ pixel, onDark = false }: { pixel: boolean; onDark?: boolean }) {
  const tint = onDark ? places.map.creditOnDark : places.map.credit;
  // The plate keeps the names readable over streets and trees; over fog it can hardly be seen.
  return (
    <View style={[styles.credits, { backgroundColor: onDark ? places.map.creditPlateOnDark : places.map.creditPlate }]} testID="map-credits">
      {mapCredits(pixel).map(({ name, url }, i) => (
        <View key={name} style={styles.credit}>
          {i ? <View style={[styles.creditDot, { backgroundColor: tint }]} /> : null}
          <Tap accessibilityRole="link" accessibilityLabel={name} hitSlop={{ top: 4, bottom: 12, left: 6, right: 6 }} onPress={() => void Linking.openURL(url)}>
            <AppText variant="credit" maxFontSizeMultiplier={1} numberOfLines={1} style={{ color: tint }}>{name}</AppText>
          </Tap>
        </View>
      ))}
    </View>
  );
}

/** design/pets T03, T05: the trip's time around the button, one colour for each quarter, clockwise from the top. */
function TripRing({ filled }: { filled: readonly number[] }) {
  const active = filled.findIndex((part) => part < 1);
  const arc = (colour: string, turn: number, key: string) => (
    <View key={key} style={[mapStyles.arc, { borderTopColor: colour, transform: [{ rotate: `${45 + turn * 90}deg` }] }]} />
  );
  // The quarter under way is drawn whole, its rest covered again, and the finished ones on top.
  return (
    <>
      <View style={[mapStyles.arc, mapStyles.ringTrack]} />
      {active >= 0 && filled[active] > 0 ? [arc(rainbow[active], active, "now"), arc(color.surfaceSelected, active + filled[active], "rest")] : null}
      {rainbow.map((colour, i) => (filled[i] === 1 ? arc(colour, i, colour) : null))}
    </>
  );
}

/**
 * The unicorn's button (design/places map 01). With the player: its face and today's trips left. On a trip (design/pets T03,
 * T05): the time as a ring around `children`, the pet's face, and what is left of it below.
 */
export function MapPetButton({ left, trip, accessibilityLabel, onPress, children, ref, testID }: {
  left: number;
  trip?: { quarters: readonly number[]; label: string } | null;
  accessibilityLabel: string;
  onPress: () => void;
  children: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
  testID?: string;
}) {
  return (
    <Tap press="control" ref={ref} testID={testID} accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress}
      style={trip ? mapStyles.petAway : mapStyles.pet}>
      {trip ? (
        <>
          <View style={mapStyles.awayRound}>{children}</View>
          <TripRing filled={trip.quarters} />
          <View style={mapStyles.awayTime}>
            <AppText variant="captionStrong" align="center" chrome numberOfLines={1} style={styles.badgeText}>{trip.label}</AppText>
          </View>
        </>
      ) : (
        <>
          <MapImage source={require("../../assets/places/map/unicorn-big.png")} width={69} height={66} />
          <Badge count={left} tone={left ? "gold" : "empty"} style={mapStyles.petBadge} />
        </>
      )}
    </Tap>
  );
}

const mapStyles = StyleSheet.create({
  pet: { width: 74, height: 66 },
  petBadge: { right: 2, top: -2 },
  // T03: the round 60 pt at (2, 2), the ring 5 pt wide on a 27 pt radius, the time 58 × 22 from (3, 55).
  petAway: { width: 64, height: 78 },
  awayRound: { position: "absolute", left: 2, top: 2, width: 60, height: 60, borderRadius: 30, backgroundColor: color.background, alignItems: "center", justifyContent: "center" },
  arc: { position: "absolute", left: 2.5, top: 2.5, width: 59, height: 59, borderRadius: 29.5, borderWidth: 5, borderColor: "transparent" },
  ringTrack: { borderColor: color.surfaceSelected },
  awayTime: { position: "absolute", left: 3, top: 55, minWidth: 58, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: color.textPrimary, backgroundColor: color.background, alignItems: "center", justifyContent: "center" },
});

export type MapTalkProps = {
  /** The face of whoever speaks: a picture, or its own art. */
  face: ImageSourcePropType | ReactNode;
  title: string;
  body?: string;
  /** Jersey 20 title: a question or something that stopped the adventure. Otherwise a short line on the way. */
  big?: boolean;
  /** The paused time beside the title. */
  aside?: string;
  asideLabel?: string;
  /** Said to a screen reader after the rest. */
  spoken?: string;
  /** Read out at once. */
  alert?: boolean;
  testID?: string;
  bodyTestID?: string;
  children?: ReactNode;
};
const isPicture = (face: MapTalkProps["face"]): face is ImageSourcePropType => typeof face === "number" || (!!face && typeof face === "object" && "uri" in face);

/** Your character, or the unicorn, says it (design/places map 02 to 18, 29 to 31): a face with a pixel speech bubble. */
export function MapTalk({ face, title, body, big = false, aside, asideLabel, spoken, alert = false, testID, bodyTestID, children }: MapTalkProps) {
  const words = [title, aside && asideLabel, body, spoken].filter(Boolean).map((part) => (/[.!?…]$/.test(part!) ? part : `${part}.`)).join(" ");
  return (
    <View style={styles.talk} testID={testID}>
      <View style={styles.face}>{isPicture(face) ? <MapImage source={face} width={42} height={42} /> : face}</View>
      <PixelBox kind="paper" style={styles.bubble}>
        <BubbleTail />
        <View style={styles.words}>
          <View accessible accessibilityRole={alert ? "alert" : big ? "header" : "text"} accessibilityLabel={words} accessibilityLiveRegion="polite">
            <View style={styles.talkHead}>
              <AppText variant={big ? "pushedTitle" : "choiceTitle"} tone="textInk" numberOfLines={big ? 2 : 1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.grow}>{title}</AppText>
              {aside ? <AppText variant="pushedTitle" style={[tabular, styles.aside]}>{aside}</AppText> : null}
            </View>
            {body ? <AppText variant={big ? "talkLine" : "talkNote"} testID={bodyTestID} style={styles.said}>{body}</AppText> : null}
          </View>
          {children}
        </View>
      </PixelBox>
    </View>
  );
}

/** Icon plus explanation line (shield, info, alert) used under stats and in sheets. */
export function InfoLine({
  icon,
  text,
  tone = "textSecondary",
}: {
  icon: IconName;
  text: string;
  tone?: "textSecondary" | "textDanger";
}) {
  return (
    <View style={styles.info}>
      <Icon name={icon} size={20} color={tone === "textDanger" ? color.danger : color.textSecondary} />
      <AppText variant="body" tone="textSecondary" style={styles.infoText}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1, minWidth: 0 },
  hud: { minHeight: 54, justifyContent: "center" },
  hudLine: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16 },
  hudFull: { gap: 6, paddingHorizontal: 12 },
  hudFlag: { flexDirection: "row", alignItems: "center", gap: 6 },
  hudRule: { width: 2, height: 26, marginRight: 4, backgroundColor: places.map.boxTop },
  hudValue: { lineHeight: 34 },
  bars: { flexDirection: "row", alignItems: "flex-end", gap: 2, height: 16 },
  level: { minHeight: 38, flexDirection: "row", alignItems: "center", gap: 5, paddingLeft: 4, paddingRight: 12 },
  countdown: { minHeight: 38, flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 11, paddingRight: 13 },
  badge: { position: "absolute", minWidth: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: places.ink, paddingHorizontal: 3, alignItems: "center", justifyContent: "center" },
  badgeText: { lineHeight: 18 },
  goalsBadge: { right: -10, top: -6 },
  credits: { alignSelf: "center", flexDirection: "row", height: 16, paddingHorizontal: 6 },
  credit: { flexDirection: "row", alignItems: "center" },
  creditDot: { width: 3, height: 3, borderRadius: 2, marginHorizontal: 6 },
  // 05: the face 42 pt, the bubble's tail reaches 12 pt towards it.
  talk: { flexDirection: "row", alignItems: "center", maxWidth: 344 },
  face: { width: 42, alignItems: "center" },
  bubble: { flex: 1, marginLeft: 12 },
  words: { paddingLeft: 11, paddingRight: 7, paddingTop: 6, paddingBottom: 10 },
  talkHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  aside: { color: places.map.pausedTime },
  said: { color: places.map.words },
  info: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  infoText: { flex: 1 },
});
