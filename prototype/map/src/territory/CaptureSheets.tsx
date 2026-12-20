// MAP-24, the one-time first-capture explanation. Tapping territory opens its owner's profile
// (design/journeys T01–T04), not a panel on the Map.
import { Modal, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, Button, InfoLine, color, layout, radius } from "../ui";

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
