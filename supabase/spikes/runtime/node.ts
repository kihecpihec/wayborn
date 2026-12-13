// Same measurement on Node, for comparison and for cell parity with the Deno function.
// Run from prototype/map: npx tsx ../../supabase/spikes/runtime/node.ts
import { createHash } from "node:crypto";
import { segmentCells, SEGMENT_RULES_VERSION } from "../../../prototype/map/src/segmentCells";
import { makeTrack, type Profile } from "./tracks";

const reps = 10;
for (const profile of ["typical", "turns", "hz1", "worst"] as Profile[]) {
  for (const count of [1000, 2000]) {
    const track = makeTrack(profile, count);
    const times: number[] = [];
    let cells: string[] = [];
    for (let rep = 0; rep < reps; rep++) {
      const start = process.hrtime.bigint();
      cells = segmentCells(SEGMENT_RULES_VERSION, track).cells;
      times.push(Number(process.hrtime.bigint() - start) / 1e6);
    }
    const sha = createHash("sha256").update(cells.join(",")).digest("hex");
    console.log(JSON.stringify({ runtime: `node ${process.version}`, profile, samples: count, cells: cells.length, cellsSha256: sha, firstMs: +times[0].toFixed(1), medianMs: +[...times].sort((a, b) => a - b)[reps >> 1].toFixed(1), maxMs: +Math.max(...times).toFixed(1) }));
  }
}
