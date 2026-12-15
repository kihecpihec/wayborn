import { verifySuite } from "./verifySuite.ts";

// DELETE-02 runs against the real local database. DELETE-01 stays planned: the server erasure is tested in the same suite,
// but the scenario also requires clearing the local queue and the Settings flow (SET-09), which do not exist yet.
const cases: Record<string, string> = {
  "DELETE-02":
    "samples older than 90 days are deleted, newer ones kept, and totals do not change|an anti-abuse hold keeps one adventure's samples for 30 more days and no longer|the job works in batches, oldest first",
};
export const retentionScenarios = Object.keys(cases);

export function exerciseRetention({ id }: { id: string }) {
  return verifySuite("acceptance/retention.suite.ts", id, cases[id]);
}
