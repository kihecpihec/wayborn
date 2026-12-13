// The revealed part of the player's guild ground, all pages (at most 10 of 2,000 cells; the server rate limits it).
import type { GuildApi } from "./api";
import type { GuildCell } from "./types";

export type GuildGround = { cells: GuildCell[]; totalM2: number };
/** Null when the server could not be asked. A player outside a guild has no ground. */
export async function loadGuildGround(api: GuildApi): Promise<GuildGround | null> {
  const cells: GuildCell[] = [];
  let after = "";
  let totalM2 = 0;
  for (let page = 0; page < 10; page++) {
    const t = await api.territory(after);
    if (!t) return null;
    if (t.status !== "ok") return { cells: [], totalM2: 0 };
    cells.push(...t.cells);
    totalM2 = t.totalM2;
    if (!t.next) break;
    after = t.next;
  }
  return { cells, totalM2 };
}
