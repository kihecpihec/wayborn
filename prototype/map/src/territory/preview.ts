// The live capture preview of the adventure being recorded (D22). Provisional: the server evaluates
// the stored samples again and is the only authority on what is captured.
import type { ActivityMode } from "../contracts/expedition.ts";
import { createLoopScanner } from "../rules/capture.ts";
import { rulesForMode } from "../rules/modeRules.ts";
import type { Coordinate } from "../geo.ts";
import type { RecordedFix } from "../discovery.ts";

export type CapturePreview = {
  loops: Coordinate[][];
  cells: ReadonlySet<string>;
  /** How far back to the start of the open path, once it is long enough to close. */
  open: { start: Coordinate; distanceM: number } | null;
};
export const noCapture: CapturePreview = { loops: [], cells: new Set(), open: null };

export function createPreviewScanner() {
  let scanner: ReturnType<typeof createLoopScanner> | null = null;
  let previous: RecordedFix | null = null;
  // Kept until another loop closes, so the Map is not redrawn on every fix.
  let closed: Pick<CapturePreview, "loops" | "cells"> = noCapture;
  return {
    reset() {
      scanner = null;
      previous = null;
      closed = noCapture;
    },
    add(fix: RecordedFix, mode: ActivityMode): CapturePreview {
      scanner ??= createLoopScanner(mode);
      const continues = previous !== null && previous.segment === fix.segment &&
        fix.timestamp - previous.timestamp <= rulesForMode(mode).maxGapMs;
      previous = fix;
      scanner.add({ latitude: fix.latitude, longitude: fix.longitude }, continues);
      if (scanner.loops().length !== closed.loops.length) {
        closed = { loops: scanner.loops().map((loop) => loop.ring), cells: new Set(scanner.cells()) };
      }
      return { ...closed, open: scanner.openLoop() };
    },
  };
}
