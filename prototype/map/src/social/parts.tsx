// Shared pieces of the social screens: player rows (SOC-03/04), the pop-over menu, the offline/empty notices and
// the feed entry (SOC-01, design/simplicity 33). Players are drawn with their current look through the shared
// character renderer.
import { useState, type ReactNode } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { ActionSheet, AppText, Button, FlatRow, HeaderIconButton, Icon, color, confirmAction, journeys, type IconName } from "../ui";
import { normalizeAvatar } from "../avatar/appearance";
import { faceSprite, largeSprite } from "../avatar/sprites";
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
/**
 * A "⋯" button and its action sheet (design/journeys U07, U08, E11): the sheet's title names what the actions are for
 * (a player, "Guild options"); destructive actions are in the danger colour.
 */
/** design/journeys E09. */
export const confirmRemoveFriend = () =>
  confirmAction({
    title: "Remove friend?",
    message: "You’ll stop seeing each other’s shared adventures.",
    confirmLabel: "Remove friend",
    cancelLabel: "Cancel",
    destructive: true,
  });
/** design/journeys E10. */
export const confirmUnblock = (name: string) =>
  confirmAction({ title: `Unblock ${name}?`, message: `${name} will be able to find your profile again.`, confirmLabel: "Unblock", cancelLabel: "Cancel" });

export function ActionMenu({ label, title, items, testID }: { label: string; title: string; items: MenuItem[]; testID?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <HeaderIconButton testID={testID} icon="more" accessibilityLabel={label} onPress={() => setOpen(true)} />
      <ActionSheet title={title} actions={items} open={open} onClose={() => setOpen(false)} />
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

/**
 * A player's round portrait (design/journeys `Portrait / <name>`): the equipped character, head and shoulders, in a
 * coloured well. The sprite is 1.06 × the circle wide and starts 1.7/42 below its top, as in the frames.
 */
export function PlayerPortrait({ look, size = 42, well }: { look: Look; size?: number; well?: string }) {
  const k = size / 42;
  return (
    <View style={[styles.portrait, { width: size, height: size, borderRadius: size / 2 }, well ? { backgroundColor: well } : null]}>
      <Image
        source={largeSprite(normalizeAvatar(look))}
        resizeMode="stretch"
        style={[{ position: "absolute", left: -1.3 * k, top: 1.7 * k, width: 44.6 * k, height: 55 * k }, { imageRendering: "pixelated" } as object]}
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

/** A friend's shared adventure (SOC-01, design/journeys 33): who, the permitted summary and the zone's shape only. */
export function FriendCard({ card, now, onOpen }: { card: FeedCard; now?: number; onOpen?: () => void }) {
  const stats = cardStats(card);
  const figures = [modeLabel(card.mode), stats.duration, stats.area ?? stats.distance];
  return (
    <View testID="friend-card">
      <FlatRow
        ruled
        small
        height={72}
        leading={<PlayerPortrait look={card.look} />}
        title={card.author}
        detail={figures}
        accessibilityLabel={[card.author, ...figures, stats.places, ago(card.sharedAt, now)].filter(Boolean).join(", ")}
        onPress={onOpen}
      />
      {card.silhouette ? (
        <View style={styles.zone}>
          <SilhouetteImage card height={143} rows={decodeSilhouette(card.silhouette)} label={`Zone snapshot of ${stats.area}`} />
        </View>
      ) : null}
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
  notice: { paddingVertical: 32, gap: 8, alignItems: "center" },
  noticeAction: { alignSelf: "stretch", marginTop: 12 },
  portrait: { overflow: "hidden", backgroundColor: journeys.portraitWellPlayer },
  // design/journeys 33: the zone shape sits 19 below its row and 21 above the next.
  zone: { marginTop: 19, marginBottom: 21 },
  pressed: { opacity: 0.82 },
  gone: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 72 },
});

export const REPORT_REASONS = [
  { reason: "harassment", label: "Harassment", icon: "speech" },
  { reason: "inappropriate_name", label: "Inappropriate name", icon: "person" },
  { reason: "cheating", label: "Cheating", icon: "flag" },
  { reason: "other", label: "Other", icon: "more" },
] as const;
