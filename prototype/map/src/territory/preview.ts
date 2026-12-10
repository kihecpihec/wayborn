// The live capture preview of the adventure being recorded (D22). Provisional: the server evaluates
// the stored samples again and is the only authority on what is captured.
import type { ActivityMode } from "../contracts/expedition.ts";
import { cellsToMultiPolygon } from "h3-js";
import { CAPTURE_RULES, createLoopScanner } from "../rules/capture.ts";
import { rulesForMode } from "../rules/modeRules.ts";
import type { Coordinate } from "../geo.ts";
import type { RecordedFix } from "../discovery.ts";

export type CapturePreview = {
  /** Outlines of the enclosed ground, for the pending dashed edge. */
  loops: Coordinate[][];
  cells: ReadonlySet<string>;
  /** The nearest earlier point that would enclose an area if joined (the "Close the loop" hint). */
  open: { start: Coordinate; distanceM: number } | null;
  /** Something enclosed, or about to be, is larger than one capture may be. */
  oversized: boolean;
};
export const noCapture: CapturePreview = { loops: [], cells: new Set(), open: null, oversized: false };

/** The "Close the loop" hint appears within this distance of closing (MAP-08). */
export const CLOSE_HINT_M = 150;

export function createPreviewScanner() {
  let scanner = createLoopScanner();
  let previous: RecordedFix | null = null;
  // Kept until the enclosed ground changes, so the Map is not redrawn on every fix.
  let closed: Pick<CapturePreview, "loops" | "cells"> = noCapture;
  return {
    reset() {
      scanner = createLoopScanner();
      previous = null;
      closed = noCapture;
    },
    add(fix: RecordedFix, mode: ActivityMode): CapturePreview {
      const continues = previous !== null && previous.segment === fix.segment &&
        fix.timestamp - previous.timestamp <= rulesForMode(mode).maxGapMs;
      previous = fix;
      scanner.add(fix, continues);
      const { cells, rejected } = scanner.snapshot();
      if (cells.length !== closed.cells.size) {
        closed = {
          loops: cellsToMultiPolygon(cells).map((polygon) =>
            polygon[0].map(([latitude, longitude]) => ({ latitude, longitude }))),
          cells: new Set(cells),
        };
      }
      const hint = scanner.closable(CLOSE_HINT_M);
      const hintTooLarge = hint !== null && hint.areaM2 > CAPTURE_RULES.maxAreaM2;
      return {
        ...closed,
        open: hint && !hintTooLarge ? { start: hint.start, distanceM: hint.distanceM } : null,
        oversized: hintTooLarge || (rejected.too_large ?? 0) > 0,
      };
    },
  };
}
