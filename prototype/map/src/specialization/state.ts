// The saved specialization (SPECIALIZATION-01..03). Pure, so Node tests load it.
//
// It is a player preference stored on the account (Supabase user metadata, like onboarding progress),
// so it follows the player to another device and never touches XP, coins, inventory or history. The
// device keeps a cache so a change made offline is not lost and is uploaded on a later start. When the
// device copy and the account copy differ, the newer change wins; neither can erase progress because
// no progress lives here.
import { DEFAULT_SPECIALIZATION, isSpecialization, type Specialization } from "../activityMode.ts";

export type SavedSpecialization = { value: Specialization; updatedAt: number };

/** Key in the account's user metadata. */
export const SPECIALIZATION_METADATA_KEY = "wayborn_specialization";

/** Device cache key per account. SecureStore keys allow letters, digits, ".", "-" and "_". */
export const specializationKey = (accountId: string) =>
  `wayborn.specialization.v1.${accountId.replace(/[^A-Za-z0-9._-]/g, "_")}`;

/** Accepts stored JSON text or the metadata object; anything unknown is "not chosen yet" (null). */
export function parseSpecialization(raw: unknown): SavedSpecialization | null {
  let value = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!value || typeof value !== "object") return null;
  const { value: chosen, updatedAt } = value as Record<string, unknown>;
  if (!isSpecialization(chosen) || typeof updatedAt !== "number" || !Number.isFinite(updatedAt) || updatedAt < 0) {
    return null;
  }
  return { value: chosen, updatedAt };
}

/** The more recent of two copies, or whichever exists. Equal times prefer the first. */
export function newestSpecialization(
  a: SavedSpecialization | null,
  b: SavedSpecialization | null,
): SavedSpecialization | null {
  if (!a || !b) return a ?? b;
  return b.updatedAt > a.updatedAt ? b : a;
}

/** A player who never chose is a Walker, and nothing forces a choice (SPECIALIZATION-03). */
export const effectiveSpecialization = (saved: SavedSpecialization | null): Specialization =>
  saved?.value ?? DEFAULT_SPECIALIZATION;

export const needsUpload = (account: SavedSpecialization | null, device: SavedSpecialization | null) =>
  device !== null && (account === null || device.updatedAt > account.updatedAt);
