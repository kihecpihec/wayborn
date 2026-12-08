// Screens of account entry (design page 05) and where entry starts. Pure.

export type EntryScreen =
  | "welcome" // ENT-01
  | "signIn" // ENT-02
  | "register" // ENT-03
  | "verify" // ENT-16
  | "forgot" // ENT-17
  | "reset"; // ENT-18

/** Where the back button of each screen leads. Welcome is the root. */
export const entryBack: Record<EntryScreen, EntryScreen | null> = {
  welcome: null,
  signIn: "welcome",
  register: "welcome",
  verify: "register",
  forgot: "signIn",
  reset: "forgot",
};

/**
 * A first launch opens on Welcome. A player who was signed in during this run
 * (deliberate sign-out or an expired session) or who returns from a Google redirect
 * with a message opens on Sign in, where the message belongs (AUTH-02, AUTH-06).
 */
export function initialEntryScreen({
  expired,
  notice,
  signedOutThisRun,
}: {
  expired: boolean;
  notice: string;
  signedOutThisRun: boolean;
}): EntryScreen {
  return expired || notice || signedOutThisRun ? "signIn" : "welcome";
}
