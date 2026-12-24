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
import { SeasonStartGate } from "../../scoreboard/SeasonStartScreen";
import { AutomaticPushPrompt, PushProvider } from "../../social/PushProvider";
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

// design/journeys 29, 47, 48, M12: the adventure result is a full screen with its own close button.
const fullScreenOptions =
  Platform.OS === "web"
    ? ({ presentation: "transparentModal", animation: "fade", contentStyle: { backgroundColor: color.background } } as const)
    : ({ presentation: "fullScreenModal", contentStyle: { backgroundColor: color.background } } as const);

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
              {/* The Map draws a navy band under the status bar (design/journeys 05), like every tab. */}
              <StatusBar style="light" />
              <ShareShapeSync />
              <ReceiptHost />
              <SeasonStartGate />
              <AutomaticPushPrompt />
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(tabs)" />
                {/* Adventure results (design/journeys 29, 47, 48, M12): a full screen over the Map. */}
                <Stack.Screen name="adventure/[id]" options={fullScreenOptions} />
                {/* Sign out and Delete account (SET-08, SET-09, design/journeys K06, K07, 39): pushed over Account. */}
                <Stack.Screen name="sign-out" />
                <Stack.Screen name="delete-account" />
                {/* Item preview and purchase (COS-04, design/journeys 26, P07 to P09): a full screen with its own Close. */}
                <Stack.Screen name="item/[id]" options={fullScreenOptions} />
                <Stack.Screen name="collected" />
                {/* M10.1: newly granted rewards. */}
                <Stack.Screen name="reward" options={{ presentation: "modal" }} />
                {/* design/pets T12: the unicorn reaches further. */}
                <Stack.Screen name="pet-grew" options={{ presentation: "modal" }} />
                {/* Change username (design/journeys K01): pushed over Account, with a back chevron. */}
                <Stack.Screen name="username" />
                {/* M6: friends, find players, inbox and its deep link, player profiles. Pushed above the tabs. */}
                <Stack.Screen name="friends" />
                <Stack.Screen name="find" />
                <Stack.Screen name="inbox/index" />
                <Stack.Screen name="inbox/[id]" />
                <Stack.Screen name="players/[name]" />
                {/* design/journeys T04: your own ground, tapped on the Map. */}
                {/* M7: a guild's door, members, territory, create, edit and invite. Pushed above the tabs. */}
                <Stack.Screen name="guild/[id]" />
                <Stack.Screen name="guild/members" />
                <Stack.Screen name="guild/territory" />
                {/* Frontier's own pages, over its tab; and Goals, opened from the Map (design/places navigation 1 and 3). */}
                <Stack.Screen name="frontier/[page]" />
                <Stack.Screen name="goals" />
                {/* design/journeys FS01, FS02: the season start, once per account and season. */}
                <Stack.Screen name="season-start" options={fullScreenOptions} />
                <Stack.Screen name="frontier-visibility" />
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
