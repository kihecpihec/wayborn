import { RULES_VERSION_BY_MODE } from "../contracts/expedition";
import { useEffect, useState } from "react";
import { summarizeSamples, type AdventureSummary } from "./adventureSummary";
import { segmentsFromSamples, type Trail } from "./trail";
import { replayCapture } from "../discovery.ts";
import type { CaptureEvaluation } from "../rules/capture.ts";
import type { walkStorage } from "../storage/walkStorage";

type Store = Pick<ReturnType<typeof walkStorage>, "samples"> & Partial<Pick<ReturnType<typeof walkStorage>, "meta" | "captures">>;
export type StoredAdventure = {
  summary: AdventureSummary | null;
  trail: Trail;
  /** What it would capture (preview); null when it was recorded without capture. */
  capture: CaptureEvaluation | null;
};

// A finished or abandoned adventure's samples change only when it is continued, so each is read once per store.
const cache = new WeakMap<Store, Map<string, Promise<StoredAdventure>>>();

export function loadStoredAdventure(store: Store, id: string): Promise<StoredAdventure> {
  let byId = cache.get(store);
  if (!byId) cache.set(store, (byId = new Map()));
  let loading = byId.get(id);
  if (!loading) {
    // The adventure is replayed under the rules of the mode it was recorded in (D13).
    loading = Promise.all([store.samples(id), store.meta?.(id), store.captures?.(id)]).then(([samples, meta, captures]) => {
      if (meta && RULES_VERSION_BY_MODE[meta.mode] !== meta.rulesVersion) throw new Error("Unsupported recording rules");
      return {
        capture: captures ? replayCapture(samples, meta?.mode ?? "walk") : null,
        summary: summarizeSamples(samples, meta?.mode ?? "walk"),
        trail: segmentsFromSamples(samples),
      };
    });
    byId.set(id, loading);
    // A failed read is retried next time instead of being remembered.
    loading.catch(() => byId!.delete(id));
  }
  return loading;
}

/** After an interrupted adventure was continued, its stored samples are read again. */
export function forgetStoredAdventure(store: Store, id: string) {
  cache.get(store)?.delete(id);
}

/** Stored adventures by id; an entry is undefined while loading and null when unreadable. */
export function useStoredAdventures(store: Store | null, ids: readonly string[]) {
  const [loaded, setLoaded] = useState<Record<string, StoredAdventure | null>>({});
  const key = ids.join("|");
  useEffect(() => {
    if (!store) return;
    let live = true;
    for (const id of key ? key.split("|") : []) {
      loadStoredAdventure(store, id).then(
        (value) => live && setLoaded((all) => (all[id] === value ? all : { ...all, [id]: value })),
        () => live && setLoaded((all) => ({ ...all, [id]: null })),
      );
    }
    return () => {
      live = false;
    };
  }, [store, key]);
  return loaded;
}
