import { verifySuite } from "./verifySuite.ts";

// SCOREBOARD (scoreboard-rules-v1). Integration cases run against the real local Supabase in scoreboard.suite.ts.
// Not registered yet, and therefore TODO: 06 (reviewer world isolation needs BETA_ACCESS enforcement in the capture
// path), 09, 10, 20 and 21 (UI and device evidence remains separate).
const cases: Record<string, string> = {
  "LEAGUES-01": "LEAGUES-01 LEAGUES-02",
  "LEAGUES-02": "LEAGUES-01 LEAGUES-02",
  "LEAGUES-09": "LEAGUES-09 Heron|LEAGUES-09 final promotion",
  "LEAGUES-11": "LEAGUES-08 seeded groups",
  "LEAGUES-04": "LEAGUES-04 a late player joins",
  "LEAGUES-12": "LEAGUES-12 LEAGUES-13 everyone sees",
  "LEAGUES-13": "LEAGUES-12 LEAGUES-13 everyone sees",
  "LEAGUES-14": "LEAGUES-14 repair a locked round",
  "LEAGUES-08": "LEAGUES-08 seeded groups",
  "LEAGUES-10": "LEAGUES-10 guild counts",
  "SCOREBOARD-28": "SCOREBOARD-28 activity",
  "SCOREBOARD-30": "SCOREBOARD-30 expedition",
  "SCOREBOARD-01": "one confirmed adventure with 150 Maribor and 100 Hoče-Slivnica cells|SCOREBOARD-01 a running retake",
  "SCOREBOARD-02": "SCOREBOARD-02 simultaneous commits",
  "SCOREBOARD-04": "SCOREBOARD-04 a claim at end minus 1 ms",
  "SCOREBOARD-05": "SCOREBOARD-05 blocked rivals stay",
  "SCOREBOARD-07": "SCOREBOARD-07 equal scores at one server instant",
  "SCOREBOARD-08": "SCOREBOARD-08 ten cells place a player from the first one on and every viewer sees them, without a post-release rewrite",
  "SCOREBOARD-11": "SCOREBOARD-11 a missing mapping",
  "SCOREBOARD-12": "SCOREBOARD-12 a removal before release",
  "SCOREBOARD-13": "SCOREBOARD-13 a local-only choice",
  "SCOREBOARD-14": "SCOREBOARD-14 nine cells",
  "SCOREBOARD-15": "SCOREBOARD-15 renewing ground",
  "SCOREBOARD-16": "SCOREBOARD-16 a renewed cell",
  "SCOREBOARD-17": "SCOREBOARD-17 a zero-point repeat",
  "SCOREBOARD-18": "SCOREBOARD-18 both scopes default on",
  "SCOREBOARD-19": "SCOREBOARD-19 switching national off",
  "SCOREBOARD-22": "SCOREBOARD-22 an unsupported country",
  "SCOREBOARD-23": "SCOREBOARD-23 a beta round keeps its curve",
  "SCOREBOARD-24": "SCOREBOARD-24 registration without test controls",
  "SCOREBOARD-25": "SCOREBOARD-25 an adventure recorded offline",
  "SCOREBOARD-26": "SCOREBOARD-26 each account",
  "SCOREBOARD-27": "SCOREBOARD-27 a blocked pair",
  // Season start (design/journeys FS01-FS04): the activation fixtures live with the other Frontier activation cases.
  "SCOREBOARD-31": "SCOREBOARD-31 the season start shows once",
  "SCOREBOARD-32": "SCOREBOARD-32 a returning player",
  "SCOREBOARD-34": "SCOREBOARD-34 your season shows",
  "NOTIFY-13": "NOTIFY-13 a season start reaches every player once",
};
// Pure attribution rules run in the unit file.
const unitCases: Record<string, string> = { "SCOREBOARD-03": "SCOREBOARD-03 the lower code wins a shared edge" };
export const scoreboardScenarios = [...Object.keys(cases), ...Object.keys(unitCases)];

export function exerciseScoreboard({ id }: { id: string }) {
  if (id in unitCases) return verifySuite("src/scoreboard.test.ts", id, unitCases[id]);
  return verifySuite("acceptance/scoreboard.suite.ts", id, cases[id]);
}
