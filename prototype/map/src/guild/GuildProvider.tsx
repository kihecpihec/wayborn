// The signed-in player's guild situation: membership, invitations, a pending request and the wait. It loads when the
// account opens, when the app returns to the foreground and after every change. An unreachable server leaves the last
// answer in place and marks it stale; nothing here ever blocks the Map or an adventure. When the player is in a
// guild the saved Walker/Runner/Cyclist badge is pushed to the server whenever it differs (display only, TEAM-04).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import { useAccountId } from "../AccountContext";
import { useEconomy } from "../economy/EconomyProvider";
import { useSpecialization } from "../specialization/SpecializationProvider";
import { useLoad } from "../social/SocialProvider";
import { useWalkSession } from "../WalkSession";
import type { GuildMapLayer } from "../territory/overlay";
import { loadGuildGround, type GuildGround } from "./territory";
import { guildApi, type GuildApi } from "./api";
import { loadGuildPicture } from "./mapApi";
import type { GuildPicture, GuildState, GuildView } from "./types";

type Value = {
  api: GuildApi;
  /** The map in the hall: the ground of every member, drawn by the server. Loaded with the own guild. */
  picture: ReturnType<typeof useLoad<GuildPicture>>;
  /** Who holds revealed guild ground on this phone's map (M7 map layer); null outside a guild. */
  ground: ReturnType<typeof useLoad<GuildGround>>;
  mapLayer: GuildMapLayer | null;
  /** The own guild with its members, shared by the hall and its pages. Loaded once the first of them opens. */
  own: ReturnType<typeof useLoad<GuildView>>;
  wantOwn: () => void;
  state: GuildState | null;
  /** loading: nothing yet; offline: the server could not be asked (state may be the last answer). */
  status: "loading" | "ready" | "offline";
  refresh: () => Promise<void>;
};
const Context = createContext<Value | null>(null);

export function GuildProvider({ children }: { children: ReactNode }) {
  const accountId = useAccountId();
  const api = useMemo(() => guildApi(accountId), [accountId]);
  const load = useLoad(() => api.state(), accountId);
  const { reload: refresh } = load;
  const state = load.data;
  const status = load.status;

  // The guild's ground inside this player's revealed map, for the optional map layer. It reloads when the guild's area
  // changes and after every territory sync, keeping the marks on screen meanwhile; an unreachable server keeps the last
  // answer. Another guild (or none) drops it at once. Display only.
  const { walks } = useWalkSession();
  const capturedGround = walks.territory.asOf;
  const guildId = state?.guild?.id ?? "";
  const ground = useLoad(
    () => (guildId ? loadGuildGround(api) : Promise.resolve(null)),
    `${accountId}:${guildId}`,
    `${state?.guild?.areaM2 ?? 0}:${capturedGround}`,
  );
  const mapLayer = useMemo<GuildMapLayer | null>(() => {
    if (!guildId || !ground.data) return null;
    return { names: new Set(ground.data.cells.map((c) => c[1])), viewerIn: true };
  }, [guildId, ground.data]);

  const [wanted, setWanted] = useState(false);
  const wantOwn = useCallback(() => setWanted(true), []);
  const shown = wanted ? guildId : "";
  const own = useLoad<GuildView>(
    () => (shown ? api.view(shown) : Promise.resolve(null)),
    `${accountId}:${shown}`,
    `${state?.guild?.areaM2 ?? 0}:${state?.guild?.members ?? 0}:${state?.role ?? ""}`,
  );

  const { flag } = useEconomy();
  const picture = useLoad<GuildPicture>(
    () => (shown ? loadGuildPicture(accountId) : Promise.resolve(null)),
    `${accountId}:${shown}`,
    `${state?.guild?.areaM2 ?? 0}:${capturedGround}:${flag ?? ""}`,
  );

  const { reload: reloadOwn } = own;
  const { reload: reloadPicture } = picture;
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s !== "active") return;
      void refresh();
      if (shown) {
        void reloadOwn();
        void reloadPicture();
      }
    });
    return () => sub.remove();
  }, [refresh, reloadOwn, reloadPicture, shown]);

  const { specialization, loaded } = useSpecialization();
  const sent = useRef<string | null>(null);
  useEffect(() => {
    if (!loaded || !state?.guild || state.specialization === specialization) return;
    const key = `${state.guild.id}:${specialization}`;
    if (sent.current === key) return;
    sent.current = key;
    void api.setSpecialization(specialization).then((r) => {
      if (r?.status === "ok") void refresh();
      else sent.current = null;
    });
  }, [api, loaded, refresh, specialization, state]);

  const value = {api, state, status, refresh, mapLayer, ground, picture, own, wantOwn};
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useGuild(): Value {
  const value = useContext(Context);
  if (!value) throw new Error("useGuild needs GuildProvider");
  return value;
}

/**
 * The own guild with its roster, for the hall and its pages; null until it is there. The player stands in it in the look
 * they saved last (TEAM-21), before the guild is asked again. Every visit asks for it again, so the others stand there in
 * what they wear now (TEAM-22); the last answer stays on screen meanwhile.
 */
export function useOwnGuild() {
  const { own, wantOwn, refresh, picture } = useGuild();
  useEffect(wantOwn, [wantOwn]);
  const { reload } = own;
  const { reload: redraw } = picture;
  const answered = useRef(false);
  useEffect(() => {
    answered.current = own.data !== null;
  }, [own.data]);
  useFocusEffect(useCallback(() => {
    // The first visit loads it by itself.
    if (!answered.current) return;
    void reload();
    void redraw();
  }, [reload, redraw]));
  const changed = useCallback(async () => {
    await Promise.all([reload(), refresh()]);
  }, [reload, refresh]);
  const { look, balance } = useEconomy();
  const known = balance !== null;
  const view = useMemo(() => {
    if (own.data?.status !== "ok") return null;
    return known ? { ...own.data, roster: own.data.roster?.map((entry) => (entry.you ? { ...entry, look } : entry)) } : own.data;
  }, [own.data, known, look]);
  return { view, offline: own.status === "offline", reload, changed };
}
