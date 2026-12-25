// Confirmations (design/journeys 70 "Finish adventure?", M09 "Discard adventure?"): a centred alert.
// iOS and Android show the system alert; the web build used in development and browser tests has
// none, so ConfirmHost draws the frame there. The Map's own questions, "Finish adventure?" and "Really throw it away?", are
// asked by the player's character with the Map's symbols on every platform (design/places map 10, 34).
// While a confirmation is open nothing behind it can be used, including the tabs (D17).
import { useEffect, useRef, useState } from "react";
import { Alert, Modal, Platform, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { AppText } from "./AppText";
import { Tap } from "./motion";
import { MapSymbol, SymbolRow } from "./MapArt";
import { MapTalk } from "./WorldMap";
import { color, journeys, places } from "./tokens";

export type ConfirmRequest = {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Red confirm action (discard). Otherwise the confirm action is the gold accent. */
  destructive?: boolean;
  /**
   * Asked on the Map by this face instead of the system alert, its symbols `bottom` pt over the window's lower edge. Only from
   * the tabs: a phone can't show it over a pushed modal. `evening` darkens the Map; a paused one is dark already.
   */
  onMap?: { face: ImageSourcePropType; bottom: number; evening: boolean };
};

type Pending = ConfirmRequest & { resolve: (confirmed: boolean) => void };
let show: ((request: Pending) => void) | null = null;

/** Resolves true only when the player picks the confirm action. */
export function confirmAction(request: ConfirmRequest): Promise<boolean> {
  return new Promise((resolve) => {
    if (!request.onMap && (Platform.OS === "ios" || Platform.OS === "android")) {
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

/** Mount once above the tabs. */
export function ConfirmHost() {
  const [pending, setPending] = useState<Pending | null>(null);
  // iOS refuses to open the next screen while this one is still leaving, so the answer waits until it is gone.
  const answer = useRef<(() => void) | null>(null);
  const settle = () => {
    answer.current?.();
    answer.current = null;
  };
  useEffect(() => {
    show = setPending;
    return () => {
      show = null;
    };
  }, []);
  const [open, setOpen] = useState(false);
  const [asked, setAsked] = useState<Pending | null>(null);
  if (asked !== pending) {
    setAsked(pending);
    setOpen(!!pending);
  }
  if (!pending) return null;
  const close = (confirmed: boolean) => {
    if (!open) return;
    if (Platform.OS !== "ios") {
      setPending(null);
      pending.resolve(confirmed);
      return;
    }
    answer.current = () => {
      setPending(null);
      pending.resolve(confirmed);
    };
    setOpen(false);
    // In case the system never reports it.
    setTimeout(settle, 700);
  };
  if (pending.onMap)
    return (
      <Modal transparent visible={open} animationType="fade" onRequestClose={() => close(false)} onDismiss={settle}>
        <View style={[styles.over, pending.onMap.evening && styles.evening, { paddingBottom: pending.onMap.bottom }]} testID="confirm-sheet" accessibilityViewIsModal>
          <MapTalk big alert face={pending.onMap.face} title={pending.title} body={pending.message} />
          <SymbolRow style={styles.symbols}>
            <MapSymbol symbol="cross" label={pending.cancelLabel} onPress={() => close(false)} />
            <MapSymbol symbol={pending.destructive ? "trash" : "check"} label={pending.confirmLabel} onPress={() => close(true)} />
          </SymbolRow>
        </View>
      </Modal>
    );
  return (
    <Modal transparent visible={open} animationType="fade" onRequestClose={() => close(false)} onDismiss={settle}>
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
          <Tap
            accessibilityRole="button"
            onPress={() => close(true)}
            style={[styles.confirm, pending.destructive && styles.destructive]}
          >
            <AppText variant="primaryButton" tone={pending.destructive ? "textPrimary" : "textOnGold"} align="center" chrome>
              {pending.confirmLabel}
            </AppText>
          </Tap>
          <Tap accessibilityRole="button" onPress={() => close(false)} style={styles.cancel}>
            <AppText variant="rowTitle" align="center" chrome>
              {pending.cancelLabel}
            </AppText>
          </Tap>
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
  // design/places map 10: over the Map in the evening, where its own symbols stood.
  over: { flex: 1, justifyContent: "flex-end", paddingHorizontal: 12 },
  evening: { backgroundColor: places.map.veil },
  symbols: { height: 80, marginTop: 8 },
  title: { minHeight: 39, lineHeight: 39, marginHorizontal: -4 },
  message: { minHeight: 82, justifyContent: "center", marginTop: 2, paddingHorizontal: 4 },
  messageText: { lineHeight: 18 },
  confirm: { minHeight: 54, marginTop: 18, borderRadius: 17, justifyContent: "center", paddingHorizontal: 16, backgroundColor: color.actionPrimary },
  destructive: { backgroundColor: journeys.dangerFill },
  cancel: { minHeight: 54, marginTop: 5, justifyContent: "center" },
});
