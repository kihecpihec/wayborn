import assert from "node:assert/strict";
import { test } from "node:test";
import { ERROR_CODES, type ErrorCode, type ExpeditionResult } from "./contracts/expedition.ts";
import { resultModel } from "./adventure/adventureResultModel.ts";
import type { SyncEntry } from "./storage/syncStorage.ts";
import { rejectionReason, syncChip } from "./sync/syncCopy.ts";

// The wording is written here by hand. It must say what happened, that the adventure is still on the
// phone, and never contain coordinates or raw server text.
const at = (ms: number) => `T${ms}`;
test("a rejected adventure gives a specific reason and remains on the device", () => {
  assert.equal(rejectionReason("invalid_time"), "Its times don't look right.");
  const reasons: Partial<Record<ErrorCode, string>> = {
    out_of_order: "Its GPS points are out of order.",
    sample_outside_activity: "Its times don't match its GPS points.",
    too_many_samples: "It is longer than one upload can hold.",
    sample_density_exceeded: "It has more GPS points than allowed.",
    unsupported_region: "It is outside the supported area.",
    content_hash_mismatch: "It changed while it was being saved.",
    id_conflict: "It conflicts with another saved adventure.",
    unsupported_mode: "This version of the app can't submit it.",
    unsupported_rules_version: "This version of the app can't submit it.",
    unsupported_schema: "This version of the app can't submit it.",
  };
  for (const [code, reason] of Object.entries(reasons)) {
    assert.equal(rejectionReason(code as ErrorCode), reason, code);
  }
});

test("every error code gets wording that is a sentence without coordinates", () => {
  for (const code of Object.keys(ERROR_CODES) as ErrorCode[]) {
    const state: SyncEntry["state"] = ERROR_CODES[code].retryable
      ? { state: "held", code, nextAttemptAt: 1 }
      : { state: "rejected", code };
    const { label: headline } = syncChip({ state }, { available: true, formatTime: at });
    const detail = rejectionReason(code);
    for (const text of [headline, detail ?? ""]) {
      assert.doesNotMatch(text, /\d{2}\.\d{4,}/, `${code}: no coordinates`);
      assert.doesNotMatch(text, /_/, `${code}: no raw code names`);
    }
    assert.ok(headline.length > 10);
  }
});

test("the result shows server XP and singular, plural and zero places separately from status", () => {
  for (const [xpAwarded, newCellCount, places] of [
    [30, 3, "3 places"],
    [10, 1, "1 place"],
    [0, 0, "0 places"],
  ] as const) {
    const model = resultModel({
      entry: { state: { state: "confirmed", cursor: 3 } },
      result: { xpAwarded, newCellCount, finalizedAt: 1 } as ExpeditionResult,
      estimatedPlaces: null,
      progress: { xp: xpAwarded, level: 1 },
      available: true,
      online: true,
      formatTime: at,
    });
    assert.equal(model.kind, "confirmed");
    assert.equal(model.xp, xpAwarded);
    assert.equal(model.detail, places);
    assert.equal(model.confirmedAt, "T1");
  }
});

// Chip and card copy from the M2 design package ("Copy mapping to dev"), written out by hand.
test("each sync state maps to its M2 status chip and label", () => {
  const chip = (state: SyncEntry["state"], extra: { available?: boolean; online?: boolean } = {}) =>
    syncChip({ state }, { available: extra.available ?? true, online: extra.online, formatTime: at });
  assert.deepEqual(chip({ state: "pending" }), { state: "waiting", label: "Saved on this device · waiting to sync" });
  assert.deepEqual(chip({ state: "pending" }, { online: false }), {
    state: "offline",
    label: "Saved on this device · syncs when you're online",
  });
  assert.equal(
    chip({ state: "pending" }, { available: false }).label,
    "Saved on this device · sync isn't available in this build",
  );
  assert.deepEqual(chip({ state: "uploading", chunksAcknowledged: 0 }), { state: "uploading", label: "Uploading to Wayborn…" });
  assert.deepEqual(chip({ state: "held", code: "server_error", nextAttemptAt: 7 }), {
    state: "retrying",
    label: "Couldn't sync yet · retrying at T7",
  });
  assert.deepEqual(chip({ state: "held", code: "clock_ahead", nextAttemptAt: 7 }), {
    state: "clock",
    label: "Check your phone's date and time",
  });
  assert.deepEqual(chip({ state: "held", code: "session_expired", nextAttemptAt: 7 }), {
    state: "signin",
    label: "Sign in again to continue syncing",
  });
  assert.deepEqual(chip({ state: "rejected", code: "invalid_time" }), {
    state: "rejected",
    label: "Not accepted · still on this device",
  });
  assert.deepEqual(chip({ state: "confirmed", cursor: 1 }), { state: "confirmed", label: "Confirmed" });
});
