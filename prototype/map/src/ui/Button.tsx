import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { AppText } from "./AppText";
import { Tap } from "./motion";
import { GlassSurface } from "./Glass";
import { haptics } from "./haptics";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { usePlaceTheme } from "./placeTheme";
import { color, layout, radius, shadow } from "./tokens";

/**
 * `tonal`: the lighter navy of a state screen's action (design/journeys 57 "Go to Map"). `mint`: the standings
 * action on its mint (design/journeys S30 "Open Frontier").
 */
export type ButtonVariant = "primary" | "secondary" | "tonal" | "destructive" | "mint";

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  /** Pixel art in place of the icon (the coin on "Buy for 120 coins"). */
  art?: ReactNode;
  disabled?: boolean;
  /** Shows a spinner, blocks presses and announces the busy state. */
  loading?: boolean;
  /** Overrides the visible label for screen readers when it needs more context. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
  /** A short action inside a row, e.g. "Claim": smaller label. */
  compact?: boolean;
  /**
   * Disabled until a condition is met, drawn as the quiet navy capsule with a secondary label instead of
   * faded (design/journeys 39 "Delete account", disabled until confirmed).
   */
  waiting?: boolean;
};

const appearance = {
  primary: {
    label: "textOnGold",
    icon: color.textOnGold,
    text: "primaryButton",
  },
  secondary: {
    label: "textPrimary",
    icon: color.textPrimary,
    text: "secondaryButton",
  },
  tonal: {
    label: "textPrimary",
    icon: color.textPrimary,
    text: "secondaryButton",
  },
  destructive: {
    label: "textDanger",
    icon: color.danger,
    text: "secondaryButton",
  },
  mint: {
    label: "textOnGreen",
    icon: color.textOnGreen,
    text: "primaryButton",
  },
} as const;

/**
 * `Native / Primary button` (gold capsule, one per surface) and
 * `Native / Secondary button` (glass capsule). The destructive variant is the
 * secondary capsule in `rival-soft`, as used by "Discard adventure…" in M2-14.
 */
export function Button({
  label,
  onPress,
  variant = "primary",
  icon,
  art,
  disabled = false,
  loading = false,
  accessibilityLabel,
  accessibilityHint,
  testID,
  style,
  compact = false,
  waiting = false,
}: ButtonProps) {
  const quiet = waiting && disabled;
  const look = appearance[quiet ? "secondary" : variant];
  const place = usePlaceTheme();
  const inactive = disabled || loading;
  return (
    <Tap
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={() => {
        if (variant === "primary") haptics.primaryAction();
        onPress();
      }}
      style={[styles.button, quiet ? styles.secondary : variant === "primary" ? styles.primary : variant === "tonal" ? styles.tonal : variant === "mint" ? styles.mint : styles.secondary, place && (variant === "secondary" || quiet) && { backgroundColor: place.button }, disabled && !quiet && styles.disabled, style]}
    >
      {loading ? (
        <ActivityIndicator color={look.icon} />
      ) : (
        art ?? (icon && <Icon name={icon} color={look.icon} size={20} />)
      )}
      <AppText variant={quiet ? "rowLabel" : compact ? "pairValue" : look.text} tone={quiet ? "textSecondary" : look.label} numberOfLines={1} chrome>
        {label}
      </AppText>
    </Tap>
  );
}

export type GlassRoundButtonProps = {
  icon: IconName;
  /** Required: the button has no visible text. */
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
};

/** `Native / Glass round button`: floating map controls and the back button. */
export function GlassRoundButton({
  icon,
  accessibilityLabel,
  onPress,
  disabled,
  testID,
  style,
}: GlassRoundButtonProps) {
  return (
    <Tap
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      press="control"
      // Glass must not sit under an opacity below 1, so this one only gives.
      dim={false}
      // 44 pt visual, 48 pt hit area (tokens.json target-min).
      hitSlop={(layout.minTouchTarget - layout.glassButtonSize) / 2}
      style={[styles.roundHit, disabled && styles.disabled, style]}
    >
      <GlassSurface radius={layout.glassButtonSize / 2} style={styles.round}>
        <Icon name={icon} size={22} color={color.textPrimary} />
      </GlassSurface>
    </Tap>
  );
}

