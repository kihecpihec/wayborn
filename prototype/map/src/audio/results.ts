// What a result sounds like, and that it sounds once on this phone (AUDIO). Pure; no react-native.
import type { SoundId } from "./catalog.ts";

/** The league result: up, down, or nothing for staying and for a league without a place. */
export function leagueSound(played: number | null | undefined, settled: number | null | undefined): SoundId | null {
  if (!played || !settled || played === settled) return null;
  return settled > played ? "league-up" : "league-down";
}

/** Results kept: enough for months, small enough for the phone's key store. */
const KEPT = 150;
/** Short, so the list stays small. Two results sharing one would only cost a sound. */
export function shortKey(result: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < result.length; i++) hash = Math.imul(hash ^ result.charCodeAt(i), 0x01000193);
  return (hash >>> 0).toString(36);
}

/** Remembers which results have been heard. `read` and `write` are the phone's store for one account. */
export function createHeard(store: { read: () => Promise<string | null>; write: (value: string) => Promise<void> }) {
  let keys: string[] = [];
  const ready = store.read().catch(() => null).then((saved) => {
    keys = [...(saved?.split(" ").filter(Boolean) ?? []), ...keys];
  });
  return {
    /** True the first time. The result then counts as heard, also when sounds are off or the phone is silent. */
    async first(result: string): Promise<boolean> {
      const key = shortKey(result);
      await ready;
      if (keys.includes(key)) return false;
      keys = [...keys, key].slice(-KEPT);
      void store.write(keys.join(" ")).catch(() => undefined);
      return true;
    },
  };
}
