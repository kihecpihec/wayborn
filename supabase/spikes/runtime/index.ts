// THROWAWAY runtime spike (decision 7). Measures one evaluation of a chunk of samples with
// the app's real segment rules. Not a product endpoint: never deploy it.
import { segmentCells, SEGMENT_RULES_VERSION } from "../../../prototype/map/src/rules/evaluator.ts";
import { makeTrack, type Profile } from "./tracks.ts";

const cpu = () => {
  const usage = (Deno as unknown as { cpuUsage?: () => { user: number; system: number } }).cpuUsage?.();
  return usage ? (usage.user + usage.system) / 1000 : null; // microseconds -> ms
};

async function digest(cells: string[]) {
  const bytes = new TextEncoder().encode(cells.join(","));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (request) => {
  const url = new URL(request.url);
  const profile = (url.searchParams.get("profile") ?? "typical") as Profile;
  const count = Number(url.searchParams.get("n") ?? 1000);
  const reps = Number(url.searchParams.get("reps") ?? 5);
  const track = makeTrack(profile, count);
  const runs: { wallMs: number; cpuMs: number | null }[] = [];
  let cells: string[] = [];
  let reason: string | null = null;
  for (let rep = 0; rep < reps; rep++) {
    const wall = performance.now();
    const before = cpu();
    const result = segmentCells(SEGMENT_RULES_VERSION, track);
    const after = cpu();
    runs.push({ wallMs: performance.now() - wall, cpuMs: before !== null && after !== null ? after - before : null });
    cells = result.cells;
    reason = result.reason;
  }
  return Response.json({
    runtime: `deno ${Deno.version.deno}`, profile, samples: count, reps,
    cells: cells.length, cellsSha256: await digest(cells), reason,
    heapUsedMb: Math.round(Deno.memoryUsage().heapUsed / 1048576), runs,
  });
});
