import React from "react";
import { Platform } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AccountProvider } from "../../AccountContext";
import { useAuthSession } from "../../entry/AuthSession";
import { SyncProvider } from "../../SyncProvider";
import { WalkSessionProvider } from "../../WalkSession";
import { ConfirmHost, color } from "../../ui";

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
          <WalkSessionProvider>
            {/* Default for the Map; navy tabs set "light" while focused. */}
            <StatusBar style="dark" />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              {/* Completion and sync results (M2-06..M2-08, M2-10): a native form sheet over
                  the Map. The browser has no form sheet; the content draws its own there. */}
              <Stack.Screen
                name="adventure/[id]"
                options={
                  Platform.OS === "web"
                    ? { presentation: "transparentModal", animation: "fade", contentStyle: { backgroundColor: "transparent" } }
                    : {
                        presentation: "formSheet",
                        sheetAllowedDetents: "fitToContents",
                        sheetGrabberVisible: true,
                        sheetCornerRadius: 34,
                        contentStyle: { backgroundColor: color.surfaceSheet },
                      }
                }
              />
            </Stack>
            <ConfirmHost />
          </WalkSessionProvider>
        </SyncProvider>
      </AccountProvider>
    </React.Fragment>
  );
}
