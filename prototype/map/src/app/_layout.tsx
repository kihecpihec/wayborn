import "../locationTracker"; // defines the adventure location task before any screen exists
import LocationSpikeScreen from "../LocationSpikeScreen";
import React from "react";
import { Stack } from "expo-router";
import App from "../../App";
import { AuthSessionProvider, useAuthSession } from "../entry/AuthSession";
import { StartupScreen } from "../entry/StartupScreen";
import { TestSafeArea } from "../entry/TestSafeArea";
import { AppFonts } from "../ui/AppFonts";
import ComponentShowcase from "../ui/ComponentShowcase";

export default function Layout() {
  if (process.env.EXPO_PUBLIC_LOCATION_SPIKE === "1")
    return <LocationSpikeScreen />;
  if (__DEV__ && process.env.EXPO_PUBLIC_WALKING_DEMO === "1") return <App />;
  if (__DEV__ && process.env.EXPO_PUBLIC_UI_SHOWCASE === "1")
    return (
      <AppFonts>
        <ComponentShowcase />
      </AppFonts>
    );
  if (__DEV__ && process.env.EXPO_PUBLIC_M8_GALLERY === "1") {
    // Development-only M8 design gallery; the dead branch is dropped from production bundles.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Gallery = require("../ui/m8gallery/Gallery").default;
    return (
      <AppFonts>
        <Gallery />
      </AppFonts>
    );
  }
  return (
    // Blocks on the bundled fonts (a failure falls back to system fonts). Safe since
    // auth events are ordered after the saved-account read (docs/ui-foundation.md, L12).
    <AppFonts>
      <TestSafeArea>
        <AuthSessionProvider>
          <RootNavigator />
        </AuthSessionProvider>
      </TestSafeArea>
    </AppFonts>
  );
}

/**
 * Mandatory authentication (D17) with Expo Router protected routes. Exactly one of
 * the three groups is available: account entry without a session, onboarding for a
 * signed-in player who has not finished it, and the app. Every screen is a native
 * stack screen, so pushes animate natively and iOS swipe-back works.
 */
function RootNavigator() {
  const auth = useAuthSession();
  // Only at startup: the saved session and its onboarding progress are being read.
  if (auth.status === "loading") return <StartupScreen />;
  const signedIn = auth.status === "signedIn";
  const onboarded = signedIn && auth.onboardingStep === null;
  const home = !signedIn ? "/welcome" : onboarded ? "/" : "/onboarding";
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={onboarded} redirectTo={home}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !onboarded} redirectTo={home}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn} redirectTo={home}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      {/* The Google callback stays reachable in every state. */}
      <Stack.Screen name="auth/callback" />
    </Stack>
  );
}
