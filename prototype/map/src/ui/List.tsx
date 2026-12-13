import React, { Children, Fragment, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppText } from "./AppText";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { IconTile, RaisedSurface } from "./Surfaces";
import { color, layout } from "./tokens";

/** Grouped list (SET-01): rounded raised surface with inset separators. */
export function ListGroup({ children }: { children: ReactNode }) {
  const rows = Children.toArray(children);
  return (
    <RaisedSurface>
      {rows.map((row, i) => (
        <Fragment key={i}>
          {i > 0 && <View style={styles.separator} />}
          {row}
        </Fragment>
      ))}
    </RaisedSurface>
  );
}

export type ListRowProps = {
  label: string;
  value?: string;
  icon?: IconName;
  /** Solid tile colour (Settings uses green, blue, red and neutral tiles). */
  iconFill?: string;
  /** Destructive rows use rival-soft text. */
  destructive?: boolean;
  /** Value colour; Privacy draws a granted permission in green (SET-06). */
  valueTone?: "textSecondary" | "textSuccess" | "textDanger";
  onPress?: () => void;
  /** Shows the disclosure chevron; defaults to true when the row navigates. */
  chevron?: boolean;
  accessibilityHint?: string;
  /** Spoken label when the visible text needs more context. */
  accessibilityLabel?: string;
  testID?: string;
};

export function ListRow({
  label,
  value,
  icon,
  iconFill,
  destructive,
  valueTone = "textSecondary",
  onPress,
  chevron = !!onPress,
  accessibilityHint,
  accessibilityLabel,
  testID,
}: ListRowProps) {
  const content = (
    <>
      {icon && <IconTile icon={icon} size="small" fill={iconFill} />}
      <AppText
        variant="rowLabel"
        tone={destructive ? "textDanger" : "textPrimary"}
        style={styles.label}
      >
        {label}
      </AppText>
      {value !== undefined && (
        <AppText
          variant="rowValue"
          tone={valueTone}
          numberOfLines={1}
          style={styles.value}
        >
          {value}
        </AppText>
      )}
      {chevron && (
        <Icon name="chevronRight" size={18} color={color.textTertiary} />
      )}
    </>
  );
  if (!onPress)
    return (
      <View testID={testID} accessible style={styles.row}>
        {content}
      </View>
    );
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (value ? `${label}, ${value}` : label)}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

/** Explanation under a grouped list (SET-02 "Your username is…", SET-06). */
export function ListFootnote({ text }: { text: string }) {
  return (
    <AppText variant="footnote" tone="textTertiary" style={styles.footnote}>
      {text}
    </AppText>
  );
}

const styles = StyleSheet.create({
  footnote: { paddingHorizontal: 16, marginTop: -2 },
  row: {
    minHeight: layout.listRowHeight,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  pressed: { backgroundColor: color.separator },
  label: { flex: 1 },
  value: { flexShrink: 1, textAlign: "right" },
  separator: { height: 1, marginLeft: 58, backgroundColor: color.separator },
});
