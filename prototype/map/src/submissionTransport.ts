import type { SyncTransport } from "./syncWorker.ts";

/**
 * The one place the real submission endpoints will be wired in (docs/m2-submission-contract.md,
 * section 3). It returns null until the Edge Function exists and is configured, so the app says
 * clearly that syncing is not available instead of calling an endpoint that is not there.
 */
export function getSubmissionTransport(): SyncTransport | null {
  return null;
}
