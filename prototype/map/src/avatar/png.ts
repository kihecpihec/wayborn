// Minimal PNG writer for the composed character sprites: 8-bit indexed colour, transparent index 0, stored (uncompressed)
// deflate blocks. Pure TypeScript with no native module, so it ships over the air. Small sprites only (a few hundred
// pixels square), so compression is not worth the code.

const TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function adler32(bytes: Uint8Array): number {
  let a = 1;
  let b = 0;
  for (let i = 0; i < bytes.length; i++) {
    a = (a + bytes[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];

function chunk(type: string, data: Uint8Array | number[]): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  out.set(u32(data.length), 0);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  out.set(u32(crc32(out.subarray(4, 8 + data.length))), 8 + data.length);
  return out;
}

/** Stored deflate stream (zlib header, blocks of at most 65,535 bytes, Adler-32). */
function zlibStored(raw: Uint8Array): Uint8Array {
  const blocks = Math.max(1, Math.ceil(raw.length / 65535));
  const out = new Uint8Array(2 + raw.length + blocks * 5 + 4);
  let at = 0;
  out[at++] = 0x78;
  out[at++] = 0x01;
  for (let b = 0; b < blocks; b++) {
    const start = b * 65535;
    const length = Math.min(65535, raw.length - start);
    out[at++] = b === blocks - 1 ? 1 : 0;
    out[at++] = length & 255;
    out[at++] = length >>> 8;
    out[at++] = ~length & 255;
    out[at++] = (~length >>> 8) & 255;
    out.set(raw.subarray(start, start + length), at);
    at += length;
  }
  out.set(u32(adler32(raw)), at);
  return out;
}

export type Rgb = readonly [number, number, number];

/** PNG bytes for a grid of palette keys ("." or an unknown key is transparent), each cell drawn `scale` pixels square. */
export function encodePng(grid: readonly (readonly string[])[], palette: Readonly<Record<string, Rgb | undefined>>, scale: number): Uint8Array {
  const rows = grid.length;
  const columns = grid[0]?.length ?? 0;
  const width = columns * scale;
  const height = rows * scale;
  const keys: string[] = [];
  const index = new Map<string, number>();
  const indexOf = (key: string) => {
    if (!palette[key]) return 0;
    let at = index.get(key);
    if (at === undefined) {
      keys.push(key);
      at = keys.length; // 0 is transparent
      index.set(key, at);
    }
    return at;
  };
  const raw = new Uint8Array(height * (width + 1));
  let at = 0;
  for (let j = 0; j < rows; j++) {
    const line = new Uint8Array(width + 1);
    for (let i = 0; i < columns; i++) line.fill(indexOf(grid[j][i]), 1 + i * scale, 1 + (i + 1) * scale);
    for (let y = 0; y < scale; y++) {
      raw.set(line, at);
      at += width + 1;
    }
  }
  const plte = [0, 0, 0, ...keys.flatMap((key) => Array.from(palette[key]!))];
  const trns = [0];
  const parts = [
    Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", [...u32(width), ...u32(height), 8, 3, 0, 0, 0]),
    chunk("PLTE", plte),
    chunk("tRNS", trns),
    chunk("IDAT", zlibStored(raw)),
    chunk("IEND", []),
  ];
  const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
export function base64(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    out += i + 1 < bytes.length ? B64[(n >> 6) & 63] : "=";
    out += i + 2 < bytes.length ? B64[n & 63] : "=";
  }
  return out;
}

export const pngDataUri = (...args: Parameters<typeof encodePng>) => `data:image/png;base64,${base64(encodePng(...args))}`;
