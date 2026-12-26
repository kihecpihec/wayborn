// The signed-in player's wallet, inventory, saved look, goals and achievements as last confirmed by
// the server. Reads refresh when the account opens, when the app returns to the foreground and after
// a sync pass; changes (buy, equip, claim) wait for the server and then refresh. Only the saved look
// and balance are cached on the device, so the Map keeps the equipped avatar offline.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState, Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { randomUUID } from "expo-crypto";
import { useAccountId } from "../AccountContext";
import { DEFAULT_LOOK, normalizeAvatar } from "../avatar/appearance";
import { DEFAULT_CHARACTER, type Avatar } from "../avatar/character";
import { useSync } from "../SyncProvider";
import { economyApi } from "./api";
import { purchaseKey } from "./model";
import { progressionApi } from "../progression/api";
import { mergeProgression, palettesOf } from "../progression/model";
import type { BackdropId } from "../progression/rules";
import { EMPTY_SHELF, shelfOf, type Shelf } from "../progression/shelf";
import type { AppearancePatch, ProgressionView, SaveResult, ShelfResult } from "../progression/types";
import { petApi } from "../pets/api";
import { knownFlag, type FlagId } from "../territory/flags";
import { knownPet, type PetId } from "../pets/art";
import type { PetRenameResult, PetSaveResult, PetView, TripState } from "../pets/types";
import type { AchievementsView, ClaimResult, EconomyState, EquipResult, GoalsView, PurchaseResult, Records } from "./types";

