// The character on the map with what moves on it: whole frames of 27 x 23 cells, with room for wings, a cape and rain
// round the 13 x 15 sprite. Pure; no react-native.
import { equippedGrid } from "../competition/art.ts";
import { movingPieces, type Avatar, type Runs } from "./character.ts";

export const MAP_FRAME = { width: 27, height: 23, x: 6, y: 7 } as const;
const STEP_MS = 200;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** One loop of everything worn, in steps of `step` ms; a single still frame when nothing moves or `still`. */
export function mapFrames(avatar: Avatar, step = STEP_MS, still = false): { frames: string[][][]; ms: number } {
  const pieces = movingPieces(avatar);
  const loop = pieces.reduce((ms, piece) => { const own = piece.ms * piece.frames; return (ms * own) / gcd(ms, own); }, step);
  const count = still ? 1 : loop / step;
  const frames = Array.from({ length: count }, (_, n) => {
    const at = pieces.map((piece) => (still ? piece.still : Math.floor((n * step) / piece.ms) % piece.frames));
    const grid = Array.from({ length: MAP_FRAME.height }, () => Array<string>(MAP_FRAME.width).fill("."));
    const paint = (runs: Runs = []) => {
      for (const [x, y, keys] of runs) [...keys].forEach((key, i) => (grid[y + MAP_FRAME.y + 1][x + MAP_FRAME.x + 1 + i] = key));
    };
    pieces.forEach((piece, i) => paint(piece.map.back?.[at[i]]));
    // The shirt and the shoes keep the same time.
    const cloth = pieces.findIndex((piece) => piece.mini || piece.body);
    equippedGrid(avatar, true, cloth < 0 ? undefined : at[cloth]).forEach((row, y) =>
      row.forEach((key, x) => { if (key !== "." && x + MAP_FRAME.x < MAP_FRAME.width) grid[y + MAP_FRAME.y][x + MAP_FRAME.x] = key; }));
    pieces.forEach((piece, i) => paint(piece.map.front?.[at[i]]));
    return grid;
  });
  return { frames, ms: step };
}
