// The action sheet of design/journeys U07, U08 and E11: a sheet from the bottom with a handle, a display title, ruled
// rows (a 20 pt icon and an Inter Bold 16 label, destructive ones in the danger colour) and Cancel. Tapping outside,
// Cancel or the system back gesture closes it without acting. Guild options 02, 03: optional content under the title
// (the About sheet), rows without icons (report reasons), a footer note and a "Done" close.
import type { ReactNode } from "react";
import { Animated, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "./AppText";
import { Tap } from "./motion";
import { SheetModal } from "./SheetModal";
import { haptics } from "./haptics";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { color, journeys } from "./tokens";

export type SheetAction = { label: string; icon?: IconName; destructive?: boolean; onPress: () => void; testID?: string };

type ActionSheetProps = {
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
};

export function ActionSheet({ title, actions, open, onClose, testID, children, footer, closeLabel = "Cancel", closeStyle, rowsStyle }: ActionSheetProps) {
  const bottom = useSafeAreaInsets().bottom;
  return (
    <SheetModal open={open} scrim={journeys.actionSheetScrim} onRequestClose={onClose} onDismiss={onClose}>
      {(sheet) => (
        <>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
          <Animated.View style={[styles.sheet, { paddingBottom: Math.max(bottom, 34) + 23 }, sheet.style]} accessibilityViewIsModal testID={testID}>
            <View {...sheet.handlers} style={styles.grip}>
              <View style={styles.handle} />
            </View>
            <AppText variant="figure" align="center" accessibilityRole="header" numberOfLines={1} style={styles.title}>{title}</AppText>
            {children}
            <View style={[styles.rows, rowsStyle]} accessibilityRole="menu">
              {actions.map((action) => (
                <Tap
                  key={action.label}
                  testID={action.testID}
                  accessibilityRole="menuitem"
                  accessibilityLabel={action.label}
                  onPress={() => {
                    haptics.selection();
                    onClose();
                    action.onPress();
                  }}
                  style={styles.row}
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
                </Tap>
              ))}
            </View>
            {footer}
            <Tap accessibilityRole="button" onPress={onClose} style={[styles.cancel, closeStyle]}>
              <AppText variant="textAction" align="center">{closeLabel}</AppText>
            </Tap>
          </Animated.View>
        </>
      )}
    </SheetModal>
  );
}

// design/journeys U07, U08 (from the sheet's top): the handle at 10, the title 34 (39 tall), rows from 98 (55 pt with a
// rule under, 61 apart), Cancel 20 under the last rule, then the home indicator's inset and 23 pt.
const styles = StyleSheet.create({
  sheet: { backgroundColor: journeys.actionSheet, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20 },
  // The handle at 10, 5 pt tall, in a 34 pt strip to drag that ends where the title starts.
  grip: { height: 34, paddingTop: 10, alignItems: "center", marginHorizontal: -20, userSelect: "none" },
  handle: { width: 42, height: 5, borderRadius: 4, backgroundColor: journeys.dragHandle },
  title: { lineHeight: 39 },
  rows: { marginTop: 25 },
  row: { flexDirection: "row", alignItems: "flex-start", height: 61 },
  icon: { width: 49, height: 55, paddingLeft: 10, justifyContent: "center" },
  // Guild options 03: a reason without an icon starts 10 pt in.
  plain: { width: 10, height: 55 },
  label: { flex: 1, lineHeight: 55 },
  rule: { position: "absolute", left: 0, right: 0, top: 56, height: 1, backgroundColor: journeys.rule },
  cancel: { minHeight: 44, justifyContent: "center", marginTop: 15 },
});
