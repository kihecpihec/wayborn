import assert from "node:assert/strict";
import { test } from "node:test";
import { afterPrompt, explanationNeeded, nextStep } from "./location/locationAccess.ts";

test("granted proceeds, askable asks, otherwise blocked", () => {
  assert.equal(nextStep({ granted: true, canAskAgain: false }), "proceed");
  assert.equal(nextStep({ granted: false, canAskAgain: true }), "ask");
  assert.equal(nextStep({ granted: false, canAskAgain: false }), "blocked");
});

test("a refusal that can be asked again is denied, one that cannot is blocked", () => {
  assert.equal(afterPrompt({ granted: false, canAskAgain: true }), "denied");
  assert.equal(afterPrompt({ granted: false, canAskAgain: false }), "blocked");
  assert.equal(afterPrompt({ granted: true, canAskAgain: true }), "granted");
});

test("the explanation precedes only an undecided permission, once per phone", () => {
  assert.equal(explanationNeeded(true, false), true);
  assert.equal(explanationNeeded(true, true), false); // "Allow Once" expired: system prompt only
  assert.equal(explanationNeeded(false, false), false);
});
