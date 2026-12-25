// Your own leagues as this phone last showed them, so a promotion or a gained place is shown once, also after the app was
// closed. Per account and phone; it holds a round, a league and your place, and no other player.
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import type { Shown } from "./giant";
import type { LeagueLadder } from "./leagueTier";

type Both = Partial<Record<LeagueLadder, Shown>>;
const keyOf = (account: string) => `wayborn.league-shown.v1.${account.replace(/[^A-Za-z0-9._-]/g, "_")}`;

async function read(account: string): Promise<Both> {
  try {
    const raw = Platform.OS === "web" ? (globalThis.localStorage?.getItem(keyOf(account)) ?? null) : await SecureStore.getItemAsync(keyOf(account));
    return (raw ? JSON.parse(raw) : null) ?? {};
  } catch {
    return {};
  }
}

/** What this phone showed before, and from now on the new state. */
export async function replaceShown(account: string, ladder: LeagueLadder, now: Shown): Promise<Shown | null> {
  const both = await read(account);
  const before = both[ladder];
  try {
    const raw = JSON.stringify({ ...both, [ladder]: now });
    if (Platform.OS === "web") globalThis.localStorage?.setItem(keyOf(account), raw);
    else await SecureStore.setItemAsync(keyOf(account), raw);
  } catch {
    // The animation may play again; nothing else depends on this.
  }
  return before && Number.isInteger(before.round) && Number.isInteger(before.tier) ? before : null;
}
