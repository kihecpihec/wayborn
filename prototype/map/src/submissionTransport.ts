import { ERROR_CODES, type ErrorCode } from "./contracts/expedition.ts";
import { TransportError, type SyncTransport } from "./syncWorker.ts";

type Session = { accountId: string; accessToken: string } | null;

/** Resolve a fresh session before every request, including requests midway through an upload. */
export function createSubmissionTransport(options: {
  url: string;
  key: string;
  accountId: string;
  session: () => Promise<Session>;
  fetch?: typeof fetch;
}): SyncTransport {
  const send = options.fetch ?? fetch;
  async function request<T>(
    path: string,
    method: string,
    body?: unknown,
  ): Promise<T> {
    const session = await options.session();
    if (!session || session.accountId !== options.accountId)
      throw new TransportError("session_expired");
    const response = await send(`${options.url.replace(/\/$/, "")}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
        apikey: options.key,
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const claimed = data?.error?.code;
      const code: ErrorCode =
        response.status === 401
          ? "session_expired"
          : typeof claimed === "string" && Object.hasOwn(ERROR_CODES, claimed)
            ? (claimed as ErrorCode)
            : response.status === 429
              ? "rate_limited"
              : "server_error";
      const retry = response.headers.get("Retry-After");
      const ms =
        retry === null
          ? undefined
          : /^\d+$/.test(retry)
            ? Number(retry) * 1000
            : Math.max(0, Date.parse(retry) - Date.now());
      throw new TransportError(code, Number.isFinite(ms) ? ms : undefined);
    }
    if (!data || typeof data !== "object")
      throw new TransportError("server_error");
    return data as T;
  }
  const expedition = (id: string) =>
    `/functions/v1/expeditions/${encodeURIComponent(id)}`;
  return {
    putChunk: (id, body) =>
      request(`${expedition(id)}/chunks/${body.index}`, "PUT", body),
    commit: (id, body) => request(`${expedition(id)}/commit`, "POST", body),
    result: (id) => request(expedition(id), "GET"),
    progressChanges: (after, size) =>
      request("/rest/v1/rpc/progress_changes", "POST", {
        after_cursor: after,
        page_size: size,
      }),
  };
}
