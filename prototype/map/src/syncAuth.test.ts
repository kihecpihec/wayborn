import assert from "node:assert/strict";
import { test } from "node:test";
import { createSyncAuthListener } from "./sync/syncAuth.ts";
const tick = () => new Promise(resolve => setTimeout(resolve, 5));

test("same-account sign-in/refresh resumes sync outside the Auth callback, without waiting for a remount", async () => {
  let calls = 0;
  const listener = createSyncAuthListener("a", () => { calls++; });
  listener.onAuthStateChange("SIGNED_IN", { user: { id: "a" } });
  assert.equal(calls, 0, "do not acquire the auth lock inside its own callback");
  await tick(); assert.equal(calls, 1);
  listener.onAuthStateChange("TOKEN_REFRESHED", { user: { id: "a" } });
  await tick(); assert.equal(calls, 2);
  listener.onAuthStateChange("SIGNED_IN", { user: { id: "b" } });
  listener.onAuthStateChange("SIGNED_OUT", null);
  await tick(); assert.equal(calls, 2);
  listener.onAuthStateChange("SIGNED_IN", { user: { id: "a" } });
  listener.dispose();
  await tick(); assert.equal(calls, 2, "unmount cancels deferred work");
});
