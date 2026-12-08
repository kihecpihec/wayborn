import LocationSpikeScreen from "../LocationSpikeScreen";
import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import App from "../../App";
import { AccountGate } from "../AccountGate";
import { SyncProvider } from "../SyncProvider";
import { WalkSessionProvider } from "../WalkSession";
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
  return (
    // Blocks on the bundled fonts (a failure falls back to system fonts). Safe since
    // AccountGate no longer depends on when it subscribes (docs/ui-foundation.md, L12).
    <AppFonts>
      <AccountGate>
        <SyncProvider>
          <WalkSessionProvider>
            {/* Default for account entry and the Map; navy tabs set "light" while focused. */}
            <StatusBar style="dark" />
            {/* The tabs live in the (tabs) group; auth/callback stays outside the tab bar. */}
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="auth/callback" />
            </Stack>
          </WalkSessionProvider>
        </SyncProvider>
      </AccountGate>
    </AppFonts>
  );
}
