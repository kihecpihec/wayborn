// Shared frames for signing in and the onboarding (design/places onboarding): the gate behind every sign-in screen, and the
// steps along the road. Screens are fixed like native screens: the scene gets shorter first, and they scroll only when
// their content still does not fit (keyboard, small display, large text).
import { StatusBar } from "expo-status-bar";
import { useEffect, useState, type ReactNode } from "react";
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSceneScale } from "../places/PlaceScreen";
import { Appear, AppText, Fill, InfoNotice, NavHeader, PlaceThemeProvider, Tap, color, layout, places, type PlaceName } from "../ui";
import { Gate, useRoad } from "./Road";
import { SCENE, sceneEnd, titledEnd } from "./roadLayout";

/** Browser tests have no software keyboard: a development test states that it is up and makes the page as short as it leaves it. */
const testKeyboard = () => __DEV__ && !!(globalThis as { __waybornTestKeyboard?: boolean }).__waybornTestKeyboard;

/** True while the software keyboard is shown. */
export function useKeyboardShown() {
  const [shown, setShown] = useState(testKeyboard);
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
function FitScrollView({ children, onView, scroll }: {
  children: ReactNode;
  /** The height there is, less the keyboard. */
  onView: (height: number) => void;
  /** Follows the scrolling, for a scene behind the page. */
  scroll?: Animated.Value;
}) {
  const [viewport, setViewport] = useState(0);
  const [content, setContent] = useState(0);
  const keyboard = useKeyboardShown();
  const overflow = viewport > 0 && content > viewport + 1;
  const scrollable = overflow || keyboard;
  return (
    <Animated.ScrollView
      testID="entry-scroll"
      scrollEnabled={scrollable}
      bounces={scrollable && !scroll}
      alwaysBounceVertical={false}
      overScrollMode="never"
      showsVerticalScrollIndicator={overflow}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      contentInsetAdjustmentBehavior="never"
      scrollEventThrottle={16}
      onScroll={scroll ? Animated.event([{ nativeEvent: { contentOffset: { y: scroll } } }], { useNativeDriver: Platform.OS !== "web" }) : undefined}
      onLayout={(e) => {
        setViewport(e.nativeEvent.layout.height);
        onView(e.nativeEvent.layout.height);
      }}
      onContentSizeChange={(_w, h) => setContent(h)}
      contentContainerStyle={styles.scroll}
    >
      {children}
    </Animated.ScrollView>
  );
}

function Avoiding({ children }: { children: ReactNode }) {
  return <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>{children}</KeyboardAvoidingView>;
}

/** The home indicator and the 14 pt the frames keep over it. */
const useBottom = () => Math.max(useSafeAreaInsets().bottom, 16) + 14;

/** The same gate stands behind Welcome, every sign-in screen and the launch. `end`: where its scene ends in the frame. */
export function GateScreen({ testID, look = "plain", end = 334, room = 0, title, onBack, over, children }: {
  testID: string;
  look?: "moon" | "plain" | "letterbox";
  end?: number;
  /** Points the scene may grow by where the content leaves them free. */
  room?: number;
  title?: string;
  onBack?: () => void;
  /** Over the scene; it is told how much shorter the scene is than drawn. */
  over?: (shorter: number) => ReactNode;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const scale = useSceneScale();
  const { height } = useWindowDimensions();
  const bottom = useBottom();
  const [view, setView] = useState(height);
  const [body, setBody] = useState(0);
  const typing = useKeyboardShown();
  const space = { view, body: body + bottom, most: end * scale + room };
  // The title ends 48 pt under the status bar; the player's cap is 152 pt above the end of the scene.
  const clear = insets.top + 48 + 156 * scale;
  const at = title ? titledEnd({ ...space, typing, clear, road: insets.top + 52 }) : sceneEnd({ ...space, least: insets.top + 110 });
  return (
    <PlaceThemeProvider place="gate">
      <View style={[styles.fill, styles.gate]} testID={testID}>
        <StatusBar style="light" />
        <Avoiding>
          <FitScrollView onView={setView}>
            <Gate look={look} end={at} empty={!!title && typing && at < clear} />
            <View style={{ height: at, paddingTop: insets.top }}>
              {title ? <View style={styles.nav}><NavHeader title={title} onBack={onBack} /></View> : null}
              {over?.(end * scale - at)}
            </View>
            <View style={{ paddingBottom: bottom }}>
              <View style={styles.body} onLayout={(e) => setBody(e.nativeEvent.layout.height)}>{children}</View>
            </View>
          </FitScrollView>
        </Avoiding>
      </View>
    </PlaceThemeProvider>
  );
}

/** Between the words and the actions of a step, at least. */
const PAD = 7;

/** One stop on the road: the scene above, the words and controls under it, its actions at the bottom (02 to 06, 15 to 21). */
export function RoadStep({ testID, step, place = "road", title, longTitle = false, line, children, actions }: {
  testID: string;
  /** Four points smaller, so that it stays on one line (04). */
  longTitle?: boolean;
  /** "2 of 4"; a player from before the four steps, and the last screen, see none. */
  step?: number | null;
  place?: PlaceName;
  title?: string;
  line?: string;
  children?: ReactNode;
  actions: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const scale = useSceneScale();
  const road = useRoad();
  const typing = useKeyboardShown();
  const { height } = useWindowDimensions();
  const [view, setView] = useState(height);
  const [words, setWords] = useState(0);
  const [foot, setFoot] = useState(0);
  const home = useBottom();
  const bottom = typing ? 14 : home;
  const whole = SCENE * scale;
  const measured = words > 0 && foot > 0;
  const end = sceneEnd({ view, body: measured ? 8 + words + PAD + foot + bottom : 0, most: whole, least: (typing ? 170 : 244) * scale });
  useEffect(() => {
    road.scroll.setValue(0);
  }, [road]);
  useEffect(() => {
    if (measured) road.lift(whole - end);
  }, [road, whole, end, measured]);
  return (
    <PlaceThemeProvider place={place}>
      <View style={styles.fill} testID={testID}>
        <StatusBar style="light" />
        <Avoiding>
          <FitScrollView onView={setView} scroll={road.scroll}>
            <Appear rise={0} style={styles.grow}>
              <View style={{ height: end, paddingTop: insets.top }}>{step && !typing ? <StepsTaken step={step} /> : null}</View>
              <View style={[styles.body, styles.words]}>
                <View onLayout={(e) => setWords(e.nativeEvent.layout.height)}>
                  {title && !typing ? (
                    <>
                      <AppText variant="placeTitle" align="center" accessibilityRole="header" style={longTitle && styles.longTitle}>{title}</AppText>
                      {line ? <AppText variant="rowValue" tone="textSecondary" align="center" style={styles.line}>{line}</AppText> : null}
                    </>
                  ) : null}
                  {children}
                </View>
              </View>
              <View style={[styles.body, styles.actions, { paddingBottom: bottom }]}>
                {/* One button stands where it stands beside a second one. */}
                <View style={!typing && view > 750 ? styles.pair : null} onLayout={(e) => setFoot(e.nativeEvent.layout.height)}>{actions}</View>
              </View>
            </Appear>
          </FitScrollView>
        </Avoiding>
      </View>
    </PlaceThemeProvider>
  );
}

/** "2 of 4" and four segments over the scene. */
function StepsTaken({ step, of = 4 }: { step: number; of?: number }) {
  return (
    <View style={styles.steps} accessible accessibilityRole="header" accessibilityLabel={`Set up, step ${step} of ${of}`}>
      <AppText variant="headNote" chrome>{`${step} of ${of}`}</AppText>
      <View style={styles.segments}>
        {Array.from({ length: of }, (_, i) => (
          <View key={i} style={[styles.segment, i < step - 1 && styles.segmentDone]}>
            {/* The step just reached fills in. */}
            {i === step - 1 ? <Fill share={1} style={[styles.segmentNow, styles.segmentDone]} /> : null}
          </View>
        ))}
      </View>
    </View>
  );
}

/** A message after an action (14): an error from the server or a confirmation. Only the text carries the alert role. */
export function FormNotice({ text, tone = "error", style }: { text: string; tone?: "error" | "success" | "info"; style?: StyleProp<ViewStyle> }) {
  if (!text) return null;
  const look = {
    error: { icon: "alert", color: color.danger },
    success: { icon: "confirmed", color: color.success },
    info: { icon: "info", color: color.textPrimary },
  } as const;
  return <View style={style}><InfoNotice alert icon={look[tone].icon} iconColor={look[tone].color} text={text} minHeight={48} /></View>;
}

/** Gold text action with a 44 pt touch target (`Native / Text link`). */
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
  variant?: "link" | "rowTitle" | "headNote";
  tone?: "textAccent" | "textSecondary" | "textPrimary";
  accessibilityLabel?: string;
  align?: "flex-start" | "center" | "flex-end";
  /** The running resend countdown keeps its full contrast. */
  dimWhenDisabled?: boolean;
}) {
  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={[styles.inlineLink, align && { alignSelf: align }, disabled && dimWhenDisabled && { opacity: 0.45 }]}
    >
      <AppText variant={variant} tone={tone}>
        {label}
      </AppText>
    </Tap>
  );
}

