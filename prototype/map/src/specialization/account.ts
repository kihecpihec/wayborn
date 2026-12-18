// Reads and writes the saved specialization in the account's user metadata.
// The app passes the Supabase client from src/auth/auth.ts. Node acceptance
// tests pass a client connected to the local backend.
import { SPECIALIZATION_METADATA_KEY, parseSpecialization, type SavedSpecialization } from "./state.ts";

type AccountsClient = {
  auth: {
    getSession(): Promise<{ data: { session: { user: { id: string; user_metadata?: Record<string, unknown> } } | null } }>;
    updateUser(attributes: { data: Record<string, unknown> }): Promise<{ error: unknown }>;
  };
};

/** The account's copy: null when none was chosen, undefined when it cannot be read or belongs to another account. */
export async function readAccountSpecialization(
  client: AccountsClient | null,
  accountId: string,
): Promise<SavedSpecialization | null | undefined> {
  if (!client) return undefined;
  try {
    const { data } = await client.auth.getSession();
    if (data.session?.user.id !== accountId) return undefined;
    return parseSpecialization(data.session.user.user_metadata?.[SPECIALIZATION_METADATA_KEY]);
  } catch {
    return undefined;
  }
}

/** True when the account now holds the choice. Never writes into another account's session. */
export async function uploadAccountSpecialization(
  client: AccountsClient | null,
  accountId: string,
  saved: SavedSpecialization,
): Promise<boolean> {
  if (!client) return false;
  try {
    const { data } = await client.auth.getSession();
    if (data.session?.user.id !== accountId) return false;
    const { error } = await client.auth.updateUser({ data: { [SPECIALIZATION_METADATA_KEY]: saved } });
    return !error;
  } catch {
    return false;
  }
}
