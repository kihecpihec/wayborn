import React, { useEffect, useState } from "react";
import { AppState, Image, StyleSheet, View } from "react-native";
import { AccountProvider } from "./AccountContext";
import { describeGoogleFailure } from "./authErrors";
import { accounts, savedAccountId, takeRequestedSignOut, takeWebGoogleCallback } from "./auth";
import { AccountEntry } from "./entry/AccountEntry";
import { OnboardingGate } from "./entry/Onboarding";
import { createSessionTracker } from "./entry/sessionTracker";
import { AppText, color } from "./ui";

/**
 * Mandatory authentication (D17): without a session only account entry renders; a
 * new player finishes onboarding before the app; a returning player with a saved
 * session opens straight into it.
 */
export function AccountGate({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<string | null>(null);
  const [ready, setReady] = useState(!accounts);
  const [expired, setExpired] = useState(false);
  // Result of a Google sign-in that returned to this page (web). Cleared by the next attempt.
  const [notice, setNotice] = useState("");
  // undefined while the saved session is still being read from this device.
  const [restored, setRestored] = useState<string | null | undefined>(accounts ? undefined : null);
  // A session existed earlier in this run, so entry reopens on Sign in, not Welcome.
  const [returning, setReturning] = useState(false);
  useEffect(() => {
    if (!accounts) return;
    let current = true;
    const saved = savedAccountId();
    // The map for a saved account opens at once; a rejected refresh still signs out below.
    void saved.then((id) => current && setRestored(id));
    void takeWebGoogleCallback().then((outcome) => {
      if (current && outcome?.type === "error") setNotice(describeGoogleFailure(outcome.reason));
    });
    // Every auth event waits for the saved-account read, so an expiry reported before
    // it finishes is still recognised (docs/ui-foundation.md, L12).
    const tracker = createSessionTracker(saved, takeRequestedSignOut, (state) => {
      if (!current) return;
      if (state.session) setReturning(true);
      // Saved walks stay on the device under their account, so an expiry only says so.
      setExpired(state.expired);
      setSession(state.session);
      setReady(true);
    });
    const { data } = accounts.auth.onAuthStateChange((_event, value) => {
      tracker.onAuthChange(value?.user.id ?? null);
    });
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") accounts?.auth.startAutoRefresh();
      else accounts?.auth.stopAutoRefresh();
    });
    return () => {
      current = false;
      data.subscription.unsubscribe();
      subscription.remove();
    };
  }, []);
  // Same key for the saved and the confirmed session, so the map is not remounted.
  const accountId = session ?? (ready ? null : restored);
  if (accountId)
    return (
      <React.Fragment key={accountId}>
        <AccountProvider userId={accountId}>
          <OnboardingGate accountId={accountId} loading={<StartupScreen />}>
            {children}
          </OnboardingGate>
        </AccountProvider>
      </React.Fragment>
    );
  if (!ready && restored === undefined) return <StartupScreen />;
  return (
    <AccountEntry
      key={`${notice}:${expired}`}
      ready={ready}
      expired={expired}
      notice={notice}
      returning={returning}
    />
  );
}

/**
 * Static launch view while the saved session or onboarding progress is read: no
 * animation to wait for or to reduce, and no network dependency. Not designed
 * (plan: "launch and restore screen"); uses the app icon and the wordmark type.
 */
function StartupScreen() {
  return (
    <View style={styles.startup} testID="startup-screen">
      <Image
        source={require("../assets/wayborn-icon.png")}
        style={styles.icon}
        accessible={false}
      />
      <AppText variant="title" align="center">
        Wayborn
      </AppText>
      <AppText variant="entrySubtitle" tone="textSecondary" accessibilityLiveRegion="polite">
        Opening your map…
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  startup: {
    flex: 1,
    backgroundColor: color.background,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  icon: { width: 76, height: 76, borderRadius: 16, marginBottom: 6 },
});
