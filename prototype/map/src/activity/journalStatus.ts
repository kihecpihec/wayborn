// What the Journal says about one adventure's result. Pure; no react-native.
import type { SyncChip } from "../sync/syncCopy";

export type JournalStatus = {
  state: "confirmed" | "rejected" | "browser" | SyncChip["state"];
  /** "+240 XP", "Pending", "Capture pending". */
  label: string;
  /** XP is gold here as everywhere; a pending result is told apart by its words. */
  tone: "textAccent" | "textDanger" | "textSecondary";
};

/** The confirmed XP, or why there is none yet. Never an estimate. */
export function journalStatus(state: string, xp: number | null, sync: SyncChip, captured: boolean): JournalStatus {
  if (xp !== null) return { state: "confirmed", label: `+${xp} XP`, tone: "textAccent" };
  if (state === "rejected") return { state: "rejected", label: "Not accepted", tone: "textDanger" };
  const pending = { state: sync.state, tone: "textAccent" as const };
  switch (sync.state) {
    case "waiting":
    case "offline":
    case "retrying":
      // A closed loop that still waits for the server stays visible as pending (CAPTURE-06).
      return { ...pending, label: captured ? "Capture pending" : "Pending" };
    case "uploading":
      return { ...pending, label: "Syncing" };
    case "clock":
      return { ...pending, label: "Check time" };
    case "signin":
      return { ...pending, label: "Sign in again" };
    default:
      return { ...pending, label: sync.label };
  }
}

/** "Today", "22 December"; the year when it is another one. The timeline has the hours. */
export function journalWhen(at: number, now = Date.now()): string {
  const date = new Date(at);
  const today = new Date(now);
  if (date.toDateString() === today.toDateString()) return "Today";
  const year = date.getFullYear() === today.getFullYear() ? {} : { year: "numeric" as const };
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", ...year });
}
