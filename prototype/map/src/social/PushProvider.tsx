// Push on this phone (D25): permission state, registering this phone's token with the signed-in account, the badge,
// and opening the inbox when a notification is tapped, including a cold start from one. The inbox stays the source
// of truth; nothing here is needed for it to be complete.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as SecureStore from "expo-secure-store";
import { useAccountId } from "../AccountContext";
import { AppState } from "react-native";
import { useRouter, type Href } from "expo-router";
import {
  pushSupported,
  askPushPermission,
  expoPushToken,
  installForegroundHandler,
  pushPermission,
  setBadge,
  useTappedNotification,
  type PushPermission,
} from "./push";
import { pushPath, setPushRevoker } from "./pushRoute";
import { useSocial } from "./SocialProvider";

type Value = { ready: boolean; permission: PushPermission; ask: () => Promise<PushPermission>; refresh: () => Promise<void> };
const Context = createContext<Value | null>(null);

export function PushProvider({ children }: { children: ReactNode }) {
  const { api, unread } = useSocial();
  const router = useRouter();
  const [permission, setPermission] = useState<PushPermission>("undetermined");
  const key = "wayborn.push." + useAccountId();
  const [ready, setReady] = useState(false);
  const [attempt, retry] = React.useReducer((n) => n + 1, 0);
  const pending = useRef(Promise.resolve());
  const handled = useRef<string | null>(null);
  const tapped = useTappedNotification();

  const refresh = useCallback(async () => {
    setPermission(await pushPermission());
    retry();
  }, []);
  useEffect(() => {
    installForegroundHandler();
    void pushPermission().then((state) => {
      setPermission(state);
      retry();
    });
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  // Persist the token before registration so a lost response or restart cannot
  // make the next sign-out forget a device. Serialize rotation and revocation.
  const revoke = useCallback(async () => {
    const saved = await SecureStore.getItemAsync(key);
    if (!saved) return true;
    if ((await api.revokeToken(saved))?.status !== "ok") return false;
    await SecureStore.deleteItemAsync(key);
    return true;
  }, [api, key]);
  useEffect(() => {
    if (!pushSupported || attempt === 0) return;
    let live = true;
    pending.current = pending.current
      .then(async () => {
        if (!live) return;
        if (permission !== "granted") {
          setReady(false);
          await revoke();
          return;
        }
        const token = await expoPushToken();
        if (!live) return;
        if (!token) return setReady(false);
        const old = await SecureStore.getItemAsync(key);
        if (old && old !== token && !(await revoke())) return setReady(false);
        await SecureStore.setItemAsync(key, token);
        if (!live) return;
        const result = await api.registerToken(token);
        if (live) setReady(result?.status === "ok");
      })
      .catch(() => {
        if (live) setReady(false);
      });
    return () => {
      live = false;
    };
  }, [permission, attempt, api, key, revoke]);
  useEffect(() => {
    if (!pushSupported) return;
    setPushRevoker(async () => {
      setBadge(0);
      await pending.current;
      await revoke();
    });
    return () => setPushRevoker(null);
  }, [revoke]);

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
      setTimeout(() => {
        try {
          open();
        } catch {
          /* the inbox is one tap away */
        }
      }, 600);
    }
  }, [tapped, router]);

  const ask = useCallback(async () => {
    const next = await askPushPermission();
    setPermission(next);
    retry();
    return next;
  }, []);
  const value = useMemo(() => ({ permission, ready, ask, refresh }), [permission, ready, ask, refresh]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function usePush(): Value {
  const value = useContext(Context);
  if (!value) throw new Error("usePush needs PushProvider");
  return value;
}
