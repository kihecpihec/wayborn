import React from "react";
import { StyleSheet, View } from "react-native";
import { AppText } from "./AppText";
import { GlassRoundButton } from "./Button";
import { layout } from "./tokens";

/** Tab root title, e.g. "Activity" on M2-09: Pixelify 40 plus a Nunito subtitle. */
export function LargeTitleHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.large}>
      <AppText variant="largeTitle" accessibilityRole="header">
        {title}
      </AppText>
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
 * Pushed-screen header, e.g. SET-01: glass back button and a Pixelify 28 title.
 * Native stack headers replace this when native navigation lands (plan step 3);
 * it stays for screens over artwork (auth) where the system header is hidden.
 */
export function NavHeader({
  title,
  onBack,
  backLabel = "Back",
}: {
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
          variant="title"
          accessibilityRole="header"
          numberOfLines={1}
          style={styles.navTitle}
        >
          {title}
        </AppText>
      )}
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
  subtitle: { marginLeft: 2 },
  nav: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: layout.screenMargin,
  },
  navTitle: { flexShrink: 1 },
  label: { paddingHorizontal: 16 },
});
