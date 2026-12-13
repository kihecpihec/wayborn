// Shared frame for the account entry and onboarding screens (design page 05):
// navy page, artwork backdrop, glass back button, keyboard avoidance and light status
// bar. No tab bar appears in this flow. Screens are fixed like native screens: they
// scroll only when their content does not fit (keyboard, small display, large text).
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState, type ReactNode } from "react";
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, GlassRoundButton, Icon, color, layout } from "../ui";
import {
  ArtLayer,
  DESIGN_WIDTH,
  Fade,
  PlacedAvatar,
  Sparks,
  bandFadeStops,
  entryArt,
  statusFadeStops,
  toNavyStops,
} from "./EntryArt";

export type Backdrop =
  /** ENT-02/03 (250 pt) and ENT-17/18 (340 pt): artwork band fading into navy. */
  | { kind: "band"; art: "mountains" | "village" | "forest"; height: 250 | 340 }
  /** ENT-16 (envelope) and ENT-11 (character): the night stage. */
  | { kind: "stage"; scene: "mail" | "character" }
  /** ENT-06, ENT-07: the backdrop glow. */
  | { kind: "glow" };

/**
 * Space below the header row (back button), for placing content at an absolute
 * design position under full-bleed art: `max(0, designY * k - useHeaderBottom())`.
 */
export function useHeaderBottom() {
  const insets = useSafeAreaInsets();
  return Math.max(insets.top, 20) + 4 + layout.glassButtonSize;
}

/** Width scale against the 390 pt design frame, capped so tablets stay composed. */
export function useDesignScale() {
  const { width } = useWindowDimensions();
  return Math.min(width, 430) / DESIGN_WIDTH;
}

/** True while the software keyboard is shown. */
function useKeyboardShown() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setShown(true));
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setShown(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return shown;
}

/**
 * A screen-sized container that behaves like a fixed native screen: scrolling,
 * bouncing and the indicator are off while the content fits, and turn on only when
 * it does not (a small display, a large accessibility text size) or while the
 * keyboard is up, so every field and action stays reachable.
 */
