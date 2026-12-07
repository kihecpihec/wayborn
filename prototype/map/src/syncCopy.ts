// What the player reads about a finished walk's sync state. Always says what happened and that the
// walk is still on the phone; never shows coordinates, error code names or raw server text.
import type { ErrorCode, ExpeditionResult } from "./contracts/expedition.ts";
import type { SyncEntry } from "./syncStorage.ts";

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
  id_conflict: "It conflicts with another saved walk.",
  unsupported_mode: APP_VERSION,
  unsupported_rules_version: APP_VERSION,
  unsupported_schema: APP_VERSION,
  invalid_payload: "It could not be read.",
  payload_too_large: "It is too large to send in one piece.",
  coverage_limit: "Its route was too complex for the current rules.",
  not_found: "Wayborn could not find it.",
  // Retryable codes never reject a walk; these only keep the table complete.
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
        state.code === "session_expired" ? "Sign in again to continue syncing. Your walk is saved on this device."
        : state.code === "clock_ahead" ? `Check your phone's date and time. We'll try again at ${when}.`
        : `Couldn't sync yet. We'll try again at ${when}. Your walk is saved on this device.`;
      return { headline, detail: null, canDiscard: false };
    }
    case "rejected":
      return {
        headline: "Wayborn didn't accept this walk.",
        detail: `${REJECTION_REASON[state.code]} ${STILL_SAVED}`,
        canDiscard: true,
      };
    case "confirmed": {
      const { result } = options;
      if (!result) return { headline: "Confirmed", detail: null, canDiscard: false };
      const cells = result.newCellCount === 0 ? "no new cells" : plural(result.newCellCount, "new cell", "new cells");
      const xp = result.xpAwarded === 0 ? "" : ` · ${result.xpAwarded} XP`;
      return { headline: `Confirmed${xp} · ${cells}`, detail: null, canDiscard: false };
    }
  }
}
