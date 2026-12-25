import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { scenariosOfPart } from "../acceptance/parts.ts";

const cases = Array.from({ length: 40 }, (_, i) => ({ id: `F${i % 7}-${i}`, feature: `F${i % 7}` }));
const inBrowser = new Set(cases.filter((_, i) => i % 3 === 0).map(({ id }) => id));

/** The parts in the matrix of the acceptance job, as written in the workflow. */
const workflow = readFileSync(new URL("../../../.github/workflows/checks.yml", import.meta.url), "utf8");
const parts = [...workflow.matchAll(/^ {10}- ((?:browser|backend) \d+\/\d+)$/gm)].map((match) => match[1]);

test("the parts CI runs cover every scenario exactly once", () => {
  const seen = parts.flatMap((part) => [...scenariosOfPart(part, cases, inBrowser)]);
  assert.deepEqual(seen.toSorted(), cases.map(({ id }) => id).toSorted());
});

test("without a part everything runs, and an unknown part is an error", () => {
  assert.equal(scenariosOfPart(undefined, cases, inBrowser).size, cases.length);
  for (const part of ["browser", "browser 0/5", "browser 6/5", "phone 1/2"])
    assert.throws(() => scenariosOfPart(part, cases, inBrowser), /Unknown ACCEPTANCE_PART/);
});
