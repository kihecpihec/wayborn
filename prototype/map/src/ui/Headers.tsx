import React from "react";
import { StyleSheet, View } from "react-native";
import { AppText } from "./AppText";
import { Tap } from "./motion";
import { haptics } from "./haptics";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { usePlaceTheme } from "./placeTheme";
import { color, layout } from "./tokens";

/**
 * A plain header control (design/journeys): a 22 pt icon in a 44 pt target, no
 * surface. Used for the trailing "More", refresh and info actions of pushed screens.
 */
export function HeaderIconButton({
  icon,
  accessibilityLabel,
  onPress,
  testID,
  size = 22,
  filled = false,
}: {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  testID?: string;
  size?: number;
  /** A round navy ground, for a control over a scene (design/places). */
  filled?: boolean;
}) {
  const place = usePlaceTheme();
  return (
    <Tap
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={2}
      press="control"
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      style={[headerStyles.icon, filled && headerStyles.filled, filled && place && { backgroundColor: place.surface }]}
    >
      <Icon name={icon} size={size} color={color.textPrimary} />
    </Tap>
  );
}

const headerStyles = StyleSheet.create({
  icon: { width: layout.glassButtonSize, height: layout.glassButtonSize, alignItems: "center", justifyContent: "center" },
  filled: { borderRadius: layout.glassButtonSize / 2, backgroundColor: color.surfaceRaised },
});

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
 * Pushed-screen header (design/journeys, 111 frames): a plain 25 pt back chevron
 * centred at x 28.5, an Inter ExtraBold 23 title from x 53, and an optional trailing
 * control whose 22 pt icon is centred at x 355. The row is 48 pt tall, centred 24 pt
 * below the safe area (y 76 in a 390 × 844 frame).
 */
export function NavHeader({
  title,
  onBack,
  backLabel = "Back",
  accessory,
  wordmark = false,
  playerName = false,
  titleAction,
}: {
  /** design/places profile 23: a control right beside the title (the pencil that renames it). */
  titleAction?: React.ReactNode;
  /** Trailing control, e.g. "More" or the coin balance on the Shop (COS-03). */
  accessory?: React.ReactNode;
  title?: string;
  /** design/journeys S01: the title set as the Black Italic "FRONTIER" wordmark. */
  wordmark?: boolean;
  /** design/places activity 23: a camp is titled with its player's name, in Pixelify. */
  playerName?: boolean;
  onBack?: () => void;
  backLabel?: string;
}) {
  return (
    <View style={[styles.nav, !onBack && styles.navNoBack]}>
      {onBack && (
        <Tap
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          press="control"
          onPress={() => {
            haptics.selection();
            onBack();
          }}
          style={styles.back}
        >
          <Icon name="back" size={25} color={color.textPrimary} />
        </Tap>
      )}
      {title && (
        <AppText variant={wordmark ? "frontierWordmark" : playerName ? "campName" : "navTitle"} accessibilityRole="header" numberOfLines={1} style={[styles.navTitle, wordmark && styles.wordmark]}>
          {title}
        </AppText>
      )}
      {titleAction}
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
    minHeight: layout.minTouchTarget,
    paddingLeft: 6.5,
    paddingRight: 13,
  },
  navNoBack: { paddingLeft: layout.screenMargin },
  back: { width: layout.glassButtonSize, height: layout.glassButtonSize, alignItems: "center", justifyContent: "center", marginRight: 2.5 },
  navTitle: { flexShrink: 1 },
  // S01: the italic wordmark starts 2 pt before a plain title.
  wordmark: { marginLeft: -2 },
  accessory: { marginLeft: "auto", flexDirection: "row", alignItems: "center" },
  label: { paddingHorizontal: 16 },
});