export type TextLinkProps = {
  label: string;
  onPress: () => void;
  tone?: "textAccent" | "textDanger";
  testID?: string;
};

/** Inline text action, e.g. "Sign in" on ENT-03 or "Sign out" on SET-01. */
export function TextLink({
  label,
  onPress,
  tone = "textAccent",
  testID,
}: TextLinkProps) {
  return (
    <Tap
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      style={styles.link}
    >
      <AppText variant="link" tone={tone}>
        {label}
      </AppText>
    </Tap>
  );
}

const googleG = require("../../assets/ui/google-g.png");

export type GoogleButtonProps = {
  /** Use one of Google's approved labels. */
  label: "Continue with Google" | "Sign in with Google" | "Sign up with Google";
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  testID?: string;
};

/**
 * `Native / Google button`: Google's approved colours, multicolour G and pill shape.
 * Never recolour the G. At least as prominent as the other sign-in options.
 */
export function GoogleButton({
  label,
  onPress,
  disabled,
  loading,
  testID,
}: GoogleButtonProps) {
  const inactive = !!disabled || !!loading;
  return (
    <Tap
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={[styles.button, styles.google, disabled && styles.disabled]}
    >
      {loading ? (
        <ActivityIndicator color={color.googleLabel} style={styles.googleBusy} />
      ) : (
        <Image
          source={googleG}
          style={styles.googleG}
          accessibilityIgnoresInvertColors
        />
      )}
      <AppText
        variant="googleLabel"
        style={{ color: color.googleLabel }}
        chrome
      >
        {label}
      </AppText>
    </Tap>
  );
}

/** Horizontal "or" divider between sign-in options (ENT-02, ENT-03). */
export function OrDivider({ label = "or" }: { label?: string }) {
  return (
    <View
      style={styles.divider}
      accessibilityRole="text"
      accessibilityLabel={label}
    >
      <View style={styles.dividerLine} />
      <AppText variant="rowDetail" tone="textSecondary" style={styles.dividerLabel}>
        {label}
      </AppText>
      <View style={styles.dividerLine} />
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: "stretch",
    minHeight: layout.buttonHeight,
    borderRadius: radius.button,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 24,
  },
  // Journeys draws flat buttons: gold primary, navy secondary, no stroke or shadow.
  primary: {
    backgroundColor: color.actionPrimary,
  },
  secondary: {
    backgroundColor: color.surfaceSecondaryAction,
  },
  tonal: {
    backgroundColor: color.surfaceSelected,
  },
  mint: {
    backgroundColor: color.success,
  },
  roundHit: {
    width: layout.glassButtonSize,
    height: layout.glassButtonSize,
    borderRadius: layout.glassButtonSize / 2,
    boxShadow: shadow.glass,
  },
  round: {
    width: layout.glassButtonSize,
    height: layout.glassButtonSize,
    alignItems: "center",
    justifyContent: "center",
  },
  link: {
    minHeight: layout.minTouchTarget,
    justifyContent: "center",
    alignSelf: "center",
    paddingHorizontal: 8,
  },
  // design/journeys A01, A02: the G at 46 pt from the left edge and the label centred across
  // the button. Colours, stroke and the Roboto label stay as Google's branding guidelines ask.
  google: {
    backgroundColor: color.googleSurface,
    borderWidth: 1,
    borderColor: color.googleStroke,
  },
  googleG: { position: "absolute", left: 45, width: 22, height: 22 },
  googleBusy: { position: "absolute", left: 45 },
  // design/journeys A02: two 147 pt rules at the field margins, "or" in Inter SemiBold 14 between.
  divider: { flexDirection: "row", alignItems: "center", height: 28 },
  dividerLine: { flex: 1, height: 1, backgroundColor: color.separator },
  dividerLabel: { width: 56, textAlign: "center" },
  disabled: { opacity: 0.45 },
});
