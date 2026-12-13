// The signed-in player's social state: the API bound to this account and the unread inbox count. The count
// refreshes when the account opens, when the app returns to the foreground and after the inbox is read; it
// never blocks anything, and an unreachable server just leaves the last count.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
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
    let live = true;
    void api.unread().then((count) => live && typeof count === "number" && setUnread(count));
    const sub = AppState.addEventListener("change", (state) => state === "active" && void refreshUnread());
    return () => {
      live = false;
      sub.remove();
    };
  }, [api, refreshUnread]);
  const value = useMemo(() => ({ api, unread, refreshUnread, setUnread }), [api, unread, refreshUnread]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSocial(): Value {
  const value = useContext(Context);
  if (!value) throw new Error("useSocial needs SocialProvider");
  return value;
}

/**
 * Loads one thing from the server; `key` names what is loaded (the provider is keyed by account, so the API
 * never changes under a mounted screen). Null data after loading means the server could not be reached.
 */
export function useLoad<T>(load: () => Promise<T | null>, key: string) {
  const [state, setState] = useState<{ status: "loading" | "ready" | "offline"; data: T | null }>({ status: "loading", data: null });
  const latest = useRef(load);
  useEffect(() => {
    latest.current = load;
  });
  const run = useCallback(async () => {
    const data = await latest.current();
    setState((s) => (data === null ? { status: "offline", data: s.data } : { status: "ready", data }));
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    void run();
  }, [run]);
  return { ...state, reload: run };
}
