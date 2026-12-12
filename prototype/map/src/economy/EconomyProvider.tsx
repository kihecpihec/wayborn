// The signed-in player's wallet, inventory, saved look, goals and achievements as last confirmed by
// the server. Reads refresh when the account opens, when the app returns to the foreground and after
// a sync pass; changes (buy, equip, claim) wait for the server and then refresh. Only the saved look
// and balance are cached on the device, so the Map keeps the equipped avatar offline.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState, Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { useAccountId } from "../AccountContext";
import { DEFAULT_LOOK, normalizeAvatar } from "../avatar/appearance";
import { DEFAULT_CHARACTER, type Avatar } from "../avatar/character";
import { useSync } from "../SyncProvider";
import { economyApi } from "./api";
import { purchaseKey } from "./model";
import type { AchievementsView, ClaimResult, EconomyState, EquipResult, GoalsView, PurchaseResult, Records } from "./types";

type Cached = { balance: number; look: Avatar };
const DEFAULT_AVATAR: Avatar = { ...DEFAULT_LOOK, ...DEFAULT_CHARACTER };

const cacheKey = (accountId: string) => `wayborn.economy.${accountId.replace(/[^A-Za-z0-9._-]/g, "_")}`;
async function readCache(accountId: string): Promise<Cached | null> {
  try {
    const raw =
      Platform.OS === "web"
        ? (globalThis.localStorage?.getItem(cacheKey(accountId)) ?? null)
        : await SecureStore.getItemAsync(cacheKey(accountId));
    if (!raw) return null;
    const value = JSON.parse(raw);
    return typeof value?.balance === "number" ? { balance: value.balance, look: normalizeAvatar(value.look) } : null;
  } catch {
    return null;
  }
}
async function writeCache(accountId: string, value: Cached) {
  try {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(cacheKey(accountId), JSON.stringify(value));
    else await SecureStore.setItemAsync(cacheKey(accountId), JSON.stringify(value));
  } catch {
    // The server keeps the real copy.
  }
}

type Value = {
  /** loading: nothing answered yet. offline: the last request failed; what is shown may be old. */
  status: "loading" | "ready" | "offline";
  /** The last full state from the server, or null until one arrives this run. */
  state: EconomyState | null;
  /** Confirmed coin balance, or null when this device has never received it. */
  balance: number | null;
  /** The saved look and character, shown on Profile and the Map. Never a preview. */
  look: Avatar;
  owned: ReadonlySet<string>;
  goals: GoalsView | null;
  /** When `goals` was received, to run its countdown on the server's clock. */
  goalsAt: number;
  achievements: AchievementsView | null;
  records: Records | null;
  refresh: () => Promise<void>;
  /** null: the server couldn't be reached, so nothing is known to have happened. */
  purchase: (itemId: string, price: number) => Promise<PurchaseResult | null>;
  equip: (look: Avatar) => Promise<EquipResult | null>;
  claim: (goalId: string, windowStart: number) => Promise<ClaimResult | null>;
};
const Context = createContext<Value | null>(null);

export function EconomyProvider({ children }: { children: ReactNode }) {
  const accountId = useAccountId();
  const api = useMemo(() => economyApi(accountId), [accountId]);
  const sync = useSync();
  const [status, setStatus] = useState<Value["status"]>("loading");
  const [state, setState] = useState<EconomyState | null>(null);
  const [cached, setCached] = useState<Cached | null>(null);
  const [goals, setGoals] = useState<{ view: GoalsView; at: number } | null>(null);
  const [achievements, setAchievements] = useState<AchievementsView | null>(null);
  const [records, setRecords] = useState<Records | null>(null);
  /** Purchase keys of attempts with no answer, so a retry can't charge twice. */
  const keys = useRef(new Map<string, string>());
  /** Only the newest refresh may write, so an older answer can't undo a purchase or equip. */
  const generation = useRef(0);

  useEffect(() => {
    let live = true;
    void readCache(accountId).then((value) => live && setCached((current) => current ?? value));
    return () => {
      live = false;
    };
  }, [accountId]);

  const refresh = useCallback(async () => {
    const mine = ++generation.current;
    // Achievements first: unlocking can add coins and items that the state read must include.
    const unlocked = await api.achievements();
    const [next, goalView, totals] = await Promise.all([api.state(), api.goals(), api.records()]);
    if (mine !== generation.current) return;
    if (unlocked) setAchievements(unlocked);
    if (goalView) setGoals({ view: goalView, at: Date.now() });
    if (totals) setRecords(totals);
    if (next) {
      setState(next);
      const value = { balance: next.wallet.balance, look: normalizeAvatar(next.appearance) };
      setCached(value);
      void writeCache(accountId, value);
    }
    setStatus(next ? "ready" : "offline");
  }, [api, accountId]);

  // A finished sync pass may have completed goals and achievements.
  const lastReport = sync.snapshot.lastReport;
  useEffect(() => {
    const timer = setTimeout(() => void refresh(), 0);
    return () => clearTimeout(timer);
  }, [refresh, lastReport]);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") void refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  const purchase = useCallback(
    async (itemId: string, price: number) => {
      const attempt = `${itemId}:${price}`;
      const key = keys.current.get(attempt) ?? purchaseKey(itemId, Date.now(), Math.random());
      keys.current.set(attempt, key);
      const result = await api.purchase(itemId, key, price);
      if (result) {
        keys.current.delete(attempt);
        await refresh();
      }
      return result;
    },
    [api, refresh],
  );
  const equip = useCallback(
    async (look: Avatar) => {
      const { base, skin, hair, hairColour, eyes, facialHair, detail } = look;
      const result = await api.equip(look.head, look.outfit, look.pack, { base, skin, hair, hairColour, eyes, facialHair, detail });
      if (result) await refresh();
      return result;
    },
    [api, refresh],
  );
  const trigger = sync.trigger;
  const claim = useCallback(
    async (goalId: string, windowStart: number) => {
      const result = await api.claim(goalId, windowStart);
      if (result) {
        // Goal XP changes the confirmed totals, which reach this device with the next progress page.
        if (result.status === "ok") trigger("manual");
        await refresh();
      }
      return result;
    },
    [api, refresh, trigger],
  );

  const value = useMemo<Value>(
    () => ({
      status,
      state,
      balance: state?.wallet.balance ?? cached?.balance ?? null,
      look: state ? normalizeAvatar(state.appearance) : (cached?.look ?? DEFAULT_AVATAR),
      owned: new Set(state?.inventory.map((entry) => entry.itemId) ?? []),
      goals: goals?.view ?? null,
      goalsAt: goals?.at ?? 0,
      achievements,
      records,
      refresh,
      purchase,
      equip,
      claim,
    }),
    [status, state, cached, goals, achievements, records, refresh, purchase, equip, claim],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useEconomy() {
  const value = useContext(Context);
  if (!value) throw new Error("EconomyProvider is required");
  return value;
}
