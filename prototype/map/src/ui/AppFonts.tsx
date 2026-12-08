import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from "@expo-google-fonts/nunito";
import { useFonts } from "expo-font";
import React, { type ReactNode } from "react";
import { View } from "react-native";
import { color } from "./tokens";
import { fontFamily } from "./typography";

/** Every face the design system uses, keyed by the family names in typography.ts. */
export const appFonts = {
  [fontFamily.display]: require("../../assets/fonts/PixelifySans-SemiBold.ttf"),
  [fontFamily.body400]: Nunito_400Regular,
  [fontFamily.body600]: Nunito_600SemiBold,
  [fontFamily.body700]: Nunito_700Bold,
  [fontFamily.body800]: Nunito_800ExtraBold,
};

/**
 * Loads the design-system fonts once.
 *
 * `blocking` (default) waits for the fonts, or a load failure, before rendering the
 * children; a failure falls back to system fonts instead of blocking the app.
 *
 * The app root uses `blocking={false}`: children mount immediately and pick up the
 * fonts when they arrive. Delaying the mount of `AccountGate` made it subscribe to
 * Supabase after the startup token refresh had already failed, which lost the
 * "Your session expired" notice (AUTH-02). See docs/ui-foundation.md, L12.
 */
export function AppFonts({
  children,
  blocking = true,
}: {
  children: ReactNode;
  blocking?: boolean;
}) {
  const [loaded, error] = useFonts(appFonts);
  if (blocking && !loaded && !error)
    return (
      <View
        testID="app-fonts-loading"
        style={{ flex: 1, backgroundColor: color.background }}
      />
    );
  return <>{children}</>;
}
