// World Map chrome from the M2 frames (page 04b), built from the page 03 components:
// the live HUD (M2-03), the dashed discovery estimate chip, and the non-modal adventure
// panel used for paused (M2-04), interrupted and recovery (M2-14) states. Presentational:
// strings and callbacks in, no session or rules state.
import { createContext, useContext, useEffect, useState, type ComponentRef, type ReactNode, type Ref } from "react";
import { Animated, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { AppText } from "./AppText";
import { Tap, useSheet } from "./motion";
import { MapPill } from "./Chip";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { Stat } from "./Progress";
import { FloatingPanel } from "./Surfaces";
import { haptics } from "./haptics";
import { color, journeys, layout, rainbow } from "./tokens";

const tabular = { fontVariant: ["tabular-nums" as const] };

export type MapHudProps = {
  distance: string;
  activeTime: string;
  /** walk: glass activity chip. paused / stopped: gold chip (M2-04, M2-14). */
  status: "walk" | "paused" | "stopped";
  statusLabel: string;
  /** Icon of the mode the adventure was started with (default Walk). */
  activityIcon?: IconName;
  testID?: string;
};

/**
 * The live HUD (design/journeys 10, 46): a 358 × 78 navy card, 19 pt corners, with distance and active
 * time in Jersey 20 26 and the adventure's mode (icon and name) on the right.
 */
export function MapHud({ distance, activeTime, status, statusLabel, activityIcon = "walker", testID }: MapHudProps) {
  return (
    <View style={styles.hud} testID={testID}>
      <View style={styles.hudDistance} accessible accessibilityLabel={`Distance: ${distance}`}>
        <AppText variant="stat" chrome numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.hudValue, tabular]}>
          {distance}
        </AppText>
        <AppText variant="figureLabel" tone="textSecondary" chrome numberOfLines={1} style={styles.hudLabel}>
          Distance
        </AppText>
      </View>
      <View style={styles.hudTime} accessible accessibilityLabel={`Active time: ${activeTime}`}>
        <AppText variant="stat" chrome numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.hudValue, tabular]}>
          {activeTime}
        </AppText>
        <AppText variant="figureLabel" tone="textSecondary" chrome numberOfLines={1} style={styles.hudLabel}>
          Active time
        </AppText>
      </View>
      <View style={styles.hudMode} testID="map-hud-status" accessible accessibilityRole="text" accessibilityLabel={statusLabel}>
        <Icon name={status === "walk" ? activityIcon : status === "paused" ? "pause" : "stopped"} size={23} color={color.accent} />
        <AppText variant="status" tone="textSecondary" align="center" chrome numberOfLines={1} style={styles.hudModeLabel}>
          {statusLabel}
        </AppText>
      </View>
    </View>
  );
}

/**
 * Pending places, a loop to close or the estimated area: an estimate in Signika with "≈",
 * never a reward.
 */
/**
 * design/journeys 05 "Season": a 44 pt navy pill (95%), a 16 pt gold icon 13 pt in, Signika Bold 13.
 */
export function MapCountdownPill({ label, icon = "hourglass", onPress, accessibilityHint, testID }: {
  label: string;
  icon?: IconName;
  onPress?: () => void;
  accessibilityHint?: string;
  testID?: string;
}) {
  return (
    <Tap
      testID={testID}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : "text"}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      hitSlop={4}
      press="control"
      onPress={() => {
        haptics.selection();
        onPress?.();
      }}
      style={mapStyles.countdown}
    >
      <Icon name={icon} size={16} color={color.accent} />
      <AppText variant="mapPill" chrome numberOfLines={1}>
        {label}
      </AppText>
    </Tap>
  );
}

