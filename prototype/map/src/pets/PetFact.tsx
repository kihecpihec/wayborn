// design/pets 01 and 04: an icon, a fact and its value in a 51 pt row, ruled from the label. In the meadow (design/places
// profile 23) the rows are 47 pt and start at the margin.
import { StyleSheet, View } from "react-native";
import { AppText, Icon, color, usePlaceTheme, type IconName } from "../ui";

export function PetFact({ icon, label, value, quiet = false, last = false, testID }: {
  icon: IconName; label: string; value: string; quiet?: boolean; last?: boolean; testID?: string;
}) {
  const place = usePlaceTheme();
  return (
    <View style={[styles.row, place && styles.placed]} accessible accessibilityLabel={`${label}, ${value}`} testID={testID}>
      <View style={[styles.icon, place && styles.iconPlaced]}>
        <Icon name={icon} size={place ? 21 : 22} color={place?.rowIcon ?? color.textSecondary} />
      </View>
      <View style={[styles.text, !last && styles.ruled, !last && place && { borderBottomColor: place.separator }]}>
        <AppText variant="rowTitle" style={styles.grow}>{label}</AppText>
        <AppText variant="rowTitle" tone={quiet ? "textSecondary" : "textPrimary"}>{value}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 51, flexDirection: "row", alignItems: "stretch", paddingLeft: 4 },
  placed: { minHeight: 47, paddingLeft: 0 },
  icon: { width: 38, justifyContent: "center" },
  iconPlaced: { width: 35 },
  text: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingRight: 2, borderBottomWidth: 1, borderBottomColor: "transparent" },
  ruled: { borderBottomColor: color.separator },
  grow: { flex: 1 },
});
