// Equipment and honors as the camp shows them (design/places profile 09, 17, 19, 21, 22): every item at the same pixel
// size, whatever the size of its own image.
import type { ReactNode } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType, type ImageStyle, type StyleProp } from "react-native";
import { cellFor, itemCells } from "../avatar/itemCells";
import { itemIcon } from "../avatar/sprites";
import { AppText, FlatRow, Icon, Tap, color, haptics, usePlaceTheme, type FlatRowProps } from "../ui";
import { pixelated } from "./Paper";

export type Note = { label: string; tone: "textSecondary" | "textSuccess" | "textAccent" };

/** `cell`: points of a drawn pixel. In a list wings and a cape are drawn smaller, so they fit beside their name. */
export function GearArt({ id, cell = cellFor(id, 3, 63), style }: { id: string; cell?: number; style?: StyleProp<ImageStyle> }) {
  const size = itemCells(id) * cell;
  return <Image source={itemIcon(id)} resizeMode="contain" accessibilityIgnoresInvertColors style={[{ width: size, height: size }, pixelated, style]} />;
}

/** Other 15-pixel art (emblems, crests, frames) beside the gear. */
export function PixelArt({ source, size = 45, style }: { source: ImageSourcePropType; size?: number; style?: StyleProp<ImageStyle> }) {
  return <Image source={source} resizeMode="contain" accessibilityIgnoresInvertColors style={[{ width: size, height: size }, pixelated, style]} />;
}

/** A list row with art in a 46 pt box and its title 58 pt in; the rule starts under the title. */
export function GearRow({ art, note, ...row }: Omit<FlatRowProps, "leading" | "trailing" | "ruled" | "small" | "icon" | "value" | "status"> & { art: ReactNode; note?: Note }) {
  const parts = row.detail === undefined ? [] : typeof row.detail === "string" ? [row.detail] : row.detail;
  return (
    <FlatRow {...row} ruled small height={row.height ?? 53} ruleInset={58} detail={row.detail === undefined ? undefined : parts.join("  ·  ")}
      accessibilityLabel={row.accessibilityLabel ?? [row.title, ...parts, note?.label].filter(Boolean).join(", ")}
      leading={<View style={styles.box}>{art}</View>}
      trailing={note ? <AppText variant="headNote" tone={note.tone} numberOfLines={1} style={styles.note}>{note.label}</AppText> : undefined} />
  );
}

/** One thing on its own card: the next reward (09), what opens a backdrop (19). */
export function GearCard({ art, title, detail, note, height, onPress, testID, accessibilityLabel, stacked = false, children }: {
  art?: ReactNode; title: string; detail: string; note?: string; height: number; onPress?: () => void; testID?: string; accessibilityLabel?: string;
  /** Large text sizes: the note under the words instead of beside them. */
  stacked?: boolean;
  children?: ReactNode;
}) {
  const place = usePlaceTheme();
  const noted = note ? <AppText variant="cutoffValue" tone="textAccent">{note}</AppText> : null;
  return (
    <Tap testID={testID} disabled={!onPress} accessibilityRole={onPress ? "button" : "text"}
      accessibilityLabel={accessibilityLabel ?? [title, detail.replaceAll("  ·  ", ", "), note].filter(Boolean).join(", ")}
      onPress={() => {
        haptics.selection();
        onPress?.();
      }}
      style={[styles.card, { minHeight: height, backgroundColor: place?.surface }]}>
      {art ? <View style={styles.cardArt}>{art}</View> : null}
      <View style={styles.words}>
        <AppText variant="noteTitle">{title}</AppText>
        <AppText variant="stripLine" tone="textSecondary">{detail}</AppText>
        {stacked ? noted : null}
        {children}
      </View>
      {stacked ? null : noted}
      {onPress ? <Icon name="chevronRight" size={18} color={place?.textSecondary ?? color.textSecondary} /> : null}
    </Tap>
  );
}

const styles = StyleSheet.create({
  box: { width: 46, height: 46, alignItems: "center", justifyContent: "center" },
  note: { marginRight: 8 },
  card: { borderRadius: 16, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 8 },
  cardArt: { minWidth: 63, marginVertical: -4, alignItems: "center" },
  words: { flex: 1, gap: 1 },
});
