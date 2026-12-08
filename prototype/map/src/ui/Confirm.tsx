// Native confirmations (M2-05 "Finish this adventure?", discard confirmations on M2-08 and
// M2-14). iOS shows the system action sheet, Android the system alert. The web build used in
// development and browser tests has neither, so ConfirmHost draws the same sheet there.
// While a confirmation is open nothing behind it can be used, including the tabs (D17).
import React, { useEffect, useState } from "react";
import { ActionSheetIOS, Alert, Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { AppText } from "./AppText";
import { color, radius } from "./tokens";

export type ConfirmRequest = {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Red confirm action (discard). Otherwise the confirm action is the gold accent. */
  destructive?: boolean;
};

type Pending = ConfirmRequest & { resolve: (confirmed: boolean) => void };
let show: ((request: Pending) => void) | null = null;

/** Resolves true only when the player picks the confirm action. */
export function confirmAction(request: ConfirmRequest): Promise<boolean> {
  return new Promise((resolve) => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: request.title,
          message: request.message,
          options: [request.confirmLabel, request.cancelLabel],
          cancelButtonIndex: 1,
          destructiveButtonIndex: request.destructive ? 0 : undefined,
          tintColor: request.destructive ? undefined : color.accent,
          userInterfaceStyle: "dark",
        },
        (index) => resolve(index === 0),
      );
    } else if (Platform.OS === "android") {
      Alert.alert(
        request.title,
        request.message,
        [
          { text: request.cancelLabel, style: "cancel", onPress: () => resolve(false) },
          { text: request.confirmLabel, style: request.destructive ? "destructive" : "default", onPress: () => resolve(true) },
        ],
        { cancelable: true, onDismiss: () => resolve(false) },
      );
    } else if (show) show({ ...request, resolve });
    else resolve(false);
  });
}

/** Mount once above the tabs. Renders only on web, where there is no system sheet. */
export function ConfirmHost() {
  const [pending, setPending] = useState<Pending | null>(null);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    show = setPending;
    return () => {
      show = null;
    };
  }, []);
  if (!pending) return null;
  const close = (confirmed: boolean) => {
    setPending(null);
    pending.resolve(confirmed);
  };
  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => close(false)}>
      <View style={styles.scrim} testID="confirm-sheet">
        <View style={styles.group} accessibilityRole="alert">
          <View style={styles.head}>
            <AppText variant="noticeTitle" tone="textSecondary" align="center">
              {pending.title}
            </AppText>
            <AppText variant="subtitle" tone="textSecondary" align="center">
              {pending.message}
            </AppText>
          </View>
          <Pressable accessibilityRole="button" onPress={() => close(true)} style={styles.option}>
            <AppText variant="primaryButton" tone={pending.destructive ? "textDanger" : "textAccent"} align="center">
              {pending.confirmLabel}
            </AppText>
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" onPress={() => close(false)} style={[styles.group, styles.option]}>
          <AppText variant="primaryButton" align="center">
            {pending.cancelLabel}
          </AppText>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, justifyContent: "flex-end", padding: 10, paddingBottom: 24, gap: 8, backgroundColor: "#0a122480" },
  group: { borderRadius: radius.tile + 2, backgroundColor: color.surfaceCard, overflow: "hidden" },
  head: { padding: 16, gap: 6, borderBottomWidth: 1, borderBottomColor: color.separator },
  option: { minHeight: 56, justifyContent: "center", paddingHorizontal: 16 },
});