/** design/places navigation 3: Goals, under the level chip, with the rewards that are ready to collect. */
export function MapGoalsPill({ ready, onPress, testID }: { ready: number; onPress: () => void; testID?: string }) {
  return (
    <Tap testID={testID} accessibilityRole="button" accessibilityLabel={ready ? `Goals, ${ready} ${ready === 1 ? "reward" : "rewards"} ready to collect` : "Goals"}
      hitSlop={2} press="control" style={mapStyles.goals}
      onPress={() => {
        haptics.selection();
        onPress();
      }}>
      <Icon name="flag" size={18} color={color.accent} />
      <AppText variant="stubTitle" chrome numberOfLines={1}>Goals</AppText>
      {ready ? <View style={mapStyles.goalsReady}><AppText variant="noteKicker" tone="textOnGold" chrome>{String(ready)}</AppText></View> : null}
    </Tap>
  );
}

/** design/journeys 05 "Map control": a 46 pt navy circle (94%) with a 22 pt icon, 48 pt to touch. */
export function MapRoundButton({ icon, accessibilityLabel, onPress, testID }: {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Tap
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={1}
      press="control"
      onPress={onPress}
      style={mapStyles.round}
    >
      <Icon name={icon} size={22} color={color.textPrimary} />
    </Tap>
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
 * The unicorn's button. With the player (design/pets 06, 09): a 56 pt round with the pet's face, a gold ring and today's
 * trips left on a badge. On a trip (T03, T05): the time as a ring, and what is left of it below. `children` is the pet's art.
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
    <Tap
      press="control"
      ref={ref}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={trip ? mapStyles.petAway : mapStyles.petButton}
    >
      {trip ? (
        <>
          <View style={mapStyles.awayRound}>{children}</View>
          <TripRing filled={trip.quarters} />
          <View style={mapStyles.awayTime}>
            <AppText variant="captionStrong" align="center" chrome numberOfLines={1} style={mapStyles.petCount}>{trip.label}</AppText>
          </View>
        </>
      ) : (
        <>
          <View style={mapStyles.petRound}>{children}</View>
          <View style={[mapStyles.petBadge, !left && mapStyles.petBadgeEmpty]}>
            <AppText variant="captionStrong" tone={left ? "textOnGold" : "textPrimary"} align="center" chrome style={mapStyles.petCount}>{left}</AppText>
          </View>
        </>
      )}
    </Tap>
  );
}

const mapStyles = StyleSheet.create({
  petButton: { width: 64, height: 64 },
  // T03: the round 60 pt at (2, 2), the ring 5 pt wide on a 27 pt radius, the time 58 × 22 from (3, 55).
  petAway: { width: 64, height: 78 },
  awayRound: { position: "absolute", left: 2, top: 2, width: 60, height: 60, borderRadius: 30, backgroundColor: color.background, alignItems: "center", justifyContent: "center" },
  arc: { position: "absolute", left: 2.5, top: 2.5, width: 59, height: 59, borderRadius: 29.5, borderWidth: 5, borderColor: "transparent" },
  ringTrack: { borderColor: color.surfaceSelected },
  awayTime: { position: "absolute", left: 3, top: 55, minWidth: 58, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: color.textPrimary, backgroundColor: color.background, alignItems: "center", justifyContent: "center" },
  petRound: { position: "absolute", left: 4, top: 4, width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: color.accent, backgroundColor: color.background, alignItems: "center", justifyContent: "center" },
  petBadge: { position: "absolute", right: 0, top: 0, minWidth: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: color.background, backgroundColor: color.accent, alignItems: "center", justifyContent: "center" },
  petBadgeEmpty: { backgroundColor: color.surfaceSelected },
  petCount: { lineHeight: 18 },
  // 10: the dot at (21, 590), the text box at (41, 582), 26 tall, 5 pt under the handle.
  statusLine: { height: 26, marginTop: 5, flexDirection: "row", alignItems: "center", paddingLeft: 1, gap: 10 },
  statusDot: { width: 10, height: 10, borderRadius: 6 },
  statusText: { flex: 1, height: 26, lineHeight: 26 },
  countdown: {
    height: 44,
    borderRadius: 22,
    paddingLeft: 13,
    paddingRight: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: journeys.mapPill,
  },
  // design/places navigation 3: 44 pt tall, the count a 24 by 22 pt gold pill.
  goals: { height: 44, borderRadius: 22, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: journeys.mapPill },
  goalsReady: { minWidth: 24, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: "center", justifyContent: "center", backgroundColor: color.accent },
  round: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: journeys.mapControl,
  },
});

