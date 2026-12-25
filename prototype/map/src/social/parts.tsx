// Shared pieces of the social screens: portraits, the pop-over menu, the offline/empty notices and
// the feed entry (SOC-01, design/simplicity 33). Players are drawn with their current look through the shared
// character renderer.
import { useMemo, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { ActionSheet, AppText, Button, FlatRow, HeaderIconButton, Icon, color, confirmAction, journeys, usePlaceTheme, type IconName } from "../ui";
import { normalizeAvatar } from "../avatar/appearance";
import { faceSprite, stillSprite } from "../avatar/sprites";
import { modeLabel } from "../activityMode";
import { MiniZone } from "../activity/PixelSky";
import { ago, cardStats, decodeSilhouette } from "./model";
import { framePath } from "../progression/model";
import { FRAME_ART } from "../showcase/sources.generated";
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

export function ActionMenu({ label, title, items, testID, filled }: { label: string; title: string; items: MenuItem[]; testID?: string; filled?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <HeaderIconButton testID={testID} filled={filled} icon="more" accessibilityLabel={label} onPress={() => setOpen(true)} />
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

/** In a place's lists the usual portrait is 44 pt across, on the place's own well. */
const onPlaceWell = (place: ReturnType<typeof usePlaceTheme>, size: number, well?: string) => !!place?.well && !well && size === 42;

/**
 * The round portrait without its frame (design/journeys `Portrait / <name>`): the equipped character, head and shoulders, in a
 * coloured well. The sprite is 1.06 × the circle wide and starts 1.7/42 below its top, as in the frames.
 */
function RoundPortrait({ look, size, well }: { look: Look; size: number; well?: string }) {
  const place = usePlaceTheme();
  if (place?.well && onPlaceWell(place, size, well))
    // design/places activity 11, 15: 44 pt across, every drawn pixel exactly 2 pt.
    return (
      <View style={[styles.portrait, styles.placePortrait, { backgroundColor: place.well }]}>
        <Image source={stillSprite(normalizeAvatar(look))} resizeMode="stretch" accessibilityIgnoresInvertColors
          style={[{ position: "absolute", left: 1, top: 8, width: 42, height: 60 }, { imageRendering: "pixelated" } as object]} />
      </View>
    );
  const k = size / 42;
  return (
    <View style={[styles.portrait, { width: size, height: size, borderRadius: size / 2 }, well ? { backgroundColor: well } : null]}>
      <Image
        source={stillSprite(normalizeAvatar(look))}
        resizeMode="stretch"
        style={[{ position: "absolute", left: -1.3 * k, top: 1.7 * k, width: 44.6 * k, height: 63.4 * k }, { imageRendering: "pixelated" } as object]}
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

/** A player's round portrait, inside the frame they chose (change 0052). The frame takes no room of its own. */
export function PlayerPortrait({ look, size = 42, well }: { look: Look; size?: number; well?: string }) {
  const place = usePlaceTheme();
  const portrait = <RoundPortrait look={look} size={size} well={well} />;
  const path = framePath((look as { frame?: unknown } | null | undefined)?.frame);
  if (!path) return portrait;
  const across = onPlaceWell(place, size, well) ? 44 : size;
  // 33 art pixels; the ring stands on the picture's edge.
  const ring = Math.round(across * 1.12);
  const out = (across - ring) / 2;
  return (
    <View style={{ width: across, height: across }}>
      {portrait}
      <Image source={FRAME_ART[path]} resizeMode="stretch" accessibilityIgnoresInvertColors
        style={[{ position: "absolute", left: out, top: out, width: ring, height: ring }, { imageRendering: "pixelated" } as object]} />
    </View>
  );
}

/** A friend's shared adventure (SOC-01, design/places activity 11): who, the permitted summary and the zone's shape only. */
export function FriendCard({ card, now, onOpen }: { card: FeedCard; now?: number; onOpen?: () => void }) {
  const stats = cardStats(card);
  const figures = [modeLabel(card.mode), stats.duration, stats.area ?? stats.distance];
  return (
    <FlatRow testID="friend-card" ruled small height={60} leading={<PlayerPortrait look={card.look} />} title={card.author} detail={figures.join("  ·  ")}
      trailing={<SharedZone card={card} />}
      accessibilityLabel={[card.author, ...figures, card.silhouette ? "with its captured zone" : null, stats.places, ago(card.sharedAt, now)].filter(Boolean).join(", ")} onPress={onOpen} />
  );
}
/** The shared shape beside its row; nothing when the adventure captured nothing. */
export function SharedZone({ card }: { card: FeedCard }) {
  const ground = usePlaceTheme()?.background ?? color.background;
  const rows = useMemo(() => (card.silhouette ? decodeSilhouette(card.silhouette) : null), [card.silhouette]);
  return rows ? <MiniZone rows={rows} ground={ground} label={`Shape of ${cardStats(card).area}`} /> : null;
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
  rowText: { flex: 1, gap: 2 },
  notice: { paddingVertical: 32, gap: 8, alignItems: "center" },
  noticeAction: { alignSelf: "stretch", marginTop: 12 },
  portrait: { overflow: "hidden", backgroundColor: journeys.portraitWellPlayer },
  placePortrait: { width: 44, height: 44, borderRadius: 22 },
  gone: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 72 },
});

export const REPORT_REASONS = [
  { reason: "harassment", label: "Harassment", icon: "speech" },
  { reason: "inappropriate_name", label: "Inappropriate name", icon: "person" },
  { reason: "cheating", label: "Cheating", icon: "flag" },
  { reason: "other", label: "Other", icon: "more" },
] as const;
