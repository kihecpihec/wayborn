import { StyleSheet, View } from "react-native";
import { AppText } from "./AppText";
import { Fill } from "./motion";
import { usePlaceTheme } from "./placeTheme";
import { color, radius } from "./tokens";
import { xpBarSegments, type XpBarInput } from "./xpBar";

export type XpBarProps = XpBarInput & {
  /** compact: 5 pt (player chip). regular: 8 pt (completion sheet). */
  size?: "compact" | "regular";
  /** Spoken summary, e.g. "Level 12, 7,480 of 7,800 XP confirmed". */
  accessibilityLabel: string;
  width?: number;
};

/**
 * Level progress. Confirmed XP is a solid gold fill; a pending estimate is a separate
 * dashed translucent segment and is never added to the confirmed fill.
 */
export function XpBar({
  size = "regular",
  accessibilityLabel,
  width,
  ...input
}: XpBarProps) {
  const { confirmed, estimate } = xpBarSegments(input);
  const compact = size === "compact";
  const place = usePlaceTheme();
  // Journeys level track: 7 pt, fully rounded (design/journeys 01); 8 in the camp (design/places profile 01).
  const height = compact ? 5 : place ? 8 : 7;
  const r = compact ? radius.barCompact : 3.5;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{
        min: input.levelStartXp,
        max: input.levelEndXp,
        now: Math.min(
          input.levelEndXp,
          Math.max(input.levelStartXp, input.confirmedXp),
        ),
      }}
      style={[
        styles.track,
        {
          height,
          borderRadius: r,
          width,
          backgroundColor: compact
            ? color.progressTrackCompact
            : (place?.track ?? color.progressTrack),
        },
      ]}
    >
      <Fill
        share={confirmed}
        style={{
          height,
          borderRadius: r,
          backgroundColor: color.accent,
        }}
      />
      {estimate > 0 && place ? (
        // design/places profile 05: 4 pt dashes after the confirmed end, never joined to it.
        <View testID="xp-bar-estimate" style={[styles.dashes, { width: `${estimate * 100}%` }]}>
          {Array.from({ length: Math.max(1, Math.ceil(estimate * 44)) }, (_, i) => <View key={i} style={styles.dash} />)}
        </View>
      ) : estimate > 0 && (
        <View
          testID="xp-bar-estimate"
          style={{
            width: `${estimate * 100}%`,
            height,
            borderRadius: r,
            backgroundColor: color.accentEstimate,
            borderWidth: 1,
            borderStyle: "dashed",
            borderColor: color.accent,
          }}
        />
      )}
    </View>
  );
}

/** `Native / Step progress` (onboarding steps). */
export function StepProgress({
  total,
  current,
}: {
  total: number;
  current: number;
}) {
  return (
    <View
      style={styles.row6}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${current} of ${total}`}
      accessibilityValue={{ min: 1, max: total, now: current }}
    >
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[
            styles.step,
            {
              backgroundColor:
                i < current ? color.accent : color.indicatorInactive,
            },
          ]}
        />
      ))}
    </View>
  );
}

/** `Native / Page dots` (intro pages). The active page is a wide gold capsule. */
export function PageDots({
  total,
  current,
}: {
  total: number;
  current: number;
}) {
  return (
    <View
      style={styles.row8}
      accessible
      accessibilityLabel={`Page ${current} of ${total}`}
    >
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            i === current - 1
              ? styles.dotActive
              : { backgroundColor: color.dotInactive },
          ]}
        />
      ))}
    </View>
  );
}

/** `Native / Stat`: Jersey 20 value over a Signika label (HUD). */
export function Stat({
  value,
  label,
  tone = "textPrimary",
  accessibilityLabel,
}: {
  value: string;
  label: string;
  /** M2-04 draws the paused time, which is not counted, in mist. */
  tone?: "textPrimary" | "textSecondary";
  accessibilityLabel?: string;
}) {
  return (
    <View
      style={styles.stat}
      accessible
      accessibilityLabel={accessibilityLabel ?? `${label}: ${value}`}
    >
      <AppText variant="stat" tone={tone} chrome style={{ fontVariant: ["tabular-nums"] }}>
        {value}
      </AppText>
      <AppText variant="caption" tone="textSecondary" chrome>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  dashes: { flexDirection: "row", gap: 4, marginLeft: 3, minWidth: 4, overflow: "hidden" },
  dash: { width: 4, height: 8, backgroundColor: color.accent },
  track: { flexDirection: "row", overflow: "hidden" },
  row6: { flexDirection: "row", gap: 6 },
  row8: { flexDirection: "row", gap: 8, alignItems: "center" },
  step: { width: 34, height: 5, borderRadius: 3 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 22, backgroundColor: color.accent },
  stat: { gap: 2 },
});
