// The five primary destinations (DESIGN_GUIDELINES §2, NAV rules) and the platform
// facts the native tab bar depends on. Pure: Node unit tests load it.
import { icons, type IconName } from "../ui/icons";

export type TabName = "index" | "activity" | "guild" | "goals" | "profile";

export type TabDefinition = {
  name: TabName;
  title: string;
  icon: IconName;
};

/** Order and icons follow M2-09 and M2-15. */
export const primaryTabs: readonly TabDefinition[] = [
  { name: "index", title: "Map", icon: "map" },
  { name: "activity", title: "Activity", icon: "walk" },
  { name: "guild", title: "Guild", icon: "shield" },
  { name: "goals", title: "Goals", icon: "flag" },
  { name: "profile", title: "Profile", icon: "person" },
];

/** Major iOS version from `Platform.Version` ("26.1" → 26); null elsewhere. */
export function iosMajorVersion(
  os: string,
  version: string | number,
): number | null {
  if (os !== "ios") return null;
  const major = Number.parseInt(String(version), 10);
  return Number.isFinite(major) ? major : null;
}

/**
 * Liquid Glass tab bar and the `UITabBarController` bottom accessory exist from
 * iOS 26 (react-native-screens renders the accessory only there). Older iOS,
 * Android and web pin the banner above the tab bar inside the screen instead.
 */
export function supportsTabBarAccessory(iosMajor: number | null): boolean {
  return iosMajor !== null && iosMajor >= 26;
}

/**
 * iOS 26+ draws the tab bar as Liquid Glass, which turns light or dark with the
 * content behind it, so tab colours must adapt. Older iOS and Android keep the
 * navy bar the Journeys tints were drawn for.
 */
export function usesLiquidGlass(iosMajor: number | null): boolean {
  return iosMajor !== null && iosMajor >= 26;
}

/**
 * SF Symbol for a tab. `shoeprints.fill` (Activity) needs iOS 17; the app supports
 * iOS 16.4 (Expo SDK 58), where the closest available symbol is `figure.walk`.
 */
export function tabSymbol(icon: IconName, iosMajor: number | null): string {
  if (icon === "walk" && iosMajor !== null && iosMajor < 17) return "figure.walk";
  return icons[icon].ios;
}

/** Material Symbol for a tab on Android. */
export function tabMaterialSymbol(icon: IconName): string {
  return icons[icon].android;
}
