import { type ReactNode } from "react";
import { Platform } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

type Insets = { top: number; bottom: number; left: number; right: number };

/**
 * Development web builds only: Expo Router's web root always reports zero safe-area
 * insets, so browser tests could not measure layouts at an iPhone's real geometry.
 * Tests set `window.__waybornTestSafeArea` (ui/device.ts) to supply a phone's insets.
 * Phones and release builds never read it.
 */
export function TestSafeArea({ children }: { children: ReactNode }) {
  if (!__DEV__ || Platform.OS !== "web") return <>{children}</>;
  const insets = (globalThis as { __waybornTestSafeArea?: Insets }).__waybornTestSafeArea;
  if (!insets) return <>{children}</>;
  return <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>;
}

/**
 * Development web builds only: the saved session is read synchronously on the web, so
 * the startup screen (A00) is gone before a browser test can see it. Tests set
 * `window.__waybornHoldStartup` to keep it for a design comparison. Phones and release
 * builds never read it.
 */
export function testHoldsStartup() {
  return __DEV__ && Platform.OS === "web" && !!(globalThis as { __waybornHoldStartup?: boolean }).__waybornHoldStartup;
}
