import assert from "node:assert/strict";
import { test } from "node:test";
import { journalStatus, journalWhen } from "./activity/journalStatus.ts";
import type { SyncChip } from "./sync/syncCopy.ts";

const chip = (state: SyncChip["state"]): SyncChip => ({ state, label: "label" });

test("a confirmed adventure shows its XP and nothing else is called earned", () => {
  const earned = journalStatus("confirmed", 0, chip("confirmed"), true);
  assert.deepEqual([earned.label, earned.tone], ["+0 XP", "textSuccess"]);
  for (const state of ["waiting", "offline", "retrying", "uploading", "clock", "signin"] as const) {
    const status = journalStatus("pending", null, chip(state), false);
    assert.notEqual(status.tone, "textSuccess");
    assert.doesNotMatch(status.label, /XP/);
  }
});

test("a refused adventure says so and names no XP", () => {
  const status = journalStatus("rejected", null, chip("rejected"), true);
  assert.deepEqual([status.label, status.state], ["Not accepted", "rejected"]);
});

test("CAPTURE-06: a closed loop that waits stays visible as pending", () => {
  assert.equal(journalStatus("pending", null, chip("offline"), true).label, "Capture pending");
  assert.equal(journalStatus("pending", null, chip("offline"), false).label, "Pending");
});

test("the date names today, the day, and the year only when it is another one", () => {
  const now = new Date(2026, 11, 23, 18, 0).getTime();
  assert.equal(journalWhen(new Date(2026, 11, 23, 8, 12).getTime(), now), "Today");
  assert.equal(journalWhen(new Date(2026, 11, 22, 17, 40).getTime(), now), "22 December");
  assert.equal(journalWhen(new Date(2025, 11, 22, 17, 40).getTime(), now), "22 December 2025");
});
