// Push on this phone (D25): permission state, registering this phone's token with the signed-in account, the badge,
// and opening the inbox when a notification is tapped, including a cold start from one. The inbox stays the source
// of truth; nothing here is needed for it to be complete.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { useRouter, type Href } from "expo-router";
import { askPushPermission, expoPushToken, installForegroundHandler, pushPermission, setBadge, useTappedNotification, type PushPermission } from "./push";
import { pushPath, setPushRevoker } from "./pushRoute";
import { useSocial } from "./SocialProvider";

type Value = { permission: PushPermission; ask: () => Promise<PushPermission>; refresh: () => Promise<void> };
const Context = createContext<Value | null>(null);

export function PushProvider({ children }: { children: ReactNode }) {
  const { api, unread } = useSocial();
  const router = useRouter();
  const [permission, setPermission] = useState<PushPermission>("undetermined");
  const registered = useRef<string | null>(null);
  const handled = useRef<string | null>(null);
  const tapped = useTappedNotification();

  const refresh = useCallback(async () => setPermission(await pushPermission()), []);
  useEffect(() => {
    installForegroundHandler();
    let live = true;
    void pushPermission().then((state) => live && setPermission(state));
    const sub = AppState.addEventListener("change", (state) => state === "active" && void refresh());
    return () => {
      live = false;
      sub.remove();
    };
  }, [refresh]);

  // Register this phone for this account whenever alerts are allowed. The server moves a token to its newest owner.
  useEffect(() => {
    if (permission !== "granted") return;
    let live = true;
    void expoPushToken().then(async (token) => {
      if (!live || !token || registered.current === token) return;
      const result = await api.registerToken(token);
      if (live && result?.status === "ok") registered.current = token;
    });
    return () => {
      live = false;
    };
  }, [permission, api]);
  useEffect(() => {
    setPushRevoker(async () => {
      if (registered.current) await api.revokeToken(registered.current);
      registered.current = null;
      setBadge(0);
    });
    return () => setPushRevoker(null);
  }, [api]);

  useEffect(() => {
    if (permission === "granted") setBadge(unread);
  }, [permission, unread]);

  useEffect(() => {
    if (!tapped || handled.current === tapped.key) return;
    handled.current = tapped.key;
    const path = pushPath(tapped.data);
    if (!path) return;
    // From a cold start the navigator may not be ready on the first try; one retry is enough in practice.
    const open = () => router.push(path as Href);
    try {
      open();
    } catch {
      setTimeout(() => { try { open(); } catch { /* the inbox is one tap away */ } }, 600);
    }
  }, [tapped, router]);

  const ask = useCallback(async () => {
    const next = await askPushPermission();
    setPermission(next);
    return next;
  }, []);
  const value = useMemo(() => ({ permission, ask, refresh }), [permission, ask, refresh]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function usePush(): Value {
  const value = useContext(Context);
  if (!value) throw new Error("usePush needs PushProvider");
  return value;
}
