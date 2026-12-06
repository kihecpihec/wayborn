import assert from "node:assert/strict";
import { test } from "node:test";
import { ERROR_CODES, type ErrorCode, type ExpeditionResult } from "./contracts/expedition.ts";
import type { SyncEntry } from "./syncStorage.ts";
import { describeSyncEntry } from "./syncCopy.ts";

// The wording is written here by hand. It must say what happened, that the walk is still on the
// phone, and never contain coordinates or raw server text.
const at = (ms: number) => `T${ms}`;
const entry = (state: SyncEntry["state"]): SyncEntry => ({ id: "w", finishedAt: 1, attempts: 0, state });
const describe = (state: SyncEntry["state"], extra: { available?: boolean; result?: ExpeditionResult } = {}) =>
  describeSyncEntry(entry(state), { available: extra.available ?? true, result: extra.result, formatTime: at });
const result = (xpAwarded: number, newCellCount: number) => ({ xpAwarded, newCellCount }) as ExpeditionResult;

test("a pending walk says it is waiting, or that syncing is not available in this build", () => {
  assert.deepEqual(describe({ state: "pending" }), { headline: "Saved on this device, waiting to sync", detail: null, canDiscard: false });
  assert.deepEqual(describe({ state: "pending" }, { available: false }), {
    headline: "Saved on this device. Syncing isn't available in this build yet.", detail: null, canDiscard: false,
  });
});

test("an upload in progress says so", () => {
  assert.equal(describe({ state: "uploading", chunksAcknowledged: 2 }).headline, "Uploading to Wayborn…");
});

test("a held walk says why, when it retries, and that it is still saved", () => {
  assert.equal(describe({ state: "held", code: "session_expired", nextAttemptAt: 0 }).headline,
    "Sign in again to continue syncing. Your walk is saved on this device.");
  assert.equal(describe({ state: "held", code: "clock_ahead", nextAttemptAt: 9000 }).headline,
    "Check your phone's date and time. We'll try again at T9000.");
  for (const code of ["rate_limited", "server_error", "chunk_missing"] as ErrorCode[]) {
    assert.equal(describe({ state: "held", code, nextAttemptAt: 5000 }).headline,
      "Couldn't sync yet. We'll try again at T5000. Your walk is saved on this device.", code);
  }
  assert.equal(describe({ state: "held", code: "server_error", nextAttemptAt: 5000 }).canDiscard, false);
});

test("a rejected walk says it was not accepted, gives the reason, and offers a discard", () => {
  const rejected = describe({ state: "rejected", code: "invalid_time" });
  assert.equal(rejected.headline, "Wayborn didn't accept this walk.");
  assert.equal(rejected.detail, "Its times don't look right. It is still saved on this device.");
  assert.equal(rejected.canDiscard, true);
  const reasons: Partial<Record<ErrorCode, string>> = {
    out_of_order: "Its GPS points are out of order.",
    sample_outside_activity: "Its times don't match its GPS points.",
    too_many_samples: "It is longer than one upload can hold.",
    sample_density_exceeded: "It has more GPS points than allowed.",
    unsupported_region: "It is outside the supported area.",
    content_hash_mismatch: "It changed while it was being saved.",
    id_conflict: "It conflicts with another saved walk.",
    unsupported_mode: "This version of the app can't submit it.",
    unsupported_rules_version: "This version of the app can't submit it.",
    unsupported_schema: "This version of the app can't submit it.",
  };
  for (const [code, reason] of Object.entries(reasons)) {
    assert.equal(describe({ state: "rejected", code: code as ErrorCode }).detail, `${reason} It is still saved on this device.`, code);
  }
});

test("every error code gets wording that is a sentence without coordinates", () => {
  for (const code of Object.keys(ERROR_CODES) as ErrorCode[]) {
    const state: SyncEntry["state"] = ERROR_CODES[code].retryable
      ? { state: "held", code, nextAttemptAt: 1 } : { state: "rejected", code };
    const { headline, detail } = describe(state);
    for (const text of [headline, detail ?? ""]) {
      assert.doesNotMatch(text, /\d{2}\.\d{4,}/, `${code}: no coordinates`);
      assert.doesNotMatch(text, /_/, `${code}: no raw code names`);
    }
    assert.ok(headline.length > 10);
  }
});

test("a confirmed walk shows what the server awarded, with singular and plural wording", () => {
  assert.equal(describe({ state: "confirmed", cursor: 3 }).headline, "Confirmed");
  assert.equal(describe({ state: "confirmed", cursor: 3 }, { result: result(30, 3) }).headline, "Confirmed · 30 XP · 3 new cells");
  assert.equal(describe({ state: "confirmed", cursor: 3 }, { result: result(10, 1) }).headline, "Confirmed · 10 XP · 1 new cell");
  assert.equal(describe({ state: "confirmed", cursor: 3 }, { result: result(0, 0) }).headline, "Confirmed · no new cells");
  assert.equal(describe({ state: "confirmed", cursor: 3 }).canDiscard, false);
});
