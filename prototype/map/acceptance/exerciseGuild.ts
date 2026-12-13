// M7 scenarios are the database cases in guild.test.ts; this runs the ones that cover a scenario. Each case runs in a child
// Node process with a capped heap, so a leak or an unbounded result fails here instead of growing the runner.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const cases: Record<string, string> = {
  "TEAM-01": "a removed member loses private data at once|leaving or removal imposes a 24-hour wait",
  "TEAM-02": "a non-member sees the public summary only",
  "TEAM-03": "reports are stored for review",
  "TEAM-04": "changing the Walker, Runner or Cyclist badge changes no permission",
  "TEAM-05": "creates one guild and becomes its Leader|invalid names, descriptions, emblems|a disbanded guild frees its name",
  "TEAM-06": "a request guild holds a request that only staff decide|declining keeps the player out|a guild holds at most 30 members",
  "TEAM-07": "invitations: only staff invite|joining one guild withdraws",
  "TEAM-08": "only the Leader changes roles|an Officer removes only Members|a Leader cannot leave before transferring|at most five Officers",
  "TEAM-09": "leaving or removal imposes a 24-hour wait|the removed player is told once",
  "TEAM-10": "the area counts each cell once",
  "TEAM-11": "two guilds each see only their own ground|a non-member sees the public summary only|discover lists guilds",
  "TEAM-12": "snapshots and the membership log are not rewritten|deleting the Leader's account",
  "TEAM-13": "an invitation is one inbox event|the guild preference, blocks and quiet hours",
  "TEAM-14": "reports are stored for review|unauthenticated callers reach nothing",
  "TEAM-15": "two members who block each other stay in the guild|a member who blocked the Leader|a request from a player the Leader blocked",
  "TEAM-16": "profiles show the guild to friends and fellow members only",
};
// Pure client rules run in the unit file.
const unitCases: Record<string, string> = { "TEAM-17": "the guild map layer colours guild ground only" };
export const guildScenarios = [...Object.keys(cases), ...Object.keys(unitCases)];

export async function exerciseGuild({ id }: { id: string }) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const unit = id in unitCases;
  const args = ["--max-old-space-size=384", "--import", "tsx", "--test", "--test-reporter=tap", `--test-name-pattern=${unit ? unitCases[id] : cases[id]}`, unit ? "src/guildModel.test.ts" : "acceptance/guild.test.ts"];
  let output: string;
  try {
    ({ stdout: output } = await promisify(execFile)(process.execPath, args, { cwd: new URL("..", import.meta.url), env, timeout: 120000 }));
  } catch (error) {
    const { stdout = "" } = error as { stdout?: string };
    throw new Error(`${id} database case failed:\n${stdout.slice(-4000)}`, { cause: error });
  }
  assert.match(output, /^# pass [1-9]/m, `${id}: no database case matched`);
  assert.match(output, /^# fail 0/m, `${id}: a matching case failed`);
}
