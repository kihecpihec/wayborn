// The flat layout of the simplified screens (design/simplicity): rows without card
// backgrounds, one quiet rule between groups, a row of three figures and short section
// heads. Presentational: values and callbacks only.
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { AppText } from "./AppText";
import { haptics } from "./haptics";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { color, layout } from "./tokens";

export type FlatRowProps = {
  title: string;
  detail?: string;
  detailTone?: "textSecondary" | "textSuccess" | "textAccent" | "textDanger";
  /** An interface icon. Pixel art, portraits and emblems go in `leading`. */
  icon?: IconName;
  leading?: ReactNode;
  value?: string;
  valueTone?: "textSecondary" | "textSuccess" | "textAccent" | "textDanger";
  /** Extra content before the chevron. Give the row an `accessibilityLabel` that says it. */
  trailing?: ReactNode;
  onPress?: () => void;
  /** Defaults to shown for rows that open something. */
  chevron?: boolean;
  destructive?: boolean;
  /** Minimum row height; settings rows are taller than the rest. */
  height?: number;
  disabled?: boolean;
  testID?: string;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** A row that discloses content under it: the chevron turns and the state is announced. */
  expanded?: boolean;
  /** One choice of a set: announced as a radio button. */
  checked?: boolean;
  /** The 16 pt title of reward and item lists. */
  small?: boolean;
};

export function FlatRow({
  title, detail, detailTone = "textSecondary", icon, leading, value, valueTone = "textSecondary",
  trailing, onPress, chevron = !!onPress, destructive = false, height = 56, disabled = false,
  testID, accessibilityLabel, accessibilityHint, expanded, checked, small = false,
}: FlatRowProps) {
  return (
    <Pressable
      testID={testID}
      disabled={!onPress || disabled}
      accessibilityRole={checked !== undefined ? "radio" : onPress ? "button" : "text"}
      accessibilityLabel={accessibilityLabel ?? [title, detail, value].filter(Boolean).join(", ")}
      accessibilityHint={accessibilityHint}
      accessibilityState={onPress ? { disabled, expanded, checked } : undefined}
      aria-expanded={expanded}
      aria-checked={checked}
      onPress={() => {
        haptics.selection();
        onPress?.();
      }}
      style={({ pressed }) => [styles.row, { minHeight: height }, pressed && styles.pressed, disabled && styles.disabled]}
    >
      {icon ? (
        <View style={styles.icon}>
          <Icon name={icon} size={22} color={destructive ? color.danger : color.textSecondary} />
        </View>
      ) : (
        leading
      )}
      <View style={styles.text}>
        <AppText variant={small ? "cardTitle" : "listTitle"} tone={destructive ? "textDanger" : "textPrimary"}>
          {title}
        </AppText>
        {detail ? (
          <AppText variant="rowDetail" tone={detailTone}>
            {detail}
          </AppText>
        ) : null}
      </View>
      {value ? (
        <AppText variant="link" tone={valueTone} style={styles.value}>
          {value}
        </AppText>
      ) : null}
      {trailing}
      {chevron ? (
        <View style={expanded ? styles.turned : undefined}>
          <Icon name="chevronRight" size={18} color={color.textSecondary} />
        </View>
      ) : null}
    </Pressable>
  );
}

export function Rule({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.rule, style]} />;
}

/** "Daily · 6h 12m left". `action` makes the right side a gold text button. */
export function BlockHead({ title, note, action, onAction, noteTone = "textSecondary", testID, large = false }: {
  title: string;
  note?: string;
  noteTone?: "textSecondary" | "textSuccess" | "textAccent";
  action?: string;
  onAction?: () => void;
  testID?: string;
  /** The 19 pt head of a feature section: "Guild race", "Colors". */
  large?: boolean;
}) {
  return (
    <View style={styles.head} testID={testID}>
      <AppText variant={large ? "subheading" : "blockHeading"} accessibilityRole="header" style={styles.grow}>
        {title}
      </AppText>
      {note ? (
        <AppText variant="linkSmall" tone={noteTone}>
          {note}
        </AppText>
      ) : null}
      {action && onAction ? <TextAction label={action} onPress={onAction} /> : null}
    </View>
  );
}

/** A gold text action beside a title or under content: "Find players", "Mark all read". */
export function TextAction({ label, onPress, testID, tone = "textAccent", accessibilityLabel, disabled, large = false }: {
  label: string;
  onPress: () => void;
  testID?: string;
  tone?: "textAccent" | "textDanger" | "textPrimary" | "textSecondary";
  accessibilityLabel?: string;
  disabled?: boolean;
  /** The 17 pt action under a primary button: "Not now". */
  large?: boolean;
}) {
  return (
    <Pressable
      testID={testID}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      // The text is short; the hit area is still the full touch target.
      hitSlop={14}
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      style={({ pressed }) => [pressed && styles.pressed, disabled && styles.disabled]}
    >
      <AppText variant={large ? "rewardValue" : "link"} tone={tone}>
        {label}
      </AppText>
    </Pressable>
  );
}

/** A plain fact: "Google · Connected", or a value that opens its editor when `onPress` is set. */
export function PairRow({ label, value, valueTone = "textPrimary", testID, valueTestID, onPress, accessibilityHint }: {
  label: string;
  value: string;
  valueTone?: "textPrimary" | "textSuccess" | "textSecondary";
  testID?: string;
  valueTestID?: string;
  onPress?: () => void;
  accessibilityHint?: string;
}) {
  const content = (
    <>
      <AppText variant="fieldValue" tone="textSecondary" style={styles.grow}>{label}</AppText>
      <AppText variant="pairValue" tone={valueTone} testID={valueTestID}>{value}</AppText>
    </>
  );
  return onPress ? (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={`${label}, ${value}`} accessibilityHint={accessibilityHint}
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      style={({ pressed }) => [styles.pair, pressed && styles.pressed]}>
      {content}
    </Pressable>
  ) : (
    <View style={styles.pair} testID={testID} accessible accessibilityLabel={`${label}, ${value}`}>{content}</View>
  );
}

export type Figure = { value: string; label: string; testID?: string };

/** Three centred figures, e.g. Adventures · Explored · Held now. */
export function Figures({ items, testID }: { items: Figure[]; testID?: string }) {
  return (
    <View style={styles.figures} testID={testID}>
      {items.map(({ value, label, testID: id }) => (
        <View key={label} style={styles.figure} accessible accessibilityLabel={`${label}: ${value}`} testID={id}>
          <AppText variant="figure" align="center" numberOfLines={1} adjustsFontSizeToFit>
            {value}
          </AppText>
          <AppText variant="rowDetail" tone="textSecondary" align="center">
            {label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 8 },
  icon: { width: 22, marginLeft: 2, alignItems: "center" },
  text: { flex: 1, gap: 3 },
  value: { flexShrink: 1, textAlign: "right" },
  pair: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 46 },
  rule: { height: 1, backgroundColor: color.strokeField, alignSelf: "stretch" },
  head: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 32 },
  grow: { flex: 1 },
  figures: { flexDirection: "row", gap: 8, minHeight: layout.minTouchTarget },
  figure: { flex: 1, alignItems: "center", gap: 5 },
  pressed: { opacity: 0.82 },
  disabled: { opacity: 0.45 },
  turned: { transform: [{ rotate: "90deg" }] },
});