/**
 * The first line of the recording sheet (design/journeys 10, 11, M01): a 10 pt dot and Signika Bold 14,
 * mint with good GPS, gold when the signal is weak or lost.
 */
export function SheetStatusLine({ label, tone, testID }: { label: string; tone: "good" | "warning"; testID?: string }) {
  const tint = tone === "good" ? color.success : color.accent;
  return (
    <View style={mapStyles.statusLine} testID={testID} accessible accessibilityRole="text" accessibilityLabel={label}>
      <View style={[mapStyles.statusDot, { backgroundColor: tint }]} />
      <AppText variant="sheetStatus" chrome numberOfLines={1} style={[mapStyles.statusText, { color: tint }]}>
        {label}
      </AppText>
    </View>
  );
}

export function DiscoveryEstimateChip({ label, testID }: { label: string; testID?: string }) {
  return <MapPill testID={testID} label={label} tone="textAccent" />;
}

/**
 * The sheet across the bottom of the Map for choosing a mode, searching, recording, pausing and
 * recovering (design/journeys 09, 45, 10, 46, 12): navy, 26 pt top corners and a 40 × 4 handle 10 pt
 * from the top, running under the tab bar. It is not modal: the map and the tabs stay usable.
 * `bottom` is the space below the content (the tab bar and safe area).
 */
