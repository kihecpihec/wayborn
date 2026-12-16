// Shared pieces of the M10.1 screens (Mastery design package): grouped reward rows and the item-only stage.
import { useEffect, useState, type ReactNode } from "react";
import { Image, Pressable, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { CharacterShowcase } from "../showcase/CharacterShowcase";
import { REVEAL_STEPS, REVEAL_STEP_MS } from "../showcase/motion";
import { AppText, Icon, color, haptics, radius, useReduceMotion } from "../ui";

const burst = require("../../assets/progression/burst.png");

/** The approved 160 ms reveal: four 40 ms steps, none with Reduce Motion. */
export function Reveal() {
  const reduce = useReduceMotion();
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setStep((n) => (n >= REVEAL_STEPS ? n : n + 1)), REVEAL_STEP_MS);
    return () => clearInterval(timer);
  }, []);
  if (reduce || step >= REVEAL_STEPS) return null;
  const size = 90 + step * 50;
  return (
    <View style={styles.burstFrame} pointerEvents="none">
      <Image source={burst} style={{ width: size, height: size, opacity: 1 - step / REVEAL_STEPS }} accessibilityIgnoresInvertColors />
    </View>
  );
}

/** The screen's actions, kept at the bottom of a short screen as drawn and after the content of a long one. */
export function Actions({ children }: { children: ReactNode }) {
  return <View style={styles.actions}>{children}</View>;
}

export function Group({ children, testID }: { children: ReactNode; testID?: string }) {
  return <View style={styles.group} testID={testID}>{children}</View>;
}

export function RewardRow({
  image, title, detail, trailing, onPress, highlight = false, divided = false, rail, testID,
}: {
  image?: ImageSourcePropType;
  title: string;
  detail?: string;
  /** Owned, Next, Locked or an amount; a chevron is shown for rows that open something. */
  trailing?: { text: string; tone: "textAccent" | "textSuccess" | "textSecondary" };
  onPress?: () => void;
  highlight?: boolean;
  divided?: boolean;
  /** A step on a ladder: a line runs through the icons, ending at the first and last row. */
  rail?: "first" | "middle" | "last";
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : "text"}
      accessibilityLabel={[title, detail, trailing?.text].filter(Boolean).join(", ")}
      onPress={() => {
        haptics.selection();
        onPress?.();
      }}
      style={({ pressed }) => [styles.row, divided && styles.divided, highlight && styles.highlight, pressed && styles.pressed]}
    >
      {rail ? <View pointerEvents="none" style={[styles.rail, rail === "first" && styles.railFirst, rail === "last" && styles.railLast]} /> : null}
      {image ? (
        <View style={[styles.tile, rail ? styles.node : null]}>
          <Image source={image} resizeMode="contain" style={styles.icon} accessibilityIgnoresInvertColors />
        </View>
      ) : null}
      <View style={styles.grow}>
        <AppText variant="cardTitle" tone={highlight ? "textAccent" : "textPrimary"}>{title}</AppText>
        {detail ? <AppText variant="caption" tone="textSecondary">{detail}</AppText> : null}
      </View>
      {trailing ? <AppText variant="link" tone={trailing.tone}>{trailing.text}</AppText> : null}
      {onPress && !trailing ? <Icon name="chevronRight" size={18} color={color.textSecondary} /> : null}
    </Pressable>
  );
}

/** A scene with emblems or item icons on it and no wearer. */
export function ItemStage({ images, backdrop, height, label }: { images: ImageSourcePropType[]; backdrop: string; height: number; label: string }) {
  return (
    <CharacterShowcase look={{ head: "gold_cap", outfit: "trail_jacket", pack: "daypack" }} backdrop={backdrop} height={height} wearer={false} still>
      <View style={styles.showpieces} accessible accessibilityRole="image" accessibilityLabel={label}>
        {images.map((source, i) => (
          <Image key={i} source={source} resizeMode="contain" style={images.length === 1 ? styles.single : styles.several} accessibilityIgnoresInvertColors />
        ))}
      </View>
    </CharacterShowcase>
  );
}

export function SectionHead({ title, action, onPress }: { title: string; action?: string; onPress?: () => void }) {
  return (
    <View style={styles.sectionHead}>
      <AppText variant="windowHeading" accessibilityRole="header" style={styles.grow}>{title}</AppText>
      {action ? (
        <Pressable accessibilityRole="button" hitSlop={10} onPress={onPress}>
          <AppText variant="link" tone="textAccent">{action}</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  burstFrame: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  actions: { marginTop: "auto", gap: 10 },
  group: { borderRadius: radius.card, backgroundColor: color.surfaceRaised, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 14, paddingVertical: 11, minHeight: 60 },
  divided: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.progressTrack },
  highlight: { borderWidth: 1, borderColor: color.accent, borderRadius: radius.card },
  pressed: { opacity: 0.82 },
  tile: { width: 48, height: 48, borderRadius: 16, backgroundColor: "#24406a", alignItems: "center", justifyContent: "center" },
  icon: { width: 36, height: 36 },
  node: { borderRadius: 24 },
  rail: { position: "absolute", left: 37, width: 2, top: 0, bottom: 0, backgroundColor: color.progressTrack },
  railFirst: { top: "50%" },
  railLast: { bottom: "50%" },
  grow: { flex: 1, gap: 2 },
  showpieces: { position: "absolute", left: 0, right: 0, top: 0, bottom: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-evenly" },
  single: { width: 116, height: 116 },
  several: { width: 80, height: 80 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
});
