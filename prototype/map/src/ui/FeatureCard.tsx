// A 116 pt card over backdrop art (design/journeys 02 "Pinned objective", 68 "Ready to claim"): a kicker, a title,
// figures split by thin rules, and art or an action on the right. The art is existing backdrop artwork, pixelated.
import type { ReactNode } from "react";
import { Image, Pressable, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import { AppText } from "./AppText";
import { haptics } from "./haptics";
import { color, journeys } from "./tokens";

export function FeatureCard({
  source, kicker, kickerTone = "textAccent", title, figures, trailing, onPress, testID, accessibilityLabel, style,
}: {
  source: ImageSourcePropType;
  kicker: string;
  kickerTone?: "textAccent" | "textSuccess";
  title: string;
  figures: readonly string[];
  /** Item art or an action, centred on the right. An action must not sit inside a pressable card. */
  trailing?: ReactNode;
  onPress?: () => void;
  testID?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const body = (
    <>
      <Image source={source} resizeMode="cover" style={[styles.art, { imageRendering: "pixelated" } as object]} accessibilityIgnoresInvertColors />
      <View style={styles.shade} />
      <View style={styles.text}>
        <AppText variant="setupStep" tone={kickerTone} numberOfLines={1}>{kicker.toUpperCase()}</AppText>
        <AppText variant="cardHeadline" numberOfLines={1} style={styles.title}>{title}</AppText>
        <View style={styles.figures}>
          {figures.map((figure, i) => (
            <View key={i} style={styles.figure}>
              {i > 0 ? <View style={styles.rule} /> : null}
              <AppText variant="featureFigure" numberOfLines={1}>{figure}</AppText>
            </View>
          ))}
        </View>
      </View>
    </>
  );
  return (
    <View style={[styles.card, style]} testID={testID}>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel ?? [kicker, title, ...figures].join(", ")}
          onPress={() => {
            haptics.selection();
            onPress();
          }}
          style={({ pressed }) => [styles.fill, pressed && styles.pressed]}
        >
          {body}
        </Pressable>
      ) : (
        <View style={styles.fill} accessible accessibilityLabel={accessibilityLabel ?? [kicker, title, ...figures].join(", ")}>
          {body}
        </View>
      )}
      {trailing ? <View style={styles.trailing} pointerEvents="box-none">{trailing}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 116, borderRadius: 20, overflow: "hidden", backgroundColor: color.surfaceRaised, marginHorizontal: -2 },
  fill: { flex: 1, minHeight: 116 },
  pressed: { opacity: 0.86 },
  art: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
  shade: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    backgroundImage: `linear-gradient(90deg, ${journeys.deep}fc, ${journeys.deep}6b)`,
  },
  // The kicker at 15, the title at 41, the figures at 77; text stops before the trailing art or action.
  text: { paddingTop: 15, paddingLeft: 17, paddingRight: 108 },
  title: { marginTop: 8 },
  figures: { flexDirection: "row", alignItems: "center", marginTop: 6 },
  figure: { flexDirection: "row", alignItems: "center" },
  rule: { width: 1, height: 14, marginHorizontal: 10, backgroundColor: journeys.text, opacity: 0.52 },
  trailing: { position: "absolute", top: 0, bottom: 0, right: 15, justifyContent: "center" },
});
