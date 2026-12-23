// A captured zone drawn as pixel blocks from the confirmed cell union (ACT-01 thumbnail). Made on the
// device from the player's own data: no image file or URL exists, and no route or endpoint is drawn.
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { color, radius, usePlaceTheme } from "../ui";
import { zoneBlocks } from "./overlay";

const COLUMNS = 32;
const CARD_COLUMNS = 28;
const ROWS = 12;

/**
 * `card`: the 350 × 151 silhouette at the top of a confirmed adventure (design/journeys 29),
 * 28 × 12 square blocks of about 12.5 pt.
 */
export function ZoneImage({ cells, label, compact = false, card = false, grid, height, testID = "zone-image" }: {
  cells: readonly string[]; label: string; compact?: boolean; card?: boolean;
  /** A card with its own block grid and height (design/journeys J05: 24 × 14 blocks in 350 × 200). */
  grid?: { columns: number; rows: number }; height?: number; testID?: string;
}) {
  const columns = grid?.columns ?? (card ? CARD_COLUMNS : COLUMNS);
  const count = grid?.rows ?? ROWS;
  const rows = useMemo(() => zoneBlocks(cells, columns, count), [cells, columns, count]);
  return <SilhouetteImage rows={rows} label={label} compact={compact} card={card} height={height} testID={testID} />;
}

function SilhouetteImage({ rows, label, compact, card, height, testID = "silhouette-image" }: {
  rows: readonly (readonly boolean[])[]; label: string; compact?: boolean; card?: boolean;
  /** A card's height when it differs from the result card's 151 (design/journeys 33: 143). */
  height?: number; testID?: string;
}) {
  const place = usePlaceTheme();
  return (
    <View style={[styles.image, place?.well ? { backgroundColor: place.surface } : null, compact && styles.compact, card && styles.card, card && height ? { height } : null]} accessible accessibilityRole="image" accessibilityLabel={label} testID={testID}>
      {rows.map((row, y) => {
        const runs = [];
        for (let start = 0; start < row.length;) {
          let end = start + 1;
          while (end < row.length && row[start] === row[end]) end++;
          runs.push(<View key={start} style={[{flex: end - start}, row[start] && styles.filled]} />);
          start = end;
        }
        return <View key={y} style={styles.row}>{runs}</View>;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  image: { aspectRatio: COLUMNS / ROWS, borderRadius: radius.tile, overflow: "hidden", backgroundColor: color.backgroundDeep },
  compact: { width: "52%", alignSelf: "center" },
  card: { aspectRatio: undefined, height: 151, borderRadius: 17 },
  row: { flex: 1, flexDirection: "row" },
  filled: { backgroundColor: color.success },
});
