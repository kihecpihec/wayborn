// The action sheet of design/journeys U07, U08 and E11: a sheet from the bottom with a handle, a display title, ruled
// rows (a 20 pt icon and an Inter Bold 16 label, destructive ones in the danger colour) and Cancel. Tapping outside,
// Cancel or the system back gesture closes it without acting. Guild options 02, 03: optional content under the title
// (the About sheet), rows without icons (report reasons), a footer note and a "Done" close.
import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "./AppText";
import { haptics } from "./haptics";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { color, journeys } from "./tokens";

export type SheetAction = { label: string; icon?: IconName; destructive?: boolean; onPress: () => void; testID?: string };

export function ActionSheet({ title, actions, open, onClose, testID, children, footer, closeLabel = "Cancel", closeStyle, rowsStyle }: {
  title: string;
  actions: readonly SheetAction[];
  open: boolean;
  onClose: () => void;
  testID?: string;
  /** Shown between the title and the rows. */
  children?: ReactNode;
  /** Shown between the rows and the close action. */
  footer?: ReactNode;
  closeLabel?: string;
  closeStyle?: StyleProp<ViewStyle>;
  rowsStyle?: StyleProp<ViewStyle>;
}) {
  const bottom = useSafeAreaInsets().bottom;
  return (
    <Modal transparent visible={open} animationType="fade" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
        <View style={[styles.sheet, { paddingBottom: Math.max(bottom, 34) + 23 }]} accessibilityViewIsModal testID={testID}>
          <View style={styles.handle} />
          <AppText variant="figure" align="center" accessibilityRole="header" numberOfLines={1} style={styles.title}>{title}</AppText>
          {children}
          <View style={[styles.rows, rowsStyle]} accessibilityRole="menu">
            {actions.map((action) => (
              <Pressable
                key={action.label}
                testID={action.testID}
                accessibilityRole="menuitem"
                accessibilityLabel={action.label}
                onPress={() => {
                  haptics.selection();
                  onClose();
                  action.onPress();
                }}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                {action.icon ? (
                  <View style={styles.icon}>
                    <Icon name={action.icon} size={20} color={action.destructive ? color.danger : color.textSecondary} />
                  </View>
                ) : (
                  <View style={styles.plain} />
                )}
                <AppText variant="rewardTitle" tone={action.destructive ? "textDanger" : "textPrimary"} numberOfLines={1} style={styles.label}>
                  {action.label}
                </AppText>
                <View style={styles.rule} />
              </Pressable>
            ))}
          </View>
          {footer}
          <Pressable accessibilityRole="button" onPress={onClose} style={({ pressed }) => [styles.cancel, closeStyle, pressed && styles.pressed]}>
            <AppText variant="textAction" align="center">{closeLabel}</AppText>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

// design/journeys U07, U08 (from the sheet's top): the handle at 10, the title 34 (39 tall), rows from 98 (55 pt with a
// rule under, 61 apart), Cancel 20 under the last rule, then the home indicator's inset and 23 pt.
const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end", backgroundColor: journeys.actionSheetScrim },
  sheet: { backgroundColor: journeys.actionSheet, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20 },
  handle: { alignSelf: "center", marginTop: 10, width: 42, height: 5, borderRadius: 4, backgroundColor: journeys.dragHandle },
  title: { marginTop: 19, lineHeight: 39 },
  rows: { marginTop: 25 },
  row: { flexDirection: "row", alignItems: "flex-start", height: 61 },
  icon: { width: 49, height: 55, paddingLeft: 10, justifyContent: "center" },
  // Guild options 03: a reason without an icon starts 10 pt in.
  plain: { width: 10, height: 55 },
  label: { flex: 1, lineHeight: 55 },
  rule: { position: "absolute", left: 0, right: 0, top: 56, height: 1, backgroundColor: journeys.rule },
  cancel: { minHeight: 44, justifyContent: "center", marginTop: 15 },
  pressed: { opacity: 0.82 },
});
