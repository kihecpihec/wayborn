import { accounts } from "./auth";

// Pin the access token to the session we checked, even if another account signs in
// before fetch starts. Domain statuses come from the RPC, never from transport failures.
export async function accountRpc<T>(
  accountId: string,
  name: string,
  args?: Record<string, unknown>,
  validate?: (value: T) => boolean,
  rateLimited?: T,
): Promise<T | null> {
  if (!accounts) return null;
  try {
    const {
      data: { session },
    } = await accounts.auth.getSession();
    if (session?.user.id !== accountId) return null;
    const { data, error } = await accounts.rpc(name, args).setHeader("Authorization", `Bearer ${session.access_token}`);
    if (error?.message === "rate_limited") return rateLimited ?? null;
    if (error || data == null || (validate && !validate(data))) return null;
    return data;
  } catch {
    return null;
  }
}
