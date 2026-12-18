import { createClient } from "@supabase/supabase-js";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { parseAuthCallback } from "./authCallback";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const storage =
  Platform.OS === "web"
    ? undefined
    : {
        getItem: SecureStore.getItemAsync,
        setItem: SecureStore.setItemAsync,
        removeItem: SecureStore.deleteItemAsync,
      };
// Supabase's own default key, named explicitly so the saved session can be read below.
const storageKey = url
  ? `sb-${new URL(url).hostname.split(".")[0]}-auth-token`
  : "";
/** The saved account as it was before Supabase started; see `savedAccountId`. */
const savedAtStartup: Promise<SavedAccount | null> = url && key ? readSavedAccount() : Promise.resolve(null);

/** The saved account and its user metadata (account-level onboarding progress lives there). */
export type SavedAccount = { id: string; metadata: Record<string, unknown> };

export const accounts =
  url && key
    ? createClient(url, key, {
        auth: {
          storage,
          storageKey,
          persistSession: true,
          flowType: "pkce",
          detectSessionInUrl: false,
        },
      })
    : null;

export async function resetPassword(
  email: string,
  token: string,
  password: string,
) {
  if (!url || !key) throw new Error("Accounts are unavailable.");
  const recovery = createClient(url, key, {
    auth: {
      storageKey: "wayborn-recovery",
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  const verification = await recovery.auth.verifyOtp({
    type: "recovery",
    email,
    token,
  });
  if (verification.error) throw verification.error;
  try {
    const result = await recovery.auth.updateUser({ password });
    if (result.error) throw result.error;
  } finally {
    await recovery.auth.signOut({ scope: "local" });
  }
}

// A sign-out the player asked for. Any other end of the session is an expiry or revocation.
let requestedSignOut = false;
export function takeRequestedSignOut() {
  const requested = requestedSignOut;
  requestedSignOut = false;
  return requested;
}
export async function signOutOnRequest() {
  requestedSignOut = true;
  try {
    const result = await accounts?.auth.signOut({ scope: "local" });
    if (result?.error) throw result.error;
  } catch (error) {
    requestedSignOut = false;
    throw error;
  }
}

/**
 * The account whose session Supabase saved on this device. Supabase only reports a
 * saved session after refreshing an expired token over the network, so startup uses
 * this to open that account's map and local walks without waiting. It is never a
 * typed or submitted ID, and the server still authenticates every request itself.
 *
 * Read once, when this module loads and before the Supabase client initialises:
 * a failed refresh of a revoked session removes it from storage, and reading it
 * afterwards would hide that the player's session expired (AUTH-02, L12).
 */
export function savedAccount(): Promise<SavedAccount | null> {
  return savedAtStartup;
}

function readSavedAccount(): Promise<SavedAccount | null> {
  const parse = (raw: string | null | undefined): SavedAccount | null => {
    try {
      const saved = raw ? JSON.parse(raw) : null;
      return typeof saved?.user?.id === "string" && typeof saved.refresh_token === "string"
        ? {
            id: saved.user.id as string,
            metadata:
              saved.user.user_metadata && typeof saved.user.user_metadata === "object"
                ? (saved.user.user_metadata as Record<string, unknown>)
                : {},
          }
        : null;
    } catch {
      return null;
    }
  };
  if (Platform.OS === "web") {
    // Synchronous, so it certainly runs before the client touches storage.
    try {
      return Promise.resolve(parse(globalThis.localStorage?.getItem(storageKey)));
    } catch {
      return Promise.resolve(null);
    }
  }
  // Started before createClient, so this read is queued ahead of any removal.
  return SecureStore.getItemAsync(storageKey).then(parse, () => null);
}

export type GoogleOutcome =
  | { type: "signed-in" }
  | { type: "error"; reason: "cancelled" | "failed" }
  // Web only: the page is leaving for Google and comes back to /auth/callback.
  | { type: "redirecting" };

/** Finishes a Google sign-in from the redirect URL. The session arrives through onAuthStateChange. */
export async function completeGoogleSignIn(url: string): Promise<GoogleOutcome> {
  const callback = parseAuthCallback(url);
  if (callback.type === "error" || !accounts) return { type: "error", reason: callback.type === "error" ? callback.reason : "failed" };
  try {
    const { error } = await accounts.auth.exchangeCodeForSession(callback.code);
    return error ? { type: "error", reason: "failed" } : { type: "signed-in" };
  } catch {
    return { type: "error", reason: "failed" };
  }
}

/** Authorization-code flow with PKCE through Supabase; the Google client secret stays on the server. */
export async function signInWithGoogle(): Promise<GoogleOutcome> {
  if (!accounts) return { type: "error", reason: "failed" };
  const redirectTo = Linking.createURL("auth/callback");
  try {
    const { data, error } = await accounts.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo, skipBrowserRedirect: Platform.OS !== "web" },
    });
    if (error) return { type: "error", reason: "failed" };
    if (Platform.OS === "web") return { type: "redirecting" };
    if (!data.url) return { type: "error", reason: "failed" };
    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type !== "success") return { type: "error", reason: "cancelled" };
    return completeGoogleSignIn(result.url);
  } catch {
    return { type: "error", reason: "failed" };
  }
}

/** Web only: a page that Google sent back to /auth/callback. Returns null on any other page. */
export async function takeWebGoogleCallback(): Promise<GoogleOutcome | null> {
  if (Platform.OS !== "web" || globalThis.location?.pathname !== "/auth/callback") return null;
  const url = globalThis.location.href;
  globalThis.history.replaceState(null, "", "/");
  return completeGoogleSignIn(url);
}
