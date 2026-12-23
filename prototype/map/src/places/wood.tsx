// The wooden board up close, for one note (design/places goals 12 to 19).
import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { AppText, Icon, color, places, type IconName, type PaperKind } from "../ui";
import { EDGE_WIDTH, Paper } from "./Paper";
import type { PlaceArt } from "./PlaceScreen";

export const woodArt: PlaceArt = { source: require("../../assets/places/goals/wood.png"), width: 390, height: 846, above: places.woodTop };

/** The gold action on wood has the ink outline of the board's own buttons. */
export const onWood = { borderWidth: 2, borderColor: places.ink } as const;

/** One large paper, 24 pt from the edges, with its text 24 in. */
export function Sheet({ kind, pinned = true, style, contentStyle, children }: {
  kind: PaperKind; pinned?: boolean; style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle>; children: ReactNode;
}) {
  return (
    <Paper kind={kind} pinned={pinned} style={[styles.sheet, style]}>
      <View style={[styles.content, contentStyle]}>{children}</View>
    </Paper>
  );
}

export const PaperRule = ({ style }: { style?: StyleProp<ViewStyle> }) => <View style={[styles.rule, style]} />;

/** Two figures side by side: "+60 XP" and "+18 Coins". */
export function PaperFigures({ items }: { items: readonly { value: string; label: string; testID?: string }[] }) {
  return (
    <View style={styles.figures}>
      {items.map(({ value, label, testID }) => (
        <View key={label} style={styles.figure} accessible accessibilityLabel={`${label}: ${value}`} testID={testID}>
          <AppText variant="sheetFigure" tone="textInk" align="center">{value}</AppText>
          <AppText variant="stripLine" tone="textInkSoft" align="center">{label}</AppText>
        </View>
      ))}
    </View>
  );
}

/** "Finish by | Thu 01:00". */
export function PaperFact({ label, value, height = 46 }: { label: string; value: string; height?: number }) {
  return (
    <View style={[styles.fact, { minHeight: height }]} accessible accessibilityLabel={`${label} ${value}`}>
      <AppText variant="sheetRow" tone="textInkSoft" style={styles.grow}>{label}</AppText>
      <AppText variant="sheetRowStrong" tone="textInk">{value}</AppText>
    </View>
  );
}

export function PaperLine({ icon, tint = color.textInk, text }: { icon: IconName; tint?: string; text: string }) {
  return (
    <View style={styles.line}>
      <Icon name={icon} size={18} color={tint} />
      <AppText variant="stripLine" tone="textInkSoft" style={styles.grow}>{text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  // One rule for every phone: the paper starts 24 in and its shadow ends 18 from the right edge, as drawn.
  sheet: { alignSelf: "center", width: "100%", maxWidth: EDGE_WIDTH },
  content: { flexGrow: 1, paddingHorizontal: 24 },
  rule: { height: 1, backgroundColor: places.rule },
  figures: { flexDirection: "row", gap: 2 },
  figure: { flex: 1, gap: 1 },
  fact: { flexDirection: "row", alignItems: "center", gap: 12 },
  grow: { flex: 1 },
  line: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 24 },
});
