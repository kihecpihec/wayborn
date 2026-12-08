import React, { type ReactNode } from "react";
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
