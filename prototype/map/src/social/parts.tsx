// Shared pieces of the social screens: player rows (SOC-03/04), the pop-over menu, the offline/empty notices and
// the feed entry (SOC-01, design/simplicity 33). Players are drawn with their current look through the shared
// character renderer.
import { useState, type ReactNode } from "react";
import { Image, Modal, Pressable, StyleSheet, View } from "react-native";
import { AppText, Button, GlassRoundButton, Icon, color, radius, type IconName } from "../ui";
import { normalizeAvatar } from "../avatar/appearance";
import { faceSprite } from "../avatar/sprites";
import { modeLabel } from "../activityMode";
import { SilhouetteImage } from "../territory/ZoneImage";
import { ago, cardStats, decodeSilhouette } from "./model";
import type { Card as FeedCard, Look } from "./types";

/** The player's face, in pixel art without a frame. */
export const Portrait = ({ look, size = 44 }: { look: Look; size?: number }) => (
  <Image
    source={faceSprite(normalizeAvatar(look))}
    resizeMode="stretch"
    style={[{ width: size, height: size }, { imageRendering: "pixelated" } as object]}
    accessibilityIgnoresInvertColors
  />
);

export function PlayerRow({
  name,
  look,
  detail,
  trailing,
  onPress,
  testID,
  flat = false,
}: {
  name: string;
  look: Look;
  detail?: string;
  trailing?: ReactNode;
  onPress?: () => void;
  testID?: string;
  /** A row on the screen itself, without a surrounding group. */
  flat?: boolean;
}) {
  // The tappable part and the trailing control are siblings: a button never sits inside another button.
  const main = (
    <>
      <Portrait look={look} size={flat ? 56 : 44} />
      <View style={styles.rowText}>
        <AppText variant={flat ? "blockHeading" : "cardTitle"} numberOfLines={1}>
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
    <View style={[styles.row, flat && styles.flatRow]} testID={testID}>
      {onPress ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`${name}${detail ? `, ${detail}` : ""}`} onPress={onPress} style={[styles.rowMain, flat && styles.flatMain]}>
          {main}
        </Pressable>
      ) : (
        <View style={[styles.rowMain, flat && styles.flatMain]}>{main}</View>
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
      <GlassRoundButton testID={testID} icon="more" accessibilityLabel={label} onPress={() => setOpen(true)} />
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
    <View style={styles.notice}>
      <AppText variant="blockHeading" align="center" accessibilityRole="header">
        {title}
      </AppText>
      <AppText variant="body" tone="textSecondary" align="center">
        {body}
      </AppText>
      {action ? <Button variant="secondary" label={action.label} icon={action.icon ?? "retry"} onPress={action.onPress} style={styles.noticeAction} /> : null}
    </View>
  );
}
export const OfflineNotice = ({ retry, what }: { retry: () => void; what: string }) => (
  <Notice title="Can't reach Wayborn" body={`Connect to the internet to load ${what}.`} action={{ label: "Try again", onPress: retry }} />
);

/** A friend's shared adventure (SOC-01): who, the permitted summary and the zone's shape only. */
export function FriendCard({ card, now, onOpen }: { card: FeedCard; now?: number; onOpen?: () => void }) {
  const stats = cardStats(card);
  const headline = card.silhouette ? "Captured a zone" : `Finished a ${modeLabel(card.mode).toLowerCase()}`;
  const line = [modeLabel(card.mode), stats.duration, stats.area ?? stats.distance, stats.places].filter(Boolean).join("  ·  ");
  return (
    <View style={styles.card} testID="friend-card">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${card.author}, ${headline}, ${line}, ${ago(card.sharedAt, now)}`}
        onPress={onOpen}
        style={({ pressed }) => [styles.cardHead, pressed && styles.pressed]}
      >
        <View style={styles.face}>
          <Portrait look={card.look} size={50} />
        </View>
        <View style={styles.rowText}>
          <AppText variant="listTitle" numberOfLines={1}>
            {card.author}
          </AppText>
          <AppText variant="rowDetail" tone="textSecondary">{line}</AppText>
        </View>
        <Icon name="chevronRight" size={18} color={color.textSecondary} />
      </Pressable>
      {card.silhouette ? <SilhouetteImage rows={decodeSilhouette(card.silhouette)} label={`Zone snapshot of ${stats.area}`} /> : null}
    </View>
  );
}

/** Where a card used to be after its author stopped sharing it (SOC-11 pattern, SOC-01). */
export function GoneCard() {
  return (
    <View style={styles.gone} testID="gone-card" accessible accessibilityLabel="This story is no longer shared. The author changed who can see it.">
      <Icon name="hide" size={22} color={color.textSecondary} />
      <View style={styles.rowText}>
        <AppText variant="listTitle">This story is no longer shared</AppText>
        <AppText variant="rowValue" tone="textSecondary">
          The author changed who can see it.
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8, paddingHorizontal: 12 },
  // design/simplicity 34: rows 91 apart, the name 22 from the face.
  flatRow: { paddingHorizontal: 0, paddingVertical: 17.5, gap: 16 },
  flatMain: { gap: 22 },
  rowMain: { flex: 1, flexDirection: "row", alignItems: "center", gap: 16 },
  rowText: { flex: 1, gap: 2 },
  scrim: { flex: 1, backgroundColor: "#0a122466", justifyContent: "center", paddingHorizontal: 40 },
  menu: { backgroundColor: color.surfaceSheet, borderRadius: radius.sheet / 1.5, overflow: "hidden", borderWidth: 1, borderColor: color.strokeSheet },
  menuItem: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 52, paddingHorizontal: 20 },
  notice: { paddingVertical: 32, gap: 8, alignItems: "center" },
  noticeAction: { alignSelf: "stretch", marginTop: 12 },
  card: { gap: 20, paddingVertical: 8 },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 56 },
  face: { marginHorizontal: -3 },
  pressed: { opacity: 0.82 },
  gone: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 72 },
});

export const REPORT_REASONS = [
  { reason: "harassment", label: "Harassment" },
  { reason: "inappropriate_name", label: "Inappropriate name" },
  { reason: "cheating", label: "Cheating" },
  { reason: "other", label: "Something else" },
] as const;
