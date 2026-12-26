// The guild's map as a small picture (change 0071). The server draws it, so a phone never receives a place its player hasn't
// explored: only squares, and who holds them. Ground that is far apart moves closer together, at one scale. Pure; no
// react-native. Shared with supabase/functions/guild-map.
import { cellToLatLng, cellToParent, getResolution, gridDisk, latLngToCell } from "h3-js";

/** One letter for each owner in the order given, "." for nobody. A guild has 30 members at most. */
export const OWNER_KEYS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
/** The wall of the hall and the table: columns and rows. */
export const PICTURES = { wall: [48, 30], table: [96, 60] } as const;
export type GuildPictures = Record<keyof typeof PICTURES, string[]>;

/** Ground within about a kilometre stays together as it lies: the neighbouring areas of this resolution. */
const NEAR = 8;
const M_PER_DEGREE = 111_320;
/** Closer than this a single place would fill the picture. */
const LEAST_BLOCK_M = 12;
/** Up to this size every place has the middle of a square inside it. */
const FINE_BLOCK_M = 40;
const GAP = 3;

type Island = { cells: string[]; points: [number, number][]; west: number; south: number; width: number; height: number; stretch: number };

function islands(cells: readonly string[]): Island[] {
  const areas = new Map<string, string[]>();
  for (const cell of cells) {
    const area = cellToParent(cell, NEAR);
    const there = areas.get(area);
    if (there) there.push(cell);
    else areas.set(area, [cell]);
  }
  const found: Island[] = [];
  for (const first of [...areas.keys()]) {
    if (!areas.has(first)) continue;
    const own: string[] = [];
    const next = [first];
    while (next.length) {
      const area = next.pop()!;
      const there = areas.get(area);
      if (!there) continue;
      for (const cell of there) own.push(cell);
      areas.delete(area);
      next.push(...gridDisk(area, 1));
    }
    const points = own.map((cell) => cellToLatLng(cell));
    const stretch = Math.cos((points[0][0] * Math.PI) / 180);
    let [west, east, south, north] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [lat, lng] of points) {
      west = Math.min(west, lng); east = Math.max(east, lng); south = Math.min(south, lat); north = Math.max(north, lat);
    }
    // Half a place around the outermost centres.
    const edge = 27 / M_PER_DEGREE;
    found.push({
      cells: own, points, stretch, west: west - edge / stretch, south: south - edge,
      width: (east - west) * stretch * M_PER_DEGREE + 54, height: (north - south) * M_PER_DEGREE + 54,
    });
  }
  // Most ground first; the west before the east, so the same ground always gives the same picture.
  return found.sort((a, b) => b.cells.length - a.cells.length || a.west - b.west || a.south - b.south);
}

type Place = { island: Island; left: number; top: number; columns: number; rows: number };
/** The islands beside and under each other in the free part of the picture, or null when they don't fit at this scale. */
function arrange(all: readonly Island[], block: number, columns: number, rows: number): Place[] | null {
  const placed: Place[] = [];
  const shelves: { top: number; height: number; right: number }[] = [];
  for (const island of all) {
    const size = { columns: Math.max(1, Math.ceil(island.width / block)), rows: Math.max(1, Math.ceil(island.height / block)) };
    if (size.columns > columns || size.rows > rows) return null;
    let shelf = shelves.find((s) => s.height >= size.rows && s.right + size.columns <= columns);
    if (!shelf) {
      const last = shelves.at(-1);
      shelf = { top: last ? last.top + last.height + GAP : 0, height: size.rows, right: 0 };
      if (shelf.top + shelf.height > rows) return null;
      shelves.push(shelf);
    }
    placed.push({ island, left: shelf.right, top: shelf.top, ...size });
    shelf.right += size.columns + GAP;
  }
  // Each row in the middle, and all of them together.
  const down = Math.floor((rows - Math.max(...placed.map((p) => p.top + p.rows))) / 2);
  return placed.map((p) => {
    const width = Math.max(...placed.filter((q) => q.top === p.top).map((q) => q.left + q.columns));
    return { ...p, left: p.left + Math.floor((columns - width) / 2), top: p.top + down };
  });
}

