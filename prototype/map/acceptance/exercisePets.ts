import { verifySuite } from "./verifySuite.ts";

// PETS, PET_CAPTURE and PET_GROWTH (changes 0048 to 0052 and 0057). The backend cases run against the real local database and the
// served `pets` function in pets.suite.ts, which switches pets on and off itself; PET_CAPTURE-01 compares the reach rule
// with independently sampled fixtures. PET_CAPTURE-09 and 17 are browser cases. PETS-03 and PET_CAPTURE-10 need a
// physical phone, so the features stay planned until that evidence exists.
const cases: Record<string, string> = {
  "PETS-01": "PETS-01 before activation there is no pet",
  "PETS-02": "PETS-02 two stale saves leave one equipped pet",
  "PETS-04": "PETS-04 an older app changes the character and the unicorn stays",
  "PETS-05": "PETS-05 level 4 sees a locked unicorn",
  "PETS-06": "PETS-06 the latest name reaches its player and visitors",
  "PETS-07": "PETS-07 a name that is empty, too long or refused",
  "PETS-09": "PETS-09 the beta gift reaches everyone once",
  "PET_CAPTURE-02": "PET_CAPTURE-02 three trips succeed",
  "PET_CAPTURE-03": "PET_CAPTURE-03 takes the open and the rival's place",
  "PET_CAPTURE-04": "PET_CAPTURE-04 only own and guild ground is a clear refusal",
  "PET_CAPTURE-05": "PET_CAPTURE-05 three trips raise every rank by their places and nothing else",
  "PET_CAPTURE-06": "PET_CAPTURE-06 a later loop adds the pet's place to its activity board only|an adventure older than a rival's pet capture does not take the place back",
  "PET_CAPTURE-07": "PET_CAPTURE-07 two phones share the last trip",
  "PET_CAPTURE-08": "PET_CAPTURE-08 a weak, old or unusable position",
  "PET_CAPTURE-11": "PET_CAPTURE-11 the position is stored nowhere",
  "PET_CAPTURE-12": "PET_CAPTURE-12 the served function attributes the places",
  "PET_CAPTURE-13": "PET_CAPTURE-13 nothing changes for 30 minutes",
  "PET_CAPTURE-14": "PET_CAPTURE-14 whoever walks around a place|PET_CAPTURE-14 the player's own loop during the trip is paid",
  "PET_CAPTURE-15": "PET_CAPTURE-15 a trip that brings nothing home is given back",
  "PET_CAPTURE-16": "PET_CAPTURE-16 one notification per trip names no place",
  // Tapping the alert is the path case of NOTIFY-11, in src/socialModel.test.ts.
  "NOTIFY-15": "PET_CAPTURE-16 one notification per trip names no place",
  "PET_GROWTH-01": "PET_GROWTH-01 confirmed distance with the unicorn counts once",
  "PET_GROWTH-02": "PET_GROWTH-02 one metre more after",
  "PET_GROWTH-03": "PET_GROWTH-03 the server uses the reach",
  "PET_GROWTH-04": "PET_GROWTH-04 a new reach is shown once",
};
export const petScenarios = [...Object.keys(cases), "PET_CAPTURE-01", "PETS-08"];

export async function exercisePets({ id }: { id: string }) {
  if (id === "PET_CAPTURE-01") return verifySuite("src/pets.test.ts", id, "PET_CAPTURE-01 the circle takes exactly the places it touches");
  if (id === "PETS-08") return verifySuite("src/pets.test.ts", id, "PETS-08 at rest the unicorn|PETS-08 every idle pose");
  if (id === "PET_CAPTURE-07") await verifySuite("src/pets.test.ts", id, "a send without an answer is settled before anything else");
  if (id === "PET_CAPTURE-08") await verifySuite("src/pets.test.ts", id, "PET_CAPTURE-08 the phone refuses the positions the server refuses");
  if (id === "NOTIFY-15") await verifySuite("src/socialModel.test.ts", id, "a tapped notification opens only");
  if (id === "PET_GROWTH-03") await verifySuite("src/pets.test.ts", id, "PET_GROWTH-03 a grown unicorn takes exactly the places");
  if (id === "PET_GROWTH-04") await verifySuite("src/pets.test.ts", id, "PET_GROWTH-04 only the pet that is with the player");
  return verifySuite("acceptance/pets.suite.ts", id, cases[id]);
}
