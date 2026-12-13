// Account facts shown in Settings and Account (SET-01, SET-02). Pure; no react-native.

export type SignInMethods = { google: boolean; password: boolean };

/**
 * Sign-in methods from Supabase's `app_metadata.providers` and the user's identities.
 * Unknown providers are ignored; nothing here is a typed or submitted value.
 */
export function signInMethods(user: {
  app_metadata?: { providers?: unknown; provider?: unknown } | null;
  identities?: { provider?: unknown }[] | null;
}): SignInMethods {
  const providers = new Set<string>();
  const listed = user.app_metadata?.providers;
  if (Array.isArray(listed)) for (const p of listed) if (typeof p === "string") providers.add(p);
  if (typeof user.app_metadata?.provider === "string") providers.add(user.app_metadata.provider);
  for (const identity of user.identities ?? []) if (typeof identity.provider === "string") providers.add(identity.provider);
  return { google: providers.has("google"), password: providers.has("email") };
}

/** "Google", "Email and password" or "Google and email" for the Settings identity card. */
export function methodSummary(methods: SignInMethods): string {
  if (methods.google && methods.password) return "Google and email";
  if (methods.google) return "Google";
  if (methods.password) return "Email and password";
  return "Signed in";
}

/** iOS and Android location permission, as Settings and Privacy show it. */
export type LocationAccess =
  | { state: "checking" }
  | { state: "granted"; precise: boolean; always: boolean }
  | { state: "denied"; canAskAgain: boolean }
  | { state: "undetermined" }
  | { state: "unknown" };

export function describeLocationAccess(access: LocationAccess): { value: string; tone: "textSuccess" | "textDanger" | "textSecondary" } {
  switch (access.state) {
    case "granted":
      return { value: access.always ? "Always" : "While using", tone: "textSuccess" };
    case "denied":
      return { value: "Not allowed", tone: "textDanger" };
    case "undetermined":
      return { value: "Not asked yet", tone: "textSecondary" };
    case "checking":
      return { value: "Checking…", tone: "textSecondary" };
    case "unknown":
      return { value: "Unknown", tone: "textSecondary" };
  }
}
