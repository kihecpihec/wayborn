// Presentational versions of the page 03 "M2 discovery components" (board CHaN0).
// They take display strings and callbacks only; they read no session, sync or rules
// state. Wiring them into screens is plan steps 3, 5, 6 and 7.
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppText } from "./AppText";
import { SyncStatusChip } from "./Chip";
import { GlassSurface } from "./Glass";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import {
  bannerAppearance,
  mapNoticeAppearance,
  type BannerState,
  type MapNoticeKind,
  type SyncStatusState,
} from "./statusAppearance";
import { Card, IconTile } from "./Surfaces";
import { color, layout, radius, shadow } from "./tokens";

export type MapNoticeProps = {
  kind: MapNoticeKind;
  title: string;
  body: string;
  action?: { label: string; onPress: () => void };
  /** While recording with weak or lost GPS: a gold title and the text across the panel. */
  urgent?: boolean;
  /** Replaces the kind's icon. */
  icon?: IconName;
  testID?: string;
};

/** A notice on the Map (design/simplicity 11 and 45), one dark panel with a bare icon. */
export function MapNotice({
  kind,
  title,
  body,
  action,
  urgent = false,
  icon,
  testID,
}: MapNoticeProps) {
  const look = mapNoticeAppearance[kind];
  const iconColor = urgent || icon || look.tone === "accent" ? color.accent : look.tone === "danger" ? color.danger : color.textSecondary;
  const symbol = <Icon name={icon ?? look.icon} size={22} color={iconColor} />;
  const heading = (
    <AppText variant={urgent ? "listTitle" : "primaryButton"} tone={urgent ? "textAccent" : "textPrimary"}>
      {title}
    </AppText>
  );
  const detail = (
    <AppText variant="rowValue" tone="textSecondary">
      {body}
    </AppText>
  );
  return (
    <GlassSurface radius={radius.notice} tone="panel" stroke={false} testID={testID} style={[styles.notice, urgent && styles.noticeUrgent]} accessibilityRole="alert">
      {urgent ? (
        <View style={[styles.noticeText, styles.urgentText]} accessible>
          <View style={styles.noticeHead}>
            {symbol}
            {heading}
          </View>
          {detail}
        </View>
      ) : (
        <>
          <View style={styles.noticeIcon}>{symbol}</View>
          <View style={styles.noticeText} accessible>
            {heading}
            {detail}
          </View>
        </>
      )}
      {action && (
        <Pressable
          accessibilityRole="button"
          onPress={action.onPress}
          hitSlop={7}
          style={({ pressed }) => [
            styles.noticeAction,
            pressed && { opacity: 0.82 },
          ]}
        >
          <AppText variant="chip" tone="textAccent" chrome>
            {action.label}
          </AppText>
        </Pressable>
      )}
    </GlassSurface>
  );
}

export type ActiveAdventureBannerProps = {
  state: BannerState;
  /** e.g. "Recording · Walk" */
  title: string;
  /** e.g. "18:42 · 2.31 km"; updates live. */
  detail: string;
  onOpenMap: () => void;
  mapLabel?: string;
  /** Replaces the variant icon (states page 03 does not draw, e.g. GPS search). */
  icon?: IconName;
  /**
   * panel: the drawn glass panel pinned above the tab bar (iOS before 26, Android, web).
   * accessory / inline: content of the iOS 26 tab bar bottom accessory, where the
   * system draws the Liquid Glass capsule, so the banner draws no surface of its own.
   */
  placement?: "panel" | "accessory" | "inline";
  testID?: string;
};

/**
 * `M2 / Active adventure banner` (GgEO1). Sits above the tab bar on every tab
 * except Map. It is a shortcut to the Map: it never pauses or finishes anything.
 */
