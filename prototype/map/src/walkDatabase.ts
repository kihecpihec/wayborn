import type { WalkDatabase } from "./walkStorage";

// Browser: durable local storage is not provided (expo-sqlite on web needs wasm and
// cross-origin isolation, which is a separate decision). Walks are recorded in memory only.
// Test seam: browser tests may provide a real database through the same WalkDatabase boundary
// (ui/sqliteBridge.ts backs it with SQLite in Node) so that sync, revealed cells and territory run
// through the unchanged storage and sync code. Nothing sets it in a shipped build.
export async function openWalkDatabase(): Promise<WalkDatabase | null> {
  return (globalThis as { __waybornWalkDatabase?: WalkDatabase }).__waybornWalkDatabase ?? null;
}
