// The player's map style (SET-04 "Map & display", MAP-06). Display only: the style never changes
// position, discovery or rewards, and both styles keep provider attribution (MAP-01, MAP-03).
// Kept per account on this device; nothing about it is sent to Wayborn.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { useAccountId } from "../AccountContext";

export type MapStyle = "pixel" | "standard";
type Value = { style: MapStyle; setStyle: (style: MapStyle) => void; guildLayer: boolean; setGuildLayer: (on: boolean) => void };
const MapStyleContext = createContext<Value | null>(null);

// SecureStore keys allow letters, digits, ".", "-" and "_"; account IDs are UUIDs.
const keyFor = (accountId: string) => `wayborn.map-style.${accountId.replace(/[^A-Za-z0-9._-]/g, "_")}`;
const layerKeyFor = (accountId: string) => `wayborn.guild-layer.${accountId.replace(/[^A-Za-z0-9._-]/g, "_")}`;
const parse = (value: string | null | undefined): MapStyle | null =>
  value === "pixel" || value === "standard" ? value : null;

// The value is not secret; SecureStore is used only because it is the key-value store this app
// already ships on iOS and Android. The browser build keeps it in localStorage.
async function read(key: string): Promise<MapStyle | null> {
  if (Platform.OS === "web") {
    try {
      return parse(globalThis.localStorage?.getItem(key));
    } catch {
      return null;
    }
  }
  return parse(await SecureStore.getItemAsync(key).catch(() => null));
}

async function write(key: string, style: MapStyle) {
  if (Platform.OS === "web") {
    try {
      globalThis.localStorage?.setItem(key, style);
    } catch {
      // Private browsing: the choice lasts for this session only.
    }
    return;
  }
  await SecureStore.setItemAsync(key, style).catch(() => undefined);
}

async function readRaw(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    try {
      return globalThis.localStorage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }
  return SecureStore.getItemAsync(key).catch(() => null);
}
async function writeRaw(key: string, value: string) {
  if (Platform.OS === "web") {
    try {
      globalThis.localStorage?.setItem(key, value);
    } catch {
      // Private browsing: the choice lasts for this session only.
    }
    return;
  }
  await SecureStore.setItemAsync(key, value).catch(() => undefined);
}

/** Mounted with the account-scoped providers, above the tabs. Pixel until a saved choice is read. */
export function MapStyleProvider({ children }: { children: ReactNode }) {
  const accountId = useAccountId();
  const key = keyFor(accountId);
  const [style, setState] = useState<MapStyle>("pixel");
  // A choice made while the saved value is still being read wins over it.
  const chosen = useRef(false);
  useEffect(() => {
    let current = true;
    void read(key).then((saved) => {
      if (current && saved && !chosen.current) setState(saved);
    });
    return () => {
      current = false;
    };
  }, [key]);
  const setStyle = useCallback(
    (next: MapStyle) => {
      chosen.current = true;
      setState(next);
      void write(key, next);
    },
    [key],
  );
  // The optional guild territory layer (M7): on until the player turns it off. Display only, kept on this device.
  const layerKey = layerKeyFor(accountId);
  const [guildLayer, setLayer] = useState(true);
  const layerChosen = useRef(false);
  useEffect(() => {
    let current = true;
    void readRaw(layerKey).then((saved) => {
      if (current && saved && !layerChosen.current) setLayer(saved !== "off");
    });
    return () => {
      current = false;
    };
  }, [layerKey]);
  const setGuildLayer = useCallback(
    (on: boolean) => {
      layerChosen.current = true;
      setLayer(on);
      void writeRaw(layerKey, on ? "on" : "off");
    },
    [layerKey],
  );
  const value = useMemo(() => ({ style, setStyle, guildLayer, setGuildLayer }), [style, setStyle, guildLayer, setGuildLayer]);
  return <MapStyleContext.Provider value={value}>{children}</MapStyleContext.Provider>;
}

export function useMapStyle() {
  const value = useContext(MapStyleContext);
  if (!value) throw new Error("MapStyleProvider is required");
  return value;
}