/** A centred text action under the primary button, 44 pt tall. */
export function FooterAction({ label, onPress, disabled, tone = "textPrimary", style, accessibilityLabel }: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: "textPrimary" | "textAccent" | "textSecondary";
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  return (
    <View style={[styles.footer, style]}>
      <InlineLink label={label} variant="rowTitle" tone={tone} onPress={onPress} disabled={disabled} accessibilityLabel={accessibilityLabel} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  grow: { flexGrow: 1 },
  gate: { backgroundColor: places.road.pages[0], overflow: "hidden" },
  scroll: { flexGrow: 1 },
  nav: { marginTop: 3 },
  body: { paddingHorizontal: layout.screenMargin },
  words: { paddingTop: 8 },
  longTitle: { fontSize: 25 },
  line: { marginTop: 2 },
  actions: { marginTop: "auto", paddingTop: PAD },
  pair: { minHeight: 106 },
  footer: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  // 02: y 66 to 86 under a 48 pt status bar.
  steps: { marginTop: 18, height: 20, marginHorizontal: layout.screenMargin, flexDirection: "row", alignItems: "center", gap: 10 },
  segments: { flex: 1, flexDirection: "row", gap: 6 },
  segment: { flex: 1, height: 5, borderRadius: 3, backgroundColor: places.road.stepAhead },
  segmentDone: { backgroundColor: color.accent },
  segmentNow: { height: 5, borderRadius: 3 },
  inlineLink: { minHeight: 44, justifyContent: "center", paddingHorizontal: 2 },
});
