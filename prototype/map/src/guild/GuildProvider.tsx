// The signed-in player's guild situation: membership, invitations, a pending request and the wait. It loads when the
// account opens, when the app returns to the foreground and after every change. An unreachable server leaves the last
// answer in place and marks it stale; nothing here ever blocks the Map or an adventure. When the player is in a
// guild the saved Walker/Runner/Cyclist badge is pushed to the server whenever it differs (display only, TEAM-04).
import React, { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { AppState } from "react-native";
import { useAccountId } from "../AccountContext";
import { useSpecialization } from "../specialization/SpecializationProvider";
import { useLoad } from "../social/SocialProvider";
import { guildApi, type GuildApi } from "./api";
import type { GuildState } from "./types";

type Value = {
  api: GuildApi;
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

  const value = useMemo(() => ({ api, state, status, refresh }), [api, state, status, refresh]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useGuild(): Value {
  const value = useContext(Context);
  if (!value) throw new Error("useGuild needs GuildProvider");
  return value;
}
