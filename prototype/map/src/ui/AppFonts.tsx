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
 * Loads the design-system fonts once at the root. Children render as soon as the
 * fonts are ready or loading fails; a font failure falls back to system fonts instead
 * of blocking the app (account, walk and sync state must stay reachable).
 */
export function AppFonts({ children }: { children: ReactNode }) {
  const [loaded, error] = useFonts(appFonts);
  if (!loaded && !error)
    return (
      <View
        testID="app-fonts-loading"
        style={{ flex: 1, backgroundColor: color.background }}
      />
    );
  return <>{children}</>;
}
