// Totals of a stored adventure for cards, the completion sheet and recovery (M2-06..M2-09,
// M2-14). Distance replays the stored samples through the rules of the mode that recorded
// them; active time is the sum of segment spans, so pauses and gaps never count. New places
// are an estimate (the server confirms them).
import { replayDiscovery, type RecordedFix } from "../discovery.ts";
import { initial, walkReducer } from "./walkState";
import type { Span } from "./timing.ts";
import type { ActivityMode } from "../contracts/expedition.ts";
import { rulesForMode } from "../rules/modeRules.ts";

export type AdventureSummary = {
  startedAt: number;
  endedAt: number;
  meters: number;
  activeSeconds: number;
  /** The track after the last reading, ready to go on with a new segment. */
  track: typeof initial;
  /** The recorded stretches between pauses and gaps. */
  spans: Span[];
  /** Cells this adventure reveals per the walking evaluator, or null when it cannot be replayed. */
  cells: string[] | null;
};

export function summarizeSamples(samples: readonly RecordedFix[], mode: ActivityMode = "walk"): AdventureSummary | null {
  if (!samples.length) return null;
  const rules = rulesForMode(mode);
  let walk = initial;
  const spans: Span[] = [];
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    // A new segment never connects to the previous one (GPS-03, LIFE-05).
    const span = spans[spans.length - 1];
    if (!span || s.segment !== samples[i - 1].segment) {
      if (span) walk = walkReducer(walk, { type: "interrupt" }, rules);
      spans.push({ from: s.timestamp, to: s.timestamp });
    } else span.to = Math.max(span.to, s.timestamp);
    walk = walkReducer(walk, { type: "fix", fix: s }, rules);
  }
  const activeSeconds = spans.reduce((sum, { from, to }) => sum + to - from, 0) / 1000;
  return {
    startedAt: samples[0].timestamp,
    endedAt: samples[samples.length - 1].timestamp,
    meters: walk.meters,
    activeSeconds,
    track: { ...walkReducer(walk, { type: "interrupt" }, rules), elapsed: activeSeconds },
    spans,
    cells: replayDiscovery([...samples], mode),
  };
}

/** Places this adventure would add on top of confirmed discovery. */
export function newPlaces(cells: readonly string[] | null, confirmed: ReadonlySet<string>): number | null {
  return cells === null ? null : cells.filter((cell) => !confirmed.has(cell)).length;
}
