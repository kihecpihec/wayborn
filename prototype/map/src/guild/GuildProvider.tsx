// The signed-in player's guild situation: membership, invitations, a pending request and the wait. It loads when the
// account opens, when the app returns to the foreground and after every change. An unreachable server leaves the last
// answer in place and marks it stale; nothing here ever blocks the Map or an adventure. When the player is in a
// guild the saved Walker/Runner/Cyclist badge is pushed to the server whenever it differs (display only, TEAM-04).
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { AppState } from "react-native";
import { useAccountId } from "../AccountContext";
import { useSpecialization } from "../specialization/SpecializationProvider";
import { useLoad } from "../social/SocialProvider";
import { useWalkSession } from "../WalkSession";
import type { GuildMapLayer } from "../territory/overlay";
import { loadGuildGround, type GuildGround } from "./territory";
import { guildApi, type GuildApi } from "./api";
import type { GuildState } from "./types";

type Value = {
  api: GuildApi;
  /** Who holds revealed guild ground on this phone's map (M7 map layer); null outside a guild. */
  ground: ReturnType<typeof useLoad<GuildGround>>;
  mapLayer: GuildMapLayer | null;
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
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => s === "active" && void refresh());
    return () => sub.remove();
  }, [refresh]);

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

  const value = {api, state, status, refresh, mapLayer, ground};
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useGuild(): Value {
  const value = useContext(Context);
  if (!value) throw new Error("useGuild needs GuildProvider");
  return value;
}
