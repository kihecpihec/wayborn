import { verifySuite } from "./verifySuite.ts";

// DELETE-02 and the server half of DELETE-01 run against the real local database. The device half of DELETE-01
// (saved adventures, outbox and cached settings of the deleted account) runs against a real SQLite file. The
// Settings sheet (SET-09) itself is checked by typecheck and still needs device evidence, so the feature stays planned.
const cases: Record<string, string> = {
  "DELETE-01":
    "everything about the player is gone, other players' data stays, and a guild they led gets a new leader|the confirmation word is required and an account's own call erases only that account|an erasure is re-applied after a restore brings the account back, and the record expires after 35 days",
  "DELETE-02":
    "samples older than 90 days are deleted, newer ones kept, and totals do not change|an anti-abuse hold keeps one adventure's samples for 30 more days and no longer|the job works in batches, oldest first",
};
export const retentionScenarios = Object.keys(cases);

const deviceCases = "deleting an account clears its saved adventures, outbox and cached settings and leaves other accounts alone|every account-keyed device-store key in the sources is covered by deletion";

export async function exerciseRetention({ id }: { id: string }) {
  if (id === "DELETE-01") await verifySuite("src/accountErasure.test.ts", id, deviceCases);
  return verifySuite("acceptance/retention.suite.ts", id, cases[id]);
}
