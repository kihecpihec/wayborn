// What the sign-out sheet (SET-08) offers (ISOLATION-03, ISOLATION-04). Signing out never deletes
// or submits local work: every adventure stays on this device for this account and resumes when
// the same account signs in again. Pure; no react-native.
import type { SyncEntry } from "../storage/syncStorage.ts";

export type SignOutInput = {
  /** Account walk store status: "unavailable" where nothing is stored (browser build). */
  status: "loading" | "unavailable" | "failed" | "ready";
  entries: readonly SyncEntry[];
  /** Unfinished adventures saved on this device (interrupted, awaiting Finish and save or Discard). */
  drafts: readonly { id: string }[];
  /** Lifecycle phase of the adventure in the session above the tabs. */
  phase: "idle" | "waiting" | "active" | "paused" | "interrupted" | "finished";
  /** Adventures finished in this session; only counted where nothing is stored. */
  sessionAdventures: number;
  syncAvailable: boolean;
  online: boolean;
};

export type SignOutNotice = { kind: "sync" | "recovery"; title: string; body: string };

export type SignOutModel =
  /** An adventure is under way: finish it first (sign-out is not offered). */
  | { kind: "adventure"; title: string; body: string }
  /** Nothing waits on this device. */
  | { kind: "clear"; title: string; body: string }
  /** Stored adventures that have not reached Wayborn yet. */
  | {
      kind: "unsynced";
      title: string;
      /** Finished adventures waiting to sync and interrupted adventures needing recovery, shown apart. */
      notices: SignOutNotice[];
      /** Finished adventures that a sync pass could still send. */
      waiting: number;
      interrupted: number;
      /** Offer "Sync now, then sign out" (finished adventures exist and syncing exists in this build). */
      offerSync: boolean;
      /** Why Sync now can't run at the moment, shown under the button. */
      syncBlocked: string | null;
    }
  /** Nothing is stored in this build, so this session's adventures end with it. */
  | { kind: "notStored"; title: string; notice: { title: string; body: string } }
  /** Saved work could not be checked. */
  | { kind: "unknown"; title: string; notice: { title: string; body: string } };

const ACTIVE = new Set(["waiting", "active", "paused"]);
const WAITING = new Set(["pending", "uploading", "held"]);
const TITLE = "Sign out of Wayborn?";
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function signOutModel(input: SignOutInput): SignOutModel {
  if (ACTIVE.has(input.phase))
    return {
      kind: "adventure",
      title: "Finish your adventure first",
      body: "An adventure is under way. Finish it on the Map before signing out, so nothing is left recording.",
    };
  if (input.status === "unavailable") {
    if (input.sessionAdventures === 0)
      return { kind: "clear", title: TITLE, body: "You can sign back in at any time." };
    return {
      kind: "notStored",
      title: TITLE,
      notice: {
        title: `${plural(input.sessionAdventures, "adventure", "adventures")} not saved`,
        body: "This build doesn't keep adventures on the device. Adventures from this session end when you sign out.",
      },
    };
  }
  if (input.status !== "ready")
    return {
      kind: "unknown",
      title: TITLE,
      notice: {
        title: "Saved adventures couldn't be checked",
        body: "Anything saved stays on this device for this account and syncs when you sign back in.",
      },
    };
  const waiting = input.entries.filter((e) => WAITING.has(e.state.state)).length;
  const interrupted = input.drafts.length;
  const total = waiting + interrupted;
  if (total === 0)
    return { kind: "clear", title: TITLE, body: "Everything from this device has reached Wayborn. You can sign back in at any time." };
  const notices: SignOutNotice[] = [];
  if (waiting > 0) {
    const one = waiting === 1;
    notices.push({
      kind: "sync",
      title: `${plural(waiting, "finished adventure", "finished adventures")} waiting to sync`,
      body: `${one ? "It stays" : "They stay"} on this device for this account only and ${one ? "syncs" : "sync"} when you sign back in. No other account can see or send ${one ? "it" : "them"}.`,
    });
  }
  if (interrupted > 0) {
    const one = interrupted === 1;
    notices.push({
      kind: "recovery",
      title: `${plural(interrupted, "interrupted adventure needs", "interrupted adventures need")} recovery`,
      body: `${one ? "It was" : "They were"} cut off before finishing and can't sync yet. ${one ? "It stays" : "They stay"} on this device for this account; finish and save or discard ${one ? "it" : "them"} on the Map.`,
    });
  }
  const offerSync = waiting > 0 && input.syncAvailable;
  return {
    kind: "unsynced",
    title: TITLE,
    notices,
    waiting,
    interrupted,
    offerSync,
    syncBlocked: offerSync && !input.online ? "You're offline. Connect to sync before signing out." : null,
  };
}
