import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

// Run every case in a suite, including regressions with no catalog ID, once.
// A scenario with multiple checks requires every named case to pass.
const runs = new Map<string, Promise<string[]>>();
async function run(file: string) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const args = ["--max-old-space-size=384", "--import", "tsx", "--test", "--test-reporter=tap", file];
  try {
    const { stdout } = await promisify(execFile)(process.execPath, args, {
      cwd: new URL("..", import.meta.url),
      env,
      timeout: 240000,
    });
    return [...stdout.matchAll(/^\s*ok \d+ - (.+)$/gm)]
      .map((match) => match[1])
      .filter((name) => !/ # (?:SKIP|TODO)\b/i.test(name));
  } catch (error) {
    const { stdout = "" } = error as { stdout?: string };
    const start = Math.max(0, stdout.indexOf("not ok") - 100);
    throw new Error(`${file} failed:\n${stdout.slice(start, start + 3500)}`, { cause: error });
  }
}

export async function verifySuite(file: string, id: string, expected: string) {
  if (!runs.has(file)) runs.set(file, run(file));
  const names = await runs.get(file)!;
  for (const title of expected.split("|")) {
    assert.ok(
      names.some((name) => name.includes(title)),
      `${id}: no passing case named "${title}" in ${file}`,
    );
  }
}
