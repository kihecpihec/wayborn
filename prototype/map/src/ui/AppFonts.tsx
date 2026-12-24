// One face only: the package root would bundle every Roboto weight.
import { Roboto_500Medium } from "@expo-google-fonts/roboto/500Medium";
import { useFonts } from "expo-font";
import { type ReactNode } from "react";
import { View } from "react-native";
import { color } from "./tokens";
import { fontFamily } from "./typography";

/** Every face the design system uses, keyed by the family names in typography.ts. */
export const appFonts = {
  [fontFamily.display]: require("../../assets/fonts/Jersey20-Regular.ttf"),
  [fontFamily.body400]: require("../../assets/fonts/Signika-Medium.ttf"),
  [fontFamily.body600]: require("../../assets/fonts/Signika-SemiBold.ttf"),
  // Also body800, black and heading: Signika has nothing heavier.
  [fontFamily.body700]: require("../../assets/fonts/Signika-Bold.ttf"),
  [fontFamily.googleBrand]: Roboto_500Medium,
};

/**
 * Loads the design-system fonts once.
 *
 * `blocking` (default) waits for the fonts, or a load failure, before rendering the
 * children; a failure falls back to system fonts instead of blocking the app.
 *
 * `blocking={false}` mounts the children immediately; they pick up the fonts when
 * they arrive. The app root blocks: `AuthSessionProvider` orders auth events after the
 * saved-account read (src/entry/sessionTracker.ts), so mounting it later no longer
 * loses the "Your session expired" notice (AUTH-02, docs/ui-foundation.md L12).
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
