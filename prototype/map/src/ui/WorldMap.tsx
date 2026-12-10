// World Map chrome from the M2 frames (page 04b), built from the page 03 components:
// the live HUD (M2-03), the dashed discovery estimate chip, and the non-modal adventure
// panel used for paused (M2-04), interrupted and recovery (M2-14) states. Presentational:
// strings and callbacks in, no session or rules state.
import React, { type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { AppText } from "./AppText";
import { Chip } from "./Chip";
import { GlassSurface } from "./Glass";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { Stat } from "./Progress";
import { FloatingPanel } from "./Surfaces";
import { color, layout, shadow } from "./tokens";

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

/** `Live HUD` on M2-03, M2-04, M2-12 to M2-14: distance, active time and the activity chip. */
export function MapHud({ distance, activeTime, status, statusLabel, activityIcon = "walk", testID }: MapHudProps) {
  return (
    <GlassSurface radius={24} style={styles.hud} testID={testID}>
      <View style={[styles.hudStat, styles.hudDistance]} accessible accessibilityLabel={`Distance: ${distance}`}>
        <AppText variant="hudStat" chrome numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={tabular}>
          {distance}
        </AppText>
        <AppText variant="subtitle" tone="textSecondary" chrome>
          Distance
        </AppText>
      </View>
      <View style={styles.hudDivider} />
      <View style={styles.hudStat} accessible accessibilityLabel={`Active time: ${activeTime}`}>
        <AppText variant="hudStat" chrome numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={tabular}>
          {activeTime}
        </AppText>
        <AppText variant="subtitle" tone="textSecondary" chrome>
          Active time
        </AppText>
      </View>
      <View style={styles.hudDivider} />
      <Chip
        testID="map-hud-status"
        label={statusLabel}
        icon={status === "walk" ? activityIcon : status === "paused" ? "pause" : "stopped"}
        surface={status === "walk" ? "glass" : "gold"}
      />
    </GlassSurface>
  );
}

/**
 * `Discovery XP toast` (M2-03): pending places and the estimated XP, in Nunito with "≈",
 * on a dashed gold outline because it is an estimate, never a reward.
 */
export function DiscoveryEstimateChip({ label, testID }: { label: string; testID?: string }) {
  return (
    <View testID={testID} accessible accessibilityRole="text" accessibilityLabel={label} style={styles.toastShadow}>
      <GlassSurface radius={layout.chipHeight / 2} stroke={false} style={styles.toast}>
        <Icon name="compass" size={15} color={color.accent} />
        <AppText variant="chip" chrome numberOfLines={1} style={styles.toastLabel}>
          {label}
        </AppText>
      </GlassSurface>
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
    minHeight: 66,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 18,
    paddingRight: 12,
    paddingVertical: 8,
    gap: 12,
    boxShadow: shadow.glass,
  },
  hudStat: { flex: 1, minWidth: 0 },
  hudDistance: { flex: 1.25 },
  hudDivider: { width: 1, height: 38, backgroundColor: color.progressTrack },
  toastShadow: { alignSelf: "flex-start", maxWidth: "100%", boxShadow: shadow.glass, borderRadius: layout.chipHeight / 2 },
  toast: {
    minHeight: layout.chipHeight,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: color.accent,
  },
  toastLabel: { flexShrink: 1 },
  statRow: { flexDirection: "row", gap: 12 },
  statCell: { flex: 1 },
  info: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  infoText: { flex: 1 },
  panel: { gap: 14 },
  panelHead: { gap: 4 },
  actions: { gap: 12 },
});
