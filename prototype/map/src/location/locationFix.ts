import type { Fix } from "../geo";

/**
 * A device location reading as a walking fix. The expedition contract records times as whole
 * milliseconds (validate.ts `isCount(recordedAt)`), but iOS reports
 * `timeIntervalSince1970 * 1000` with a fractional part. Without this, every sample from an
 * iPhone failed server validation and the whole adventure was rejected as unreadable.
 * Flooring keeps fixes in order; the walking rules already ignore non-increasing times.
 */
export function fixFromLocation(
  coords: Omit<Fix, "timestamp">,
  timestamp: number,
): Fix {
  return { ...coords, timestamp: Number.isFinite(timestamp) ? Math.floor(timestamp) : timestamp };
}