function draw(all: readonly Island[], owners: ReadonlyMap<string, number>, columns: number, rows: number, resolution: number): string[] {
  const picture = Array.from({ length: rows }, () => Array<string>(columns).fill("."));
  // A border of one square stays free.
  const [across, down] = [columns - 2, rows - 2];
  let [low, high] = [LEAST_BLOCK_M, LEAST_BLOCK_M];
  while (!arrange(all, high, across, down)) {
    // Too many separate places for any scale: the smallest ones are left out.
    if (high > 1e7) { all = all.slice(0, Math.ceil(all.length / 2)); high = LEAST_BLOCK_M; continue; }
    low = high;
    high *= 1.5;
  }
  for (let i = 0; i < 12 && high > LEAST_BLOCK_M; i++) {
    const middle = (low + high) / 2;
    if (arrange(all, middle, across, down)) high = middle;
    else low = middle;
  }
  for (const { island, left, top, columns: wide, rows: tall } of arrange(all, high, across, down)!) {
    const step = high / M_PER_DEGREE;
    const north = island.south + island.height / M_PER_DEGREE;
    // What is over of the last square is shared by both sides.
    const x0 = island.west - ((wide * high - island.width) / 2 / M_PER_DEGREE) / island.stretch;
    const y0 = north + (tall * high - island.height) / 2 / M_PER_DEGREE;
    const votes = new Map<number, Map<number, number>>();
    if (high > FINE_BLOCK_M) island.cells.forEach((cell, i) => {
      const [lat, lng] = island.points[i];
      const x = Math.min(wide - 1, Math.max(0, Math.floor(((lng - x0) * island.stretch) / step)));
      const y = Math.min(tall - 1, Math.max(0, Math.floor((y0 - lat) / step)));
      const at = votes.get(y * wide + x) ?? new Map<number, number>();
      const owner = owners.get(cell)!;
      at.set(owner, (at.get(owner) ?? 0) + 1);
      votes.set(y * wide + x, at);
    });
    for (let y = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++) {
        // The place under the middle of the square, or else whoever holds most of the places in it, so none disappears.
        let owner = owners.get(latLngToCell(y0 - (y + 0.5) * step, x0 + ((x + 0.5) * step) / island.stretch, resolution));
        const at = votes.get(y * wide + x);
        if (at && (owner === undefined || at.size > 1)) owner = [...at].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
        if (owner !== undefined) picture[top + 1 + y][left + 1 + x] = OWNER_KEYS[owner];
      }
    }
  }
  if (high <= FINE_BLOCK_M / 2) smooth(picture);
  return picture.map((row) => row.join(""));
}

/** Close up, the corners of single places are teeth along the edge: one square without neighbours goes, a notch fills. */
function smooth(picture: string[][]) {
  const before = picture.map((row) => [...row]);
  for (let y = 1; y < picture.length - 1; y++) {
    for (let x = 1; x < picture[0].length - 1; x++) {
      const around = [before[y][x - 1], before[y][x + 1], before[y - 1][x], before[y + 1][x]].filter((key) => key !== ".");
      if (before[y][x] !== "." && around.length < 2) picture[y][x] = ".";
      else if (before[y][x] === "." && around.length > 2) picture[y][x] = around[0];
    }
  }
}

/** Both pictures of the ground each owner holds. Empty rows without any ground. */
export function guildPictures(ground: readonly (readonly string[])[]): GuildPictures {
  const owners = new Map<string, number>();
  ground.slice(0, OWNER_KEYS.length).forEach((cells, owner) => cells.forEach((cell) => owners.set(cell, owner)));
  if (!owners.size) return { wall: [], table: [] };
  const all = islands([...owners.keys()]);
  const resolution = getResolution(all[0].cells[0]);
  return {
    wall: draw(all, owners, ...PICTURES.wall, resolution),
    table: draw(all, owners, ...PICTURES.table, resolution),
  };
}
