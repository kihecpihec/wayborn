// The signed-in player's social state: the API bound to this account and the unread inbox count. The count
// refreshes when the account opens, when the app returns to the foreground and after the inbox is read; it
// never blocks anything, and an unreachable server just leaves the last count.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useIsFocused } from "expo-router";
import { AppState } from "react-native";
import { useAccountId } from "../AccountContext";
import { socialApi, type SocialApi } from "./api";

type Value = { api: SocialApi; unread: number; refreshUnread: () => Promise<void>; setUnread: (n: number) => void };
const Context = createContext<Value | null>(null);

export function SocialProvider({ children }: { children: ReactNode }) {
  const accountId = useAccountId();
  const api = useMemo(() => socialApi(accountId), [accountId]);
  const [unread, setCount] = useState(0);
  const generation = useRef(0);
  const setUnread = useCallback((n: number) => {
    generation.current++;
    setCount(n);
  }, []);
  const refreshUnread = useCallback(async () => {
    const request = ++generation.current;
    const count = await api.unread();
    if (request === generation.current && typeof count === "number") setCount(count);
  }, [api]);
  useEffect(() => {
    void refreshUnread();
    const sub = AppState.addEventListener("change", (state) => state === "active" && void refreshUnread());
    return () => sub.remove();
  }, [refreshUnread]);
  const value = useMemo(() => ({ api, unread, refreshUnread, setUnread }), [api, unread, refreshUnread, setUnread]);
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
/** `key` names what is loaded: a new key drops the old data. A new `revision` reloads it and keeps the data meanwhile. */
export function useLoad<T>(load: () => Promise<T | null>, key: string, revision = "") {
  type State = { key: string; status: "loading" | "ready" | "offline"; data: T | null };
  const empty: State = { key, status: "loading", data: null };
  const [state, setState] = useState(empty);
  const latest = useRef(load);
  const generation = useRef(0);
  useEffect(() => {
    latest.current = load;
  });
  const invalidate = useCallback(() => {
    generation.current++;
  }, []);
  const reload = useCallback(async () => {
    const request = ++generation.current;
    const data = await latest.current();
    if (generation.current !== request) return;
    setState((previous) => ({
      key,
      status: data === null ? "offline" : "ready",
      data: data ?? (previous.key === key ? previous.data : null),
    }));
  }, [key]);
  useEffect(() => {
    void reload();
    return invalidate;
  }, [reload, invalidate, revision]);
  function reset() {
    setState(empty);
    return reload();
  }
  return { ...(state.key === key ? state : empty), reload, reset };
}

// D25: hide cached content on blur/background and at the five-minute deadline,
// before starting a new authorization request. A failed refresh cannot extend it.
export function useCardSession() {
  const focused = useIsFocused();
  const [active, setActive] = useState(AppState.currentState === "active");
  const [revision, renew] = React.useReducer((n) => n + 1, 0);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => setActive(state === "active"));
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!active || !focused) return;
    const timer = setInterval(renew, 5 * 60_000);
    return () => clearInterval(timer);
  }, [focused, active]);
  return focused && active ? revision : null;
}
