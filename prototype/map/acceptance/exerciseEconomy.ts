// M5 scenarios are the database cases in economy.test.ts; this runs the ones that cover a scenario.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const cases: Record<string, string> = {
  "WALLET-01": "concurrent claims of one goal and window credit the wallet exactly once",
  "WALLET-02": "concurrent purchases never overspend",
  "WALLET-03": "a client price or key that is wrong",
  "COSMETIC-01": "an equipped item persists across a second client session",
  "COSMETIC-02": "unowned, wrong-slot and unknown items are rejected",
  "GOALS-01": "one expedition counts once for each goal",
  "GOALS-02": "windows are UTC|window that is not real",
  "GOALS-03": "received at or after window end|eligibility follows the receive time",
  "GOALS-04": "a run-only goal is not satisfied by a walk",
  "CHALLENGE-01": "achievements unlock once",
  // D23 and D24 (12 December 2026).
  "GOALS-06": "one shared daily distance goal|pays one reward, however far",
  "GOALS-07": "established player can finish the places goal",
  "GOALS-08": "late claim window is 24 hours",
  "COSMETIC-05": "start with the shipped character|every option works on both bases|saving the look already worn|unknown values, unknown fields",
  "COSMETIC-06": "nobody else sees it, buys it",
  "COSMETIC-07": "granted by migration to exactly two|an entitled account has it by default",
  "TERRITORY-03": "other players see an owner's current appearance",
  "PRIVACY-03": "the appearance other players see holds only",
  "MODE_REWARDS-01": "equal-effort fixtures earn|more distance never pays more",
  "MODE_REWARDS-02": "recorded Walk keeps its rewards",
  "MODE_REWARDS-03": "movement outside a mode's rules",
  "MODE_REWARDS-04": "a capture is limited to one reward per cell",
  "MODE_REWARDS-05": "first-discovery XP cannot be repeated",
};
export const economyScenarios = Object.keys(cases);

export async function exerciseEconomy({ id }: { id: string }) {
  // Without this the child reports to the parent test runner instead of to its own output.
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const args = ["--import", "tsx", "--test", "--test-reporter=tap", `--test-name-pattern=${cases[id]}`, "acceptance/economy.test.ts"];
  let output: string;
  try {
    ({ stdout: output } = await promisify(execFile)(process.execPath, args, { cwd: new URL("..", import.meta.url), env, timeout: 120000 }));
  } catch (error) {
    const { stdout = "" } = error as { stdout?: string };
    throw new Error(`${id} database case failed:\n${stdout.slice(-4000)}`, { cause: error });
  }
  // A renamed case would otherwise match nothing and pass.
  assert.match(output, /^# pass [1-9]/m, `${id}: no database case matched`);
}
