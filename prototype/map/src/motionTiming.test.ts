import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { countStep, dismisses, motionMs } from "./ui/motionTiming.ts";

test("a counted balance is exact at both ends and stays between them", () => {
  assert.equal(countStep(100, 250, 0), 100);
  assert.equal(countStep(100, 250, 1), 250);
  assert.equal(countStep(100, 250, 1.2), 250);
  assert.equal(countStep(100, 250, 0.5), 175);
  // Spending counts down.
  assert.equal(countStep(250, 100, 0.5), 175);
  for (let p = 0; p <= 1; p += 0.05) {
    const shown = countStep(7, 12, p);
    assert.ok(Number.isInteger(shown) && shown >= 7 && shown <= 12);
  }
});

test("a sheet leaves after a real pull or a flick down, and stays for a nudge or a drag up", () => {
  assert.equal(dismisses(31, 0), true);
  assert.equal(dismisses(30, 0), false);
  assert.equal(dismisses(12, 0.9), true);
  assert.equal(dismisses(4, 0.9), false);
  assert.equal(dismisses(-60, -1), false);
  assert.equal(dismisses(-60, 1), false);
});

test("interface motion stays short", () => {
  for (const [name, ms] of Object.entries(motionMs)) assert.ok(ms > 0 && ms < 600, `${name} is ${ms} ms`);
});

// DESIGN_GUIDELINES §2: Reduce Motion replaces motion with instant state changes. Each animated component
// reads the setting itself, so a screen cannot forget it.
test("every animated component of motion.tsx reads Reduce Motion", () => {
  const source = readFileSync(join(__dirname, "ui", "motion.tsx"), "utf8");
  const parts = source.split(/^export function /m).slice(1);
  assert.ok(parts.length >= 8);
  for (const part of parts) {
    const name = part.match(/^\w+/)![0];
    assert.match(part, /useReduceMotion\(\)/, `${name} ignores Reduce Motion`);
  }
});

test("press feedback comes from Tap, not from hand-written pressed styles", () => {
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith(".tsx") ? [join(dir, e.name)] : []));
  // The filter menu tints its options instead of dimming them (design/journeys S04).
  const own = files(__dirname).filter((f) => /style=\{\(\{ pressed \}\)/.test(readFileSync(f, "utf8")));
  assert.deepEqual(own.map((f) => f.split("/").at(-1)), ["ActivityFilter.tsx"]);
});
