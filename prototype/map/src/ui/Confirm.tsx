// Confirmations (design/journeys 70 "Finish adventure?", M09 "Discard adventure?"): a centred alert.
// iOS and Android show the system alert; the web build used in development and browser tests has
// none, so ConfirmHost draws the frame there.
// While a confirmation is open nothing behind it can be used, including the tabs (D17).
import { useEffect, useState } from "react";
import { Alert, Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { AppText } from "./AppText";
import { color, journeys } from "./tokens";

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
    if (Platform.OS === "ios" || Platform.OS === "android") {
      Alert.alert(
        request.title,
        request.message,
        [
          { text: request.cancelLabel, style: "cancel", onPress: () => resolve(false) },
          { text: request.confirmLabel, style: request.destructive ? "destructive" : "default", onPress: () => resolve(true) },
        ],
        { cancelable: true, onDismiss: () => resolve(false), userInterfaceStyle: "dark" },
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
        <View style={styles.card} accessibilityRole="alert">
          <AppText variant="dialogTitle" align="center" accessibilityRole="header" style={styles.title}>
            {pending.title}
          </AppText>
          <View style={styles.message}>
            <AppText variant="explanation" tone="textSecondary" align="center" style={styles.messageText}>
              {pending.message}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => close(true)}
            style={({ pressed }) => [styles.confirm, pending.destructive && styles.destructive, pressed && styles.pressed]}
          >
            <AppText variant="primaryButton" tone={pending.destructive ? "textPrimary" : "textOnGold"} align="center" chrome>
              {pending.confirmLabel}
            </AppText>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => close(false)} style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}>
            <AppText variant="rowTitle" align="center" chrome>
              {pending.cancelLabel}
            </AppText>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

// design/journeys 70 and M09: a 334 pt card (24 pt corners) over a 77% deep scrim; the title at 21,
// the message centred in 62 to 144, the button at 162 and the cancel action at 221.
const styles = StyleSheet.create({
  scrim: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 28, paddingBottom: 24, backgroundColor: journeys.scrim },
  card: { alignSelf: "stretch", maxWidth: 334, borderRadius: 24, paddingTop: 21, paddingHorizontal: 18, paddingBottom: 17, backgroundColor: color.surfaceSecondaryAction },
  title: { minHeight: 39, lineHeight: 39, marginHorizontal: -4 },
  message: { minHeight: 82, justifyContent: "center", marginTop: 2, paddingHorizontal: 4 },
  messageText: { lineHeight: 18 },
  confirm: { minHeight: 54, marginTop: 18, borderRadius: 17, justifyContent: "center", paddingHorizontal: 16, backgroundColor: color.actionPrimary },
  destructive: { backgroundColor: journeys.dangerFill },
  cancel: { minHeight: 54, marginTop: 5, justifyContent: "center" },
  pressed: { opacity: 0.82 },
});
