// Current territory as map shapes and detail values (TERRITORY, D15). Input is the server's
// revealed-area projection only, so nothing outside the player's revealed map can be drawn.
import { cellArea, cellToBoundary, cellsToMultiPolygon, cellToLatLng, UNITS } from "h3-js";
import type { TerritoryCell, TerritoryOwners } from "../contracts/expedition.ts";
import { normalizeAvatar } from "../avatar/appearance.ts";
import { FOUNDERS_CROWN } from "../avatar/character.ts";
import { faceUri } from "../avatar/spriteUris.ts";

export type OwnerTerritory = {
  name: string;
  mine: boolean;
  /** Merged outlines: polygons of rings of [lat, lng], the first ring of each being the outer edge. */
  polygons: [number, number][][][];
  label: [number, number];
  /** The owner's current head and shoulders as an image (D24); the shipped character when none is known. */
  portrait: string;
  /** Wearing the Founder's Crown. */
  crown: boolean;
  /** In the viewer's own guild (M7): drawn in the guild colour. Ownership and the name stay the owner's. */
  guild: boolean;
};
/** The viewer's guild on the map: the display names that own revealed guild ground, and whether the viewer is in one. */
export type GuildMapLayer = { names: ReadonlySet<string>; viewerIn: boolean };
export type TerritoryOverlay = OwnerTerritory[];

/**
 * `owners` holds the other owners' current appearance by display name and `mine` the player's own saved look; an owner
 * with no known appearance is drawn with the shipped character.
 */
export function territoryOverlay(cells: readonly TerritoryCell[], owners: TerritoryOwners = {}, mine?: unknown, guild?: GuildMapLayer | null): TerritoryOverlay {
  const groups = new Map<string, { name: string; mine: boolean; cells: string[] }>();
  for (const [cell, name, mine] of cells) {
    const key = mine ? "" : name;
    const owner = groups.get(key) ?? { name, mine, cells: [] };
    owner.cells.push(cell);
    groups.set(key, owner);
  }
  return [...groups.values()].map((owner) => {
    const points = owner.cells.map((cell) => cellToLatLng(cell));
    const mean = points.reduce(([a, b], [lat, lng]) => [a + lat / points.length, b + lng / points.length], [0, 0]);
    // The tag sits on one of the owner's own cells, the one nearest their middle.
    const label = points.reduce((best, p) =>
      Math.hypot(p[0] - mean[0], p[1] - mean[1]) < Math.hypot(best[0] - mean[0], best[1] - mean[1]) ? p : best);
    return {
      name: owner.name,
      mine: owner.mine,
      guild: !!guild && (owner.mine ? guild.viewerIn : guild.names.has(owner.name)),
      polygons: cellsToMultiPolygon(owner.cells) as [number, number][][][],
      label: label as [number, number],
      ...appearanceOf(owner.mine ? mine : owners[owner.name]),
    };
  });
}

function appearanceOf(value: unknown): { portrait: string; crown: boolean } {
  const avatar = normalizeAvatar(value);
  return { portrait: faceUri(avatar, 6), crown: avatar.head === FOUNDERS_CROWN };
}

export const cellsArea = (cells: Iterable<string>) => {
  let total = 0;
  for (const cell of cells) total += cellArea(cell, UNITS.m2);
  return total;
};

export type TerritoryDetail = {
  name: string;
  mine: boolean;
  /** Only the area inside the viewer's revealed map; a rival's full size is never known. */
  areaM2: number;
  /** Latest capture among the player's own cells; never set for rivals. */
  since: number | null;
};

export function territoryDetail(cells: readonly TerritoryCell[], owner: { name: string; mine: boolean }): TerritoryDetail | null {
  const held = cells.filter(([, name, mine]) => (owner.mine ? mine : !mine && name === owner.name));
  if (!held.length) return null;
  const since = owner.mine ? Math.max(...held.map(([, , , at]) => at ?? 0)) : 0;
  return { name: held[0][1], mine: owner.mine, areaM2: cellsArea(held.map(([cell]) => cell)), since: since || null };
}

/**
 * The cell union as a grid of square blocks (rows of booleans, north first), keeping its shape's
 * proportions. A block is filled when its centre lies inside a cell.
 */
export function zoneBlocks(cells: readonly string[], columns: number, rows: number, frame: readonly string[] = cells): boolean[][] {
  const grid = Array.from({ length: rows }, () => Array<boolean>(columns).fill(false));
  if (!cells.length) return grid;
  const rings = cells.map((cell) => cellToBoundary(cell));
  const all = (frame === cells ? rings : frame.map((cell) => cellToBoundary(cell))).flat();
  const scale = Math.cos((all[0][0] * Math.PI) / 180);
  const xs = all.map(([, lng]) => lng * scale);
  const ys = all.map(([lat]) => lat);
  const [west, east, south, north] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  // One block of margin; square blocks.
  const size = Math.max((east - west) / (columns - 2), (north - south) / (rows - 2));
  const left = (west + east) / 2 - (columns / 2) * size;
  const top = (south + north) / 2 + (rows / 2) * size;
  for (const ring of rings) {
    const points = ring.map(([lat, lng]) => [(lng * scale - left) / size, (top - lat) / size]);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        if (grid[y][x]) continue;
        let inside = false;
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
          const [xi, yi] = points[i];
          const [xj, yj] = points[j];
          if (yi > y + 0.5 !== yj > y + 0.5 && x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi) + xi) inside = !inside;
        }
        grid[y][x] = inside;
      }
    }
  }
  return grid;
}
