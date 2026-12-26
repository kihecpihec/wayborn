// Account deletion (DELETE-01, SET-09). Pure and react-native free: the server call and the key store are injected.
// The server erases the account (account_erase, migration 202612220001); this module decides what the sheet may
// do and removes what the account left on this device, partitioned by account ID like everything stored locally.
import type { WalkDatabase } from "../storage/walkStorage.ts";

/** Text the sheet asks the player to type when no username is set; a username replaces it. */
export const FALLBACK_CONFIRMATION = "delete";

/** The word to type: the player's username when there is one. */
export const confirmationWord = (displayName: string | null | undefined) => displayName?.trim() || FALLBACK_CONFIRMATION;

export const confirmationMatches = (typed: string, word: string) => typed.trim() === word;

/**
 * Device-store keys that end in an account ID. A test reads the sources and fails when a new
 * `wayborn.<name>.<account>` key exists that is not listed here, so deletion cannot silently miss one.
 */
export const ACCOUNT_KEY_PREFIXES = [
  "wayborn.economy.",
  "wayborn.map-style.",
  "wayborn.guild-layer.",
  "wayborn.specialization.v1.",
  "wayborn.onboarding.v1.",
  "wayborn.capture-explained.",
  "wayborn.display-name.",
  "wayborn.league-shown.v1.",
  "wayborn.sound.",
  "wayborn.heard.",
  "wayborn.week-camp.v1.",
  "wayborn.push.",
] as const;

const safe = (accountId: string) => accountId.replace(/[^A-Za-z0-9._-]/g, "_");

export const accountKeys = (accountId: string) =>
  ACCOUNT_KEY_PREFIXES.map((prefix) => prefix + (prefix === "wayborn.push." ? accountId : safe(accountId)));

/** Tables of the walk database that carry an account, discovered from the schema so new tables are included. */
const ACCOUNT_TABLES = `SELECT m.name AS name FROM sqlite_master m WHERE m.type = 'table' AND m.name NOT LIKE 'sqlite_%'
  AND EXISTS (SELECT 1 FROM pragma_table_info(m.name) c WHERE c.name = 'account_id')`;

export type LocalClearResult = { ok: boolean; failed: string[] };

/**
 * Remove every stored trace of the account from this device: saved adventures, the sync outbox, confirmed
 * results, territory cache and the cached settings above. Other accounts' rows are left alone.
 */
export async function clearLocalAccountData(
  accountId: string,
  deps: { db: WalkDatabase | null; deleteKey: (key: string) => Promise<void> },
): Promise<LocalClearResult> {
  if (!accountId.trim()) throw new Error("An account is required");
  const failed: string[] = [];
  for (const key of accountKeys(accountId)) {
    try {
      await deps.deleteKey(key);
    } catch {
      failed.push(key);
    }
  }
  if (deps.db) {
    try {
      let tables = (await deps.db.all<{ name: string }>(ACCOUNT_TABLES)).map((row) => row.name);
      // Children reference parents, so keep passing over what could not be deleted yet.
      for (let pass = 0; pass < 6 && tables.length; pass++) {
        const left: string[] = [];
        for (const table of tables) {
          try {
            await deps.db.run(`DELETE FROM "${table}" WHERE account_id = ?`, accountId);
          } catch {
            left.push(table);
          }
        }
        tables = left;
      }
      failed.push(...tables.map((table) => `table:${table}`));
    } catch {
      failed.push("walk-database");
    }
  }
  return { ok: failed.length === 0, failed };
}

export type ErasureServerStatus = "ok" | "confirmation_required" | "unavailable";

export function readErasureStatus(value: unknown): ErasureServerStatus {
  const status = (value as { status?: unknown } | null)?.status;
  return status === "ok" || status === "confirmation_required" ? status : "unavailable";
}
