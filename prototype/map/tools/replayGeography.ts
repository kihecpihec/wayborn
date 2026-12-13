import { readFileSync } from "node:fs";
import { SAMPLE_PRECISION } from "../src/contracts/expedition.ts";
import type { Sample } from "../src/contracts/expedition.ts";
import { evaluateChunk, SEGMENT_RULES_VERSION, summarize } from "../src/rules/evaluator.ts";

type FieldSample = readonly [number, number, number, number, number | null, number];
class ReplayError extends Error {}

const nonnegativeInteger = (value: unknown) =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
const coordinate = (value: unknown, limit: number) =>
  typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= limit;

function validSample(value: unknown): value is FieldSample {
  if (!Array.isArray(value) || value.length !== 6) return false;
  const [sequence, segment, latitude, longitude, accuracy, timestamp] = value;
  return nonnegativeInteger(sequence) && nonnegativeInteger(segment) &&
    coordinate(latitude, 90) && coordinate(longitude, 180) &&
    (accuracy === null || (typeof accuracy === "number" && Number.isFinite(accuracy) && accuracy >= 0)) &&
    nonnegativeInteger(timestamp);
}

function parseSamples(input: unknown): FieldSample[] {
  if (typeof input !== "object" || input === null || !("samples" in input) ||
      !Array.isArray(input.samples) || input.samples.length === 0) {
    throw new ReplayError("Expected a JSON object with a nonempty samples array.");
  }
  const { coordinateDecimals } = SAMPLE_PRECISION;
  const samples: FieldSample[] = [];
  for (const [index, raw] of input.samples.entries()) {
    if (!validSample(raw)) throw new ReplayError(`Invalid sample at index ${index}.`);
    const [sequence, segment, latitude, longitude, accuracy, timestamp] = raw;
    const previous = samples.at(-1);
    if (sequence !== index || (previous && (segment < previous[1] || timestamp <= previous[5]))) {
      throw new ReplayError(`Samples are out of order at index ${index}.`);
    }
    samples.push([
      sequence, segment, Number(latitude.toFixed(coordinateDecimals)),
      Number(longitude.toFixed(coordinateDecimals)),
      accuracy, timestamp,
    ]);
  }
  return samples;
}

function report(samples: readonly FieldSample[]) {
  const accuracyBands = { upTo20M: 0, over20To30M: 0, over30To50M: 0, over50M: 0, unknown: 0 };
  const interruptions = { segmentChanges: 0, gapsOver15s: 0 };
  for (const [index, [, segment, , , accuracy, timestamp]] of samples.entries()) {
    if (accuracy === null) accuracyBands.unknown++;
    else if (accuracy <= 20) accuracyBands.upTo20M++;
    else if (accuracy <= 30) accuracyBands.over20To30M++;
    else if (accuracy <= 50) accuracyBands.over30To50M++;
    else accuracyBands.over50M++;
    if (index > 0) {
      if (segment !== samples[index - 1][1]) interruptions.segmentChanges++;
      if (timestamp - samples[index - 1][5] > 15000) interruptions.gapsOver15s++;
    }
  }

  function run(limitM: number) {
    const { accuracyDecimals } = SAMPLE_PRECISION;
    const input = samples.map(([sequence, segment, latitude, longitude, accuracy, timestamp]): Sample =>
      // Keep rejected fixes in sequence so they break continuity under every cutoff.
      [sequence, segment, latitude, longitude,
        accuracy !== null && accuracy <= limitM ? Number(accuracy.toFixed(accuracyDecimals)) : Infinity,
        timestamp],
    );
    const result = evaluateChunk(SEGMENT_RULES_VERSION, null, input);
    if ("reason" in result) throw new ReplayError(`Replay failed at ${limitM} m (${result.reason}).`);
    return { limitM, cells: new Set(result.cells), summary: summarize(result.state) };
  }

  const baseline = run(50);
  return {
    rulesVersion: SEGMENT_RULES_VERSION,
    samples: samples.length,
    accuracyBands,
    interruptions,
    thresholds: [run(20), run(30), baseline].map(({ limitM, cells, summary }) => {
      let onlyAt50M = 0;
      for (const cell of baseline.cells) if (!cells.has(cell)) onlyAt50M++;
      const { distanceM, acceptedSamples, rejected } = summary;
      return {
        limitM,
        cells: cells.size,
        onlyAt50M,
        distanceM,
        cellsPer100M: distanceM > 0 ? 100 * cells.size / distanceM : null,
        acceptedSamples,
        rejected,
      };
    }),
  };
}

try {
  const input: unknown = JSON.parse(readFileSync(0, "utf8"));
  process.stdout.write(JSON.stringify(report(parseSamples(input)), null, 2) + "\n");
} catch (error) {
  console.error(error instanceof ReplayError ? error.message : "Could not read or replay the JSON trace.");
  process.exitCode = 1;
}
