import { cellToBoundary, getResolution, isValidCell } from "h3-js";
import { SAMPLE_PRECISION } from "./contracts/expedition.ts";
import type { Sample } from "./contracts/expedition.ts";
import { evaluateChunk, SEGMENT_RULES_VERSION } from "./rules/evaluator.ts";
import type { EvaluatorState } from "./rules/evaluator.ts";

export type DiscoveryView = {
  confirmed: ReadonlySet<string>;
  provisional: ReadonlySet<string>;
};

export type RecordedFix = {
  sequence: number;
  segment: number;
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
};

function canonicalFix(fix: RecordedFix): Sample {
  const { coordinateDecimals, accuracyDecimals } = SAMPLE_PRECISION;
  return [
    fix.sequence, fix.segment,
    Number(fix.latitude.toFixed(coordinateDecimals)),
    Number(fix.longitude.toFixed(coordinateDecimals)),
    Number(fix.accuracy.toFixed(accuracyDecimals)),
    fix.timestamp,
  ];
}

export function replayDiscovery(fixes: readonly RecordedFix[]): string[] | null {
  const result = evaluateChunk(SEGMENT_RULES_VERSION, null, fixes.map(canonicalFix));
  return "cells" in result ? result.cells : null;
}

type LiveDiscovery = {
  state: EvaluatorState | null;
  cells: ReadonlySet<string>;
  unavailable: boolean;
};

export const initialDiscovery: LiveDiscovery = { state: null, cells: new Set(), unavailable: false };

export function previewFix(discovery: LiveDiscovery, fix: RecordedFix): LiveDiscovery {
  if (discovery.unavailable) return discovery;
  const result = evaluateChunk(SEGMENT_RULES_VERSION, discovery.state, [canonicalFix(fix)]);
  if ("reason" in result) return { ...initialDiscovery, unavailable: true };
  const added = result.cells.filter((cell) => !discovery.cells.has(cell));
  return {
    state: result.state,
    cells: added.length ? new Set([...discovery.cells, ...added]) : discovery.cells,
    unavailable: false,
  };
}

export function discoveryOverlay({ confirmed, provisional }: DiscoveryView) {
  const boundary = (cell: string) => isValidCell(cell) && getResolution(cell) === 11
    ? [cellToBoundary(cell)]
    : [];
  return {
    confirmed: [...confirmed].flatMap(boundary),
    provisional: [...provisional].filter((cell) => !confirmed.has(cell)).flatMap(boundary),
  };
}

export type DiscoveryOverlay = ReturnType<typeof discoveryOverlay>;
