// Totals of a stored adventure for cards, the completion sheet and recovery (M2-06..M2-09,
// M2-14). Distance replays the stored samples through the rules of the mode that recorded
// them; active time is the sum of segment spans, so pauses and gaps never count. New places
// are an estimate (the server confirms them).
import { replayDiscovery, type RecordedFix } from "./discovery.ts";
import { initial, walkReducer } from "./walkState";
import type { ActivityMode } from "./contracts/expedition.ts";
import { rulesForMode } from "./rules/modeRules.ts";

export type AdventureSummary = {
  startedAt: number;
  endedAt: number;
  meters: number;
  activeSeconds: number;
  /** Cells this adventure reveals per the walking evaluator, or null when it cannot be replayed. */
  cells: string[] | null;
};

export function summarizeSamples(samples: readonly RecordedFix[], mode: ActivityMode = "walk"): AdventureSummary | null {
  if (!samples.length) return null;
  const rules = rulesForMode(mode);
  let walk = initial;
  let active = 0;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    // A new segment never connects to the previous one (GPS-03, LIFE-05).
    if (i > 0 && s.segment !== samples[i - 1].segment) walk = walkReducer(walk, { type: "interrupt" }, false, rules);
    else if (i > 0) active += Math.max(0, s.timestamp - samples[i - 1].timestamp) / 1000;
    walk = walkReducer(walk, { type: "fix", fix: s }, false, rules);
  }
  return {
    startedAt: samples[0].timestamp,
    endedAt: samples[samples.length - 1].timestamp,
    meters: walk.meters,
    activeSeconds: active,
    cells: replayDiscovery([...samples], mode),
  };
}

/** Places this adventure would add on top of confirmed discovery. */
export function newPlaces(cells: readonly string[] | null, confirmed: ReadonlySet<string>): number | null {
  return cells === null ? null : cells.filter((cell) => !confirmed.has(cell)).length;
}
