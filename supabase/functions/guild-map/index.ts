// POST /guild-map (change 0071). The map in a guild's hall: the ground of every member, also where the player hasn't been. The
// exact places stay here; the answer is a small picture and who holds what in it. Nothing is stored or logged.
import { guildPictures } from "../../../prototype/map/src/guild/mapPicture.ts";

const base = Deno.env.get("SUPABASE_URL")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const HTTP = { session_expired: 401, not_found: 404, rate_limited: 429, server_error: 500 } as const;
type Code = keyof typeof HTTP;
class Failure extends Error {
  constructor(readonly code: Code) {
    super(code);
  }
}
type Member = { name: string; you: boolean; areaM2: number; flag: string | null; cells: string[] };
const json = (body: unknown, status = 200, headers = {}) =>
  Response.json(body, { status, headers: { ...cors, "Cache-Control": "no-store", ...headers } });

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  try {
    if (request.method !== "POST" || !/\/guild-map\/?$/.test(new URL(request.url).pathname)) throw new Failure("not_found");
    // Always validate the token remotely. Never decode a user ID without signature/revocation checks.
    const authorization = request.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) throw new Failure("session_expired");
    const auth = await fetch(`${base}/auth/v1/user`, { headers: { apikey: service, Authorization: authorization } });
    if (!auth.ok) {
      await auth.body?.cancel();
      throw new Failure(auth.status >= 500 ? "server_error" : "session_expired");
    }
    const user = await auth.json();
    if (typeof user.id !== "string") throw new Failure("session_expired");
    const response = await fetch(`${base}/rest/v1/rpc/guild_map_ground`, {
      method: "POST",
      headers: { apikey: service, Authorization: `Bearer ${service}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_user: user.id }),
    });
    const ground = await response.json().catch(() => null);
    if (!response.ok || !ground) throw new Failure(ground?.message === "rate_limited" ? "rate_limited" : "server_error");
    if (ground.status !== "ok") return json({ status: ground.status });
    const members = ground.members as Member[];
    return json({
      status: "ok",
      members: members.map(({ name, you, areaM2, flag }) => ({ name, you, areaM2, flag })),
      ...guildPictures(members.map(({ cells }) => cells)),
    });
  } catch (error) {
    const code: Code = error instanceof Failure ? error.code : "server_error";
    return json({ error: { code, retryable: code === "server_error" || code === "rate_limited", message: code } }, HTTP[code],
      code === "rate_limited" ? { "Retry-After": "60" } : {});
  }
});
