// What the player reads about a finished adventure's sync state. Always says what happened and that
// the adventure is still on the phone; never shows coordinates, error code names or raw server text.
// Player-facing copy says "adventure" (D17 decision 13); contracts and storage keep walk/expedition.
import type { ErrorCode, ExpeditionResult } from "./contracts/expedition.ts";
import type { SyncEntry } from "./syncStorage.ts";
import type { SyncStatusState } from "./ui/statusAppearance";

export type SyncCopy = { headline: string; detail: string | null; canDiscard: boolean };

const STILL_SAVED = "It is still saved on this device.";
const APP_VERSION = "This version of the app can't submit it.";
const REJECTION_REASON: Record<ErrorCode, string> = {
  invalid_time: "Its times don't look right.",
  out_of_order: "Its GPS points are out of order.",
  sample_outside_activity: "Its times don't match its GPS points.",
  too_many_samples: "It is longer than one upload can hold.",
  sample_density_exceeded: "It has more GPS points than allowed.",
  unsupported_region: "It is outside the supported area.",
  content_hash_mismatch: "It changed while it was being saved.",
  id_conflict: "It conflicts with another saved adventure.",
  unsupported_mode: APP_VERSION,
  unsupported_rules_version: APP_VERSION,
  unsupported_schema: APP_VERSION,
  invalid_payload: "It could not be read.",
  payload_too_large: "It is too large to send in one piece.",
  coverage_limit: "Its route was too complex for the current rules.",
  not_found: "Wayborn could not find it.",
  // Retryable codes never reject an adventure; these only keep the table complete.
  chunk_missing: "Part of it was missing on the server.",
  clock_ahead: "Its finish time is ahead of the server clock.",
  session_expired: "The session expired.",
  rate_limited: "There were too many requests.",
  server_error: "The server could not process it.",
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function describeSyncEntry(
  entry: SyncEntry,
  options: { available: boolean; result?: ExpeditionResult; formatTime: (ms: number) => string },
): SyncCopy {
  const { state } = entry;
  switch (state.state) {
    case "pending":
      return {
        headline: options.available
          ? "Saved on this device, waiting to sync"
          : "Saved on this device. Syncing isn't available in this build yet.",
        detail: null, canDiscard: false,
      };
    case "uploading":
      return { headline: "Uploading to Wayborn…", detail: null, canDiscard: false };
    case "held": {
      const when = options.formatTime(state.nextAttemptAt);
      const headline =
        state.code === "session_expired" ? "Sign in again to continue syncing. Your adventure is saved on this device."
        : state.code === "clock_ahead" ? `Check your phone's date and time. We'll try again at ${when}.`
        : `Couldn't sync yet. We'll try again at ${when}. Your adventure is saved on this device.`;
      return { headline, detail: null, canDiscard: false };
    }
    case "rejected":
      return {
        headline: "Wayborn didn't accept this adventure.",
        detail: `${REJECTION_REASON[state.code]} ${STILL_SAVED}`,
        canDiscard: true,
      };
    case "confirmed": {
      const { result } = options;
      if (!result) return { headline: "Confirmed", detail: null, canDiscard: false };
      return { headline: confirmedLabel(result), detail: null, canDiscard: false };
    }
  }
}

function confirmedLabel(result: ExpeditionResult) {
  const places = result.newCellCount === 0 ? "no new places" : plural(result.newCellCount, "new place", "new places");
  const xp = result.xpAwarded === 0 ? "" : ` · +${result.xpAwarded} XP`;
  return `Confirmed · ${places}${xp}`;
}

/** The rejection reason alone, for the M2-08 sheet ("It is outside the supported area."). */
export function rejectionReason(code: ErrorCode): string {
  return REJECTION_REASON[code];
}

export type SyncChip = { state: SyncStatusState; label: string };

/**
 * `M2 / Sync status` chip and card copy (M2-DESIGN-PACKAGE "Copy mapping to dev").
 * `online: false` marks a pending adventure that waits for a connection.
 */
export function syncChip(
  entry: Pick<SyncEntry, "state">,
  options: { available: boolean; online?: boolean; result?: ExpeditionResult; formatTime: (ms: number) => string },
): SyncChip {
  const { state } = entry;
  switch (state.state) {
    case "pending":
      if (!options.available) return { state: "waiting", label: "Saved on this device · sync isn't available in this build" };
      if (options.online === false) return { state: "offline", label: "Saved on this device · syncs when you're online" };
      return { state: "waiting", label: "Saved on this device · waiting to sync" };
    case "uploading":
      return { state: "uploading", label: "Uploading to Wayborn…" };
    case "held":
      if (state.code === "clock_ahead") return { state: "clock", label: "Check your phone's date and time" };
      if (state.code === "session_expired") return { state: "signin", label: "Sign in again to continue syncing" };
      return { state: "retrying", label: `Couldn't sync yet · retrying at ${options.formatTime(state.nextAttemptAt)}` };
    case "rejected":
      return { state: "rejected", label: "Not accepted · still on this device" };
    case "confirmed":
      return { state: "confirmed", label: options.result ? confirmedLabel(options.result) : "Confirmed" };
  }
}
