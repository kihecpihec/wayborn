// The economy RPCs. Every call is made only while the signed-in session is this account, so one
// player's purchase, equip or claim can never be sent with another's token. A null result means the
// server could not be asked (offline, unreachable or not deployed): nothing is assumed to have happened.
import { accounts } from "../auth";
import type { Character } from "../avatar/character";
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

async function call<T>(accountId: string, name: string, args?: Record<string, unknown>): Promise<T | null> {
  if (!accounts) return null;
  try {
    const { data } = await accounts.auth.getSession();
    if (data.session?.user.id !== accountId) return null;
    const result = await accounts.rpc(name, args);
    return result.error ? null : (result.data as T);
  } catch {
    return null;
  }
}

export function economyApi(accountId: string) {
  return {
    state: () => call<EconomyState>(accountId, "economy_state"),
    goals: () => call<GoalsView>(accountId, "goals_view"),
    history: () => call<{ entries: HistoryEntry[] }>(accountId, "goals_history"),
    achievements: () => call<AchievementsView>(accountId, "achievements_view"),
    records: () => call<Records>(accountId, "records"),
    wallet: (before?: number) => call<WalletPage>(accountId, "wallet_history", before ? { p_before: before } : {}),
    purchase: (itemId: string, key: string, expectedPrice: number) =>
      call<PurchaseResult>(accountId, "purchase_item", { p_item: itemId, p_key: key, p_expected_price: expectedPrice }),
    equip: (head: string, outfit: string, pack: string, character?: Character) =>
      call<EquipResult>(accountId, "equip_appearance", { p_head: head, p_outfit: outfit, p_pack: pack, p_character: character ?? null }),
    claim: (goalId: string, windowStart: number) =>
      call<ClaimResult>(accountId, "goal_claim", { p_goal: goalId, p_window_start: windowStart }),
  };
}
export type EconomyApi = ReturnType<typeof economyApi>;
