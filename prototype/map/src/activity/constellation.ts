// An adventure as a constellation (design/places activity 01 to 05, M01). Pure: turns the player's own recorded route, or
// the shape of captured ground, into the drawn pixels of the campfire's sky. No map, place name or position is kept: only
// a shape that fills its box. Never call this with another player's data except a shared zone shape (D25).
import { cellToBoundary } from "h3-js";
import type { Trail } from "../adventure/trail";

/** The sky over the fire in drawn pixels of 3 pt (390 x 222 pt in the frame). */
export const SKY_WIDTH = 130;
export const SKY_ROWS = 74;
/** The route keeps clear of the header above, the fire below and the trees. */
const BOX = { left: 16, right: 113, top: 13, bottom: 10 };
/** More stars than this read as noise. */
const MAX_STARS = 22;

type Point = readonly [x: number, y: number];
export type Run = { x: number; y: number; w: number };
export type Star = { x: number; y: number; big: boolean };
/** One slice of the route in walking order, so the route can draw itself. */
export type Slice = { runs: Run[]; stars: Star[]; head: Point };
export type Constellation = { slices: Slice[]; fill: Run[] };
export type RouteLook = "confirmed" | "pending" | "refused";

const gap = ([ax, ay]: Point, [bx, by]: Point) => Math.hypot(ax - bx, ay - by);
function offLine(p: Point, a: Point, b: Point) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = dx * dx + dy * dy;
  // A loop starts and ends in the same place: measure from there.
  if (!length) return gap(p, a);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length));
  return gap(p, [a[0] + t * dx, a[1] + t * dy]);
}
/** Keeps the turns of a line and drops what lies within `tolerance` of it (Douglas-Peucker, without recursion). */
export function turns(line: readonly Point[], tolerance: number): Point[] {
  if (line.length < 3) return [...line];
  const keep = new Set([0, line.length - 1]);
  const open: [number, number][] = [[0, line.length - 1]];
  for (let span = open.pop(); span; span = open.pop()) {
    const [from, to] = span;
    let far = -1;
    let most = tolerance;
    for (let i = from + 1; i < to; i++) {
      const off = offLine(line[i], line[from], line[to]);
      if (off > most) [far, most] = [i, off];
    }
    if (far < 0) continue;
    keep.add(far);
    open.push([from, far], [far, to]);
  }
  return line.filter((_, i) => keep.has(i));
}

/** Every drawn pixel from star to star. */
function pixels(stars: readonly Point[]): Point[] {
  const out: Point[] = [];
  for (let i = 1; i < stars.length; i++) {
    const [[x0, y0], [x1, y1]] = [stars[i - 1], stars[i]];
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let k = 0; k < n; k++) out.push([Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n)]);
  }
  const last = stars.at(-1);
  return last ? [...out, last] : out;
}
/** Neighbouring pixels of one row as one piece, which is one view instead of many. */
function toRuns(points: readonly Point[]): Run[] {
  const out: Run[] = [];
  for (const [x, y] of points) {
    const run = out.at(-1);
    if (run && run.y === y && x === run.x + run.w) run.w++;
    else if (run && run.y === y && x === run.x - 1) [run.x, run.w] = [x, run.w + 1];
    else if (!run || run.y !== y || x < run.x || x >= run.x + run.w) out.push({ x, y, w: 1 });
  }
  return out;
}

const inside = (x: number, y: number, ring: readonly Point[]) => {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[xi, yi], [xj, yj]] = [ring[i], ring[j]];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) odd = !odd;
  }
  return odd;
};

/**
 * The recorded route in the sky, or null when this phone has none. `captured` fills the loop only where it took ground.
 * `rows` is lower than SKY_ROWS on a short phone. Segments are never joined, so a pause or a lost signal stays a gap.
 */
