// Adventure mode selection (design/simplicity 09). A sheet on the Map before an adventure starts:
// Walk, Run or Cycle, preselected from the saved specialization. The choice applies to this
// adventure only and is fixed once it starts (D13).
import { Pressable, StyleSheet, View } from "react-native";
import { AppText } from "./AppText";
import { Button } from "./Button";
import { TextAction } from "./Flat";
import { Icon } from "./Icon";
import { ModeArt } from "./ModeArt";
import { MapSheet } from "./WorldMap";
import { haptics } from "./haptics";
import { color, radius } from "./tokens";
import { ACTIVITY_MODES, modeLabel, type ActivityMode } from "../activityMode";

export type ModeChooserProps = {
  selected: ActivityMode;
  /** The mode the saved specialization preselects; marked "Default". */
  defaultMode: ActivityMode;
  onSelect: (mode: ActivityMode) => void;
  onBegin: () => void;
  onCancel: () => void;
  disabled?: boolean;
  /** Space under the sheet's content (tab bar and safe area). */
  bottom: number;
  testID?: string;
};

export function ModeChooser({ selected, defaultMode, onSelect, onBegin, onCancel, disabled, bottom, testID }: ModeChooserProps) {
  return (
    <MapSheet testID={testID} bottom={bottom} onDismiss={onCancel}>
      <AppText variant="pushedTitle" align="center" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
        How are you moving?
      </AppText>
      <View accessibilityRole="radiogroup" style={styles.options}>
        {ACTIVITY_MODES.map((mode) => {
          const active = mode === selected;
          const saved = mode === defaultMode;
          return (
            <Pressable
              key={mode}
              testID={`mode-option-${mode}`}
              accessibilityRole="radio"
              aria-checked={active}
              accessibilityState={{ checked: active }}
              accessibilityLabel={`${modeLabel(mode)}${saved ? ", saved default" : ""}`}
              onPress={() => {
                haptics.selection();
                onSelect(mode);
              }}
              style={({ pressed }) => [styles.option, active && styles.optionActive, pressed && styles.pressed]}
            >
              <ModeArt mode={mode} size={62} />
              <AppText variant="rewardValue" tone={active ? "textAccent" : "textPrimary"} style={styles.label} chrome>
                {modeLabel(mode)}
              </AppText>
              <View style={styles.mark}>
                {saved && active ? <Icon name="check" size={14} color={color.accent} /> : null}
                {saved ? (
                  <AppText variant="chip" tone={active ? "textAccent" : "textSecondary"} chrome>
                    Default
                  </AppText>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <AppText variant="link" tone="textSecondary" align="center">
        Mode stays fixed for this adventure.
      </AppText>
      <View style={styles.begin}>
        <Button testID="begin-adventure" label="Begin adventure" icon="play" onPress={onBegin} disabled={disabled} />
      </View>
      <View style={styles.cancel}>
        <TextAction large testID="mode-cancel" label="Cancel" tone="textPrimary" onPress={onCancel} />
      </View>
    </MapSheet>
  );
}

const styles = StyleSheet.create({
  // Spacing from the approved frame 09; the sheet adds 16 between blocks.
  options: { flexDirection: "row", gap: 11, marginTop: -4 },
  option: { flex: 1, alignItems: "center", paddingTop: 9, paddingBottom: 9, borderRadius: radius.card, minHeight: 48 },
  label: { marginTop: -3 },
  begin: { marginTop: 6 },
  optionActive: { backgroundColor: color.accentTint },
  pressed: { opacity: 0.85 },
  mark: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 17, marginTop: 3 },
  cancel: { alignItems: "center", paddingBottom: 4 },
});
