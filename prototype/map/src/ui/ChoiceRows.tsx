// One choice of a few (design/journeys 42 "How do you travel?", K02 "How you like to move"): 58 pt rows 9 apart,
// the chosen one on the selected surface with a gold icon and a check.
import { StyleSheet, View } from "react-native";
import { AppText } from "./AppText";
import { Pop, Tap } from "./motion";
import { haptics } from "./haptics";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { usePlaceTheme } from "./placeTheme";
import { color } from "./tokens";

export type Choice<T extends string> = { value: T; label: string; icon: IconName; accessibilityLabel?: string; testID?: string };

export function ChoiceRows<T extends string>({ options, value, onChange, disabled, label }: {
  options: readonly Choice<T>[];
  value: T;
  onChange: (next: T) => void;
  disabled?: boolean;
  label?: string;
}) {
  const place = usePlaceTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.rows}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Tap
            key={option.value}
            testID={option.testID}
            accessibilityRole="radio"
            aria-checked={active}
            accessibilityState={{ checked: active, disabled }}
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            disabled={disabled}
            press="card"
            onPress={() => {
              if (!active) haptics.selection();
              onChange(option.value);
            }}
            style={[styles.row, active && styles.chosen, place && { backgroundColor: active ? place.button : place.surface }]}
          >
            <Icon name={option.icon} size={24} color={active ? color.accent : color.textPrimary} />
            <AppText variant="choiceTitle" style={styles.grow}>
              {option.label}
            </AppText>
            <Pop show={active}>
              <Icon name="confirmed" size={22} color={color.accent} />
            </Pop>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  rows: { gap: 9 },
  row: { flexDirection: "row", alignItems: "center", gap: 19, height: 58, paddingLeft: 19, paddingRight: 20, borderRadius: 16, backgroundColor: color.surfaceRaised },
  chosen: { backgroundColor: color.surfaceSelected },
  grow: { flex: 1 },
});
