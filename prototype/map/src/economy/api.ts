import { accountRpc as call } from "../auth/accountRpc";
import type { Character } from "../avatar/character";
import type { FlagId } from "../territory/flags";
import type {
  AchievementsView,
  ClaimResult,
  EconomyState,
  EquipResult,
  GoalsView,
  HistoryEntry,
  PurchaseResult,
  Records,
  WalletPage,
} from "./types";

export function economyApi(accountId: string) {
  return {
    state: () => call<EconomyState>(accountId, "economy_state", undefined, v =>
      Number.isFinite(v.wallet?.balance) && Array.isArray(v.catalog) && Array.isArray(v.inventory) && !!v.appearance),
    goals: () => call<GoalsView>(accountId, "goals_view", undefined, v => Array.isArray(v.windows)),
    history: () => call<{ entries: HistoryEntry[] }>(accountId, "goals_history", undefined, v => Array.isArray(v.entries)),
    achievements: () => call<AchievementsView>(accountId, "achievements_view", undefined, v => Array.isArray(v.achievements)),
    records: () => call<Records>(accountId, "records"),
    wallet: (before?: number) => call<WalletPage>(accountId, "wallet_history", before ? { p_before: before } : {}, v => Array.isArray(v.entries)),
    purchase: (itemId: string, key: string, expectedPrice: number) =>
      call<PurchaseResult>(accountId, "purchase_item", { p_item: itemId, p_key: key, p_expected_price: expectedPrice }),
    equip: (head: string, outfit: string, pack: string, character?: Omit<Character, "face">) =>
      call<EquipResult>(accountId, "equip_appearance", { p_head: head, p_outfit: outfit, p_pack: pack, p_character: character ?? null }),
    flag: (flag: FlagId) => call<{ status: "ok" | "invalid_request" }>(accountId, "flag_save", { p_flag: flag }, v => typeof v.status === "string"),
    claim: (goalId: string, windowStart: number) =>
      call<ClaimResult>(accountId, "goal_claim", { p_goal: goalId, p_window_start: windowStart }),
  };
}
