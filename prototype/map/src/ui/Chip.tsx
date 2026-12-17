import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { AppText } from "./AppText";
import { GlassSurface } from "./Glass";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import {
  syncStatusAppearance,
  type ChipSurface,
  type GpsStatusState,
  type SyncStatusState,
} from "./statusAppearance";
import { color, layout, shadow, type ColorRole } from "./tokens";

export type ChipProps = {
  label: string;
  icon?: IconName;
  iconTone?: ColorRole;
  /** glass (`Native / Chip · glass`), gold (`Native / Chip · gold`), green (confirmed), outline. */
  surface?: ChipSurface;
  /** Status chips are read as one element; pass `onPress` only for a real action. */
  onPress?: () => void;
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
};

const labelTone: Record<ChipSurface, ColorRole> = {
  glass: "textPrimary",
  outline: "textPrimary",
  gold: "textOnGold",
  green: "textOnGreen",
};

export function Chip({
  label,
  icon,
  iconTone,
  surface = "glass",
  onPress,
  accessibilityLabel,
  testID,
  style,
}: ChipProps) {
  const tone = labelTone[surface];
  const content = (
    <>
      {icon && (
        <Icon
          name={icon}
          size={15}
          color={color[iconTone ?? defaultIconTone(surface)]}
        />
      )}
      <AppText
        variant="chip"
        tone={tone}
        numberOfLines={1}
        chrome
        style={styles.label}
      >
        {label}
      </AppText>
    </>
  );
  const glass = surface === "glass";
  const chipStyle = [styles.chip, !glass && surfaceStyle[surface], style];
  const body = glass ? (
    <GlassSurface radius={layout.chipHeight / 2} style={[styles.chip, styles.glassShadow, style]}>
      {content}
    </GlassSurface>
  ) : null;
  if (onPress)
    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        onPress={onPress}
        hitSlop={(layout.minTouchTarget - layout.chipHeight) / 2}
        style={({ pressed }) => (glass ? styles.glassHit : [chipStyle, pressed && { opacity: 0.82 }])}
      >
        {body ?? content}
      </Pressable>
    );
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? label}
      style={glass ? styles.glassHit : chipStyle}
    >
      {body ?? content}
    </View>
  );
}

function defaultIconTone(surface: ChipSurface): ColorRole {
  return surface === "glass" || surface === "outline"
    ? "accent"
    : labelTone[surface];
}

/** `M2 / Sync status`. The label comes from syncCopy.ts. */
export function SyncStatusChip({
  state,
  label,
  surface,
  testID,
}: {
  state: SyncStatusState;
  label: string;
  /** M2-06 shows the waiting state as a gold chip on the completion sheet. */
  surface?: ChipSurface;
  testID?: string;
}) {
  const look = syncStatusAppearance[state];
  const chosen = surface ?? look.surface;
  return (
    <Chip
      testID={testID}
      label={label}
      icon={look.icon}
      iconTone={chosen === look.surface ? look.iconTone : undefined}
      surface={chosen}
    />
  );
}

/**
 * The dark pill of the simplified map (design/simplicity 05 and 10): text only, its tone
 * carried by the words as well as the colour.
 */
export function MapPill({
  label,
  tone = "textPrimary",
  onPress,
  accessibilityHint,
  testID,
  style,
}: {
  label: string;
  tone?: ColorRole;
  onPress?: () => void;
  accessibilityHint?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const body = (
    <GlassSurface radius={17} tone="panel" stroke={false} style={styles.pill}>
      <AppText variant="linkSmall" tone={tone} chrome style={styles.label}>
        {label}
      </AppText>
    </GlassSurface>
  );
  if (onPress)
    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        onPress={onPress}
        hitSlop={8}
        style={({ pressed }) => [styles.glassHit, pressed && { opacity: 0.82 }, style]}
      >
        {body}
      </Pressable>
    );
  return (
    <View testID={testID} accessible accessibilityRole="text" accessibilityLabel={label} style={[styles.glassHit, style]}>
      {body}
    </View>
  );
}

const gpsTone: Record<GpsStatusState, ColorRole> = {
  good: "success",
  acquiring: "textPrimary",
  weak: "accent",
  lost: "accent",
  offline: "textSecondary",
  paused: "textPrimary",
};

/** `M2 / GPS status`. */
export function GpsStatusChip({
  state,
  label,
  testID,
}: {
  state: GpsStatusState;
  label: string;
  testID?: string;
}) {
  return <MapPill testID={testID} label={label} tone={gpsTone[state]} />;
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: "flex-start",
    minHeight: layout.chipHeight,
    borderRadius: layout.chipHeight / 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    maxWidth: "100%",
  },
  label: { flexShrink: 1 },
  glassHit: { alignSelf: "flex-start", maxWidth: "100%" },
  pill: { minHeight: 32, justifyContent: "center", paddingHorizontal: 20, paddingVertical: 4 },
  glassShadow: { boxShadow: shadow.glass, alignSelf: "auto" },
});

const surfaceStyle = StyleSheet.create({
  glass: {
    backgroundColor: color.surfaceGlass,
    borderWidth: 1,
    borderColor: color.strokeGlass,
    boxShadow: shadow.glass,
  },
  outline: { borderWidth: 1, borderColor: color.strokeGlass },
  gold: { backgroundColor: color.actionPrimary },
  green: { backgroundColor: color.success },
});
