// A Modal whose content is a sheet over a dimmed screen: the dimming fades and only the sheet rises (useSheet).
import { useState, type ReactNode } from "react";
import { Animated, Modal, Platform, StyleSheet, View, useWindowDimensions } from "react-native";
import { useSheet } from "./motion";
import { useReduceMotion } from "./reduceMotion";

type SheetMotion = ReturnType<typeof useSheet>;
type SheetModalProps = {
  open: boolean;
  /** The colour over the screen behind. */
  scrim: string;
  onRequestClose: () => void;
  /** Lets the handle be dragged down to close it. */
  onDismiss?: () => void;
  /** Draws the sheet; it puts `style` on the part that rises and `handlers` on its handle. */
  children: (sheet: SheetMotion) => ReactNode;
};

export function SheetModal({ open, onRequestClose, ...content }: SheetModalProps) {
  const reduce = useReduceMotion();
  // iOS presents a Modal well after its content mounts, so a sheet that rose on mounting would already be up.
  // There it is presented at once, still off screen, and rises when the system says it is showing; the system's
  // own fade is used only to take it away.
  const waits = Platform.OS === "ios" && !reduce;
  const [showing, setShowing] = useState(false);
  const [was, setWas] = useState(open);
  if (was !== open) {
    setWas(open);
    if (open) setShowing(false);
  }
  return (
    <Modal transparent visible={open} animationType={waits && !showing ? "none" : "fade"} onShow={() => setShowing(true)} onRequestClose={onRequestClose}>
      <Content {...content} ready={!waits || showing} />
    </Modal>
  );
}

function Content({ scrim, onDismiss, children, ready }: Pick<SheetModalProps, "scrim" | "onDismiss" | "children"> & { ready: boolean }) {
  // From a whole screen below, so that a tall sheet starts out of sight too.
  const { height } = useWindowDimensions();
  const [from] = useState(height);
  const sheet = useSheet({ from, onDismiss, ready });
  return (
    <View style={styles.root}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: scrim, opacity: sheet.up }]} />
      {children(sheet)}
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, justifyContent: "flex-end" } });
