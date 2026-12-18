import assert from "node:assert/strict";
import { test } from "node:test";
import { createSubmissionTransport } from "./sync/submissionTransport.ts";
import { TransportError } from "./sync/syncWorker.ts";

test("transport refuses a switched account before any request", async () => {
  let calls = 0;
  const transport = createSubmissionTransport({
    url: "https://example.test",
    key: "public",
    accountId: "a",
    session: async () => ({ accountId: "b", accessToken: "secret" }),
    fetch: async () => {
      calls++;
      return Response.json({});
    },
  });
  await assert.rejects(
    transport.result("id"),
    (e: unknown) => e instanceof TransportError && e.code === "session_expired",
  );
  assert.equal(calls, 0);
});
test("transport preserves stable retry codes, Retry-After and generic gateway auth errors", async () => {
  let response = Response.json(
    { error: { code: "rate_limited" } },
    { status: 429, headers: { "Retry-After": "60" } },
  );
  const transport = createSubmissionTransport({
    url: "https://example.test",
    key: "public",
    accountId: "a",
    session: async () => ({ accountId: "a", accessToken: "secret" }),
    fetch: async () => response,
  });
  await assert.rejects(
    transport.result("id"),
    (e: unknown) =>
      e instanceof TransportError &&
      e.code === "rate_limited" &&
      e.retryAfterMs === 60000,
  );
  response = Response.json({ message: "Invalid JWT" }, { status: 401 });
  await assert.rejects(
    transport.result("id"),
    (e: unknown) => e instanceof TransportError && e.code === "session_expired",
  );
});

test("a transport cannot send the next request under a session changed midway through an upload", async () => {
  let accountId = "a";
  const headers: string[] = [];
  const transport = createSubmissionTransport({
    url: "https://example.test",
    key: "public",
    accountId: "a",
    session: async () => ({ accountId, accessToken: `${accountId}-token` }),
    fetch: async (_url, init) => {
      headers.push(new Headers(init?.headers).get("Authorization")!);
      accountId = "b";
      return Response.json({ id: "id", status: "open", chunks: [] });
    },
  });
  await transport.result("id");
  await assert.rejects(
    transport.result("id"),
    (e: unknown) => e instanceof TransportError && e.code === "session_expired",
  );
  assert.deepEqual(headers, ["Bearer a-token"]);
});

test("a stalled HTTP request times out and releases the worker for a durable retry", { timeout: 1000 }, async () => {
  let signal: AbortSignal | undefined;
  const transport = createSubmissionTransport({
    url: "https://example.test", key: "public", accountId: "a", timeoutMs: 5,
    session: async () => ({ accountId: "a", accessToken: "token" }),
    fetch: async (_url, init) => { signal = init?.signal as AbortSignal; return new Promise(() => {}); },
  });
  await assert.rejects(transport.result("id"), (e: unknown) => e instanceof TransportError && e.code === "server_error");
  assert.equal(signal?.aborted, true);
});
