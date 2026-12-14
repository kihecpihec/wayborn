// A captured zone drawn as pixel blocks from the confirmed cell union (ACT-01 thumbnail). Made on the
// device from the player's own data: no image file or URL exists, and no route or endpoint is drawn.
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { color, radius } from "../ui";
import { zoneBlocks } from "./overlay";

const COLUMNS = 32;
const ROWS = 12;

export function ZoneImage({ cells, label, compact = false }: { cells: readonly string[]; label: string; compact?: boolean }) {
  const rows = useMemo(() => zoneBlocks(cells, COLUMNS, ROWS), [cells]);
  return <SilhouetteImage rows={rows} label={label} compact={compact} testID="zone-image" />;
}

export function SilhouetteImage({ rows, label, compact, testID = "silhouette-image" }: {
  rows: readonly (readonly boolean[])[]; label: string; compact?: boolean; testID?: string;
}) {
  return (
    <View style={[styles.image, compact && styles.compact]} accessible accessibilityRole="image" accessibilityLabel={label} testID={testID}>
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
  row: { flex: 1, flexDirection: "row" },
  filled: { backgroundColor: color.success },
});
