// M8 scenarios are the database cases in competition.test.ts; this runs the ones that cover a scenario. Each case runs in a
// child Node process with a capped heap, so a leak or an unbounded result fails here instead of growing the runner.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const cases: Record<string, string> = {
  "COMPETITION-05": "a member who leaves keeps nothing for another guild",
  "COMPETITION-06": "a cell scores once per guild and round",
  "COMPETITION-07": "full points to 200 cells",
  "COMPETITION-08": "individual boards by recorded mode",
  "COMPETITION-09": "freezing and releasing twice",
  "COMPETITION-10": "a tie on points, ground and last claim shares the rank",
  "COMPETITION-11": "a disqualification before release|a cancelled round pays nothing",
  "COMPETITION-12": "season cosmetics and the champion's coins",
  "COMPETITION-13": "a cell scores once per player and guild across modes|members outside the top 15",
  "COMPETITION-14": "the champion's laurel needs ten cells|a season with one scoring guild|beta seasons pay",
  "EVENT-03": "a reset archives and clears ownership once",
  "EVENT-04": "ground of an ended season cannot be claimed",
  "EVENT-05": "accelerated beta round, official Season 1 launch",
  "EVENT-07": "accelerated beta round, official Season 1 launch",
  "CLAIM-07": "a loop leaves fellow members' ground with them",
  "CAPTURE-17": "new ground pays 10 without a cap",
};
// Pure client rules run in the unit file.
const unitCases: Record<string, string> = { "EVENT-06": "a cached territory from an ended season is stale" };
export const competitionScenarios = [...Object.keys(cases), ...Object.keys(unitCases)];

export async function exerciseCompetition({ id }: { id: string }) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const unit = id in unitCases;
  const args = ["--max-old-space-size=384", "--import", "tsx", "--test", "--test-reporter=tap", `--test-name-pattern=${unit ? unitCases[id] : cases[id]}`, unit ? "src/competitionModel.test.ts" : "acceptance/competition.test.ts"];
  let output: string;
  try {
    ({ stdout: output } = await promisify(execFile)(process.execPath, args, { cwd: new URL("..", import.meta.url), env, timeout: 180000 }));
  } catch (error) {
    const { stdout = "" } = error as { stdout?: string };
    throw new Error(`${id} database case failed:\n${stdout.slice(-4000)}`, { cause: error });
  }
  assert.match(output, /^# pass [1-9]/m, `${id}: no database case matched`);
  assert.match(output, /^# fail 0/m, `${id}: a matching case failed`);
}
