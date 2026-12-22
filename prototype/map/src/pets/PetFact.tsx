// design/pets 01 and 04: an icon, a fact and its value in a 51 pt row, ruled from the label.
import { StyleSheet, View } from "react-native";
import { AppText, Icon, color, type IconName } from "../ui";

export function PetFact({ icon, label, value, quiet = false, last = false, testID }: {
  icon: IconName; label: string; value: string; quiet?: boolean; last?: boolean; testID?: string;
}) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}, ${value}`} testID={testID}>
      <View style={styles.icon}>
        <Icon name={icon} size={22} color={color.textSecondary} />
      </View>
      <View style={[styles.text, !last && styles.ruled]}>
        <AppText variant="rowTitle" style={styles.grow}>{label}</AppText>
        <AppText variant="rowTitle" tone={quiet ? "textSecondary" : "textPrimary"}>{value}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 51, flexDirection: "row", alignItems: "stretch", paddingLeft: 4 },
  icon: { width: 38, justifyContent: "center" },
  text: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingRight: 2, borderBottomWidth: 1, borderBottomColor: "transparent" },
  ruled: { borderBottomColor: color.separator },
  grow: { flex: 1 },
});
