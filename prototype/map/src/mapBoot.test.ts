import assert from "node:assert/strict";
import { test } from "node:test";
import { initialBoot, mapBoot } from "./map/mapBoot";

test("a silent map gets one replacement, ignores late events and allows manual retry", () => {
  const second = mapBoot(initialBoot, { generation: 0, type: "failure" });
  assert.equal(second.generation, 1);
  assert.equal(second.status, "waiting");
  assert.equal(mapBoot(second, { generation: 0, type: "ready" }), second);
  const failed = mapBoot(second, { generation: 1, type: "failure" });
  assert.equal(failed.status, "failed");
  assert.equal(mapBoot(failed, { generation: 1, type: "failure" }), failed);
  const retry = mapBoot(failed, { generation: 1, type: "retry" });
  assert.equal(retry.generation, 2);
  assert.equal(retry.status, "waiting");
});

test("a ready renderer survives stale deadlines and is replaced on process death", () => {
  const ready = mapBoot(initialBoot, { generation: 0, type: "ready" });
  assert.equal(mapBoot(ready, { generation: 0, type: "timeout" }), ready);
  const next = mapBoot(ready, { generation: 0, type: "failure" });
  assert.equal(next.status, "waiting");
  assert.equal(next.generation, 1);
});
