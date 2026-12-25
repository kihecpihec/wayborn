import { cellToBoundary, getResolution, isValidCell } from "h3-js";
import { RULES_VERSION_BY_MODE, SAMPLE_PRECISION } from "./contracts/expedition.ts";
import type { ActivityMode, Sample } from "./contracts/expedition.ts";
import { evaluateChunk } from "./rules/evaluator.ts";
import type { EvaluatorState } from "./rules/evaluator.ts";
import { evaluateCapture } from "./rules/capture.ts";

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

export function canonicalFix(fix: RecordedFix): Sample {
  const { coordinateDecimals, accuracyDecimals } = SAMPLE_PRECISION;
  return [
    fix.sequence, fix.segment,
    Number(fix.latitude.toFixed(coordinateDecimals)),
    Number(fix.longitude.toFixed(coordinateDecimals)),
    Number(fix.accuracy.toFixed(accuracyDecimals)),
    fix.timestamp,
  ];
}

/** Cells a stored adventure reveals under the rules of the mode it was recorded in (D13, D20). */
export function replayDiscovery(fixes: readonly RecordedFix[], mode: ActivityMode = "walk"): string[] | null {
  const result = evaluateChunk(RULES_VERSION_BY_MODE[mode], null, fixes.map(canonicalFix));
  return "cells" in result ? result.cells : null;
}

/** What a stored adventure would capture (D22). A preview: the server decides. */
export function replayCapture(fixes: readonly RecordedFix[], mode: ActivityMode = "walk") {
  return evaluateCapture(mode, fixes.map(canonicalFix));
}

type LiveDiscovery = {
  state: EvaluatorState | null;
  cells: ReadonlySet<string>;
  unavailable: boolean;
};

export const initialDiscovery: LiveDiscovery = { state: null, cells: new Set(), unavailable: false };

export function previewFix(discovery: LiveDiscovery, fix: RecordedFix, mode: ActivityMode = "walk"): LiveDiscovery {
  if (discovery.unavailable) return discovery;
  const result = evaluateChunk(RULES_VERSION_BY_MODE[mode], discovery.state, [canonicalFix(fix)]);
  if ("reason" in result) return { ...initialDiscovery, unavailable: true };
  const added = result.cells.filter((cell) => !discovery.cells.has(cell));
  return {
    state: result.state,
    cells: added.length ? new Set([...discovery.cells, ...added]) : discovery.cells,
    unavailable: false,
  };
}

/** The live preview as it stood after these stored fixes, to go on from. */
export function resumeDiscovery(fixes: readonly RecordedFix[], mode: ActivityMode): LiveDiscovery {
  const result = evaluateChunk(RULES_VERSION_BY_MODE[mode], null, fixes.map(canonicalFix));
  return "reason" in result ? { ...initialDiscovery, unavailable: true } : { state: result.state, cells: new Set(result.cells), unavailable: false };
}

export function discoveryBoundaries(cells: ReadonlySet<string>, exclude?: ReadonlySet<string>) {
  return [...cells].flatMap(cell => !exclude?.has(cell) && isValidCell(cell) && getResolution(cell) === 11
    ? [cellToBoundary(cell)] : []);
}

export function discoveryOverlay({ confirmed, provisional }: DiscoveryView) {
  return {confirmed: discoveryBoundaries(confirmed), provisional: discoveryBoundaries(provisional, confirmed)};
}

export type DiscoveryOverlay = ReturnType<typeof discoveryOverlay>;
