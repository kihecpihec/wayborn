import { verifySuite } from "./verifySuite.ts";

// M10.1 (D30). Database cases live in progression.suite.ts; pure client rules run in the unit files.
const cases: Record<string, string> = {
  "PROGRESSION-01": "before activation the client view is inactive",
  "PROGRESSION-02": "a dry run reports|activation pays a level 100 veteran",
  "PROGRESSION-03": "a second activation and a repair reconcile|concurrent settlements and repairs",
  "PROGRESSION-04": "level 4 to 11 pays 90 coins",
  "PROGRESSION-05": "levels 101 to 150",
  "PROGRESSION-06": "a goal claim that crosses level 20",
  "PROGRESSION-07": "an achievements read at level 10",
  "PROGRESSION-08": "acknowledging is monotonic",
  "PROGRESSION-09": "clients cannot read or write|deleting the account removes",
  "PROGRESSION-10": "each unlock says how it arrived",
  "MASTERY-01": "a familiar 3.2 km loop",
  "MASTERY-02": "two walks that split the evidence",
  "MASTERY-03": "revisits are summed before dividing",
  "MASTERY-04": "the crest needs the recorded mode",
  "MASTERY-05": "an open route closes no loop",
  "MASTERY-06": "each ladder step grants",
  "MASTERY-07": "one private pin",
  "MASTERY-08": "the view reports the crest's own adventure",
  "SHOWCASE-01": "an older app reads a newer worn item",
  "SHOWCASE-02": "a save with anything unowned",
  "SHOWCASE-03": "owned styles, titles and frames",
  "SHOWCASE-04": "another player sees the look",
  "SHOWCASE-14": "everyone sees the emblems and the crest",
  "SHOWCASE-15": "until a player picks, the shelf is their honors in order",
  "SHOWCASE-16": "a save with one thing that is not earned",
  "SHOWCASE-17": "a finished season gives one badge",
  // The clothes (change 0060).
  "COSMETIC-16": "an app from before the clothes never hears of them",
  "COSMETIC-24": "everyone has three pieces|players who had an outfit before the pieces",
  "COSMETIC-25": "an app from before the pieces sees none",
  "COSMETIC-26": "twelve faces are free",
  "COSMETIC-17": "no hat, the headscarf|bought clothes cost their price once|a first loop gives the spark runner",
  "GOALS-10": "30 collected daily goals give the lantern",
  "SHOWCASE-05": "backdrops unlock at 4,500",
};
// Pure client rules run in their unit files. SHOWCASE-11 needs a physical iPhone and stays a TODO.
const unitCases: Record<string, [string, string]> = {
  "COSMETIC-11": ["src/clothes.test.ts", "COSMETIC-11: every hairstyle"],
  "COSMETIC-12": ["src/clothes.test.ts", "COSMETIC-12: every frame"],
  // The new face and the taller body (change 0062).
  "COSMETIC-18": ["src/person.test.ts", "COSMETIC-18:"],
  "COSMETIC-19": ["src/person.test.ts", "COSMETIC-19:"],
  "COSMETIC-20": ["src/person.test.ts", "COSMETIC-20:"],
  "COSMETIC-21": ["src/person.test.ts", "COSMETIC-21:"],
  "COSMETIC-22": ["src/person.test.ts", "COSMETIC-22:"],
  "COSMETIC-23": ["src/person.test.ts", "COSMETIC-23:"],
  // The feminine body (change 0065).
  "COSMETIC-30": ["src/person.test.ts", "COSMETIC-30:"],
  "MASTERY-09": ["src/progressionModel.test.ts", "two walks are compared only when"],
  "SHOWCASE-06": ["src/showcaseMotion.test.ts", "strips and ambient loops show whole frames"],
  "SHOWCASE-07": ["src/progressionModel.test.ts", "the most recently equipped eligible entrance leads"],
  "SHOWCASE-08": ["src/earnedArt.test.ts", "the app composes every new item and palette exactly"],
  "SHOWCASE-09": ["src/progressionModel.test.ts", "one receipt combines a batch"],
  "SHOWCASE-10": ["src/progressionModel.test.ts", "a server without progression or before activation"],
  "SHOWCASE-12": ["src/progressionModel.test.ts", "a confirmation is late only when"],
  "SHOWCASE-13": ["src/progressionModel.test.ts", "a level replay says only what its grant records"],
};
export const progressionScenarios = [...Object.keys(cases), ...Object.keys(unitCases)];

export function exerciseProgression({ id }: { id: string }) {
  if (id in unitCases) return verifySuite(unitCases[id][0], id, unitCases[id][1]);
  return verifySuite("acceptance/progression.suite.ts", id, cases[id]);
}
