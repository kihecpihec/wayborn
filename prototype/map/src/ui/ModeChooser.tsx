// Adventure mode selection (M2-02 "How are you moving?", reserved for M3 by D17). A floating panel on
// the Map before an adventure starts: Walk, Run or Cycle, preselected from the saved specialization.
// The choice applies to this adventure only and is fixed once it starts (D13).
import React from "react";
import { Image, Pressable, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { AppText } from "./AppText";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { FloatingPanel } from "./Surfaces";
import { InfoLine } from "./WorldMap";
import { haptics } from "./haptics";
import { color, radius } from "./tokens";
import { ACTIVITY_MODES, modeLabel, type ActivityMode } from "../activityMode";

// Pixel pictograms (design/assets/activity-icons), cut from the ENT-05 export tiles. They stand in
// for character artwork until it is redesigned.
const art: Record<ActivityMode, ImageSourcePropType> = {
  walk: require("../../assets/ui/mode-walk.png"),
  run: require("../../assets/ui/mode-run.png"),
  cycle: require("../../assets/ui/mode-cycle.png"),
};

export type ModeChooserProps = {
  selected: ActivityMode;
  /** The mode the saved specialization preselects; marked "Saved default". */
  defaultMode: ActivityMode;
  /** "Walker", "Runner" or "Cyclist", for the explanation under the options. */
  specializationLabel: string;
  onSelect: (mode: ActivityMode) => void;
  onBegin: () => void;
  onCancel: () => void;
  disabled?: boolean;
  testID?: string;
};

export function ModeChooser({
  selected,
  defaultMode,
  specializationLabel,
  onSelect,
  onBegin,
  onCancel,
  disabled,
  testID,
}: ModeChooserProps) {
  return (
    <FloatingPanel testID={testID} style={styles.panel}>
      <View style={styles.head}>
        <AppText variant="title" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
          How are you moving?
        </AppText>
        <AppText variant="body" tone="textSecondary">
          Choose Walk, Run or Cycle for this adventure.
        </AppText>
      </View>
      <View accessibilityRole="radiogroup" style={styles.options}>
        {ACTIVITY_MODES.map((mode) => {
          const active = mode === selected;
          return (
            <Pressable
              key={mode}
              testID={`mode-option-${mode}`}
              accessibilityRole="radio"
              aria-checked={active}
              accessibilityLabel={`${modeLabel(mode)}${mode === defaultMode ? ", saved default" : ""}`}
              onPress={() => {
                haptics.selection();
                onSelect(mode);
              }}
              style={({ pressed }) => [styles.option, active && styles.optionActive, pressed && { opacity: 0.85 }]}
            >
              <View style={styles.artWrap}>
                <Image source={art[mode]} style={styles.art} resizeMode="stretch" />
                {active && (
                  <View style={styles.check}>
                    <Icon name="check" size={14} color={color.textOnGold} />
                  </View>
                )}
              </View>
              <AppText variant="cardTitle" tone={active ? "textAccent" : "textPrimary"}>
                {modeLabel(mode)}
              </AppText>
              <AppText variant="footnote" tone="textSecondary" numberOfLines={1}>
                {mode === defaultMode ? "Saved default" : " "}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <InfoLine
        icon="lock"
        text={`${modeLabel(selected)} is fixed once you start. Your ${specializationLabel} preference only sets the default.`}
      />
      <InfoLine icon="shieldCheck" text="Only valid movement counts. Pauses and GPS gaps never add distance or area." />
      <View style={styles.actions}>
        <Button testID="begin-adventure" label="Begin adventure" icon="play" onPress={onBegin} disabled={disabled} />
        <Button testID="mode-cancel" variant="secondary" label="Cancel" onPress={onCancel} />
      </View>
    </FloatingPanel>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 14 },
  head: { gap: 4 },
  options: { flexDirection: "row", gap: 10 },
  option: {
    flex: 1,
    alignItems: "center",
    gap: 2,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: radius.card,
    borderWidth: 1.5,
    borderColor: color.strokeCard,
    backgroundColor: color.surfaceRaised,
    minHeight: 48,
  },
  optionActive: { borderColor: color.accent, backgroundColor: color.accentTint },
  artWrap: { width: 80, height: 80, marginBottom: 4 },
  art: { width: 80, height: 80, borderRadius: radius.tile },
  check: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: color.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  actions: { gap: 10 },
});
