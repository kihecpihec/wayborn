// Shared pieces of the social screens: player rows (SOC-03/04), the pop-over menu, the offline/empty notices and
// the feed card (SOC-01). Players are drawn with their current look through the shared character renderer.
import React, { useState, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { AppText, AvatarPortrait, Button, Card, Chip, Icon, RaisedSurface, color, radius, type IconName } from "../ui";
import { normalizeAvatar } from "../avatar/appearance";
import { faceSprite } from "../avatar/sprites";
import { modeLabel } from "../activityMode";
import { SilhouetteImage } from "../territory/ZoneImage";
import { ago, cardStats, decodeSilhouette } from "./model";
import type { Card as FeedCard, Look } from "./types";

export const Portrait = ({ look, size = 44 }: { look: Look; size?: number }) => (
  <AvatarPortrait size={size} source={faceSprite(normalizeAvatar(look))} />
);

export function PlayerRow({
  name,
  look,
  detail,
  trailing,
  onPress,
  testID,
}: {
  name: string;
  look: Look;
  detail?: string;
  trailing?: ReactNode;
  onPress?: () => void;
  testID?: string;
}) {
  // The tappable part and the trailing control are siblings: a button never sits inside another button.
  const main = (
    <>
      <Portrait look={look} />
      <View style={styles.rowText}>
        <AppText variant="cardTitle" numberOfLines={1}>
          {name}
        </AppText>
        {detail ? (
          <AppText variant="caption" tone="textSecondary" numberOfLines={1}>
            {detail}
          </AppText>
        ) : null}
      </View>
    </>
  );
  return (
    <View style={styles.row} testID={testID}>
      {onPress ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`${name}${detail ? `, ${detail}` : ""}`} onPress={onPress} style={styles.rowMain}>
          {main}
        </Pressable>
      ) : (
        <View style={styles.rowMain}>{main}</View>
      )}
      {trailing}
    </View>
  );
}

export type MenuItem = { label: string; icon: IconName; destructive?: boolean; onPress: () => void };
/** The pop-over of SOC-03 and SOC-14: a few actions, the destructive ones in rival-soft text. */
export function ActionMenu({ label, items, testID }: { label: string; items: MenuItem[]; testID?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} hitSlop={12} onPress={() => setOpen(true)} style={styles.more}>
        <Icon name="more" size={20} color={color.textSecondary} />
      </Pressable>
      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.scrim} onPress={() => setOpen(false)} accessibilityLabel="Close menu">
          <View style={styles.menu} accessibilityViewIsModal>
            {items.map((item) => (
              <Pressable
                key={item.label}
                accessibilityRole="menuitem"
                style={styles.menuItem}
                onPress={() => {
                  setOpen(false);
                  item.onPress();
                }}
              >
                <AppText variant="rowLabel" tone={item.destructive ? "textDanger" : "textPrimary"}>
                  {item.label}
                </AppText>
                <Icon name={item.icon} size={20} color={item.destructive ? color.danger : color.textPrimary} />
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

export function Notice({ title, body, action }: { title: string; body: string; action?: { label: string; onPress: () => void; icon?: IconName } }) {
  return (
    <RaisedSurface style={styles.notice}>
      <AppText variant="noticeTitle" accessibilityRole="header">
        {title}
      </AppText>
      <AppText variant="body" tone="textSecondary">
        {body}
      </AppText>
      {action ? <Button variant="secondary" label={action.label} icon={action.icon ?? "retry"} onPress={action.onPress} /> : null}
    </RaisedSurface>
  );
}
export const OfflineNotice = ({ retry, what }: { retry: () => void; what: string }) => (
  <Notice title="Can't reach Wayborn" body={`Connect to the internet to load ${what}. Your adventures stay saved.`} action={{ label: "Try again", onPress: retry }} />
);

/** A friend's shared adventure (SOC-01): shape only, no route, no place. */
export function FriendCard({ card, now, onOpen }: { card: FeedCard; now?: number; onOpen?: () => void }) {
  const stats = cardStats(card);
  const headline = card.silhouette ? "Captured a zone" : `Finished a ${modeLabel(card.mode).toLowerCase()}`;
  return (
    <Card testID="friend-card">
      <Pressable accessibilityRole="button" accessibilityLabel={`${card.author}, ${headline}, ${ago(card.sharedAt, now)}`} onPress={onOpen} style={styles.cardHead}>
        <Portrait look={card.look} size={48} />
        <View style={styles.rowText}>
          <AppText variant="cardTitle" numberOfLines={1}>
            {card.author}
          </AppText>
          <AppText variant="caption" tone="textSecondary">{`${headline} · ${ago(card.sharedAt, now)}`}</AppText>
        </View>
        <Chip label="Friends" icon="friends" surface="glass" />
      </Pressable>
      {card.silhouette ? (
        <View>
          <SilhouetteImage rows={decodeSilhouette(card.silhouette)} label={`Zone snapshot of ${stats.area}`} />
          <View style={styles.badge}>
            <Chip label="Zone snapshot" icon="place" surface="glass" />
          </View>
        </View>
      ) : null}
      <View style={styles.cardStats}>
        <Chip label={modeLabel(card.mode)} icon={card.mode} surface="glass" />
        {stats.area ? <Stat icon="place" text={stats.area} /> : <Stat icon="route" text={stats.distance} />}
        <Stat icon="timer" text={stats.duration} />
        {stats.places ? <Stat icon="compass" text={stats.places} /> : null}
      </View>
    </Card>
  );
}
const Stat = ({ icon, text }: { icon: IconName; text: string }) => (
  <View style={styles.stat}>
    <Icon name={icon} size={16} color={color.textSecondary} />
    <AppText variant="cardStat" tone="textSecondary">
      {text}
    </AppText>
  </View>
);

/** Where a card used to be after its author stopped sharing it (SOC-11 pattern, SOC-01). */
export function GoneCard() {
  return (
    <View style={styles.gone} testID="gone-card" accessible accessibilityLabel="This story is no longer shared. The author changed who can see it.">
      <Icon name="hide" size={24} color={color.textSecondary} />
      <View style={styles.rowText}>
        <AppText variant="cardTitle">This story is no longer shared</AppText>
        <AppText variant="caption" tone="textSecondary">
          The author changed who can see it.
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8, paddingHorizontal: 12 },
  rowMain: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  rowText: { flex: 1, gap: 2 },
  more: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  scrim: { flex: 1, backgroundColor: "#0a122466", justifyContent: "center", paddingHorizontal: 40 },
  menu: { backgroundColor: color.surfaceSheet, borderRadius: radius.sheet / 1.5, overflow: "hidden", borderWidth: 1, borderColor: color.strokeSheet },
  menuItem: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 52, paddingHorizontal: 20 },
  notice: { padding: 16, gap: 8 },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  badge: { position: "absolute", left: 12, top: 12 },
  cardStats: { flexDirection: "row", alignItems: "center", gap: 16, padding: 14 },
  stat: { flexDirection: "row", alignItems: "center", gap: 6 },
  gone: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: radius.card,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: color.strokeSheet,
  },
});

export const REPORT_REASONS = [
  { reason: "harassment", label: "Harassment" },
  { reason: "inappropriate_name", label: "Inappropriate name" },
  { reason: "cheating", label: "Cheating" },
  { reason: "other", label: "Something else" },
] as const;
