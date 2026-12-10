// MAP-04 / MAP-09 territory detail (a floating panel on the Map) and MAP-24, the one-time first-capture
// explanation. A rival's detail shows only what lies inside the viewer's revealed map: never the zone's
// full size, a hidden share or a capture time.
import React from "react";
import { Modal, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatArea } from "../progressDisplay";
import { AdventurePanel, AppText, Button, InfoLine, color, layout, radius } from "../ui";
import type { TerritoryDetail } from "./overlay";

const day = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export function TerritoryPanel({ detail, onClose }: { detail: TerritoryDetail; onClose: () => void }) {
  return (
    <AdventurePanel
      testID="territory-detail"
      title={detail.mine ? "Your territory" : `${detail.name}'s territory`}
      subtitle={detail.mine ? "Held by you" : `Held by ${detail.name} · rival`}
      stats={
        detail.mine
          ? [
              { value: formatArea(detail.areaM2), label: "Area held" },
              ...(detail.since ? [{ value: day(detail.since), label: "Last capture" }] : []),
            ]
          : [{ value: formatArea(detail.areaM2), label: "Visible to you" }]
      }
      info={
        detail.mine
          ? { icon: "compass", text: "Revealed for good. Ownership can change hands." }
          : { icon: "fogHidden", text: "Only the part on your revealed map. Close a loop to capture what it encloses." }
      }
    >
      <Button variant="secondary" label="Close" icon="close" onPress={onClose} />
    </AdventurePanel>
  );
}

export function FirstCaptureSheet({ name, onDone }: { name: string; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent visible animationType="slide" onRequestClose={onDone}>
      <View style={styles.scrim}>
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]} testID="first-capture">
          <AppText variant="title" accessibilityRole="header">
            Your new territory
          </AppText>
          <InfoLine icon="flag" text={`Players who have revealed this area see it as yours, under your username ${name}.`} />
          <InfoLine icon="show" text="Discovery is permanent. Captured ground stays revealed, even if you lose it." />
          <InfoLine icon="alert" text="Rivals can close loops here too. Only the part they overlap changes owner." />
          <Button label="Got it" icon="check" onPress={onDone} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, justifyContent: "flex-end", backgroundColor: "#0a122480" },
  sheet: {
    gap: 18,
    paddingHorizontal: layout.screenMargin,
    paddingTop: 26,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: color.surfaceSheet,
  },
});
