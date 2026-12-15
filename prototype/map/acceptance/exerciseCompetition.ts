import { verifySuite } from "./verifySuite.ts";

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

export function exerciseCompetition({ id }: { id: string }) {
  if (id in unitCases) return verifySuite("src/competitionModel.test.ts", id, unitCases[id]);
  return verifySuite("acceptance/competition.suite.ts", id, cases[id]);
}
