// The on/off switch of the preference screens (design/journeys 62, K03): a 54 × 32 mint track with a dark
// thumb when on, a grey track with a white thumb when off. Phones use the platform switch in those colours;
// the browser has no native switch with an inner thumb, so it draws the same shape.
import { Platform, Pressable, StyleSheet, Switch, View } from "react-native";
import { AppText } from "./AppText";
import { haptics } from "./haptics";
import { color, journeys } from "./tokens";

export function Toggle({ value, onChange, label, testID, disabled }: {
  value: boolean;
  onChange: (on: boolean) => void;
  label: string;
  testID?: string;
  disabled?: boolean;
}) {
  const change = (on: boolean) => {
    haptics.selection();
    onChange(on);
  };
  if (Platform.OS !== "web")
    return (
      <Switch testID={testID} value={value} disabled={disabled} onValueChange={change} accessibilityLabel={label}
        trackColor={{ false: journeys.switchOff, true: color.success }} thumbColor={value ? color.background : journeys.text}
        ios_backgroundColor={journeys.switchOff} />
    );
  return (
    <Pressable testID={testID} role="switch" accessibilityRole="switch" aria-checked={value} accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={label} disabled={disabled} onPress={() => change(!value)}
      style={[styles.track, value ? styles.on : styles.off, disabled && styles.disabled]}>
      <View style={[styles.thumb, value ? styles.thumbOn : styles.thumbOff]} />
    </Pressable>
  );
}

/** A titled switch (design/journeys 62, K03): Signika Bold 16 in a 28 pt line, an optional note under it. */
/** `level`: a row without a detail has its title and switch on one line (design/sound-and-motion A2). */
export function SwitchRow({ title, detail, value, onChange, testID, disabled, level = false }: {
  title: string;
  detail?: string;
  value: boolean;
  onChange: (on: boolean) => void;
  testID?: string;
  disabled?: boolean;
  level?: boolean;
}) {
  return (
    <View style={[styles.row, level && styles.level]}>
      <View style={styles.text}>
        <AppText variant="rowLabel" style={styles.title}>{title}</AppText>
        {detail ? <AppText variant="introNote" tone="textSecondary" style={styles.detail}>{detail}</AppText> : null}
      </View>
      <View style={level ? null : styles.switch}>
        <Toggle value={value} onChange={onChange} label={title} testID={testID} disabled={disabled} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: 54, height: 32, borderRadius: 18, padding: 3, justifyContent: "center" },
  on: { backgroundColor: color.success },
  off: { backgroundColor: journeys.switchOff },
  thumb: { width: 26, height: 26, borderRadius: 14 },
  thumbOn: { alignSelf: "flex-end", backgroundColor: color.background },
  thumbOff: { alignSelf: "flex-start", backgroundColor: journeys.text },
  disabled: { opacity: 0.45 },
  // design/journeys 62: the title at the row's top, its switch 8 pt lower; 3 pt in from the column.
  row: { flexDirection: "row", alignItems: "flex-start", paddingLeft: 3, paddingRight: 4 },
  level: { alignItems: "center" },
  text: { flex: 1 },
  title: { lineHeight: 28 },
  detail: { lineHeight: 24 },
  switch: { marginTop: 8 },
});
