// POST /pets/trip (PET_CAPTURE, change 0050). Turns one position into the places the pet reaches from it and asks the
// database to send the pet. The position lives only in this request: it is never stored, returned or logged.
import {
  centres,
  fixRefusal,
  parseTrip,
  touchedCells,
} from "../../../prototype/map/src/pets/rules.ts";

const base = Deno.env.get("SUPABASE_URL")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const MAX_BYTES = 1024;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const HTTP = {
  invalid_payload: 400,
  session_expired: 401,
  not_found: 404,
  rate_limited: 429,
  server_error: 500,
} as const;
type Code = keyof typeof HTTP;
class Failure extends Error {
  constructor(readonly code: Code) {
    super(code);
  }
}
const json = (body: unknown, status = 200, headers = {}) =>
  Response.json(body, { status, headers: { ...cors, ...headers } });
const rpc = (name: string, args: Record<string, unknown>) =>
  fetch(`${base}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: {
      apikey: service,
      Authorization: `Bearer ${service}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });
/** Attributes the places to municipalities, so they can score when the pet is back. A failure never stops the trip, and the log
 *  names no place. */
async function mapCells(cells: string[]) {
  try {
    const response = await rpc("scoreboard_map_cells", { p_cells: cells, ...centres(cells) });
    await response.body?.cancel();
    if (!response.ok) console.warn("scoreboard_map_cells failed", response.status);
  } catch {
    console.warn("scoreboard_map_cells failed");
  }
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: cors });
  try {
    if (request.method !== "POST" || !/\/pets\/trip\/?$/.test(new URL(request.url).pathname))
      throw new Failure("not_found");
    // Always validate the token remotely. Never decode a user ID without signature/revocation checks.
    const authorization = request.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) throw new Failure("session_expired");
    const auth = await fetch(`${base}/auth/v1/user`, {
      headers: { apikey: service, Authorization: authorization },
    });
    if (!auth.ok) {
      await auth.body?.cancel();
      throw new Failure(auth.status >= 500 ? "server_error" : "session_expired");
    }
    const user = await auth.json();
    if (typeof user.id !== "string") throw new Failure("session_expired");

    if (Number(request.headers.get("Content-Length")) > MAX_BYTES) throw new Failure("invalid_payload");
    const text = await request.text();
    if (text.length > MAX_BYTES) throw new Failure("invalid_payload");
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      throw new Failure("invalid_payload");
    }
    const trip = parseTrip(body);
    if (!trip) throw new Failure("invalid_payload");

    // The verdict on the position travels with the key, so a retry whose position has aged still finds its trip.
    const refusal = fixRefusal(trip.accuracyM, trip.ageMs);
    let reach: number | null = null;
    let cells: string[] | null = null;
    if (!refusal) {
      // How far this player's pet reaches is the server's to say, never the request's.
      const grown = await rpc("pet_trip_reach", { p_user: user.id });
      reach = await grown.json().catch(() => null);
      if (!grown.ok || typeof reach !== "number") throw new Failure("server_error");
      cells = touchedCells(trip.latitude, trip.longitude, reach);
      await mapCells(cells);
    }
    const response = await rpc("pet_trip_send", {
      p_user: user.id,
      p_key: trip.key,
      p_pet: trip.pet,
      p_reach: reach,
      p_cells: cells,
      p_refuse: refusal,
    });
    const answer = await response.json().catch(() => null);
    if (!response.ok || !answer)
      throw new Failure(answer?.message === "rate_limited" ? "rate_limited" : "server_error");
    return json(answer);
  } catch (error) {
    const code: Code = error instanceof Failure ? error.code : "server_error";
    return json(
      { error: { code, retryable: code === "server_error" || code === "rate_limited", message: code } },
      HTTP[code],
      code === "rate_limited" ? { "Retry-After": "60" } : {},
    );
  }
});
