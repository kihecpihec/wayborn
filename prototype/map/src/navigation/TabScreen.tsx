import React, { type ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  AppText,
  Icon,
  LargeTitleHeader,
  NavHeader,
  ScreenBackground,
  color,
  layout,
  radius,
  type IconName,
} from "../ui";
import { bannerInTabBarAccessory, SessionAdventureBanner } from "./AdventureBanner";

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
        {!bannerInTabBarAccessory && (
          <View style={styles.bannerSlot}>
            <SessionAdventureBanner />
          </View>
        )}
      </SafeAreaView>
    </ScreenBackground>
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
  children,
}: {
  accessory?: ReactNode;
  title: string;
  testID: string;
  onBack: () => void;
  children?: ReactNode;
}) {
  const focused = useIsFocused();
  return (
    <ScreenBackground>
      {focused && <StatusBar style="light" />}
      <SafeAreaView testID={testID} style={styles.safe} edges={["top", "left", "right", "bottom"]}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.pushedContent}>
          <NavHeader title={title} onBack={onBack} accessory={accessory} />
          <View style={styles.pushedBody}>{children}</View>
        </ScrollView>
        {!bannerInTabBarAccessory && (
          <View style={styles.bannerSlot}>
            <SessionAdventureBanner />
          </View>
        )}
      </SafeAreaView>
    </ScreenBackground>
  );
}

/** Content of a tab whose milestone has not arrived (M2-15 pattern, A-09). */
export function TabPlaceholder({
  icon,
  title,
  body,
}: {
  icon: IconName;
  title: string;
  body: string;
}) {
  return (
    <View style={styles.placeholder}>
      <View style={styles.placeholderTile}>
        <Icon name={icon} size={34} color={color.textSecondary} weight="regular" />
      </View>
      <AppText variant="placeholderTitle" align="center">
        {title}
      </AppText>
      <AppText variant="placeholderBody" tone="textSecondary" align="center">
        {body}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  content: { flexGrow: 1, paddingTop: 24, paddingBottom: 24, gap: 20 },
  body: {
    flexGrow: 1,
    paddingHorizontal: layout.screenMargin,
    gap: 12,
  },
  pushedContent: { flexGrow: 1, paddingTop: 4, paddingBottom: 28, gap: 14 },
  pushedBody: { paddingHorizontal: layout.screenMargin, gap: 10 },
  bannerSlot: { paddingHorizontal: 16, paddingBottom: 10 },
  placeholder: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    paddingHorizontal: 16,
    paddingBottom: 48,
  },
  placeholderTile: {
    width: 72,
    height: 72,
    borderRadius: radius.group,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceRaised,
    marginBottom: 6,
  },
});
