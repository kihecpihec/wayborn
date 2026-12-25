import { accountRpc as call } from "../auth/accountRpc";
import type { AdventureRewards, AppearancePatch, ProgressionView, SaveResult, ShelfResult } from "./types";

type Inactive = { status: "inactive" };
export function progressionApi(accountId: string) {
  return {
    // What this app can draw: with the older views the server would hide the clothes (change 0060) or the pieces (0063).
    view: () => call<ProgressionView | Inactive>(accountId, "pieces_view", undefined,
      (v) => v.status === "inactive" || (v.status === "ok" && !!v.appearance && Array.isArray(v.receipts) && Array.isArray(v.items))),
    adventure: (expedition: string) => call<AdventureRewards | Inactive | { status: "not_found" }>(accountId, "progression_adventure",
      { p_expedition: expedition }, (v) => typeof v.status === "string"),
    save: (appearance: AppearancePatch) => call<SaveResult>(accountId, "appearance_save", { p_appearance: { ...appearance, drawn: "pieces" } }),
    shelf: (spots: readonly (string | null)[]) => call<ShelfResult>(accountId, "shelf_set", { p_spots: spots }, (v) => typeof v.status === "string"),
    ack: (through: number) => call<{ status: "ok"; through: number }>(accountId, "reward_ack", { p_through: through }),
    pin: (objective: string | null) => call<{ status: "ok" | "unknown_objective"; pin: ProgressionView["pin"] }>(accountId, "objective_pin",
      { p_objective: objective }),
  };
}
