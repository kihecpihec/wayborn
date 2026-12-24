import { useMemo } from "react";
import { DynamicColorIOS, Platform } from "react-native";
import { usePathname } from "expo-router";
import {
  NativeTabs,
  type MaterialIcon,
  type SFSymbolIcon,
} from "expo-router/native-tabs";
import { color, compositeOver, fontFamily, haptics, palette } from "../ui";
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
  usesLiquidGlass,
} from "./tabs";

type SFSymbol = Exclude<SFSymbolIcon["sf"], object | undefined>;
type MaterialSymbol = Exclude<MaterialIcon["md"], object | undefined>;

const iosMajor = iosMajorVersion(Platform.OS, Platform.Version);

/**
 * Tab bar colours from design/journeys (Tab bar: #1d304d bar, #88edc0 selected,
 * #b8c9dd idle). The bar stays native (D17 decision 8). On iOS 26+ Liquid Glass draws
 * its own material and turns light over light content such as fog, where those tints
 * fall to about 1.1:1. The system offers no callback, so iOS gets dynamic colours that
 * follow the glass: the Journeys tints on dark glass, navy and deep green (14:1 and
 * 4.6:1) on light glass. Older iOS keeps the dark appearance of its navy bar.
 */
const glassAware = (dark: string, light: string) =>
  usesLiquidGlass(iosMajor) ? DynamicColorIOS({ dark, light }) : dark;

/** Without a size iOS sets a chosen font at 14 pt; its own labels are 10, and Signika runs narrower. Android keeps its size. */
const tabLabel = { fontFamily: fontFamily.body700, ...(Platform.OS === "ios" ? { fontSize: 11 } : null) };

const tabColors = {
  idle: glassAware(color.textSecondary, palette.textPrimary),
  selected: glassAware(color.success, palette.statusSuccess),
  background: color.surfaceCard,
  indicator: compositeOver(color.strokeGlass, color.surfaceCard),
  ripple: color.successTint,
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
          default: { color: tabColors.idle, ...tabLabel },
          selected: { color: tabColors.selected, ...tabLabel },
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
