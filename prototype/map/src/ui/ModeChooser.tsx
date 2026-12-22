// Adventure mode selection (design/journeys 09, M13, M14). A sheet on the Map before an adventure
// starts: Walk, Run or Cycle, preselected from the saved specialization. The choice applies to this
// adventure only and is fixed once it starts (D13).
import { StyleSheet, View } from "react-native";
import { AppText } from "./AppText";
import { Pop, Tap } from "./motion";
import { Button } from "./Button";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { MapSheet, useSheetDismiss } from "./WorldMap";
import { haptics } from "./haptics";
import { color } from "./tokens";
import { ACTIVITY_MODES, modeLabel, type ActivityMode } from "../activityMode";

/** The line icon of each mode (Lucide person-walking, person-running and bike in the frames). */
export const MODE_ICON: Record<ActivityMode, IconName> = { walk: "walker", run: "run", cycle: "cycle" };
const START: Record<ActivityMode, string> = { walk: "Start walk", run: "Start run", cycle: "Start ride" };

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
    <MapSheet testID={testID} bottom={bottom} onDismiss={onCancel} gap={0}>
      <AppText variant="sheetTitle" align="center" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={styles.title}>
        How are you moving?
      </AppText>
      <View accessibilityRole="radiogroup" style={styles.options}>
        {ACTIVITY_MODES.map((mode) => {
          const active = mode === selected;
          const saved = mode === defaultMode;
          return (
            <Tap
              key={mode}
              testID={`mode-option-${mode}`}
              accessibilityRole="radio"
              press="card"
              aria-checked={active}
              accessibilityState={{ checked: active }}
              accessibilityLabel={`${modeLabel(mode)}${saved ? ", saved default" : ""}`}
              onPress={() => {
                haptics.selection();
                onSelect(mode);
              }}
              style={[styles.option, active && styles.optionActive]}
            >
              <Icon name={MODE_ICON[mode]} size={24} color={active ? color.accent : color.textPrimary} />
              <AppText variant="modeName" tone={active ? "textAccent" : "textPrimary"} style={styles.label} numberOfLines={1} chrome>
                {modeLabel(mode)}
              </AppText>
              {saved ? (
                <AppText variant="rowDetail" tone={active ? "textAccent" : "textSecondary"} chrome>
                  Default
                </AppText>
              ) : null}
              <View style={styles.check}>
                <Pop show={active}>
                  <Icon name="check" size={18} color={color.accent} />
                </Pop>
              </View>
            </Tap>
          );
        })}
      </View>
      <View style={styles.note}>
        <AppText variant="explanation" tone="textSecondary" align="center" numberOfLines={2}>
          The mode stays fixed for this adventure.
        </AppText>
      </View>
      <Button testID="begin-adventure" label={START[selected]} icon="play" onPress={onBegin} disabled={disabled} style={styles.begin} />
      <CancelAction />
    </MapSheet>
  );
}

function CancelAction() {
  const dismiss = useSheetDismiss();
  return (
    <Tap
      testID="mode-cancel"
      accessibilityRole="button"
      onPress={() => {
        haptics.selection();
        dismiss();
      }}
      style={styles.cancel}
    >
      <AppText variant="rowTitle" align="center" chrome>
        Cancel
      </AppText>
    </Tap>
  );
}

// design/journeys 09, from the sheet's top at 286: title 313 (41 tall), rows 377, 445 and 513 (60 tall),
// the note 581 (32), the button 620 (54) and Cancel 683 (44), 20 pt above the tab bar.
const styles = StyleSheet.create({
  title: { marginTop: 13, height: 41, lineHeight: 41 },
  options: { gap: 8, marginTop: 23 },
  option: {
    height: 60,
    borderRadius: 17,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 18,
    paddingRight: 20,
    backgroundColor: color.surfaceSecondaryAction,
  },
  optionActive: { backgroundColor: color.surfaceSheetAction },
  label: { flex: 1, marginLeft: 18 },
  check: { width: 18, height: 18, marginLeft: 9 },
  note: { height: 32, marginTop: 8, justifyContent: "center" },
  begin: { marginTop: 7 },
  cancel: { height: 44, marginTop: 9, justifyContent: "center" },
});
