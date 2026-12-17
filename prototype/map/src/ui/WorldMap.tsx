// World Map chrome from the M2 frames (page 04b), built from the page 03 components:
// the live HUD (M2-03), the dashed discovery estimate chip, and the non-modal adventure
// panel used for paused (M2-04), interrupted and recovery (M2-14) states. Presentational:
// strings and callbacks in, no session or rules state.
import { useMemo, type ReactNode } from "react";
import { PanResponder, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { AppText } from "./AppText";
import { MapPill } from "./Chip";
import { GlassSurface } from "./Glass";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { Stat } from "./Progress";
import { FloatingPanel } from "./Surfaces";
import { color, layout, radius, shadow } from "./tokens";

const tabular = { fontVariant: ["tabular-nums" as const] };

export type MapHudProps = {
  distance: string;
  activeTime: string;
  /** walk: glass activity chip. paused / stopped: gold chip (M2-04, M2-14). */
  status: "walk" | "paused" | "stopped";
  statusLabel: string;
  /** Icon of the active chip: the mode the adventure was started with (default Walk). */
  activityIcon?: IconName;
  testID?: string;
};

/** The live HUD (design/simplicity 10): distance, active time and the mode on one dark panel. */
export function MapHud({ distance, activeTime, status, statusLabel, activityIcon = "walk", testID }: MapHudProps) {
  return (
    <GlassSurface radius={22} tone="panel" stroke={false} style={styles.hud} testID={testID}>
      <View style={styles.hudStat} accessible accessibilityLabel={`Distance: ${distance}`}>
        <AppText variant="sceneName" chrome numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={tabular}>
          {distance}
        </AppText>
        <AppText variant="rowDetail" tone="textSecondary" chrome>
          Distance
        </AppText>
      </View>
      <View style={styles.hudStat} accessible accessibilityLabel={`Active time: ${activeTime}`}>
        <AppText variant="sceneName" chrome numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={tabular}>
          {activeTime}
        </AppText>
        <AppText variant="rowDetail" tone="textSecondary" chrome>
          Active time
        </AppText>
      </View>
      <View style={styles.hudMode} testID="map-hud-status" accessible accessibilityRole="text" accessibilityLabel={statusLabel}>
        <Icon name={status === "walk" ? activityIcon : status === "paused" ? "pause" : "stopped"} size={20} color={color.accent} />
        <AppText variant="linkSmall" chrome numberOfLines={1}>
          {statusLabel}
        </AppText>
      </View>
    </GlassSurface>
  );
}

/**
 * Pending places, a loop to close or the estimated area: an estimate in Nunito with "≈",
 * never a reward.
 */
export function DiscoveryEstimateChip({ label, testID }: { label: string; testID?: string }) {
  return <MapPill testID={testID} label={label} tone="textAccent" />;
}

/**
 * The sheet across the bottom of the Map for choosing a mode, pausing and recovering
 * (design/simplicity 09, 12, 46). It is not modal: the map and the tabs stay usable.
 * `bottom` is the space below the content, under the tab bar where it floats over the map.
 */
export function MapSheet({
  children,
  bottom,
  onDismiss,
  testID,
}: {
  children: ReactNode;
  bottom: number;
  /** Shows a handle; dragging it down does the same as the sheet's own Cancel. */
  onDismiss?: () => void;
  testID?: string;
}) {
  const { height } = useWindowDimensions();
  const drag = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy > 30) onDismiss?.();
        },
      }),
    [onDismiss],
  );
  return (
    <View testID={testID} style={[styles.sheet, { marginBottom: -bottom }]}>
      {onDismiss ? (
        <View {...drag.panHandlers} style={styles.handle} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={styles.grabber} />
        </View>
      ) : (
        <View style={styles.handle} />
      )}
      {/* Large text scrolls instead of pushing the actions off the screen. */}
      <ScrollView bounces={false} style={{ maxHeight: height * 0.68 }} contentContainerStyle={[styles.sheetContent, { paddingBottom: bottom }]}>
        {children}
      </ScrollView>
    </View>
  );
}

export type PanelStat = { value: string; label: string; muted?: boolean; accessibilityLabel?: string };

/** Three Pixelify stats in a row (M2-04, M2-08, M2-14). */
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
  hud: {
    minHeight: 77,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 17,
    gap: 16,
    boxShadow: shadow.glass,
  },
  hudStat: { flex: 1, minWidth: 0, gap: 3 },
  hudMode: { flexDirection: "row", alignSelf: "flex-start", alignItems: "center", gap: 4, paddingRight: 8, marginTop: 8 },
  sheet: {
    // Cancels the 20 pt margin of the Map's bottom controls.
    marginHorizontal: -20,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: color.surfaceSheet,
    boxShadow: shadow.glass,
  },
  handle: { height: 24, alignItems: "center", justifyContent: "center" },
  grabber: { width: 48, height: 5, borderRadius: 3, backgroundColor: color.grabber },
  sheetContent: { paddingHorizontal: layout.screenMargin, paddingTop: 10, gap: 16 },
  statRow: { flexDirection: "row", gap: 12 },
  statCell: { flex: 1 },
  info: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  infoText: { flex: 1 },
  panel: { gap: 14 },
  panelHead: { gap: 4 },
  actions: { gap: 12 },
});
