// How do you travel? (design/places onboarding 03, 21): the three ways side by side, or one under the other at large text.
import { StyleSheet, View } from "react-native";
import { defaultModeFor, type Specialization } from "../activityMode";
import { useLargeText } from "../places/PlaceScreen";
import { TRAVEL_CHOICES } from "../specialization/choices";
import { AppText, ModeArt, Tap, color, haptics, places } from "../ui";

export function TravelTiles({ value, onChange, disabled }: { value: Specialization; onChange: (next: Specialization) => void; disabled?: boolean }) {
  const large = useLargeText();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="How do you travel?" style={large ? styles.stack : styles.side}>
      {TRAVEL_CHOICES.map((option) => {
        const active = option.value === value;
        return (
          <Tap
            key={option.value}
            accessibilityRole="radio"
            aria-checked={active}
            accessibilityState={{ checked: active, disabled }}
            accessibilityLabel={option.label}
            disabled={disabled}
            press="card"
            onPress={() => {
              if (!active) haptics.selection();
              onChange(option.value);
            }}
            style={[large ? styles.row : styles.tile, { backgroundColor: active ? places.road.chosen : places.road.tile, borderColor: active ? color.accent : places.road.tile }]}
          >
            <ModeArt mode={defaultModeFor(option.value)} size={48} />
            <AppText variant="rowTitle" tone={active ? "textPrimary" : "textSecondary"} numberOfLines={1}>{option.label}</AppText>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // 03: three tiles of 110 × 100, 10 apart, at y 574.
  side: { flexDirection: "row", gap: 10 },
  tile: { flex: 1, height: 100, borderRadius: 14, borderWidth: 2, alignItems: "center", justifyContent: "center", gap: 6 },
  // 21: rows of 72.
  stack: { gap: 10 },
  row: { minHeight: 72, borderRadius: 14, borderWidth: 2, flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 16 },
});
