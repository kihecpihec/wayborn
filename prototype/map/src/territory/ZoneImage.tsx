// A captured zone drawn as pixel blocks from the confirmed cell union (ACT-01 thumbnail). Made on the
// device from the player's own data: no image file or URL exists, and no route or endpoint is drawn.
import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { color, radius } from "../ui";
import { zoneBlocks } from "./overlay";

const COLUMNS = 32;
const ROWS = 12;

export function ZoneImage({ cells, label, compact = false }: { cells: readonly string[]; label: string; compact?: boolean }) {
  const rows = useMemo(() => zoneBlocks(cells, COLUMNS, ROWS), [cells]);
  return (
    <View style={[styles.image, compact && styles.compact]} accessible accessibilityRole="image" accessibilityLabel={label} testID="zone-image">
      {rows.map((row, y) => (
        <View key={y} style={styles.row}>
          {row.map((filled, x) => (
            <View key={x} style={[styles.block, filled && styles.filled]} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  image: { aspectRatio: COLUMNS / ROWS, borderRadius: radius.tile, overflow: "hidden", backgroundColor: color.backgroundDeep },
  // The result sheet cannot scroll, so its picture stays small.
  compact: { width: "52%", alignSelf: "center" },
  row: { flex: 1, flexDirection: "row" },
  block: { flex: 1 },
  filled: { backgroundColor: color.success },
});

/** A shared card's shape: the same blocks as ZoneImage from the server's silhouette (no cells, no place). */
export function SilhouetteImage({ rows, label }: { rows: readonly (readonly boolean[])[]; label: string }) {
  return (
    <View style={styles.image} accessible accessibilityRole="image" accessibilityLabel={label} testID="silhouette-image">
      {rows.map((row, y) => (
        <View key={y} style={styles.row}>
          {row.map((filled, x) => (
            <View key={x} style={[styles.block, filled && styles.filled]} />
          ))}
        </View>
      ))}
    </View>
  );
}