export function constellation(trail: Trail, look: RouteLook, captured: readonly string[] = [], { rows = SKY_ROWS, slices = 12 } = {}): Constellation | null {
  const all = trail.flat();
  if (!all.length) return null;
  const scale = Math.cos((all[0].latitude * Math.PI) / 180);
  // A route across the date line continues instead of jumping around the world.
  const lng0 = all[0].longitude;
  const east = (longitude: number) => (((((longitude - lng0 + 180) % 360) + 360) % 360) - 180) * scale;
  let [w, e, s, n] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const { latitude, longitude } of all) {
    const x = east(longitude);
    [w, e, s, n] = [Math.min(w, x), Math.max(e, x), Math.min(s, latitude), Math.max(n, latitude)];
  }
  const height = rows - BOX.top - BOX.bottom;
  const size = Math.max((e - w) / (BOX.right - BOX.left), (n - s) / height) || 1;
  const place = (latitude: number, longitude: number): Point => [
    (BOX.left + BOX.right) / 2 + (east(longitude) - (w + e) / 2) / size,
    BOX.top + height / 2 - (latitude - (n + s) / 2) / size,
  ];

  const lines = trail.filter((line) => line.length).map((line) => line.map((p) => place(p.latitude, p.longitude)));
  let tolerance = 1.6;
  let stars = lines.map((line) => turns(line, tolerance));
  while (stars.flat().length > MAX_STARS && tolerance < 40) {
    tolerance *= 1.3;
    stars = lines.map((line) => turns(line, tolerance));
  }
  const drawn = stars.map((line) => line.map(([x, y]): Point => [Math.round(x), Math.round(y)]));

  const dashed = look !== "confirmed";
  const path = drawn.flatMap((line) => {
    const px = pixels(line);
    const at = new Set(line.map(([x, y]) => `${x},${y}`));
    return px.map((point, i) => ({ point, star: at.has(`${point[0]},${point[1]}`), line: i, last: i === px.length - 1 }));
  });
  const out: Slice[] = [];
  const step = Math.max(1, Math.ceil(path.length / slices));
  let count = 0;
  for (let from = 0; from < path.length; from += step) {
    const part = path.slice(from, from + step);
    const shown = part.filter(({ line }, i) => {
      const share = (from + i) / path.length;
      // A refused route is broken: part of it is missing (design/places activity 04).
      return !dashed || (line % 4 < 2 && !(look === "refused" && share > 0.55 && share < 0.68));
    });
    out.push({
      runs: toRuns(shown.map(({ point }) => point)),
      stars: part.filter(({ star }) => star).map(({ point: [x, y] }) => ({ x, y, big: !dashed && count++ % 2 === 0 })),
      head: part[part.length - 1].point,
    });
  }

  const fill: Run[] = [];
  if (look === "confirmed" && captured.length) {
    const ring = lines.flat();
    // A cell belongs to a loop by its centre, so its corners may lie outside: widen each cell, then keep only the inside.
    const ground = new Set<number>();
    for (const cell of captured) {
      const corners = cellToBoundary(cell).map(([lat, lng]) => place(lat, lng));
      const [cx, cy] = [0, 1].map((k) => corners.reduce((sum, c) => sum + c[k], 0) / corners.length);
      const wide = corners.map(([x, y]): Point => [cx + (x - cx) * 1.7, cy + (y - cy) * 1.7]);
      const [x0, x1] = [Math.min(...wide.map(([x]) => x)), Math.max(...wide.map(([x]) => x))];
      const [y0, y1] = [Math.min(...wide.map(([, y]) => y)), Math.max(...wide.map(([, y]) => y))];
      for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(rows - 1, y1); y++)
        for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(SKY_WIDTH - 1, x1); x++) {
          // A loop smaller than a cell still gets its ground.
          if (!ground.has(y * SKY_WIDTH + x) && inside(x + 0.5, y + 0.5, wide)) ground.add(y * SKY_WIDTH + x);
        }
    }
    for (let y = 0; y < rows; y++)
      fill.push(...toRuns(Array.from({ length: SKY_WIDTH }, (_, x): Point => [x, y]).filter(([x]) => ground.has(y * SKY_WIDTH + x) && inside(x + 0.01, y + 0.01, ring))));
  }
  return { slices: out, fill };
}

export type Zone = { width: number; height: number; fill: Run[]; edge: Run[]; stars: Point[] };
/** A captured zone as ground in the sky (or beside a row): its shape and outline, with a few stars in it. Null when empty. */
export function zoneInStars(rows: readonly (readonly boolean[])[], maxWidth: number, maxHeight: number, maxCell = 4): Zone | null {
  const on = rows.flatMap((row, y) => row.flatMap((filled, x) => (filled ? [[x, y]] : [])));
  if (!on.length) return null;
  const [xs, ys] = [on.map(([x]) => x), on.map(([, y]) => y)];
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [columns, lines] = [Math.max(...xs) - left + 1, Math.max(...ys) - top + 1];
  const cell = Math.max(1, Math.min(maxCell, Math.floor(maxWidth / columns), Math.floor(maxHeight / lines)));
  const [width, height] = [columns * cell, lines * cell];
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && rows[top + Math.floor(y / cell)][left + Math.floor(x / cell)];
  const [fill, edge, stars]: [Point[], Point[], Point[]] = [[], [], []];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (!at(x, y)) continue;
      if (at(x - 1, y) && at(x + 1, y) && at(x, y - 1) && at(x, y + 1)) {
        fill.push([x, y]);
        // The same shape always has the same stars.
        if (((x * 73_856_093) ^ (y * 19_349_663)) % 29 === 0) stars.push([x, y]);
      } else edge.push([x, y]);
    }
  return { width, height, fill: toRuns(fill), edge: toRuns(edge), stars };
}
