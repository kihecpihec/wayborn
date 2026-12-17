import React from "react";
import { StyleSheet, View } from "react-native";
import { AppText } from "./AppText";
import { GlassRoundButton } from "./Button";
import { layout } from "./tokens";

/** Tab root title, e.g. "Goals": Pixelify, with trailing controls and an optional line below. */
export function LargeTitleHeader({
  title,
  subtitle,
  accessory,
}: {
  title: string;
  subtitle?: string;
  /** Trailing control on the title row, e.g. the Settings button on Profile (PRF-01). */
  accessory?: React.ReactNode;
}) {
  return (
    <View style={styles.large}>
      <View style={styles.titleRow}>
        <AppText variant="tabTitle" accessibilityRole="header" style={styles.grow}>
          {title}
        </AppText>
        {accessory}
      </View>
      {subtitle && (
        <AppText
          variant="subtitle"
          tone="textSecondary"
          style={styles.subtitle}
        >
          {subtitle}
        </AppText>
      )}
    </View>
  );
}

/**
 * Pushed-screen header, e.g. SET-01: glass back button and a Pixelify 24 title.
 * Native stack headers replace this when native navigation lands (plan step 3);
 * it stays for screens over artwork (auth) where the system header is hidden.
 */
export function NavHeader({
  title,
  onBack,
  backLabel = "Back",
  accessory,
}: {
  /** Trailing control, e.g. the coin balance on the Shop (COS-03). */
  accessory?: React.ReactNode;
  title?: string;
  onBack?: () => void;
  backLabel?: string;
}) {
  return (
    <View style={styles.nav}>
      {onBack && (
        <GlassRoundButton
          icon="back"
          accessibilityLabel={backLabel}
          onPress={onBack}
        />
      )}
      {title && (
        <AppText
          variant="pushedTitle"
          accessibilityRole="header"
          numberOfLines={1}
          style={styles.navTitle}
        >
          {title}
        </AppText>
      )}
      {accessory && <View style={styles.accessory}>{accessory}</View>}
    </View>
  );
}

/** List section heading, e.g. "Today" and "Earlier" on M2-09. */
export function SectionHeader({ title }: { title: string }) {
  return (
    <AppText variant="sectionHeader" accessibilityRole="header">
      {title}
    </AppText>
  );
}

/** Grouped-list label, e.g. "PLAY" on SET-01 (uppercase, tracked, tertiary). */
export function SectionLabel({ title }: { title: string }) {
  return (
    <AppText
      variant="sectionLabel"
      tone="textTertiary"
      accessibilityRole="header"
      style={styles.label}
    >
      {title}
    </AppText>
  );
}

const styles = StyleSheet.create({
  large: { gap: 8, paddingHorizontal: layout.screenMargin },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: layout.glassButtonSize },
  grow: { flex: 1 },
  subtitle: { marginLeft: 2 },
  nav: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: layout.screenMargin,
  },
  navTitle: { flexShrink: 1 },
  accessory: { marginLeft: "auto" },
  label: { paddingHorizontal: 16 },
});
