// The live capture preview of the adventure being recorded (D22). Provisional: the server evaluates
// the stored samples again and is the only authority on what is captured.
import type { ActivityMode } from "../contracts/expedition.ts";
import { cellArea, latLngToCell, UNITS } from "h3-js";
import { PLACE_RESOLUTION } from "../progressDisplay.ts";
import { CAPTURE_RULES, createCaptureFeed } from "../rules/capture.ts";
import { canonicalFix } from "../discovery.ts";
import type { Coordinate } from "../geo.ts";
import type { RecordedFix } from "../discovery.ts";

export type CapturePreview = {
  cells: ReadonlySet<string>;
  /**
   * What the latest loop captured and where it closed, the same object until the next one. Null before the first, and after an
   * interrupted adventure is continued: what it captured earlier is not news.
   */
  gained: { cells: readonly string[]; at: Coordinate } | null;
  /**
   * The nearest earlier point that would enclose an area if joined (the "Close the loop" hint), and
   * the cells that loop would enclose: an estimate while recording ("About 4 cells to capture").
   */
  open: { start: Coordinate; distanceM: number; cells: number } | null;
  /** Something enclosed, or about to be, is larger than one capture may be. */
  oversized: boolean;
};
export const noCapture: CapturePreview = { cells: new Set(), gained: null, open: null, oversized: false };

/** The "Close the loop" hint appears within this distance of closing (MAP-08). */
export const CLOSE_HINT_M = 150;

/** How many cells of the size they have here fit in this area; never "0 cells" for a loop that can be captured. */
const cellsIn = (areaM2: number, at: Coordinate) =>
  Math.max(1, Math.round(areaM2 / cellArea(latLngToCell(at.latitude, at.longitude, PLACE_RESOLUTION), UNITS.m2)));

export function createPreviewScanner() {
  // Made by the first fix: the mode is fixed for the whole adventure (D13).
  let feed: ReturnType<typeof createCaptureFeed> | null = null;
  // Kept until the enclosed ground changes, so the Map is not redrawn on every fix.
  let closed: Pick<CapturePreview, "cells" | "gained"> = noCapture;
  let preview = noCapture;
  function look(feed: ReturnType<typeof createCaptureFeed>, at: Coordinate | null): CapturePreview {
    const { cells, rejected } = feed.snapshot();
    // What is captured stays captured (capture-rules-v4), so another number means new ground.
    if (cells.length !== closed.cells.size) {
      const before = closed.cells;
      closed = { cells: new Set(cells), gained: at && { cells: cells.filter((cell) => !before.has(cell)), at } };
    }
    const hint = feed.closable(CLOSE_HINT_M);
    const hintTooLarge = hint !== null && hint.areaM2 > CAPTURE_RULES.maxAreaM2;
    return (preview = {
      ...closed,
      open: hint && !hintTooLarge ? { start: hint.start, distanceM: hint.distanceM, cells: cellsIn(hint.areaM2, hint.start) } : null,
      oversized: hintTooLarge || (rejected.too_large ?? 0) > 0,
    });
  }
  return {
    reset() {
      feed = null;
      closed = preview = noCapture;
    },
    add(fix: RecordedFix, mode: ActivityMode): CapturePreview {
      feed ??= createCaptureFeed(mode);
      return feed.push(canonicalFix(fix)) ? look(feed, { latitude: fix.latitude, longitude: fix.longitude }) : preview;
    },
    /** Starts over from an adventure's stored fixes, looking once at the end instead of after each. */
    restore(fixes: readonly RecordedFix[], mode: ActivityMode): CapturePreview {
      closed = preview = noCapture;
      feed = createCaptureFeed(mode);
      for (const fix of fixes) feed.push(canonicalFix(fix));
      return look(feed, null);
    },
  };
}
