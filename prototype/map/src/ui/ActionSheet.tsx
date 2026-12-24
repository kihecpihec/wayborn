// The action sheet of design/journeys U07, U08 and E11: a sheet from the bottom with a handle, a display title, ruled
// rows (a 20 pt icon and a Signika Bold 16 label, destructive ones in the danger colour) and Cancel. Tapping outside,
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
import { usePlaceTheme } from "./placeTheme";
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
  // design/places guild 08 to 10: a place with its own sheets also has rows 53 pt apart and a filled close button.
  const place = usePlaceTheme();
  const own = place?.sheet;
  return (
    <SheetModal open={open} scrim={own?.scrim ?? journeys.actionSheetScrim} onRequestClose={onClose} onDismiss={onClose}>
      {(sheet) => (
        <>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
          <Animated.View style={[styles.sheet, { paddingBottom: Math.max(bottom, 34) + (own ? 0 : 23) }, own && { backgroundColor: own.background }, sheet.style]} accessibilityViewIsModal testID={testID}>
            <View {...sheet.handlers} style={styles.grip}>
              <View style={[styles.handle, own && { backgroundColor: own.handle }]} />
            </View>
            <AppText variant="figure" align="center" accessibilityRole="header" numberOfLines={1} style={styles.title}>{title}</AppText>
            {children}
            <View style={[styles.rows, own && styles.placeRows, rowsStyle]} accessibilityRole="menu">
              {actions.map((action, i) => (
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
                  style={[styles.row, own && styles.placeRow]}
                >
                  {action.icon ? (
                    <View style={[styles.icon, own && styles.placeIcon]}>
                      <Icon name={action.icon} size={own ? 22 : 20} color={action.destructive ? color.danger : own ? place.icon : color.textSecondary} />
                    </View>
                  ) : (
                    <View style={styles.plain} />
                  )}
                  <AppText variant={own ? "choiceTitle" : "rewardTitle"} tone={action.destructive ? "textDanger" : "textPrimary"} numberOfLines={1} style={[styles.label, own && styles.placeLabel]}>
                    {action.label}
                  </AppText>
                  {own ? i < actions.length - 1 && <View style={[styles.placeRule, { backgroundColor: place.separator }]} /> : <View style={styles.rule} />}
                </Tap>
              ))}
            </View>
            {footer}
            <Tap accessibilityRole="button" onPress={onClose} style={[styles.cancel, own && [styles.placeCancel, { backgroundColor: place.button }], closeStyle]}>
              <AppText variant={own ? "secondaryButton" : "textAction"} align="center">{closeLabel}</AppText>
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
  // From the sheet's top: rows from 76, 53 apart, 38 pt in; the close button 12 under them, 50 high, 34 above the edge.
  placeRows: { marginTop: 9 },
  placeRow: { height: 53, alignItems: "center" },
  placeIcon: { width: 38, height: 22, paddingLeft: 0 },
  placeLabel: { lineHeight: 22 },
  placeRule: { position: "absolute", left: 38, right: 0, bottom: 0, height: 1 },
  placeCancel: { minHeight: 50, borderRadius: 14, marginTop: 11 },
});
