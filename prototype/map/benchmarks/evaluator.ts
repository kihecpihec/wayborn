import { cpuUsage } from "node:process";
import { makeTrack } from "../../../supabase/spikes/runtime/tracks.ts";
import { LIMITS, RULES_VERSION, SAMPLE_PRECISION } from "../src/contracts/expedition.ts";
import type { Sample } from "../src/contracts/expedition.ts";
import { evaluateChunk } from "../src/rules/evaluator.ts";

const iterations = 10;
const { coordinateDecimals } = SAMPLE_PRECISION;

for (const profile of ["typical", "turns", "hz1", "worst"] as const) {
  for (const sampleCount of [LIMITS.clientChunkSamples, LIMITS.chunkSamples]) {
    const track = makeTrack(profile, sampleCount * 2).map((fix, sequence): Sample => [
      sequence, 0,
      Number(fix.latitude.toFixed(coordinateDecimals)),
      Number(fix.longitude.toFixed(coordinateDecimals)),
      fix.accuracy, fix.timestamp,
    ]);
    const previous = evaluateChunk(RULES_VERSION, null, track.slice(0, sampleCount));
    if ("reason" in previous) throw new Error(previous.reason);
    const chunk = track.slice(sampleCount);
    const times: number[] = [];
    for (let iteration = 0; iteration < iterations; iteration++) {
      const start = cpuUsage();
      const result = evaluateChunk(RULES_VERSION, previous.state, chunk);
      const used = cpuUsage(start);
      if ("reason" in result) throw new Error(result.reason);
      times.push((used.user + used.system) / 1000);
    }
    times.sort((a, b) => a - b);
    const middle = iterations / 2;
    console.log(JSON.stringify({
      runtime: process.version,
      profile,
      samples: sampleCount,
      iterations,
      medianCpuMs: Number(((times[middle - 1] + times[middle]) / 2).toFixed(2)),
      maxCpuMs: Number(times[times.length - 1].toFixed(2)),
    }));
  }
}