export function MapSheet({
  children,
  bottom,
  onDismiss,
  gap = 16,
  testID,
}: {
  children: ReactNode;
  bottom: number;
  /** Dragging the handle down does the same as the sheet's own Cancel. */
  onDismiss?: () => void;
  /** Space between blocks; 0 when the blocks carry the frame's own offsets. */
  gap?: number;
  testID?: string;
}) {
  const { height } = useWindowDimensions();
  // The first sheet rises from under the tab bar. One that takes the place of another (searching, then
  // recording, then paused) only lifts into place, so the map never shows through between them.
  const [from] = useState(() => (sheetsUp > 0 ? 36 : Math.round(height * 0.6)));
  useEffect(() => {
    sheetsUp += 1;
    return () => {
      sheetsUp -= 1;
    };
  }, []);
  const sheet = useSheet({ from, onDismiss });
  return (
    <Animated.View testID={testID} pointerEvents={sheet.leaving ? "none" : "auto"} style={[styles.sheet, { marginBottom: -bottom }, sheet.style]}>
      <View
        {...sheet.handlers}
        hitSlop={{ top: 14 }}
        style={[styles.handle, onDismiss && styles.handleDraggable]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View style={styles.grabber} />
      </View>
      {/* Large text scrolls instead of pushing the actions off the screen. */}
      <ScrollView bounces={false} style={{ maxHeight: height * 0.68 }} contentContainerStyle={[styles.sheetContent, { gap, paddingBottom: bottom }]}>
        <SheetDismiss.Provider value={sheet.dismiss}>{children}</SheetDismiss.Provider>
      </ScrollView>
    </Animated.View>
  );
}

/** Map sheets on screen now, so a sheet knows whether it takes another's place. */
let sheetsUp = 0;
const SheetDismiss = createContext<() => void>(() => undefined);
/** Closes the MapSheet around the caller the way its handle does: it slides out, then `onDismiss` runs. */
export const useSheetDismiss = () => useContext(SheetDismiss);

/**
 * A decision on the Map (design/journeys M04 to M08, E01 to E04): a title, an explanation and the way
 * forward, in place of the Play button or the recording controls.
 */
export function DecisionSheet({ title, body, bottom, children, testID }: {
  title: string;
  body: string;
  bottom: number;
  /** The actions: one full-width button, or a row. */
  children: ReactNode;
  testID?: string;
}) {
  return (
    <MapSheet testID={testID && `${testID}-sheet`} bottom={bottom} gap={0}>
      <View testID={testID} accessible accessibilityRole="alert" accessibilityLabel={`${title}. ${body}`}>
        <AppText variant="levelTitle" numberOfLines={1} adjustsFontSizeToFit style={styles.decisionTitle}>
          {title}
        </AppText>
        <View style={styles.decisionBody}>
          <AppText variant="explanation" tone="textSecondary" style={styles.decisionText}>
            {body}
          </AppText>
        </View>
      </View>
      <View style={styles.decisionActions}>{children}</View>
    </MapSheet>
  );
}

export type PanelStat = { value: string; label: string; muted?: boolean; accessibilityLabel?: string };

/** Three Jersey 20 stats in a row (M2-04, M2-08, M2-14). */
export function StatRow({ stats }: { stats: PanelStat[] }) {
  return (
    <View style={styles.statRow}>
      {stats.map((s) => (
        <View key={s.label} style={styles.statCell}>
          <Stat
            value={s.value}
            label={s.label}
            tone={s.muted ? "textSecondary" : "textPrimary"}
            accessibilityLabel={s.accessibilityLabel}
          />
        </View>
      ))}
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

/**
 * Non-modal floating panel above the tab bar (M2-04 paused, M2-14 recovery). The map and
 * the tabs stay usable around it.
 */
export function AdventurePanel({
  title,
  subtitle,
  stats,
  info,
  children,
  testID,
}: {
  title: string;
  subtitle: string;
  stats: PanelStat[];
  info?: { icon: IconName; text: string };
  children: ReactNode;
  testID?: string;
}) {
  return (
    <FloatingPanel testID={testID} style={styles.panel}>
      <View style={styles.panelHead}>
        <AppText variant="title" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
          {title}
        </AppText>
        <AppText variant="body" tone="textSecondary">
          {subtitle}
        </AppText>
      </View>
      <StatRow stats={stats} />
      {info && <InfoLine icon={info.icon} text={info.text} />}
      <View style={styles.actions}>{children}</View>
    </FloatingPanel>
  );
}

const styles = StyleSheet.create({
  // design/journeys 10 "Recording metrics": values at (16, 9) and (145, 9), labels at y 43, the mode
  // icon at (286, 13) over its name centred in x 268 to 327.
  hud: {
    minHeight: 78,
    flexDirection: "row",
    paddingLeft: 16,
    paddingTop: 9,
    borderRadius: 19,
    backgroundColor: journeys.background,
  },
  hudDistance: { width: 129, minWidth: 0 },
  hudTime: { width: 123, minWidth: 0 },
  hudValue: { height: 33, lineHeight: 33 },
  hudLabel: { height: 22, lineHeight: 22, marginTop: 1 },
  hudMode: { width: 59, alignItems: "center", paddingTop: 4 },
  hudModeLabel: { height: 22, lineHeight: 22, marginTop: 7, alignSelf: "stretch" },
  sheet: {
    // Cancels the 20 pt margin of the Map's bottom controls.
    marginHorizontal: -20,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: color.background,
  },
  // design/journeys "Handle": 40 × 4, 10 pt below the sheet's top edge.
  handle: { height: 14, paddingTop: 10, alignItems: "center" },
  // The finger gets 30 pt: the strip lies over the empty top of the content, which stays where it is.
  handleDraggable: { height: 30, marginBottom: -16, zIndex: 1, userSelect: "none" },
  grabber: { width: 40, height: 4, borderRadius: 3, backgroundColor: color.separator },
  sheetContent: { paddingHorizontal: layout.screenMargin },
  // M04, from the handle (540): the title 566 to 595, the explanation centred in 599 to 656, the
  // actions at 673.
  decisionTitle: { marginTop: 26, height: 29, lineHeight: 29, marginHorizontal: 2 },
  decisionBody: { marginTop: 4, minHeight: 57, justifyContent: "center", marginHorizontal: 2 },
  decisionText: { lineHeight: 18 },
  decisionActions: { marginTop: 17 },
  statRow: { flexDirection: "row", gap: 12 },
  statCell: { flex: 1 },
  info: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  infoText: { flex: 1 },
  panel: { gap: 14 },
  panelHead: { gap: 4 },
  actions: { gap: 12 },
});
