// Delivers queued push notifications (D25). Called every minute by the scheduler (supabase/operations/push-worker.sql)
// with the shared secret. It claims due notifications from the database, sends them through the Expo push service and
// records the result. Failing to send never loses the inbox event: the inbox is the source of truth.
import { runWorker, type ClaimedGroup, type ExpoMessage, type ExpoTicket, type Store } from "../../../prototype/map/src/social/pushDelivery.ts";

const base = Deno.env.get("SUPABASE_URL")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const secret = Deno.env.get("PUSH_WORKER_SECRET") ?? "";
const expoUrl = Deno.env.get("EXPO_PUSH_URL") ?? "https://exp.host/--/api/v2/push/send";
const expoToken = Deno.env.get("EXPO_ACCESS_TOKEN");

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const response = await fetch(`${base}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: service, Authorization: `Bearer ${service}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!response.ok) throw new Error(`rpc ${name} failed (${response.status})`);
  // A function that returns nothing answers with an empty body.
  const text = await response.text();
  return (text ? JSON.parse(text) : null) as T;
}

const store: Store = {
  claim: (limit) => rpc<ClaimedGroup[]>("push_claim", { p_limit: limit }),
  complete: (outbox, ok, error) => rpc<void>("push_complete", { p_outbox: outbox, p_ok: ok, p_error: error ?? null }),
  dropTokens: (tokens) => rpc<number>("push_tokens_drop", { p_tokens: tokens }).then(() => undefined),
};

async function send(messages: ExpoMessage[]): Promise<ExpoTicket[]> {
  const response = await fetch(expoUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...(expoToken ? { Authorization: `Bearer ${expoToken}` } : {}) },
    body: JSON.stringify(messages),
  });
  if (!response.ok) throw new Error(`push service ${response.status}`);
  const body = await response.json();
  return Array.isArray(body?.data) ? (body.data as ExpoTicket[]) : [];
}

function sameSecret(a: string, b: string) {
  if (!a || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  if (!sameSecret(request.headers.get("x-worker-secret") ?? "", secret)) return new Response(null, { status: 401 });
  try {
    return Response.json(await runWorker(store, send));
  } catch (error) {
    console.error("push worker failed", error instanceof Error ? error.message : "unknown");
    return Response.json({ error: "worker_failed" }, { status: 500 });
  }
});
