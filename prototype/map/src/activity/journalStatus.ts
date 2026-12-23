// What the Journal says about one adventure's result. Pure; no react-native.
import type { SyncChip } from "../sync/syncCopy";

export type JournalStatus = {
  state: "confirmed" | "rejected" | "browser" | SyncChip["state"];
  /** One line of the full list: "+240 XP", "Pending", "Capture pending". */
  label: string;
  /** The third figure under the fire and what it means: "+760 XP" and "Earned", "Pending" and "After sync". */
  value: string;
  note: string;
  tone: "textSuccess" | "textAccent" | "textDanger" | "textSecondary";
};

/** The confirmed XP, or why there is none yet. Never an estimate. */
export function journalStatus(state: string, xp: number | null, sync: SyncChip, captured: boolean): JournalStatus {
  if (xp !== null) return { state: "confirmed", label: `+${xp} XP`, value: `+${xp} XP`, note: "Earned", tone: "textSuccess" };
  if (state === "rejected") return { state: "rejected", label: "Not accepted", value: "–", note: "Not accepted", tone: "textDanger" };
  const pending = { state: sync.state, tone: "textAccent" as const, value: "Pending", note: "After sync" };
  switch (sync.state) {
    case "waiting":
    case "offline":
    case "retrying":
      // A closed loop that still waits for the server stays visible as pending (CAPTURE-06).
      return { ...pending, label: captured ? "Capture pending" : "Pending" };
    case "uploading":
      return { ...pending, label: "Syncing", value: "Syncing" };
    case "clock":
      return { ...pending, label: "Check time", note: "Check time" };
    case "signin":
      return { ...pending, label: "Sign in again", note: "Sign in again" };
    default:
      return { ...pending, label: sync.label };
  }
}

/** "Today, 8:12", "22 December, 17:40"; the year when it is another one. */
export function journalWhen(at: number, now = Date.now()): string {
  const date = new Date(at);
  const today = new Date(now);
  const clock = date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (date.toDateString() === today.toDateString()) return `Today, ${clock}`;
  const year = date.getFullYear() === today.getFullYear() ? {} : { year: "numeric" as const };
  return `${date.toLocaleDateString("en-GB", { day: "numeric", month: "long", ...year })}, ${clock}`;
}
