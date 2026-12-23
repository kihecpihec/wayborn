import { type ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  LargeTitleHeader,
  NavHeader,
  PlaceThemeProvider,
  ScreenBackground,
  layout,
  type PlaceName,
} from "../ui";
import { bannerInTabBarAccessory, SessionAdventureBanner, useAdventureBanner } from "./AdventureBanner";

/**
 * Root of every non-Map tab (M2-09, M2-15): navy background, Pixelify large title and,
 * while an adventure is under way, the active-adventure banner directly above the tab
 * bar. On iOS 26 and later the banner is the tab bar's bottom accessory instead
 * (see AppTabs), so it is not drawn here.
 */
export function TabScreen({
  title,
  subtitle,
  headerAccessory,
  header,
  testID,
  children,
}: {
  /** Replaces the large title (Profile draws the player's name and balance). */
  header?: ReactNode;
  testID?: string;
  title: string;
  subtitle?: string;
  headerAccessory?: ReactNode;
  children?: ReactNode;
}) {
  // All tabs stay mounted, so only the focused one may set the status bar style.
  const focused = useIsFocused();
  return (
    <ScreenBackground>
      {focused && <StatusBar style="light" />}
      <SafeAreaView
        testID={testID ?? `${title.toLowerCase()}-screen`}
        style={styles.safe}
        // The bottom inset includes the tab bar where content runs under it (iOS).
        edges={["top", "left", "right", "bottom"]}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
        >
          {header ?? <LargeTitleHeader title={title} subtitle={subtitle} accessory={headerAccessory} />}
          <View style={styles.body}>{children}</View>
        </ScrollView>
        {!bannerInTabBarAccessory && <BannerSlot />}
      </SafeAreaView>
    </ScreenBackground>
  );
}

/** The banner panel above the tab bar. Without an adventure it takes no space, so content and bottom actions reach the bar. */
export function BannerSlot() {
  if (!useAdventureBanner()) return null;
  return (
    <View style={styles.bannerSlot}>
      <SessionAdventureBanner />
    </View>
  );
}

/**
 * A screen pushed inside a tab's stack (Settings and its pages, SET-01..SET-06): glass back
 * button and Pixelify title. The tabs and the active-adventure banner stay available.
 */
export function PushedScreen({
  title,
  testID,
  onBack,
  accessory,
  wordmark,
  place = "navy",
  children,
}: {
  /** The place this screen belongs to (design/places): its colours only. */
  place?: PlaceName;
  accessory?: ReactNode;
  title: string;
  wordmark?: boolean;
  testID: string;
  onBack: () => void;
  children?: ReactNode;
}) {
  const focused = useIsFocused();
  return (
    <PlaceThemeProvider place={place}>
    <ScreenBackground>
      {focused && <StatusBar style="light" />}
      <SafeAreaView testID={testID} style={styles.safe} edges={["top", "left", "right", "bottom"]}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.pushedContent}>
          <NavHeader title={title} onBack={onBack} accessory={accessory} wordmark={wordmark} />
          <View style={styles.pushedBody}>{children}</View>
        </ScrollView>
        {!bannerInTabBarAccessory && <BannerSlot />}
      </SafeAreaView>
    </ScreenBackground>
    </PlaceThemeProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  // design/journeys 06: the title row centred at 76, the first block at 113.
  content: { flexGrow: 1, paddingTop: 4, paddingBottom: 24, gap: 14 },
  body: {
    flexGrow: 1,
    paddingHorizontal: layout.screenMargin,
    gap: 12,
  },
  // The Journeys header row is centred 24 pt below the safe area; content starts 13 pt
  // under it (a 218.8 pt scene at y 113 in the profile frames).
  pushedContent: { flexGrow: 1, paddingTop: 0, paddingBottom: 24, gap: 13 },
  pushedBody: { flexGrow: 1, paddingHorizontal: layout.screenMargin, gap: 10 },
  // design/journeys 58: 17 from the sides, 21 above the tab bar.
  bannerSlot: { paddingHorizontal: 17, paddingBottom: 21 },
});