export function ActiveAdventureBanner({
  state,
  title,
  detail,
  onOpenMap,
  mapLabel = "Map",
  icon,
  placement = "panel",
  testID,
}: ActiveAdventureBannerProps) {
  const look = bannerAppearance[state];
  const inline = placement === "inline";
  const content = (
    <>
      {!inline && <IconTile icon={icon ?? look.icon} tone={look.tone} />}
      <View
        style={styles.bannerText}
        accessible
        accessibilityLabel={`${title}, ${detail}`}
        accessibilityLiveRegion="polite"
      >
        {!inline && (
          <AppText
            variant="bannerTitle"
            tone={look.titleTone}
            numberOfLines={1}
            chrome
          >
            {title}
          </AppText>
        )}
        <AppText
          variant="bannerDetail"
          numberOfLines={1}
          chrome
          style={tabular}
        >
          {detail}
        </AppText>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Return to the ${mapLabel}`}
        onPress={onOpenMap}
        hitSlop={6}
        style={({ pressed }) => [
          styles.bannerAction,
          pressed && { opacity: 0.82 },
        ]}
      >
        <Icon name="map" size={16} color={color.accent} />
        <AppText variant="status" tone="textAccent" chrome>
          {mapLabel}
        </AppText>
        <Icon name="chevronRight" size={16} color={color.accent} />
      </Pressable>
    </>
  );
  return placement === "panel" ? (
    <GlassSurface testID={testID} radius={radius.notice} tone="panel" style={styles.banner}>
      {content}
    </GlassSurface>
  ) : (
    <View testID={testID} style={styles.bannerEmbedded}>
      {content}
    </View>
  );
}

export type AdventureCardProps = {
  /** e.g. "Walk · Today, 18:20" */
  title: string;
  /** e.g. "≈ +60 XP" (pending) or "+50 XP" (confirmed). */
  xp: string;
  /**
   * estimate: gold Nunito ("≈ +60 XP"). confirmed: gold Pixelify record ("+50 XP").
   * none: nothing awarded (rejected, "0 XP").
   */
  xpState: "estimate" | "confirmed" | "none";
  stats: { icon: IconName; label: string; accessibilityLabel?: string }[];
  sync: { state: SyncStatusState; label: string };
  onPress?: () => void;
  /** Zone thumbnail above the card text. */
  art?: React.ReactNode;
  testID?: string;
};

/** `M2 / Adventure card` (KnOta). */
export function AdventureCard({
  title,
  xp,
  xpState,
  stats,
  sync,
  onPress,
  testID,
  art,
}: AdventureCardProps) {
  const body = (
    <Card>
      {art}
      <View style={styles.cardHeader}>
        <AppText variant="cardTitle" style={styles.cardTitle}>
          {title}
        </AppText>
        <AppText
          variant={xpState === "confirmed" ? "cardReward" : "cardTitle"}
          tone={xpState === "none" ? "textPrimary" : "textAccent"}
        >
          {xp}
        </AppText>
      </View>
      <View style={styles.cardStats}>
        {stats.map((s) => (
          <View key={s.icon + s.label} style={styles.cardStat}>
            <Icon name={s.icon} size={14} color={color.textSecondary} />
            <AppText variant="cardStat" tone="textSecondary" style={tabular}>
              {s.label}
            </AppText>
          </View>
        ))}
      </View>
      <SyncStatusChip state={sync.state} label={sync.label} />
    </Card>
  );
  if (!onPress) return <View testID={testID}>{body}</View>;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={[
        title,
        xp,
        ...stats.map((s) => s.accessibilityLabel ?? s.label),
        sync.label,
      ].join(", ")}
      onPress={onPress}
      style={({ pressed }) => pressed && { opacity: 0.85 }}
    >
      {body}
    </Pressable>
  );
}

const tabular = { fontVariant: ["tabular-nums" as const] };

const styles = StyleSheet.create({
  notice: {
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    paddingHorizontal: 18,
    paddingTop: 17,
    paddingBottom: 22,
    backgroundColor: color.backgroundDeep,
    boxShadow: shadow.glass,
  },
  // design/simplicity 11: the warning is tighter and wraps under its own heading.
  noticeUrgent: { paddingHorizontal: 16, paddingVertical: 14 },
  noticeText: { flex: 1, gap: 9 },
  urgentText: { gap: 6 },
  noticeHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  noticeIcon: { alignSelf: "flex-start", paddingTop: 2 },
  noticeAction: {
    minHeight: 34,
    borderRadius: 17,
    paddingHorizontal: 12,
    justifyContent: "center",
    backgroundColor: color.surfaceSecondaryAction,
  },
  banner: {
    alignSelf: "stretch",
    minHeight: layout.bannerHeight,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    boxShadow: shadow.glass,
  },
  bannerEmbedded: {
    flex: 1,
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 10,
  },
  bannerText: { flex: 1 },
  bannerAction: {
    minHeight: 36,
    borderRadius: 18,
    paddingLeft: 12,
    paddingRight: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: color.accentTint,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  cardTitle: { flex: 1 },
  cardStats: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 14,
    rowGap: 4,
  },
  cardStat: { flexDirection: "row", alignItems: "center", gap: 5 },
});
