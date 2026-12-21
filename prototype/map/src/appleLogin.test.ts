import { test } from "node:test";
import assert from "node:assert/strict";
import { appleLogin } from "./auth/appleLogin";

test("AUTH-12 binds the native token to the original nonce for Supabase", async () => {
  const result = await appleLogin("raw", async nonce => {
    assert.equal(nonce, "raw");
    return "digest";
  }, async nonce => {
    assert.equal(nonce, "digest");
    return { identityToken: "jwt" };
  }, async credentials => {
    assert.deepEqual(credentials, { provider: "apple", nonce: "raw", token: "jwt" });
    return { error: null };
  });
  assert.equal(result, "signed-in");
});

test("AUTH-12 cancellation and missing tokens never reach Supabase", async () => {
  let calls = 0;
  for (const cancel of [true, false]) {
    const result = await appleLogin("raw", async () => "digest", async () => {
      if (cancel) throw Object.assign(new Error(), { code: "ERR_REQUEST_CANCELED" });
      return { identityToken: null };
    }, async () => { calls++; return { error: null }; });
    assert.equal(result, cancel ? "cancelled" : "failed");
  }
  assert.equal(calls, 0);
});

test("AUTH-12 server rejection or network loss allows retry", async () => {
  for (const offline of [false, true]) {
    assert.equal(await appleLogin("raw", async () => "digest", async () => ({ identityToken: "jwt" }), async () => {
      if (offline) throw new Error();
      return { error: new Error() };
    }), "failed");
  }
});
