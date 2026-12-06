import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Evidence-backed adapter for device-level scenarios. It does not simulate a phone:
// it passes only when the device evidence record names the device, OS, build, tester,
// reviewer and date in the build table directly above the scenario's row, and the row's
// result starts with "Passed".
// A missing, unreported or failed row fails the case. The row itself is written by a
// person from what the tester reported; review of that record is what makes it evidence.
const record = new URL("../../../docs/testing/m1-device-evidence.md", import.meta.url);
const missing = /not yet reported|not tested|^\s*$/i;

function rows(markdown: string) {
  return markdown
    .split("\n")
    .filter((line) => line.startsWith("|") && !/^\|\s*-/.test(line))
    .map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim()));
}

export function requireDeviceEvidence(id: string) {
  const names = ["Build", "Device", "iOS version", "Tester", "Reviewer", "Date"];
  // A row "Build" starts a new build record; later rows belong to the latest one.
  let build: Record<string, string> = {};
  let row: string[] | undefined;
  for (const cells of rows(readFileSync(record, "utf8"))) {
    if (cells[0] === "Build") build = {};
    if (names.includes(cells[0])) build[cells[0]] = cells[1] ?? "";
    if (cells[0] === id) {
      row = cells;
      break;
    }
  }
  assert.ok(row, `${id}: no row in the device evidence record`);
  for (const name of names)
    assert.doesNotMatch(build[name] ?? "", missing, `${id}: device record lacks ${name}`);
  const result = row.at(-1) ?? "";
  assert.match(result, /^Passed\b/, `${id}: device result is "${result}", not Passed`);
}
