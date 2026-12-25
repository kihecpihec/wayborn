// Music and sounds for the whole app (AUDIO, docs/specifications/audio.md), above every screen: it tells the director where
// the player is, what the switches say and what the phone is doing. Nothing on screen waits for it.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, AppState, Platform } from "react-native";
import { usePathname } from "expo-router";
import { audio, stage } from "./audio";
import { placeOf } from "./catalog";
import { onUnplugged } from "./phone";
import { prepare } from "./speaker";
import { readKey, writeKey } from "./store";
import { BOTH_ON, readSwitches, writeSwitches, type Switches } from "./switches";

type Value = Switches & { change: (next: Partial<Switches>) => void };
const Sound = createContext<Value | null>(null);

/** The switches as last used on this phone: they count while nobody is signed in. */
const PHONE_KEY = "wayborn.sound-last";
const keyFor = (accountId: string) => `wayborn.sound.${accountId.replace(/[^A-Za-z0-9._-]/g, "_")}`;

/** Where the player is in the app: the saved session is being read, the sign-in screens, onboarding's road, or the world. */
export type Entry = "opening" | "gate" | "road" | "world";

export function AudioProvider({ accountId, entry, children }: { accountId: string | null; entry: Entry; children: ReactNode }) {
  const [state, setState] = useState<{ of: string | null; switches: Switches } | null>(null);
  const opening = entry === "opening";
  const chosen = useRef<string | null | undefined>(undefined);
  // Until the first saved choice is read, everything is silent: a player who turned the music off never hears it start.
  // Signing in or out keeps the choice so far for the moment it takes to read the next one, so the road goes on undisturbed.
  const switches = state?.switches ?? null;
  useEffect(() => {
    if (opening) return;
    let live = true;
    stage.account(accountId);
    void (async () => {
      const own = accountId ? readSwitches(await readKey(keyFor(accountId))) : null;
      // An account that has never chosen starts with both on; without an account the phone's last choice counts.
      const saved = own ?? (accountId ? BOTH_ON : (readSwitches(await readKey(PHONE_KEY)) ?? BOTH_ON));
      if (live && chosen.current !== accountId) setState({ of: accountId, switches: saved });
      if (live && own) void writeKey(PHONE_KEY, writeSwitches(own));
    })();
    return () => {
      live = false;
    };
  }, [accountId, opening]);
  const music = !!switches?.music;
  const sounds = !!switches?.sounds;
  useEffect(() => stage.switches({ music, sounds }), [music, sounds]);

  const change = useCallback((next: Partial<Switches>) => {
    chosen.current = accountId;
    const value = { ...BOTH_ON, ...switches, ...next };
    setState({ of: accountId, switches: value });
    if (accountId) void writeKey(keyFor(accountId), writeSwitches(value));
    void writeKey(PHONE_KEY, writeSwitches(value));
  }, [accountId, switches]);

  usePhone();
  const value = useMemo<Value>(() => ({ ...(switches ?? BOTH_ON), change }), [switches, change]);
  return (
    <Sound.Provider value={value}>
      {children}
      {opening ? null : <Where entry={entry} sounds={sounds} />}
    </Sound.Provider>
  );
}

/** Follows the player from screen to screen. */
function Where({ entry, sounds }: { entry: Entry; sounds: boolean }) {
  const path = usePathname();
  // Onboarding's steps say themselves how far along the road they are (entry/Road.tsx).
  useEffect(() => {
    if (entry !== "road") audio.road(entry === "gate" ? 0 : null);
  }, [entry]);
  useEffect(() => {
    if (entry === "world") stage.go(placeOf(path));
    // The first screens come before any sound of theirs: loading waits until they can be used.
    const timer = setTimeout(() => prepare(path, sounds), path === "/" ? 800 : 0);
    return () => clearTimeout(timer);
  }, [entry, path, sounds]);
  return null;
}

function usePhone() {
  useEffect(() => {
    stage.screen(AppState.currentState !== "background");
    const state = AppState.addEventListener("change", (next) => stage.screen(next !== "background"));
    const reader = AccessibilityInfo.addEventListener("screenReaderChanged", stage.reader);
    void AccessibilityInfo.isScreenReaderEnabled().then((on) => stage.reader(Platform.OS !== "web" && on), () => undefined);
    const plug = onUnplugged(stage.unplugged);
    return () => {
      state.remove();
      reader.remove();
      plug();
    };
  }, []);
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    stage.touched(false);
    const events = ["pointerup", "keydown"] as const;
    const touched = () => {
      stage.touched(true);
      events.forEach((event) => document.removeEventListener(event, touched, true));
    };
    events.forEach((event) => document.addEventListener(event, touched, true));
    return () => events.forEach((event) => document.removeEventListener(event, touched, true));
  }, []);
}

/** The switches of the Sound page. */
export function useSound() {
  const value = useContext(Sound);
  if (!value) throw new Error("AudioProvider is required");
  return value;
}
