import React from "react";
import { Platform } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AccountProvider } from "../../AccountContext";
import { useAuthSession } from "../../entry/AuthSession";
import { SyncProvider } from "../../SyncProvider";
import { EconomyProvider } from "../../economy/EconomyProvider";
import { SocialProvider } from "../../social/SocialProvider";
import { ShareShapeSync } from "../../social/ShareShapeSync";
import { ReceiptHost } from "../../progression/ReceiptHost";
import { PushProvider } from "../../social/PushProvider";
import { WalkSessionProvider } from "../../WalkSession";
import { MapStyleProvider } from "../../settings/MapStyle";
import { SpecializationProvider } from "../../specialization/SpecializationProvider";
import { GuildProvider } from "../../guild/GuildProvider";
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

// COS-04 and adventure results scroll, which a fitToContents form sheet cannot host reliably on iOS (content collapsed to
// nothing on device). Native uses a full-height "modal" page sheet, as the username route does.
const scrollSheetOptions =
  Platform.OS === "web"
    ? sheetOptions
    : ({ presentation: "modal", contentStyle: { backgroundColor: color.surfaceSheet } } as const);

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
          <SocialProvider>
          <PushProvider>
          <TerritoryProfileProvider>
          <WalkSessionProvider>
            <MapStyleProvider>
              <SpecializationProvider>
              <GuildProvider>
              {/* Default for the Map; navy tabs set "light" while focused. */}
              <StatusBar style="dark" />
              <ShareShapeSync />
              <ReceiptHost />
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(tabs)" />
                {/* Completion and sync results (M2-06..M2-08, M2-10): a scrolling modal over
                  the Map. The browser has no form sheet; the content draws its own there. */}
                <Stack.Screen name="adventure/[id]" options={scrollSheetOptions} />
                {/* Sign out (SET-08): a scrolling modal over Profile and Settings. */}
                <Stack.Screen name="sign-out" options={sheetOptions} />
                {/* Delete account (SET-09). */}
                <Stack.Screen name="delete-account" options={scrollSheetOptions} />
                {/* M5: item preview and purchase (COS-04), goal claim (GOL-03) and result (GOL-04). */}
                <Stack.Screen name="item/[id]" options={scrollSheetOptions} />
                <Stack.Screen name="claim" options={{ presentation: "modal" }} />
                <Stack.Screen name="collected" />
                {/* M10.1: newly granted rewards. */}
                <Stack.Screen name="reward" options={{ presentation: "modal" }} />
                <Stack.Screen name="username" options={{ presentation: "modal" }} />
                {/* M6: friends, find players, inbox and its deep link, player profiles. Pushed above the tabs. */}
                <Stack.Screen name="friends" />
                <Stack.Screen name="find" />
                <Stack.Screen name="inbox/index" />
                <Stack.Screen name="inbox/[id]" />
                <Stack.Screen name="players/[name]" />
                {/* M7: guild details, create, edit and invite. Pushed above the tabs. */}
                <Stack.Screen name="guild/[id]" />
                <Stack.Screen name="frontier" />
                <Stack.Screen name="frontier-visibility" options={sheetOptions} />
                <Stack.Screen name="standings-agreement" options={sheetOptions} />
                <Stack.Screen name="standing-peek" options={sheetOptions} />
                <Stack.Screen name="standings-area" />
                <Stack.Screen name="guild/create" />
                <Stack.Screen name="guild/edit" />
                <Stack.Screen name="guild/invite" />
              </Stack>
              <ConfirmHost />
              </GuildProvider>
              </SpecializationProvider>
            </MapStyleProvider>
          </WalkSessionProvider>
          </TerritoryProfileProvider>
          </PushProvider>
          </SocialProvider>
          </EconomyProvider>
        </SyncProvider>
      </AccountProvider>
    </React.Fragment>
  );
}
