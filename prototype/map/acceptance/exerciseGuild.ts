import { verifySuite } from "./verifySuite.ts";

const cases: Record<string, string> = {
  "TEAM-01": "a removed member loses private data at once|leaving or removal imposes a 24-hour wait",
  "TEAM-02": "a non-member sees the public summary only",
  "TEAM-03": "reports are stored for review",
  "TEAM-04": "changing the Walker, Runner or Cyclist badge changes no permission",
  "TEAM-05": "creates one guild and becomes its Leader|invalid names, descriptions, emblems|a disbanded guild frees its name",
  "TEAM-06":
    "a request guild holds a request that only staff decide|declining keeps the player out|a guild holds at most 30 members",
  "TEAM-07": "invitations: only staff invite|joining one guild withdraws",
  "TEAM-18": "TEAM-18 friends who are in a guild",
  // Change 0071 (26 December 2026).
  "TEAM-23": "TEAM-23 the guild's map",
  "TEAM-08":
    "only the Leader changes roles|an Officer removes only Members|a Leader cannot leave before transferring|at most five Officers",
  "TEAM-09": "leaving or removal imposes a 24-hour wait|the removed player is told once",
  "TEAM-10": "the area counts each cell once",
  "TEAM-11": "two guilds each see only their own ground|a non-member sees the public summary only|discover lists guilds",
  "TEAM-12": "snapshots and the membership log are not rewritten|deleting the Leader's account",
  "TEAM-13": "an invitation is one inbox event|the guild preference, blocks and quiet hours",
  "TEAM-14": "reports are stored for review|unauthenticated callers reach nothing",
  "TEAM-15":
    "two members who block each other stay in the guild|a member who blocked the Leader|a request from a player the Leader blocked",
  "TEAM-16": "profiles show the guild to friends and fellow members only",
};
// Pure client rules run in the unit file.
const unitCases: Record<string, [file: string, name: string]> = {
  "TEAM-17": ["src/guildModel.test.ts", "the guild map layer colours guild ground only"],
  "TEAM-19": ["src/socialModel.test.ts", "TEAM-19 a guild member is a friend"],
};
export const guildScenarios = [...Object.keys(cases), ...Object.keys(unitCases)];

export function exerciseGuild({ id }: { id: string }) {
  if (id in unitCases) return verifySuite(unitCases[id][0], id, unitCases[id][1]);
  return verifySuite("acceptance/guild.suite.ts", id, cases[id]);
}
