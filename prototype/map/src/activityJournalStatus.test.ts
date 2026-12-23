import assert from "node:assert/strict";
import { test } from "node:test";
import { journalStatus, journalWhen } from "./activity/journalStatus.ts";
import type { SyncChip } from "./sync/syncCopy.ts";

const chip = (state: SyncChip["state"]): SyncChip => ({ state, label: "label" });

test("a confirmed adventure shows its XP and nothing else is called earned", () => {
  const earned = journalStatus("confirmed", 0, chip("confirmed"), true);
  assert.deepEqual([earned.value, earned.note, earned.label], ["+0 XP", "Earned", "+0 XP"]);
  for (const state of ["waiting", "offline", "retrying", "uploading", "clock", "signin"] as const) {
    const status = journalStatus("pending", null, chip(state), false);
    assert.notEqual(status.note, "Earned");
    assert.doesNotMatch(`${status.value} ${status.label}`, /XP/);
  }
});

test("a refused adventure has no value", () => {
  const status = journalStatus("rejected", null, chip("rejected"), true);
  assert.deepEqual([status.value, status.note, status.state], ["–", "Not accepted", "rejected"]);
});

test("CAPTURE-06: a closed loop that waits stays visible as pending", () => {
  assert.equal(journalStatus("pending", null, chip("offline"), true).label, "Capture pending");
  assert.equal(journalStatus("pending", null, chip("offline"), false).label, "Pending");
});

test("the date names today, the day, and the year only when it is another one", () => {
  const now = new Date(2026, 11, 23, 18, 0).getTime();
  assert.match(journalWhen(new Date(2026, 11, 23, 8, 12).getTime(), now), /^Today, 0?8:12/);
  assert.match(journalWhen(new Date(2026, 11, 22, 17, 40).getTime(), now), /^22 December, /);
  assert.match(journalWhen(new Date(2025, 11, 22, 17, 40).getTime(), now), /^22 December 2025, /);
});
