// M6 scenarios are the database cases in social.test.ts; this runs the ones that cover a scenario.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const cases: Record<string, string> = {
  "FRIENDS-01": "a pending request cannot read friend-only cards",
  "FRIENDS-02": "removing a friend or blocking revokes",
  "FRIENDS-03": "a blocked player cannot find, request or see the blocker",
  "FRIENDS-04": "request lifecycle|outgoing requests are limited to 20",
  "FRIENDS-05": "reports are stored for review",
  "FEED-01": "friends sharing reaches friends and not strangers",
  "FEED-02": "unsharing revokes access at once",
  "FEED-03": "feed pagination is stable",
  "FEED-04": "a card holds no cells, coordinates or exact time",
  "FEED-05": "only the author can share, and only a confirmed adventure",
  "FEED-06": "any confirmed adventure can be shared as a summary",
  "FEED-07": "a new player shares confirmed adventures with friends by default",
  "FEED-08": "the Private default keeps confirmed adventures private",
  "FEED-09": "a choice for one adventure always wins",
  "FEED-10": "automatic sharing needs a display name",
  "NOTIFY-01": "a takeover of several cells makes one grouped event",
  "NOTIFY-02": "a token moved to another account|a failed delivery is retried",
  "NOTIFY-04": "quiet hours hold push",
  "NOTIFY-05": "signing out revokes the token",
  "NOTIFY-06": "a reset makes no per-cell events",
  "NOTIFY-07": "a blocked taker is not named",
  "NOTIFY-08": "the delivery worker sends one generic message",
  "NOTIFY-09": "a push service outage keeps the notification",
  "NOTIFY-12": "delivery receipts drop devices",
};
// Pure client rules (framing and tap routing) are unit cases in src/socialModel.test.ts.
const unitCases: Record<string, string> = {
  "NOTIFY-11": "a tapped notification opens only inbox paths",
  "COSMETIC-09": "the face chip shows the face|face details of the saved character are inside the face chip|nearest-neighbour image",
  "COSMETIC-10": "the map sprite keeps the shipped size|every face detail changes the map sprite|stand out from every skin tone|hair colour and style reach|match the reviewed images",
};
const unitFiles: Record<string, string> = { "NOTIFY-11": "src/socialModel.test.ts" };
export const socialScenarios = [...Object.keys(cases), ...Object.keys(unitCases)];
// NOTIFY-10 is a browser scenario (ui/social.spec.ts); a unit case in socialModel.test.ts covers the framing maths.

export async function exerciseSocial({ id }: { id: string }) {
  // Without this the child reports to the parent test runner instead of to its own output.
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const unit = id in unitCases;
  const args = ["--import", "tsx", "--test", "--test-reporter=tap", `--test-name-pattern=${unit ? unitCases[id] : cases[id]}`, unit ? (unitFiles[id] ?? "src/appearanceVisual.test.ts") : "acceptance/social.test.ts"];
  let output: string;
  try {
    ({ stdout: output } = await promisify(execFile)(process.execPath, args, { cwd: new URL("..", import.meta.url), env, timeout: 120000 }));
  } catch (error) {
    const { stdout = "" } = error as { stdout?: string };
    throw new Error(`${id} database case failed:\n${stdout.slice(-4000)}`, { cause: error });
  }
  // A renamed case would otherwise match nothing and pass.
  assert.match(output, /^# pass [1-9]/m, `${id}: no database case matched`);
}
