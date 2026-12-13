// The signed-in player's social state: the API bound to this account and the unread inbox count. The count
// refreshes when the account opens, when the app returns to the foreground and after the inbox is read; it
// never blocks anything, and an unreachable server just leaves the last count.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { useAccountId } from "../AccountContext";
import { socialApi, type SocialApi } from "./api";

type Value = { api: SocialApi; unread: number; refreshUnread: () => Promise<void>; setUnread: (n: number) => void };
const Context = createContext<Value | null>(null);

export function SocialProvider({ children }: { children: ReactNode }) {
  const accountId = useAccountId();
  const api = useMemo(() => socialApi(accountId), [accountId]);
  const [unread, setUnread] = useState(0);
  const refreshUnread = useCallback(async () => {
    const count = await api.unread();
    if (typeof count === "number") setUnread(count);
  }, [api]);
  useEffect(() => {
    void refreshUnread();
    const sub = AppState.addEventListener("change", (state) => state === "active" && void refreshUnread());
    return () => sub.remove();
  }, [refreshUnread]);
  const value = useMemo(() => ({ api, unread, refreshUnread, setUnread }), [api, unread, refreshUnread]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSocial(): Value {
  const value = useContext(Context);
  if (!value) throw new Error("useSocial needs SocialProvider");
  return value;
}

/** Loads one thing from the server; null data after loading means it could not be reached. */
export function useLoad<T>(load: () => Promise<T | null>, deps: React.DependencyList) {
  const [state, setState] = useState<{ status: "loading" | "ready" | "offline"; data: T | null }>({ status: "loading", data: null });
  const run = useCallback(async () => {
    const data = await load();
    setState(data === null ? (s) => ({ status: "offline", data: s.data }) : { status: "ready", data });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, status: s.data ? "ready" : "loading" }));
    void load().then((data) => live && setState((s) => (data === null ? { status: "offline", data: s.data } : { status: "ready", data })));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { ...state, reload: run, setData: (data: T) => setState({ status: "ready", data }) };
}
