// Where account entry opens. Pure.

/**
 * A first launch opens on Welcome. A player who was signed in during this run
 * (deliberate sign-out or an expired session) or who returns from a Google redirect
 * with a message opens on Sign in, where the message belongs (AUTH-02, AUTH-06).
 */
export function startsOnSignIn({
  expired,
  notice,
  returning,
}: {
  expired: boolean;
  notice: string;
  returning: boolean;
}): boolean {
  return expired || !!notice || returning;
}
