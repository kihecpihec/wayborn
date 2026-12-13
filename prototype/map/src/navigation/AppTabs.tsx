import React, { useMemo } from "react";
import { Platform } from "react-native";
import { usePathname } from "expo-router";
import {
  NativeTabs,
  type MaterialIcon,
  type SFSymbolIcon,
} from "expo-router/native-tabs";
import { color, compositeOver, haptics } from "../ui";
import {
  bannerInTabBarAccessory,
  SessionAdventureBanner,
  useAdventureBanner,
} from "./AdventureBanner";
import {
  iosMajorVersion,
  primaryTabs,
  tabMaterialSymbol,
  tabSymbol,
} from "./tabs";

type SFSymbol = Exclude<SFSymbolIcon["sf"], object | undefined>;
type MaterialSymbol = Exclude<MaterialIcon["md"], object | undefined>;

const iosMajor = iosMajorVersion(Platform.OS, Platform.Version);

/** Tab bar colours: navy and gold (DESIGN_GUIDELINES §2, D17 decision 8). */
const tabColors = {
  idle: color.textSecondary,
  selected: color.accent,
  // Android draws the bar opaque; iOS before 26 blurs a translucent navy.
  background: Platform.OS === "android" ? color.background : color.surfacePanel,
  // M2-09 selected pill: 12% white over navy. Material needs an opaque indicator.
  indicator: compositeOver(color.surfaceSecondaryAction, color.background),
  ripple: color.accentTint,
};

/** Bottom accessory content; iOS renders one copy per placement. */
function AccessoryBanner() {
  const placement = NativeTabs.BottomAccessory.usePlacement();
  return (
    <SessionAdventureBanner
      placement={placement === "inline" ? "inline" : "accessory"}
    />
  );
}

/**
 * Platform-native tabs (D17 decision 8): Liquid Glass on iOS 26+, the standard
 * UITabBar tinted navy and gold on older iOS, the Material bar on Android.
 * Recording lives in WalkSessionProvider above this navigator, so switching tabs
 * never pauses, finishes or discards an adventure (decision 10).
 */
export function AppTabs() {
  const pathname = usePathname();
  const banner = useAdventureBanner();
  // The Map shows its own HUD; every other tab shows the banner (NAV rules).
  const showAccessory = bannerInTabBarAccessory && banner !== null && pathname !== "/";
  // The session changes every second while recording; keep the navigator element
  // stable unless the accessory itself appears or disappears.
  return useMemo(
    () => (
      <NativeTabs
        tintColor={tabColors.selected}
        iconColor={{ default: tabColors.idle, selected: tabColors.selected }}
        labelStyle={{
          default: { color: tabColors.idle },
          selected: { color: tabColors.selected },
        }}
        backgroundColor={tabColors.background}
        blurEffect="systemChromeMaterialDark"
        disableTransparentOnScrollEdge
        minimizeBehavior="never"
        indicatorColor={tabColors.indicator}
        rippleColor={tabColors.ripple}
        labelVisibilityMode="labeled"
        screenListeners={{ tabPress: () => haptics.selection() }}
      >
        {showAccessory && (
          <NativeTabs.BottomAccessory>
            <AccessoryBanner />
          </NativeTabs.BottomAccessory>
        )}
        {primaryTabs.map((tab) => (
          <NativeTabs.Trigger key={tab.name} name={tab.name}>
            <NativeTabs.Trigger.Icon
              sf={tabSymbol(tab.icon, iosMajor) as SFSymbol}
              md={tabMaterialSymbol(tab.icon) as MaterialSymbol}
            />
            <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        ))}
      </NativeTabs>
    ),
    [showAccessory],
  );
}