export function FitScrollView({
  children,
  contentContainerStyle,
  testID = "entry-scroll",
}: {
  children: ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const [viewport, setViewport] = useState(0);
  const [content, setContent] = useState(0);
  const keyboard = useKeyboardShown();
  const overflow = viewport > 0 && content > viewport + 1;
  const scrollable = overflow || keyboard;
  return (
    <ScrollView
      testID={testID}
      scrollEnabled={scrollable}
      bounces={scrollable}
      alwaysBounceVertical={false}
      overScrollMode="never"
      showsVerticalScrollIndicator={overflow}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      contentInsetAdjustmentBehavior="never"
      onLayout={(e) => setViewport(e.nativeEvent.layout.height)}
      onContentSizeChange={(_w, h) => setContent(h)}
      contentContainerStyle={[styles.scroll, contentContainerStyle]}
    >
      {children}
    </ScrollView>
  );
}

export function EntryScaffold({
  backdrop,
  onBack,
  backLabel = "Back",
  topCenter,
  topRight,
  bottomSpace = 16,
  children,
  testID,
}: {
  backdrop: Backdrop;
  onBack?: () => void;
  backLabel?: string;
  topCenter?: ReactNode;
  topRight?: ReactNode;
  /** Space above the home indicator; screens with a pinned primary action use less. */
  bottomSpace?: number;
  children: ReactNode;
  testID?: string;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.page} testID={testID}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.page}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <FitScrollView contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + bottomSpace }}>
          <BackdropArt backdrop={backdrop} />
          <View style={[styles.header, { marginTop: Math.max(insets.top, 20) + 4 }]}>
            {onBack ? (
              <GlassRoundButton icon="back" accessibilityLabel={backLabel} onPress={onBack} />
            ) : (
              <View style={styles.headerSpacer} />
            )}
            {topCenter}
            {topRight}
          </View>
          {children}
        </FitScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function BackdropArt({ backdrop }: { backdrop: Backdrop }) {
  const k = useDesignScale();
  if (backdrop.kind === "glow")
    return (
      <ArtLayer>
        <Fade top={0} height={420} stops={[[color.backgroundGlow, 0], [`${color.background}00`, 1]]} />
      </ArtLayer>
    );
  if (backdrop.kind === "band") {
    const h = backdrop.height;
    return (
      <ArtLayer>
        <Image
          source={entryArt[backdrop.art]}
          resizeMode="cover"
          style={{ position: "absolute", left: 0, right: 0, top: 0, height: h, width: "100%" }}
        />
        <Fade top={h - 200} height={200} stops={bandFadeStops} />
        <Fade top={0} height={110} stops={statusFadeStops} />
      </ArtLayer>
    );
  }
  const stageHeight = 440 * k;
  return (
    <ArtLayer>
      <Image
        source={entryArt.stage}
        resizeMode="stretch"
        style={{ position: "absolute", left: 0, top: 0, width: DESIGN_WIDTH * k, height: stageHeight }}
      />
      <Fade top={(backdrop.scene === "mail" ? 300 : 310) * k} height={(backdrop.scene === "mail" ? 140 : 130) * k} stops={toNavyStops} />
      <Fade top={0} height={100 * k} stops={statusFadeStops} />
      {backdrop.scene === "mail" ? (
        <>
          <Image
            source={entryArt.mail}
            resizeMode="stretch"
            style={{ position: "absolute", left: 111 * k, top: 150 * k, width: 168 * k, height: 126 * k }}
          />
          <Sparks k={k} points={[[60, 110, 14], [318, 170, 12], [110, 300, 10], [290, 296, 12]]} />
          <PlacedAvatar x={171} y={326} k={k} />
        </>
      ) : (
        <>
          {/* Entry glow: dashed outer and solid inner rings under the character. */}
          <View style={[styles.ring, { left: 95 * k, top: 330 * k, width: 200 * k, height: 50 * k, borderColor: color.stageRingOuter, borderStyle: "dashed" }]} />
          <View style={[styles.ring, { left: 125 * k, top: 338 * k, width: 140 * k, height: 34 * k, borderColor: color.stageRingInner }]} />
          <Image
            source={entryArt.character}
            resizeMode="stretch"
            style={{ position: "absolute", left: 115 * k, top: 130 * k, width: 160 * k, height: 198 * k }}
          />
          <Sparks
            k={k}
            points={[[56, 150, 14], [318, 128, 16], [64, 262, 12], [322, 250, 14], [96, 86, 10], [282, 86, 12], [40, 60, 10]]}
          />
        </>
      )}
    </ArtLayer>
  );
}

/** Pixelify screen title and a Nunito subtitle (ENT-02, 03, 17, 18). */
export function EntryTitle({
  title,
  subtitle,
  align = "left",
}: {
  title: string;
  subtitle?: ReactNode;
  align?: "left" | "center";
}) {
  return (
    <View style={styles.titleBlock}>
      <AppText variant="entryTitle" accessibilityRole="header" align={align}>
        {title}
      </AppText>
      {subtitle ? (
        typeof subtitle === "string" ? (
          <AppText variant="entrySubtitle" tone="textSecondary" align={align}>
            {subtitle}
          </AppText>
        ) : (
          subtitle
        )
      ) : null}
    </View>
  );
}

/**
 * A message after an action: an error from the server (rival-soft) or a confirmation.
 * Not drawn in the design (page 05 lists error states as not designed); follows the
 * text field helper pattern. Only the text carries the alert role, so assistive
 * technology and tests read exactly the message.
 */
export function FormNotice({
  text,
  tone = "error",
  testID,
}: {
  text: string;
  tone?: "error" | "success" | "info";
  testID?: string;
}) {
  if (!text) return null;
  const look = {
    error: { icon: "alert", color: color.danger, text: "textDanger" },
    success: { icon: "confirmed", color: color.success, text: "textSuccess" },
    info: { icon: "info", color: color.textSecondary, text: "textSecondary" },
  } as const;
  return (
    <View style={styles.notice} testID={testID}>
      <Icon name={look[tone].icon} size={18} color={look[tone].color} />
      <AppText
        variant="noticeTitle"
        tone={look[tone].text}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={styles.noticeText}
      >
        {text}
      </AppText>
    </View>
  );
}

