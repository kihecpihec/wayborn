// Authentication state for the whole app (mandatory authentication, D17). The root
// layout reads it to decide which protected route group is available: account entry,
// onboarding or the app. Replaces the former AccountGate component, keeping its rules:
// a saved session opens at once, an unrequested loss of a session is an expiry, and
// saved walks stay on the device under their account.
import type { Session } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AppState, Platform } from "react-native";
import { describeGoogleFailure } from "../auth/authErrors";
import { accounts, savedAccount, takeRequestedSignOut, takeWebGoogleCallback } from "../auth/auth";
import {
  accountIsBehind,
  mergeOnboarding,
  nextOnboardingStep,
  recordStep,
  type OnboardingState,
  type OnboardingStep,
} from "./onboardingState";
import {
  accountOnboarding,
  readDeviceOnboarding,
  uploadOnboarding,
  writeDeviceOnboarding,
} from "./onboardingStorage";
import { createSessionTracker } from "./sessionTracker";

type Account = { id: string; metadata: Record<string, unknown> };

export type AuthSessionValue = {
  /** "loading" only at startup, while the saved session and its progress are read. */
  status: "loading" | "signedOut" | "signedIn";
  accountId: string | null;
  /** False until Supabase has reported the startup session (entry actions wait). */
  ready: boolean;
  /** The last session ended without the player asking (expired or revoked). */
  expired: boolean;
  /** Result of a Google sign-in that returned to this page (web). */
  notice: string;
  /** A session existed earlier in this run, so entry opens on Sign in. */
  returning: boolean;
  /** Web: Google sent the browser back and the sign-in is still completing (A07). */
  completingGoogle: boolean;
  /** True when this account went through ENT-05, which numbers the steps that follow. */
  choseSpecialization: boolean;
  /** Next onboarding step for the signed-in account, null when finished. */
  onboardingStep: OnboardingStep | null;
  /** Persists a finished step on the device, then on the account. */
  completeStep: (step: OnboardingStep) => Promise<void>;
};

const AuthSessionContext = createContext<AuthSessionValue | null>(null);

export function useAuthSession() {
  const value = useContext(AuthSessionContext);
  if (!value) throw new Error("AuthSessionProvider is missing");
  return value;
}

const toAccount = (session: Session | null): Account | null =>
  session ? { id: session.user.id, metadata: session.user.user_metadata ?? {} } : null;

// Read once at load: the provider replaces the /auth/callback address while it completes the sign-in.
const returnedFromGoogle = Platform.OS === "web" && globalThis.location?.pathname === "/auth/callback";

export function AuthSessionProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [ready, setReady] = useState(!accounts);
  const [expired, setExpired] = useState(false);
  const [notice, setNotice] = useState("");
  const [returning, setReturning] = useState(false);
  const [completingGoogle, setCompletingGoogle] = useState(returnedFromGoogle && !!accounts);
  // undefined while the saved session is still being read from this device.
  const [restored, setRestored] = useState<Account | null | undefined>(accounts ? undefined : null);
  // Device copy of onboarding progress per account (finished offline, not yet uploaded).
  const [device, setDevice] = useState<{ id: string; state: OnboardingState } | null>(null);

  useEffect(() => {
    if (!accounts) return;
    let current = true;
    const saved = savedAccount();
    // The map for a saved account opens at once; a rejected refresh still signs out below.
    void saved.then(async (value) => {
      if (value) {
        const state = await readDeviceOnboarding(value.id);
        if (current) setDevice({ id: value.id, state });
      }
      if (current) setRestored(value);
    });
    void takeWebGoogleCallback().then((outcome) => {
      if (!current) return;
      if (outcome?.type === "error") setNotice(describeGoogleFailure(outcome.reason));
      setCompletingGoogle(false);
    });
    // Every auth event waits for the saved-account read, so an expiry reported before
    // it finishes is still recognised (docs/ui-foundation.md, L12).
    const tracker = createSessionTracker<Account>(saved, takeRequestedSignOut, (state) => {
      if (!current) return;
      if (state.session) {
        setReturning(true);
        setNotice("");
      }
      setExpired(state.expired);
      setAccount(state.session);
      setReady(true);
    });
    const { data } = accounts.auth.onAuthStateChange((_event, value) => {
      tracker.onAuthChange(toAccount(value));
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

  // Same identity for the saved and the confirmed session, so the map is not remounted.
  const active = account ?? (ready ? null : (restored ?? null));
  const accountId = active?.id ?? null;

  // Load the device copy for an account that signed in during this run.
  useEffect(() => {
    if (!accountId || device?.id === accountId) return;
    let current = true;
    void readDeviceOnboarding(accountId).then((state) => current && setDevice({ id: accountId, state }));
    return () => {
      current = false;
    };
  }, [accountId, device?.id]);

  const accountState = useMemo(() => accountOnboarding(active?.metadata), [active?.metadata]);
  const deviceState = device && device.id === accountId ? device.state : null;
  const onboarding = deviceState ? mergeOnboarding(accountState, deviceState) : accountState;

  // Upload progress finished while offline (or before this account copy existed).
  const uploading = useRef(false);
  useEffect(() => {
    if (!account || !deviceState || uploading.current) return;
    if (!accountIsBehind(accountState, deviceState)) return;
    uploading.current = true;
    void uploadOnboarding(account.id, mergeOnboarding(accountState, deviceState)).finally(() => {
      uploading.current = false;
    });
  }, [account, accountState, deviceState]);

  const completeStep = useCallback(
    async (step: OnboardingStep) => {
      if (!accountId) return;
      const next = recordStep(onboarding, step);
      // Persist before acknowledging: the device copy first (no network needed), then
      // show the next step; the account copy follows and is retried on a later start.
      await writeDeviceOnboarding(accountId, next);
      setDevice({ id: accountId, state: next });
      void uploadOnboarding(accountId, next);
    },
    [accountId, onboarding],
  );

  const status: AuthSessionValue["status"] =
    accountId !== null ? "signedIn" : !ready && restored === undefined ? "loading" : "signedOut";

  const value = useMemo<AuthSessionValue>(
    () => ({
      status,
      accountId,
      ready,
      expired,
      notice,
      returning,
      completingGoogle,
      onboardingStep: nextOnboardingStep(onboarding),
      choseSpecialization: onboarding.specialization === "done",
      completeStep,
    }),
    [status, accountId, ready, expired, notice, returning, completingGoogle, onboarding, completeStep],
  );
  return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>;
}
