import "../location/locationTracker"; // defines the adventure location task before any screen exists
import { Stack } from "expo-router";
import { AuthSessionProvider, useAuthSession } from "../entry/AuthSession";
import { StartupScreen } from "../entry/StartupScreen";
import { OpeningWayborn } from "../entry/EntryScreens";
import { TestSafeArea, testHoldsStartup } from "../entry/TestSafeArea";
import { AppFonts } from "../ui/AppFonts";
import { AudioProvider } from "../audio/AudioProvider";
// Conditional entry points keep the review tools out of ordinary builds.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const ComponentShowcase = __DEV__ && process.env.EXPO_PUBLIC_UI_SHOWCASE === "1" ? require("../ui/ComponentShowcase").default : null;

const LocationSpikeScreen = process.env.EXPO_PUBLIC_LOCATION_SPIKE === "1"
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ? require("../LocationSpikeScreen").default
  : null;

export default function Layout() {
  if (LocationSpikeScreen) return <LocationSpikeScreen />;
  if (ComponentShowcase)
    return (
      <AppFonts>
        <ComponentShowcase />
      </AppFonts>
    );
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
  return (
    <AudioProvider accountId={auth.accountId} entry={auth.status === "loading" ? "opening" : auth.status === "signedOut" ? "gate" : auth.onboardingStep === null ? "world" : "road"}>
      <Screens auth={auth} />
    </AudioProvider>
  );
}

function Screens({ auth }: { auth: ReturnType<typeof useAuthSession> }) {
  // Only at startup: the saved session and its onboarding progress are being read.
  if (auth.status === "loading" || testHoldsStartup()) return <StartupScreen />;
  // A07 on the web, until the session from Google's return arrives (or the error notice).
  if (auth.completingGoogle) return <OpeningWayborn />;
  const signedIn = auth.status === "signedIn";
  const onboarded = signedIn && auth.onboardingStep === null;
  const home = !signedIn ? "/welcome" : onboarded ? "/" : "/onboarding";
  return (
    // Signing in, finishing setup and signing out change the whole app, so they cross-fade; pushes inside a group keep
    // the platform's own transition.
    <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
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
