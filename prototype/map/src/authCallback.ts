export type AuthCallback =
  | { type: "code"; code: string }
  | { type: "error"; reason: "cancelled" | "failed" };

/**
 * Reads the redirect that ends a Google sign-in. Only the authorization code or a
 * coarse reason leaves this function: provider error text can echo account details.
 */
export function parseAuthCallback(url: string): AuthCallback {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { type: "error", reason: "failed" };
  }
  const params = new URLSearchParams(parsed.hash.replace(/^#/, ""));
  for (const [key, value] of parsed.searchParams) if (!params.has(key)) params.set(key, value);
  if (params.get("error") === "access_denied") return { type: "error", reason: "cancelled" };
  if (params.has("error") || params.has("error_code")) return { type: "error", reason: "failed" };
  const code = params.get("code");
  return code ? { type: "code", code } : { type: "error", reason: "failed" };
}
