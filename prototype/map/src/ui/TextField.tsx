import { useState, type ComponentRef, type Ref } from "react";
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { AppText } from "./AppText";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { color, layout, radius } from "./tokens";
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
  testID?: string;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

const helperLook = {
  info: { icon: "info", color: color.textSecondary, tone: "textSecondary" },
  success: { icon: "check", color: color.success, tone: "textSuccess" },
  error: { icon: "alert", color: color.danger, tone: "textDanger" },
} as const;

/** `Native / Text field` (NDa7p): label, 54 pt field, optional helper row. */
export function TextField({
  label,
  hideLabel = false,
  leadingIcon,
  helper,
  valid,
  secure,
  letterSpacing,
  testID,
  onFocus,
  onBlur,
  editable = true,
  ref,
  ...input
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const error = helper?.tone === "error";
  const look = helper && helperLook[helper.tone];
  return (
    <View style={styles.container} testID={testID}>
      {hideLabel ? null : (
        <AppText
          variant="fieldLabel"
          tone="textSecondary"
          nativeID={testID && `${testID}-label`}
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
          focused && styles.focused,
          error && styles.error,
          !editable && styles.readOnly,
        ]}
      >
        {leadingIcon && (
          <Icon name={leadingIcon} size={20} color={color.textSecondary} />
        )}
        <TextInput
          ref={ref}
          {...input}
          editable={editable}
          accessibilityLabel={label}
          accessibilityHint={helper?.text}
          accessibilityState={{ disabled: !editable }}
          secureTextEntry={secure && !revealed}
          placeholderTextColor={color.textTertiary}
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
          style={[styles.input, letterSpacing !== undefined && { letterSpacing }]}
        />
        {secure ? (
          <Pressable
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
          </Pressable>
        ) : (
          valid && (
            <Icon
              name="check"
              size={20}
              color={color.success}
              style={styles.trailing}
            />
          )
        )}
      </View>
      {helper && look && (
        <View style={styles.helper}>
          <Icon name={look.icon} size={14} color={look.color} />
          {/* The alert role sits on the text only, so it announces exactly the message. */}
          <AppText
            variant="caption"
            tone={look.tone}
            style={styles.helperText}
            accessibilityLiveRegion={error ? "polite" : "none"}
            accessibilityRole={error ? "alert" : undefined}
          >
            {helper.text}
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignSelf: "stretch", gap: 8 },
  field: {
    minHeight: layout.fieldHeight,
    borderRadius: radius.field,
    backgroundColor: color.surfaceRaised,
    borderWidth: 1.5,
    borderColor: color.strokeField,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 12,
  },
  search: { minHeight: 48 },
  quiet: { borderColor: "transparent" },
  focused: { borderWidth: 2, borderColor: color.accent },
  error: { borderWidth: 2, borderColor: color.danger },
  readOnly: { opacity: 0.6 },
  input: {
    flex: 1,
    alignSelf: "stretch",
    ...typography.fieldValue,
    lineHeight: undefined,
    color: color.textPrimary,
    paddingVertical: 12,
    // Web only: the field draws its own gold focus ring, so hide the browser's.
    ...({ outlineStyle: "none" } as object),
  },
  trailing: { marginLeft: 4 },
  helper: { flexDirection: "row", alignItems: "center", gap: 6 },
  helperText: { flexShrink: 1 },
});
