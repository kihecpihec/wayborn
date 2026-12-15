// Decides whether losing a session was an expiry, independent of mount timing
// (docs/ui-foundation.md, L12). Pure.
//
// Supabase can report the failed startup refresh of a saved session before the app
// has read which account was saved on this device. Every auth event therefore waits
// for that read, in order, so "Your session expired" is never lost to a race.

export type TrackedSession<T> = { session: T | null; expired: boolean };

export function createSessionTracker<T>(
  savedAccount: Promise<unknown>,
  takeRequestedSignOut: () => boolean,
  publish: (state: TrackedSession<T>) => void,
) {
  let signedIn = false;
  let expired = false;
  let first = true;
  let queue: Promise<unknown> = savedAccount.then(
    (id) => {
      // A saved session counts as signed in until Supabase says otherwise.
      signedIn = id !== null && id !== undefined;
    },
    () => undefined,
  );
  return {
    onAuthChange(session: T | null) {
      queue = queue.then(() => {
        // Read at event time: a sign-out the player asked for is flagged just before it.
        // A repeated signed-out event (the failed refresh, then the initial null session) keeps the
        // verdict of the first: only a session ends an expiry notice, and a later sign-in replaces it.
        if (session) expired = false;
        else if (signedIn) expired = !takeRequestedSignOut();
        signedIn = session !== null;
        first = false;
        publish({ session, expired });
      });
    },
    /** Resolves once every event received so far has been published (tests). */
    settled: () => queue.then(() => first),
  };
}
