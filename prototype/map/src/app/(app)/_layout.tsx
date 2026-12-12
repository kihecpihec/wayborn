import React from "react";
import { Platform } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AccountProvider } from "../../AccountContext";
import { useAuthSession } from "../../entry/AuthSession";
import { SyncProvider } from "../../SyncProvider";
import { EconomyProvider } from "../../economy/EconomyProvider";
import { WalkSessionProvider } from "../../WalkSession";
import { MapStyleProvider } from "../../settings/MapStyle";
import { SpecializationProvider } from "../../specialization/SpecializationProvider";
import { TerritoryProfileProvider } from "../../territory/TerritoryProfileProvider";
import { ConfirmHost, color } from "../../ui";

const sheetOptions =
  Platform.OS === "web"
    ? ({
        presentation: "transparentModal",
        animation: "fade",
        contentStyle: { backgroundColor: "transparent" },
      } as const)
    : ({
        presentation: "formSheet",
        sheetAllowedDetents: "fitToContents",
        sheetGrabberVisible: true,
        sheetCornerRadius: 34,
        contentStyle: { backgroundColor: color.surfaceSheet },
      } as const);

// COS-04 is taller than its content can always fit, so it uses a large detent and scrolls.
const tallSheetOptions =
  Platform.OS === "web"
    ? sheetOptions
    : ({ ...sheetOptions, sheetAllowedDetents: [0.92] as number[] } as const);

// The signed-in app. The root layout only makes this group available with a session
// and finished onboarding (Stack.Protected). Recording state lives here, above the
// tab routes, so switching tabs never pauses, finishes or discards an adventure.
export default function SignedInLayout() {
  const { accountId } = useAuthSession();
  // Guards redirect before this renders without an account; never mount the
  // account-scoped providers without one.
  if (!accountId) return null;
  return (
    // Keyed by account: switching users disposes the sync queue and walk session.
    <React.Fragment key={accountId}>
      <AccountProvider userId={accountId}>
        <SyncProvider>
          <EconomyProvider>
          <TerritoryProfileProvider>
          <WalkSessionProvider>
            <MapStyleProvider>
              <SpecializationProvider>
              {/* Default for the Map; navy tabs set "light" while focused. */}
              <StatusBar style="dark" />
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(tabs)" />
                {/* Completion and sync results (M2-06..M2-08, M2-10): a native form sheet over
                  the Map. The browser has no form sheet; the content draws its own there. */}
                <Stack.Screen name="adventure/[id]" options={sheetOptions} />
                {/* Sign out (SET-08): a native form sheet over Profile and Settings. */}
                <Stack.Screen name="sign-out" options={sheetOptions} />
                {/* M5: item preview and purchase (COS-04), goal claim (GOL-03) and result (GOL-04). */}
                <Stack.Screen name="item/[id]" options={tallSheetOptions} />
                <Stack.Screen name="claim" options={sheetOptions} />
                <Stack.Screen name="collected" />
                <Stack.Screen name="username" options={{ presentation: "modal" }} />
              </Stack>
              <ConfirmHost />
              </SpecializationProvider>
            </MapStyleProvider>
          </WalkSessionProvider>
          </TerritoryProfileProvider>
          </EconomyProvider>
        </SyncProvider>
      </AccountProvider>
    </React.Fragment>
  );
}
