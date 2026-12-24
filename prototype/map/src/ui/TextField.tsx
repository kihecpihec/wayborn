import { useState, type ComponentRef, type Ref } from "react";
import {
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { AppText } from "./AppText";
import { Appear, Pop, Tap } from "./motion";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { usePlaceTheme } from "./placeTheme";
import { color, layout } from "./tokens";
import { maxFontScale, typography } from "./typography";

export type FieldHelper = {
  text: string;
  /** info (mist), success (green check) or error (not drawn in the design; rival-soft). */
  tone: "info" | "success" | "error";
};

export type TextFieldProps = Omit<
  TextInputProps,
  "style" | "secureTextEntry"
> & {
  label: string;
  /** Keeps the label for screen readers only, where the placeholder already names the field. */
  hideLabel?: boolean;
  leadingIcon?: IconName;
  helper?: FieldHelper;
  /** Shows the green check from ENT-03 when the value has been validated. */
  valid?: boolean;
  /** Password field with a show/hide toggle. */
  secure?: boolean;
  /** Extra tracking for the value, e.g. the 6-digit code on ENT-16 and ENT-18. */
  letterSpacing?: number;
  /** An alert mark in a field with an error (design/places guild 27). */
  errorIcon?: boolean;
  /** A read-only value that is already labelled as fixed (design/journeys U05) keeps full contrast instead of dimming. */
  fixed?: boolean;
  testID?: string;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

const helperLook = {
  info: { icon: "info", color: color.textSecondary, tone: "textSecondary" },
  success: { icon: "check", color: color.success, tone: "textSuccess" },
  error: { icon: "alert", color: color.danger, tone: "textDanger" },
} as const;

/** Journeys text field (design/journeys A02): Signika Bold 14 label, a 54 pt filled field, an optional helper line. */
export function TextField({
  label,
  hideLabel = false,
  leadingIcon,
  helper,
  valid,
  secure,
  letterSpacing,
  fixed = false,
  errorIcon = false,
  testID,
  onFocus,
  onBlur,
  editable = true,
  ref,
  ...input
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const place = usePlaceTheme();
  const themed = leadingIcon === "search" && place?.well ? place : null;
  const plain = place?.plainFields ? place : null;
  const error = helper?.tone === "error";
  const look = helper && helperLook[helper.tone];
  return (
    <View style={styles.container} testID={testID}>
      {hideLabel ? null : (
        <AppText
          variant="fieldTitle"
          tone={place?.strongLabels ? "textPrimary" : "textSecondary"}
          nativeID={testID && `${testID}-label`}
          style={styles.label}
        >
          {label}
        </AppText>
      )}
      <View
        style={[
          styles.field,
          // design/simplicity 08: the search field is a quiet filled bar.
          leadingIcon === "search" && styles.search,
          hideLabel && styles.quiet,
          // design/places activity 16: the place's own ground, with a rule around it.
          themed && { backgroundColor: themed.surface, borderColor: plain ? "transparent" : themed.button },
          plain && styles.search,
          // design/places profile: the camp's own ground under any other field.
          leadingIcon !== "search" && !!place?.well && { backgroundColor: place.surface },
          fixed && place?.well ? { backgroundColor: place.background, borderColor: place.separator } : null,
          focused && styles.focused,
          error && styles.error,
          !editable && !fixed && styles.readOnly,
        ]}
      >
        {leadingIcon && (
          <Icon name={leadingIcon} size={20} color={plain?.textSecondary ?? color.textSecondary} />
        )}
        <TextInput
          ref={ref}
          {...input}
          editable={editable}
          accessibilityLabel={label}
          accessibilityHint={helper?.text}
          accessibilityState={{ disabled: !editable }}
          secureTextEntry={secure && !revealed}
          placeholderTextColor={plain?.textSecondary ?? color.textTertiary}
          selectionColor={color.accent}
          cursorColor={color.accent}
          maxFontSizeMultiplier={maxFontScale.chrome}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, fixed && place?.well ? { color: place.textSecondary } : null, leadingIcon === "search" && !themed && styles.searchInput, letterSpacing !== undefined && { letterSpacing }]}
        />
        {secure ? (
          <Tap
            press="control"
            accessibilityRole="button"
            accessibilityLabel={revealed ? "Hide password" : "Show password"}
            onPress={() => setRevealed((v) => !v)}
            hitSlop={12}
            style={styles.trailing}
          >
            <Icon
              name={revealed ? "hide" : "show"}
              size={20}
              color={color.textSecondary}
            />
          </Tap>
        ) : fixed && place?.well ? (
          <Icon name="lock" size={18} color={place.textSecondary} />
        ) : errorIcon && error ? (
          <Icon name="alert" size={20} color={color.danger} />
        ) : (
          <Pop show={!!valid} style={styles.trailing}>
            <Icon name="check" size={20} color={color.success} />
          </Pop>
        )}
      </View>
      {helper && look && (
        // Keyed by tone: an error arrives, while text that only updates (a count) stays still.
        <Appear key={helper.tone} rise={-4} style={[styles.helper, plain && styles.plainHelper]}>
          {/* design/journeys A03: the helper is text only. The alert role sits on the text, so it announces exactly the message. */}
          <AppText
            variant="fieldHelper"
            tone={look.tone}
            style={styles.helperText}
            accessibilityLiveRegion={error ? "polite" : "none"}
            accessibilityRole={error ? "alert" : undefined}
          >
            {helper.text}
          </AppText>
        </Appear>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignSelf: "stretch", gap: 8 },
  // design/journeys A02: filled #1d304d, radius 15, no stroke; the icon at 16, the value at 50.
  field: {
    minHeight: layout.fieldHeight,
    borderRadius: 15,
    backgroundColor: color.surfaceRaised,
    // The stroke is always there, so focusing a field never moves its text.
    borderWidth: 2,
    borderColor: "transparent",
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 14,
    paddingRight: 16,
    gap: 14,
  },
  label: { lineHeight: 22, paddingLeft: 3 },
  // design/journeys J01: a 48 pt bar, radius 14; the icon at 15, the value in Signika Medium 15 at 49.
  search: { minHeight: 48, borderRadius: 14 },
  searchInput: { ...typography.explanation, lineHeight: undefined, color: color.textSecondary },
  quiet: { borderColor: "transparent" },
  focused: { borderColor: color.accent },
  error: { borderColor: color.danger },
  readOnly: { opacity: 0.6 },
  input: {
    flex: 1,
    minWidth: 0,
    alignSelf: "stretch",
    ...typography.fieldValue,
    lineHeight: undefined,
    color: color.textPrimary,
    paddingVertical: 12,
    // Web only: the field draws its own gold focus ring, so hide the browser's.
    ...({ outlineStyle: "none" } as object),
  },
  trailing: { marginLeft: 4 },
  helper: { marginTop: 3, paddingHorizontal: 2 },
  plainHelper: { marginTop: -5 },
  helperText: { flexShrink: 1 },
});
