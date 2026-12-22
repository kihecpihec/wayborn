import { verifySuite } from "./verifySuite.ts";

// PETS and PET_CAPTURE (changes 0048 and 0049). The backend cases run against the real local database and the served `pets`
// function in pets.suite.ts, which switches pets on and off itself; PET_CAPTURE-01 compares the reach rule with
// independently sampled fixtures. PET_CAPTURE-09 is a browser case. PETS-03 and PET_CAPTURE-10 need a physical phone,
// so both features stay planned until that evidence exists.
const cases: Record<string, string> = {
  "PETS-01": "PETS-01 before activation there is no pet",
  "PETS-02": "PETS-02 two stale saves leave one equipped pet",
  "PETS-04": "PETS-04 an older app changes the character and the unicorn stays",
  "PETS-05": "PETS-05 level 4 sees a locked unicorn",
  "PET_CAPTURE-02": "PET_CAPTURE-02 three captures succeed",
  "PET_CAPTURE-03": "PET_CAPTURE-03 takes the open and the rival's place",
  "PET_CAPTURE-04": "PET_CAPTURE-04 only own and guild ground is a clear refusal",
  "PET_CAPTURE-05": "PET_CAPTURE-05 three pet captures raise every rank by their places and nothing else",
  "PET_CAPTURE-06": "PET_CAPTURE-06 a later loop adds the pet's place to its activity board only|an adventure older than a rival's pet capture does not take the place back",
  "PET_CAPTURE-07": "PET_CAPTURE-07 two phones share the last capture",
  "PET_CAPTURE-08": "PET_CAPTURE-08 a weak, old or unusable position",
  "PET_CAPTURE-11": "PET_CAPTURE-11 the position is stored nowhere",
  "PET_CAPTURE-12": "PET_CAPTURE-12 the served function attributes the places",
};
export const petScenarios = [...Object.keys(cases), "PET_CAPTURE-01"];

export async function exercisePets({ id }: { id: string }) {
  if (id === "PET_CAPTURE-01") return verifySuite("src/pets.test.ts", id, "PET_CAPTURE-01 the circle takes exactly the places it touches");
  if (id === "PET_CAPTURE-07") await verifySuite("src/pets.test.ts", id, "a capture without an answer is settled before anything else");
  if (id === "PET_CAPTURE-08") await verifySuite("src/pets.test.ts", id, "PET_CAPTURE-08 the phone refuses the positions the server refuses");
  return verifySuite("acceptance/pets.suite.ts", id, cases[id]);
}
