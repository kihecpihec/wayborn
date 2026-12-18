import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAuthCallback } from "./auth/authCallback";
import { describeGoogleFailure } from "./auth/authErrors";

// Expected results are written from the AUTH-06 scenario, not derived from the implementation.
const base = "wayborn-field-demo://auth/callback";
const cases: [string, unknown][] = [
  [`${base}?code=abc123`, { type: "code", code: "abc123" }],
  [`http://localhost:8081/auth/callback?code=a-b_c`, { type: "code", code: "a-b_c" }],
  // Google denial or a closed consent screen
  [`${base}?error=access_denied&error_description=User+denied+access`, { type: "error", reason: "cancelled" }],
  [`${base}#error=access_denied&error_code=bad`, { type: "error", reason: "cancelled" }],
  // Any other provider or server error
  [`${base}?error=server_error&error_description=boom`, { type: "error", reason: "failed" }],
  [`${base}?error_code=unexpected_failure`, { type: "error", reason: "failed" }],
  // Success wording but no authorization code
  [base, { type: "error", reason: "failed" }],
  [`${base}?code=`, { type: "error", reason: "failed" }],
  // An error wins even when a code is also present
  [`${base}?code=abc&error=access_denied`, { type: "error", reason: "cancelled" }],
  ["not a url", { type: "error", reason: "failed" }],
  ["", { type: "error", reason: "failed" }],
];

test("auth callback URLs become a code, a cancellation or a failure", () => {
  for (const [url, expected] of cases) assert.deepEqual(parseAuthCallback(url), expected, url);
});

test("Google failure messages say what happened and that walks are kept", () => {
  assert.match(describeGoogleFailure("cancelled"), /cancelled/i);
  assert.match(describeGoogleFailure("failed"), /try again/i);
  assert.match(describeGoogleFailure("failed"), /email and password/i);
  for (const reason of ["cancelled", "failed"] as const)
    assert.match(describeGoogleFailure(reason), /saved on this device are kept/i);
});

test("the callback parser never returns the URL's other parameters", () => {
  const result = JSON.stringify(parseAuthCallback(`${base}?error=x&error_description=secret@example.test`));
  assert.doesNotMatch(result, /secret@/);
});