type CachedPet = { id: PetId; name?: string | null; trip?: TripState | null; offset: number };
type Cached = { balance: number; look: Avatar; flag?: FlagId | null; backdrop?: string; pet?: CachedPet | null; shelf?: Shelf };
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
    return typeof value?.balance === "number"
      ? {
          balance: value.balance, look: normalizeAvatar(value.look), backdrop: typeof value.backdrop === "string" ? value.backdrop : undefined,
          flag: knownFlag(value.flag),
          pet: knownPet(value.pet?.id) ? value.pet : null,
          shelf: Array.isArray(value.shelf) ? shelfOf(value) : undefined,
        }
      : null;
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
  /** The color of the player's captured ground, for everyone who sees it. Null until they choose one. */
  flag: FlagId | null;
  /** False on a server from before the flags: there is nothing to choose. */
  hasFlags: boolean;
  /** null: the server couldn't be reached. */
  saveFlag: (flag: FlagId) => Promise<{ status: "ok" | "invalid_request" } | null>;
  claim: (goalId: string, windowStart: number) => Promise<ClaimResult | null>;
  /** M10.1, or null when the server has none or it is not activated: the released behaviour applies. */
  progression: ProgressionView | null;
  /** The saved backdrop of this player's showcases. */
  backdrop: string;
  /** What stands in the four spots of the camp's shelf, as every visitor sees it. */
  shelf: Shelf;
  /** Everything this player may put there, or null while nobody can say. */
  shelfEarned: readonly string[] | null;
  /** Replaces the whole shelf, or nothing. null: the server couldn't be reached. */
  saveShelf: (shelf: Shelf) => Promise<ShelfResult | null>;
  /** One atomic appearance save (progression only). */
  saveAppearance: (patch: AppearancePatch) => Promise<SaveResult | null>;
  /** Marks receipts as seen. Never changes what was granted. */
  acknowledge: (through: number) => Promise<void>;
  /** PETS, or null when the server has none or they are not activated: no pet surface is shown. */
  pets: PetView | null;
  /** The pet beside the player's character, or null. Only pets this app can draw. */
  pet: PetId | null;
  /** What the player called the pet that is with them, or null. */
  petName: string | null;
  /** null: the server couldn't be reached. */
  renamePet: (pet: PetId, name: string) => Promise<PetRenameResult | null>;
  /** Today's trips of the pet that is with the player, and how far the server's clock is ahead of this phone's. */
  petTrip: { state: TripState; offset: number } | null;
  /** Equips an owned pet, or none. null: the server couldn't be reached. */
  savePet: (pet: PetId | null) => Promise<PetSaveResult | null>;
  /** The trips as the send's own answer states them. */
  noteTrip: (state: TripState) => void;
  /** The player has seen a trip's result, or how far the pet reaches now. Neither is shown again. */
  seeTrip: (id: string) => void;
  seeGrowth: (pet: PetId, reachM: number) => void;
  pinObjective: (objective: string | null) => Promise<boolean>;
  /** A goal is being collected: its own result comes first, so no other receipt opens over it. */
  collecting: boolean;
  setCollecting: (collecting: boolean) => void;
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
  const progressionCalls = useMemo(() => progressionApi(accountId), [accountId]);
  const [progression, setProgression] = useState<ProgressionView | null>(null);
  const petCalls = useMemo(() => petApi(accountId), [accountId]);
  const [pets, setPets] = useState<{ view: PetView | null; offset: number } | null>(null);
  const [collecting, setCollecting] = useState(false);
  const latestPets = useRef<PetView | null>(null);
  /** Results shown in this run, so an answer that was already under way can't bring one back. */
  const seenTrips = useRef(new Set<string>());
  /** The equipped pet as it is cached on the phone. */
  const keptPet = useRef<CachedPet | null>(null);
  /** The latest progression answer, for saves and merges between renders. */
  const confirmed = useRef<ProgressionView | null>(null);
  /** Purchase keys of attempts with no answer, so a retry can't charge twice. */
  const keys = useRef(new Map<string, string>());
  /** Only the newest refresh may write, so an older answer can't undo a purchase or equip. */
  const generation = useRef(0);

  useEffect(() => {
    let live = true;
    void readCache(accountId).then((value) => {
      if (!live) return;
      if (!latestPets.current) keptPet.current ??= value?.pet ?? null;
      setCached((current) => current ?? value);
    });
    return () => {
      live = false;
    };
  }, [accountId]);

  const refresh = useCallback(async () => {
    const mine = ++generation.current;
    // Achievements first: unlocking can add coins and items that the state read must include.
    const unlocked = await api.achievements();
    const [next, goalView, totals, answer, petAnswer] = await Promise.all([
      api.state(), api.goals(), api.records(), progressionCalls.view(), petCalls.view(),
    ]);
    if (mine !== generation.current) return;
    if (petAnswer) {
      latestPets.current = petAnswer.status === "ok" ? petAnswer : null;
      if (latestPets.current?.trip?.back && seenTrips.current.has(latestPets.current.trip.back.id))
        latestPets.current = { ...latestPets.current, trip: { ...latestPets.current.trip, back: null } };
      const offset = petAnswer.status === "ok" ? petAnswer.serverNow - Date.now() : 0;
      setPets({ view: latestPets.current, offset });
      const id = knownPet(latestPets.current?.equipped);
      const trip = latestPets.current?.trip;
      // A result waits on the server; the phone keeps only what it needs to draw the Map offline.
      const name = latestPets.current?.pets.find((entry) => entry.id === id)?.givenName;
      keptPet.current = id && { id, name, trip: trip ? { ...trip, back: null } : null, offset };
    }
    // A failed read keeps the last answer; only the server can say progression is not there.
    if (answer) {
      // New pets arrive apart, because older apps can't name them; here they join the same receipt.
      confirmed.current = answer.status === "ok"
        ? { ...answer, receipts: [...answer.receipts, ...(latestPets.current?.receipts ?? [])].sort((a, b) => a.seq - b.seq) }
        : null;
      setProgression(confirmed.current);
    }
    if (unlocked) setAchievements(unlocked);
    if (goalView) setGoals({ view: goalView, at: Date.now() });
    if (totals) setRecords(totals);
    if (next) {
      const merged = mergeProgression(next, confirmed.current);
      setState(merged);
      const value = {
        balance: merged.wallet.balance,
        look: normalizeAvatar({ ...merged.appearance, palettes: palettesOf(confirmed.current?.appearance.styles) }),
        backdrop: confirmed.current?.appearance.backdrop,
        flag: knownFlag(merged.flag),
        pet: keptPet.current,
        shelf: confirmed.current ? shelfOf(confirmed.current) : undefined,
      };
      setCached(value);
      void writeCache(accountId, value);
    }
    setStatus(next ? "ready" : "offline");
  }, [api, progressionCalls, petCalls, accountId]);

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
  const saveAppearance = useCallback(
    async (patch: AppearancePatch) => {
      const result = await progressionCalls.save(patch);
      if (result) await refresh();
      return result;
    },
    [progressionCalls, refresh],
  );
  const saveShelf = useCallback(
    async (shelf: Shelf) => {
      const result = await progressionCalls.shelf(shelf);
      if (result) await refresh();
      return result;
    },
    [progressionCalls, refresh],
  );
  const equip = useCallback(
    async (look: Avatar): Promise<EquipResult | null> => {
      const { base, skin, hair, hairColour, eyes, facialHair, detail, face } = look;
      const character = { base, skin, hair, hairColour, eyes, facialHair, detail };
      if (confirmed.current) {
        const result = await saveAppearance({ head: look.head, outfit: look.outfit, pants: look.pants, shoes: look.shoes, pack: look.pack, ...character, face });
        if (!result || result.status === "ok") return result;
        return result.status === "invalid_character" || result.status === "invalid_request"
          ? { status: "invalid_character" }
          : { status: result.status, itemId: result.itemId ?? "" };
      }
      // A server without progression has no pieces and no faces.
      const result = await api.equip(look.head, look.outfit, look.pack, character);
      if (result) await refresh();
      return result;
    },
    [api, refresh, saveAppearance],
  );
  const saveFlag = useCallback(
    async (flag: FlagId) => {
      const result = await api.flag(flag);
      if (result) await refresh();
      return result;
    },
    [api, refresh],
  );
  const acknowledge = useCallback(
    async (through: number) => {
      // Hide at once; if the server can't be told, the receipt returns with the next read.
      setProgression((view) => (view ? { ...view, receipts: view.receipts.filter((grant) => grant.seq > through) } : view));
      await progressionCalls.ack(through);
    },
    [progressionCalls],
  );
  const savePet = useCallback(
    async (pet: PetId | null) => {
      const result = await petCalls.save(pet, latestPets.current?.revision ?? 0, randomUUID());
      if (result) await refresh();
      return result;
    },
    [petCalls, refresh],
  );
  const renamePet = useCallback(
    async (pet: PetId, name: string) => {
      const result = await petCalls.rename(pet, name);
      if (result) await refresh();
      return result;
    },
    [petCalls, refresh],
  );
  const noteTrip = useCallback((trip: TripState) => {
    latestPets.current = latestPets.current && { ...latestPets.current, trip };
    setPets((current) => (current?.view ? { ...current, view: { ...current.view, trip } } : current));
    setCached((current) => (current?.pet ? { ...current, pet: { ...current.pet, trip: { ...trip, back: null } } } : current));
  }, []);
  const seeTrip = useCallback(
    (id: string) => {
      if (seenTrips.current.has(id)) return;
      seenTrips.current.add(id);
      const trip = latestPets.current?.trip;
      if (trip?.back?.id === id) noteTrip({ ...trip, back: null });
      // If the server can't be told, the result is shown once more in the next run.
      void petCalls.seen(id);
    },
    [petCalls, noteTrip],
  );
  const seeGrowth = useCallback(
    (pet: PetId, reachM: number) => {
      const grown = (view: PetView): PetView => ({
        ...view, pets: view.pets.map((entry) => (entry.id === pet && entry.growth ? { ...entry, growth: { ...entry.growth, seenReachM: reachM } } : entry)),
      });
      latestPets.current = latestPets.current && grown(latestPets.current);
      setPets((current) => (current?.view ? { ...current, view: grown(current.view) } : current));
      void petCalls.growthSeen(pet, reachM);
    },
    [petCalls],
  );
  const pinObjective = useCallback(
    async (objective: string | null) => {
      const result = await progressionCalls.pin(objective);
      if (result?.status !== "ok") return false;
      confirmed.current = confirmed.current && { ...confirmed.current, pin: result.pin };
      setProgression((view) => (view ? { ...view, pin: result.pin } : view));
      return true;
    },
    [progressionCalls],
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

  // Until the server answers in this run, the pet and its trips are the ones last confirmed on this phone.
  const pet = pets ? knownPet(pets.view?.equipped) : (cached?.pet?.id ?? null);
  const petName = (pets ? pets.view?.pets.find((entry) => entry.id === pet)?.givenName : cached?.pet?.name) ?? null;
  const shelf = useMemo(() => (progression ? shelfOf(progression) : (cached?.shelf ?? EMPTY_SHELF)), [progression, cached]);
  const petTrip = useMemo(() => {
    const state = pets ? pets.view?.trip : cached?.pet?.trip;
    return pet && state ? { state, offset: pets ? pets.offset : (cached?.pet?.offset ?? 0) } : null;
  }, [pets, cached, pet]);
  const value = useMemo<Value>(
    () => ({
      pets: pets?.view ?? null,
      pet,
      petName,
      renamePet,
      petTrip,
      collecting,
      setCollecting,
      savePet,
      noteTrip,
      seeTrip,
      seeGrowth,
      status,
      state,
      balance: state?.wallet.balance ?? cached?.balance ?? null,
      look: state
        ? normalizeAvatar({ ...state.appearance, palettes: palettesOf(progression?.appearance.styles) })
        : (cached?.look ?? DEFAULT_AVATAR),
      flag: state ? knownFlag(state.flag) : (cached?.flag ?? null),
      hasFlags: state?.flag !== undefined,
      saveFlag,
      progression,
      backdrop: progression?.appearance.backdrop ?? cached?.backdrop ?? ("sunward" satisfies BackdropId),
      shelf,
      shelfEarned: progression?.shelfEarned ?? null,
      saveShelf,
      saveAppearance,
      acknowledge,
      pinObjective,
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
    [status, state, cached, goals, achievements, records, refresh, purchase, equip, saveFlag, claim, progression, saveAppearance, acknowledge, pinObjective,
      pets, pet, petName, renamePet, shelf, saveShelf, petTrip, savePet, noteTrip, seeTrip, seeGrowth, collecting],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useEconomy() {
  const value = useContext(Context);
  if (!value) throw new Error("EconomyProvider is required");
  return value;
}