/** "New to Wayborn? Create account" style prompt with a gold action. */
export function SwitchPrompt({
  prompt,
  action,
  onPress,
  disabled,
}: {
  prompt: string;
  action: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.switchRow}>
      <AppText variant="entrySubtitle" tone="textSecondary">
        {prompt}
      </AppText>
      <InlineLink label={action} onPress={onPress} disabled={disabled} />
    </View>
  );
}

/** Gold text action with a 48 pt touch target (`Native / Text link`). */
export function InlineLink({
  label,
  onPress,
  disabled,
  variant = "link",
  tone = "textAccent",
  accessibilityLabel,
  align,
  dimWhenDisabled = true,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: "link" | "linkSmall" | "quietLink";
  tone?: "textAccent" | "textSecondary";
  accessibilityLabel?: string;
  align?: "flex-start" | "center" | "flex-end";
  /** ENT-16 draws the running resend countdown in full gold. */
  dimWhenDisabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.inlineLink,
        align && { alignSelf: align },
        pressed && { opacity: 0.7 },
        disabled && dimWhenDisabled && { opacity: 0.45 },
      ]}
    >
      <AppText variant={variant} tone={tone}>
        {label}
      </AppText>
    </Pressable>
  );
}

/** Icon tile with title and detail (ENT-06 reasons, ENT-11 promises). */
export function FeatureRow({
  icon,
  title,
  detail,
}: {
  icon: React.ComponentProps<typeof Icon>["name"];
  title: string;
  detail?: string;
}) {
  return (
    <View style={styles.feature} accessible accessibilityLabel={detail ? `${title}. ${detail}` : title}>
      <View style={styles.featureTile}>
        <Icon name={icon} size={20} color={color.accent} />
      </View>
      <View style={styles.featureText}>
        <AppText variant={detail ? "featureTitle" : "promise"}>{title}</AppText>
        {detail && (
          <AppText variant="featureDetail" tone="textSecondary">
            {detail}
          </AppText>
        )}
      </View>
    </View>
  );
}

/** "Your adventures are safe" card (ENT-17, ENT-18). */
export function SafeWorkCard() {
  return (
    <View style={styles.safeCard} accessible>
      <View style={styles.safeTile}>
        <Icon name="shieldCheck" size={20} color={color.success} />
      </View>
      <View style={styles.featureText}>
        <AppText variant="featureTitle">Your adventures are safe</AppText>
        <AppText variant="featureDetail" tone="textSecondary">
          Anything saved on this device stays here and syncs once you are back in.
        </AppText>
      </View>
    </View>
  );
}

export const entryStyles = StyleSheet.create({
  /** Column of form content with the 20 pt screen margins. */
  body: { paddingHorizontal: layout.screenMargin, gap: 16 },
});

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.background },
  scroll: { flexGrow: 1 },
  header: {
    height: layout.glassButtonSize,
    marginHorizontal: layout.screenMargin,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerSpacer: { width: layout.glassButtonSize },
  ring: { position: "absolute", borderWidth: 3, borderRadius: "50%" },
  titleBlock: { gap: 7 },
  notice: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  noticeText: { flex: 1 },
  switchRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    columnGap: 6,
  },
  inlineLink: { minHeight: 44, justifyContent: "center", paddingHorizontal: 2 },
  feature: { flexDirection: "row", gap: 14, alignItems: "flex-start" },
  featureTile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: color.accentTint,
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: { flex: 1, gap: 3, paddingTop: 1 },
  safeCard: {
    flexDirection: "row",
    gap: 14,
    padding: 16,
    paddingTop: 18,
    borderRadius: 22,
    backgroundColor: color.surfaceRaised,
  },
  safeTile: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: color.successTint,
    alignItems: "center",
    justifyContent: "center",
  },
});
