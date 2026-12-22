// What a tapped notification may open. The server sends only an in-app path; anything else is ignored, so a
// crafted message can never navigate to an arbitrary screen.
const PATH = /^\/inbox(\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?$/;
/** A pet that is back: the Map opens its result (NOTIFY-15). Not a screen of its own. */
export const PET_TRIP_PATH = "/pet-trip";
export function pushPath(data: unknown): string | null {
  const path = data && typeof data === "object" ? (data as { path?: unknown }).path : null;
  return typeof path === "string" && (path === PET_TRIP_PATH || PATH.test(path)) ? path : null;
}

/** Called just before sign-out so this phone stops receiving the account's alerts. Best effort, never blocks long. */
let revoker: (() => Promise<unknown>) | null = null;
export const setPushRevoker = (next: (() => Promise<unknown>) | null) => {
  revoker = next;
};
export async function revokePushOnSignOut(limitMs = 3000) {
  if (!revoker) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([revoker(), new Promise(resolve => { timer = setTimeout(resolve, limitMs); })]);
  } catch {
    // A failed revoke is repaired the next time any account registers this device (tokens move to their newest owner).
  } finally {
    clearTimeout(timer);
  }
}
