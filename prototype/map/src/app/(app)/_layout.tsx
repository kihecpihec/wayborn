import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AccountProvider } from "../../AccountContext";
import { useAuthSession } from "../../entry/AuthSession";
import { SyncProvider } from "../../SyncProvider";
import { WalkSessionProvider } from "../../WalkSession";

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
            </Stack>
          </WalkSessionProvider>
        </SyncProvider>
      </AccountProvider>
    </React.Fragment>
  );
}
