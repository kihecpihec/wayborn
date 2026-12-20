// Display name rules and copy (D15, D22). Pure. The server validates again and is the authority;
// the format here only saves a round trip.

export const DISPLAY_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9_]{2,19}$/;
export const DISPLAY_NAME_RULE = "3–20 letters, numbers or _, starting with a letter.";
/** design/journeys 41: the same rule as two short sentences, under the onboarding field. */
export const DISPLAY_NAME_RULE_SHORT = "3–20 letters, numbers or _. Start with a letter.";
export const DISPLAY_NAME_VISIBILITY = "Players who have revealed your territory see this name.";
/** design/journeys K01: the notice under the rule. */
export const DISPLAY_NAME_SEEN = "Players who reveal your territory see your name.";

export type DisplayNameStatus = "ok" | "taken" | "invalid" | "not_allowed" | "too_soon" | "offline";

export function displayNameMessage(status: Exclude<DisplayNameStatus, "ok">, nextChangeAt?: number): string {
  switch (status) {
    case "taken": return "That name is taken.";
    case "invalid": return DISPLAY_NAME_RULE;
    case "not_allowed": return "That name isn't allowed.";
    case "too_soon":
      return nextChangeAt
        ? `You can change it again on ${new Date(nextChangeAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}.`
        : "You can change it once a week.";
    case "offline": return "Couldn't save. Check your connection and try again.";
  }
}
