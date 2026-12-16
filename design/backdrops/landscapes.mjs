// Original pixel masters for the OpenPencil showcase. No external dependencies.
// node landscapes.mjs <working directory> writes only design resources.
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync, crc32 } from "node:zlib";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
const dir = fileURLToPath(new URL("./art/", import.meta.url));
const work = resolve(process.argv[2] || ".");
mkdirSync(dir, { recursive: true });
mkdirSync(work, { recursive: true });
const W = 160,
  H = 100;
let seed, plane, layers;
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const int = (n) => Math.floor(rand() * n);
function layer(name) {
  plane = Array(W * H).fill(null);
  layers.push({ name, plane });
  return plane;
}
function box(x, y, w, h, c) {
  x = Math.round(x);
  y = Math.round(y);
  w = Math.round(w);
  h = Math.round(h);
  for (let j = Math.max(0, y); j < Math.min(H, y + h); j++)
    for (let i = Math.max(0, x); i < Math.min(W, x + w); i++)
      plane[j * W + i] = c;
}
const dot = (x, y, c) => box(x, y, 1, 1, c);
function line(x, y, u, v, c, r = 1) {
  const n = Math.max(Math.abs(u - x), Math.abs(v - y), 1);
  for (let i = 0; i <= n; i++)
    box(x + ((u - x) * i) / n, y + ((v - y) * i) / n, r, r, c);
}
function oval(x, y, rx, ry, c) {
  for (let i = -ry; i <= ry; i++) {
    const half = Math.floor(rx * Math.sqrt(1 - (i * i) / (ry + 0.36) ** 2));
    box(x - half, y + i, half * 2 + 1, 1, c);
  }
}
function mix(a, b, t) {
  return [0, 2, 4]
    .map((i) =>
      Math.round(
        parseInt(a.slice(i, i + 2), 16) * (1 - t) +
          parseInt(b.slice(i, i + 2), 16) * t,
      )
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
}
function gradient(y, end, colors, n = 4) {
  for (let k = y; k < end; k += n) {
    const t = ((k - y) / (end - y)) * (colors.length - 1),
      i = Math.floor(t);
    box(0, k, W, Math.min(n, end - k), mix(colors[i], colors[i + 1], t - i));
  }
}
function contour(points, x) {
  let i = 1;
  while (i < points.length - 1 && x > points[i][0]) i++;
  const [a, b] = points[i - 1],
    [u, v] = points[i];
  return b + ((x - a) * (v - b)) / (u - a);
}
function hill(points, c, texture = 0, edge = null) {
  let d = 0;
  for (let x = 0; x < W; x++) {
    if (x % 2 === 0) d = (rand() - 0.5) * texture;
    const y = Math.round(contour(points, x) + d);
    box(x, y, 1, 100, c);
    if (edge) box(x, y, 1, 2 + int(2), edge);
  }
}
function peak(x, y, r, shade, lit, snow) {
  for (let i = -r; i <= r; i++) {
    let h = Math.round(
      y +
        Math.abs(i) * 0.78 +
        Math.sin(i * 0.68) * 1.3 +
        Math.sin(i * 0.32) * 1.4,
    );
    const split = y + Math.abs(i) * 1.9 + Math.sin(i * 0.4) * 4;
    box(x + i, h, 1, 65, shade);
    if (i < 1) box(x + i, h, 1, Math.max(1, split - h), lit);
    if (snow && h < y + 12 + Math.sin(i * 0.93) * 2)
      box(
        x + i,
        h,
        1,
        Math.min(11, Math.round((y + 14 - h) * (i > 0 ? 0.27 : 0.62))),
        snow,
      );
  }
}
function pine(x, y, h, dark, light, snow) {
  box(x - 1, y - h, 2, h, dark);
  for (let i = 1; i <= 5; i++) {
    let top = y - h + Math.round((i - 1) * h * 0.135),
      height = Math.ceil(h * 0.28),
      w = Math.ceil((i + 1) * h * 0.031);
    for (let j = 0; j < height; j++) {
      let a = Math.floor((j / height) * w + 0.3);
      box(x - a, top + j, 2 * a + 1, 1, dark);
      if (j > 1) box(x - a, top + j, Math.ceil(a * 0.66), 1, light);
      if (snow && j > 0 && j < height * 0.82)
        box(x - a, top + j, Math.max(1, Math.ceil(a * 0.66)), 1, snow);
    }
  }
}
function crown(x, y, r, shadow, mid, high) {
  for (let i = 0; i < 12; i++) {
    let a = x + int(2 * r) - r,
      b = y + int(r) - r / 2,
      t = 2 + int(r * 0.52);
    oval(a, b, t, Math.ceil(t * 0.8), shadow);
    oval(a - 1, b - 2, t, Math.ceil(t * 0.7), mid);
    box(a - t + 1, b - Math.ceil(t * 0.7) - 1, t, 1, high);
    box(a - t, b - Math.ceil(t * 0.7), t, 1, high);
  }
}
function bank(x, y, w, a, b, c) {
  box(x - w, y, w * 2, 2, a);
  for (let i = 0; i < w / 3; i++) {
    let u = x + int(w * 2) - w,
      r = 2 + int(6);
    oval(u, y - int(3), r, 1 + int(2), b);
    box(u - r + 1, y - 3 - int(3), r + 1, 1, c);
  }
}
function cloud(x, y, w, sun, low) {
  for (let i = 0; i < 5; i++) {
    let u = x + Math.floor((w * i) / 5),
      r = Math.floor(((0.5 + rand()) * w) / 5),
      h = 1 + int(5);
    box(u - r, y - h, r * 2, h, low);
    box(u - r + 2, y - h - 1, r * 2 - 4, 2, low);
  }
  box(x - w / 3, y, w * 1.35, 1, sun);
  box(x + w * 0.75, y + 2, w / 2, 1, sun);
}
function disc(x, y, r, white, halo) {
  oval(x, y, r + 4, r + 4, halo);
  oval(x, y, r + 1, r + 1, mix(white, halo, 0.5));
  oval(x, y, r, r, white);
}
function stars(n, c) {
  for (let i = 0; i < n; i++) {
    let x = int(160),
      y = int(41);
    dot(x, y, c);
    if (i % 11 === 0) {
      box(x - 1, y, 3, 1, c);
      box(x, y - 1, 1, 3, c);
    }
  }
}
function water(y, cols, shine, reflection) {
  gradient(y, 88, cols, 3);
  for (let i = 0; i < 65; i++)
    box(int(160), y + int(87 - y), 2 + int(13), 1, shine);
  for (let j = 0; j < 20; j++)
    box(reflection - 6 + int(10), y + int(22), 3 + int(9), 1, cols[0]);
}
function birds(x, y, c) {
  for (let [i, j] of [
    [0, 0],
    [7, 4],
    [12, -3],
  ]) {
    box(x + i - 2, y + j, 2, 1, c);
    dot(x + i, y + j + 1, c);
    box(x + i + 1, y + j, 2, 1, c);
  }
}
function lamp(x, y, dark, glow) {
  box(x, y - 17, 2, 17, dark);
  box(x - 2, y - 19, 6, 7, dark);
  box(x - 1, y - 18, 4, 5, glow);
  box(x - 3, y - 20, 8, 2, dark);
  box(x - 1, y - 22, 4, 2, dark);
}
function house(x, y, w, h, wall, roof, gold) {
  box(x, y - h, w, h, wall);
  for (let i = 0; i < w * 0.55; i++)
    box(x - 2 + i, y - h - i - 1, w + 4 - i * 2, 2, roof);
  box(x + 2, y - h + 2, 2, 3, gold);
  box(x + w - 4, y - h + 2, 2, 3, gold);
  box(x + w / 2 - 1, y - 4, 3, 4, roof);
}
function dusk() {
  layer("Apricot sky");
  gradient(
    0,
    100,
    ["384a92", "8875ba", "ed92a2", "ffc77c", "ffe2a1", "ec9480"],
    3,
  );
  disc(116, 34, 10, "fff6c4", "ffbd7d");
  cloud(10, 21, 34, "fed0a3", "b783ae");
  cloud(132, 27, 29, "ffdda0", "ffab94");
  cloud(98, 39, 23, "ffe1a0", "ffc484");
  birds(44, 30, "564d86");
  layer("Alpenglow");
  peak(142, 35, 52, "906096", "cb7a91", "ffce98");
  peak(36, 29, 53, "865d90", "b877a4", "ffbe99");
  peak(7, 38, 38, "655481", "896093", "ed9b95");
  hill(
    [
      [0, 44],
      [23, 57],
      [50, 53],
      [88, 70],
      [126, 52],
      [160, 43],
    ],
    "514b79",
    3,
  );
  layer("Observatory and lake");
  water(65, ["ed9c89", "a97590", "524772"], "bb7b8b", 114);
  hill(
    [
      [0, 50],
      [27, 54],
      [59, 73],
      [71, 79],
      [106, 78],
      [140, 59],
      [160, 53],
    ],
    "38416b",
    2,
  );
  for (let i = 0; i < 24; i++) {
    let x = int(38);
    pine(x, 56 + x * 0.49, 6 + int(10), "38416b", "48436e");
  }
  box(25, 35, 10, 23, "34365d");
  box(25, 36, 3, 18, "b36c7c");
  box(23, 35, 14, 2, "43345d");
  for (let j = 0; j < 10; j++)
    box(23 + j * 0.65, 34 - j, 14 - j * 1.4, 1, "36365c");
  box(30, 18, 1, 9, "383453");
  box(31, 18, 7, 3, "ffb949");
  box(31, 21, 4, 1, "ed8266");
  for (let j of [39, 46]) {
    box(29, j, 2, 3, "ffd687");
    box(32, j, 1, 3, "e9976e");
  }
  house(34, 58, 9, 7, "513e69", "2c3158", "ffcf76");
  for (let i = 0; i < 13; i++)
    pine(129 + int(33), 68, 9 + int(17), "273358", "3e4166");
  layer("Evergreens");
  for (let [x, h] of [
    [2, 64],
    [14, 42],
    [23, 26],
    [34, 21],
    [128, 23],
    [145, 49],
    [156, 62],
    [137, 33],
  ])
    pine(x, 82, h, "172947", "263955");
}
function coast() {
  layer("Blue hour");
  gradient(0, 100, ["111c48", "253b74", "45649b", "79b8ca", "7396be"], 3);
  stars(43, "a2cff3");
  disc(38, 25, 11, "fff3cf", "5e80b1");
  cloud(7, 32, 28, "a5bedd", "6f94bf");
  cloud(100, 18, 35, "6b84b1", "455d94");
  layer("Sea stacks");
  hill(
    [
      [0, 58],
      [27, 46],
      [40, 56],
      [68, 51],
      [101, 63],
      [149, 42],
      [160, 48],
    ],
    "3b5781",
    4,
  );
  water(61, ["85c7db", "3974a2", "172f5c"], "437faa", 39);
  layer("Lighthouse");
  hill(
    [
      [0, 45],
      [8, 51],
      [19, 56],
      [23, 68],
      [41, 75],
      [79, 89],
      [105, 70],
      [116, 56],
      [138, 51],
      [160, 37],
    ],
    "1b3054",
    3,
  );
  for (let i = 0; i < 27; i++)
    box(
      123 - i * 0.09,
      53 - i,
      12 - i * 0.18,
      1,
      i % 12 >= 6 ? "bd726b" : "e6c6a9",
    );
  box(130, 27, 4, 26, "674766");
  box(121, 27, 15, 2, "142a50");
  box(123, 19, 11, 8, "152748");
  box(125, 20, 7, 6, "ffd783");
  box(126, 21, 3, 4, "fff4ba");
  box(122, 18, 13, 2, "102142");
  box(124, 16, 9, 2, "142549");
  box(127, 12, 2, 5, "1e2949");
  box(126, 34, 2, 3, "163058");
  box(126, 44, 2, 4, "173059");
  house(135, 54, 12, 8, "354265", "112343", "ffc96e");
  for (let j = 0; j < 7; j++) box(112 + int(33), 56 + int(6), 3, 1, "dfac66");
  layer("Rock pools");
  for (let [x, y, w] of [
    [10, 73, 28],
    [148, 72, 29],
    [26, 80, 30],
    [122, 83, 15],
  ])
    bank(x, y, w, "102442", "172e52", "37516d");
  pine(4, 70, 53, "102242", "1a355a");
  pine(14, 72, 32, "14294a", "214066");
  pine(156, 66, 35, "112844", "203557");
}
function polar() {
  layer("Polar night");
  gradient(0, 100, ["101738", "1d366a", "3a7895", "a9eed9", "a8cbe2"], 3);
  for (let x = 0; x < W; x++) {
    let y = Math.round(9 + 7 * Math.sin(x / 22) + 4 * Math.cos(x / 13));
    for (let i = 0; i < 17; i++)
      box(
        x,
        y + i,
        1,
        1,
        mix(
          "203768",
          "70efc6",
          Math.pow(i / 17, 2) *
            (0.66 + 0.26 * Math.cos(x / 17) + int(3) * 0.035),
        ),
      );
    box(x, y + 17, 1, 1, "80f4cc");
    for (let j = 1; j < 6; j++)
      dot(x, y + 17 + j, mix("426991", "63c8b7", (6 - j) / 6));
  }
  stars(55, "d1f6fc");
  layer("Ice peaks");
  peak(118, 33, 51, "486596", "73b5c7", "d5fffa");
  peak(145, 26, 38, "334e83", "5c9ab4", "bcf1f0");
  peak(26, 35, 51, "3b588b", "7ab7ce", "dafff7");
  hill(
    [
      [0, 57],
      [40, 50],
      [69, 69],
      [113, 59],
      [160, 48],
    ],
    "2c4976",
    3,
  );
  water(68, ["82c8da", "466f9b", "273566"], "5c99b1", 112);
  layer("Snowbound lodge");
  for (let i = 0; i < 13; i++) {
    let x = int(46);
    pine(x, 71, 8 + int(12), "263a67", "365983", "a9dcec");
  }
  house(27, 71, 19, 11, "6e4964", "1a3055", "ffcc66");
  line(25, 60, 36, 49, "b5e3f0", 2);
  line(37, 49, 47, 59, "699fc6", 2);
  box(30, 49, 3, 7, "303153");
  box(35, 63, 4, 7, "f3a55d");
  layer("Frosted firs");
  for (let [x, h] of [
    [2, 65],
    [14, 49],
    [23, 28],
    [143, 44],
    [154, 73],
    [129, 37],
    [119, 25],
  ])
    pine(x, 84, h, "112747", "225071", "83c8d8");
}
function garden() {
  layer("Spring haze");
  gradient(0, 100, ["7183b9", "a8b7d7", "ffcfce", "ffe7bb", "9ec6b6"], 4);
  disc(56, 40, 9, "fff3d4", "ffd7c2");
  cloud(82, 36, 47, "ffefda", "f4cbd0");
  birds(90, 22, "6d6896");
  layer("Garden roofs");
  peak(114, 29, 60, "968db6", "c4b0cd", "ffdfdd");
  hill(
    [
      [0, 40],
      [33, 51],
      [75, 62],
      [130, 43],
      [160, 46],
    ],
    "797da3",
    4,
  );
  for (let j = 0; j < 3; j++) {
    let y = 37 + j * 10;
    box(121 - j, y, 10 + j * 2, 12, "7a4364");
    for (let i = 0; i < 4; i++)
      box(115 - j + i * 2, y + 2 - i, 22 + j * 2 - i * 4, 2, "433960");
    box(114 - j, y, 2, 2, "433960");
    box(136 + j, y, 2, 2, "433960");
    box(123, y + 4, 2, 4, "ffdd98");
    box(127, y + 4, 2, 4, "ffc996");
  }
  box(125, 27, 1, 10, "40395c");
  water(65, ["edb8cc", "ab86ab", "696797"], "d2abba", 48);
  layer("Lacquered bridge");
  for (let x = 0; x < 160; x++) {
    let y = Math.round(57 + (x - 78) ** 2 / 340);
    box(x, y, 1, 4, "883d55");
    box(x, y, 1, 1, "f47765");
    box(x, y - 6, 1, 1, "c4515a");
    if (x % 7 === 0) box(x, y - 8, 2, 9, "9a3651");
  }
  for (let x of [6, 20, 141, 152])
    crown(x, 67, 13, "264762", "38716f", "78a681");
  layer("Flowering cherry");
  for (let side of [0, 1]) {
    const X = (x) => (side ? 159 - x : x);
    line(X(5), 85, X(13), 40, "342444", 6);
    line(X(13), 46, X(40), 19, "342444", 4);
    line(X(9), 58, X(34), 46, "402845", 3);
    line(X(17), 36, X(1), 15, "342444", 3);
    for (let [x, y, r] of [
      [5, 32, 14],
      [19, 19, 14],
      [40, 14, 13],
      [25, 37, 8],
      [6, 9, 16],
      [53, 3, 9],
      [38, 41, 7],
    ]) {
      crown(X(x), y + side * 3, r, "8e406b", "da6b8a", "ffafad");
      crown(X(x), y - 6 + side * 3, r - 1, "b44d76", "f78ea1", "ffd2c5");
    }
  }
  lamp(32, 81, "4a2940", "ffe4a0");
  lamp(129, 81, "4a2940", "ffe4a0");
}
function amber() {
  layer("Harvest light");
  gradient(0, 100, ["467eac", "80b6c7", "ffdc98", "ffe3a2", "f2af60"], 3);
  cloud(15, 26, 34, "fff3cb", "ffdbaf");
  cloud(114, 21, 48, "fff5ca", "ffe2b8");
  cloud(77, 35, 23, "ffe1a3", "fff5cc");
  birds(46, 17, "585175");
  layer("Rolling hills");
  hill(
    [
      [0, 46],
      [41, 36],
      [72, 53],
      [88, 49],
      [121, 36],
      [160, 46],
    ],
    "aa8791",
    2,
  );
  hill(
    [
      [0, 65],
      [48, 52],
      [85, 60],
      [131, 45],
      [160, 43],
    ],
    "bb804e",
    2,
    "ffbc5f",
  );
  hill(
    [
      [0, 48],
      [38, 57],
      [68, 70],
      [114, 66],
      [160, 43],
    ],
    "967047",
    2,
    "dab454",
  );
  for (let j = 0; j < 4; j++)
    line(89, 64 + 4 * j, 159, 47 + 6 * j, "ffd56c", 2);
  layer("Windmill");
  for (let i = 0; i < 29; i++)
    box(26 + i * 0.14, 57 - i, 18 - i * 0.28, 1, "f4c887");
  box(38, 30, 5, 28, "b26246");
  for (let i = 0; i < 11; i++) box(24 + i, 31 - i, 22 - 2 * i, 1, "763646");
  box(32, 49, 5, 9, "683542");
  box(33, 39, 3, 4, "69424b");
  for (let [u, v] of [
    [-19, -12],
    [12, -19],
    [19, 12],
    [-12, 19],
  ]) {
    line(34, 31, 34 + u, 31 + v, "563345", 2);
    for (let i = 1; i < 5; i++)
      line(
        34 + Math.round(0.4 * u) - Math.round((i * v) / 20),
        31 + Math.round(0.4 * v) + Math.round((i * u) / 20),
        34 + u - Math.round((i * v) / 20),
        31 + v + Math.round((i * u) / 20),
        i === 4 ? "a05240" : "fff0bb",
      );
  }
  oval(35, 32, 3, 3, "733848");
  oval(34, 31, 1, 1, "ffc967");
  house(116, 66, 12, 8, "f9c578", "7b3845", "ffefae");
  house(128, 68, 16, 10, "ffe59a", "9e4735", "f99850");
  layer("Orchard");
  for (let [x, y, r] of [
    [5, 54, 10],
    [19, 67, 12],
    [46, 67, 9],
    [145, 52, 10],
    [158, 38, 19],
    [129, 71, 7],
  ]) {
    line(x, 87, x - 3, y, "59333c", 4);
    crown(x, y, r, "8f3433", "cd562a", "ff9834");
    crown(x - 3, y - 6, r - 2, "ad402a", "ef8228", "ffd354");
  }
  for (let x of [1, 11, 21, 31, 41, 121, 131, 141, 151])
    box(x, 71, 3, 13, "59383b");
  for (let y of [74, 79]) {
    box(0, y, 44, 2, "71412f");
    box(119, y, 41, 2, "71412f");
  }
}
function grotto() {
  layer("Cavern light");
  gradient(0, 100, ["261953", "384181", "2b999f", "80ebd7", "1f7897"], 3);
  for (let x of [19, 28, 58, 66, 113, 139]) line(x, 0, x - 19, 66, "3a6e99", 3);
  layer("Twin falls");
  for (let x of [33, 111]) {
    let w = x < 50 ? 22 : 14;
    box(x, 29, w, 43, "46b4c8");
    for (let i = 0; i < w; i += 3)
      box(x + i, 28, 1 + int(3), 42, i % 2 ? "77d8dc" : "aeffff");
    bank(x + 8, 31, 18, "192450", "25486b", "36af9d");
    bank(x + 8, 72, 17, "4ab2bd", "8ae3df", "dafffa");
  }
  water(74, ["7be7e0", "257691", "1c315f"], "52b8b8", 45);
  layer("Stone arch");
  for (let x = 0; x < W; x++) {
    let d = Math.abs(80 - x) / 80,
      y = Math.floor(5 + 64 * d ** 4 + 3 * Math.sin(x / 6) + int(3));
    box(x, 0, 1, y + 12, "263667");
    box(x, 0, 1, y + 4, "201b47");
    box(x, 0, 1, y - 2, "110f2b");
    if (x % 4 === 0) box(x, y, 2, int(14), "201b47");
  }
  for (let x of [13, 20, 30, 124, 145])
    for (let i = 0; i < 5; i++) {
      let h = 8 + int(40),
        u = x + int(10);
      line(u, 0, u, h, "143846");
      for (let j = 4; j < h; j += 5) box(u - 1 + int(3), j, 2, 3, "268174");
    }
  layer("Amethyst clusters");
  for (let [x, y, h] of [
    [4, 85, 41],
    [15, 84, 24],
    [26, 86, 16],
    [132, 85, 19],
    [142, 84, 36],
    [155, 86, 26],
    [116, 83, 10],
  ]) {
    let w = Math.round(h * 0.21);
    for (let i = 0; i < h; i++) {
      let u = Math.floor(x + (y - i) * 0.08 - 6),
        r = Math.min(w, Math.round((h - i) * 0.59));
      box(u - r, y - i, 2 * r + 1, 1, i > h * 0.55 ? "9356e1" : "5a3aa4");
      box(u - r, y - i, r, 1, i > h * 0.7 ? "f8adff" : "ba7eff");
      box(u - r, y - i, 1, 1, "ffe2ff");
    }
  }
}
const scenes = [
  [
    "sunward",
    "Sunward Vale",
    dusk,
    "1b293e 344b48 688153 e7b765 99644e f0a962 ffdf82",
  ],
  [
    "beacon",
    "Beacon Bay",
    coast,
    "101b36 20365a 296076 7eb8c2 384768 6587a7 fff2b6",
  ],
  [
    "frost",
    "Frostveil",
    polar,
    "192746 385380 698eb3 d4f6ff 81aaca deeaf6 aff4e9",
  ],
  [
    "bloom",
    "Petal Crossing",
    garden,
    "24223d 414665 57807a f5abb3 9f7383 edb7a0 ffc5c8",
  ],
  [
    "harvest",
    "Honeywind Hill",
    amber,
    "492a3d 85503a b57435 f6bf4f be7947 ffd177 fff2a3",
  ],
  [
    "hollow",
    "Prism Hollow",
    grotto,
    "10142e 243055 166270 63d4bb 344572 4e9995 9cfff1",
  ],
];
function ground(palette) {
  let [night, shadow, grass, glint, earth, light, flower] = palette.split(" ");
  layer("Glade");
  hill(
    [
      [0, 74],
      [27, 78],
      [52, 81],
      [80, 79],
      [103, 81],
      [142, 77],
      [160, 72],
    ],
    shadow,
    3,
    grass,
  );
  for (let i = 0; i < 128; i++) {
    let x = int(160),
      y = 82 + int(18);
    box(x, y, 2 + int(8), 1, y > 93 ? night : grass);
  }
  for (let [rx, ry, c] of [
    [48, 9, night],
    [45, 8, earth],
    [42, 7, light],
    [39, 6, earth],
  ])
    oval(80, 87, rx, ry, c);
  for (let i = 0; i < 18; i++)
    box(53 + int(50), 84 + int(7), 2 + int(5), 1, light);

  layer("Wildflowers");
  for (let t = 0; t < 2; t++)
    for (let i = 0; i < 24; i++) {
      const x = t ? 159 - int(44) : int(44),
        y = 80 + int(24);
      oval(x, y, 3 + int(7), 2 + int(4), night);
      for (let j = 0; j < 4; j++) {
        let u = x + int(8) - 4,
          v = y - int(8);
        line(x, y, u, v, j % 2 ? shadow : grass);
        box(u, v, 2, 1, j === 2 ? glint : grass);
        if (i % 5 === 0 && j === 3) {
          box(u - 1, v - 1, 3, 1, flower);
          box(u, v - 2, 1, 3, flower);
          dot(u, v - 1, light);
        }
      }
    }
  for (let x = 0; x < 160; x += 3) box(x, 99 - int(3), 3, 5, night);
}
function breeze(index, frame) {
  const theta = (frame * Math.PI) / 6;
  const c = ["ffdf83", "fff6c1", "e2feff", "ffd1d1", "fff0b0", "b3fff2"][index];
  for (let j = 0; j < 10; j++) {
    const u = ((j * 31 + 12) % 46) + (j % 2 ? 108 : 4),
      v = (j * 17 + 10) % 54;
    const a = theta + j * 2.7;
    if (index === 1) {
      if (Math.sin(a) > 0.05)
        box(u + 3 * Math.sin(a), 64 + j * 2, 2 + int(4), 1, c);
    } else if (index === 3 || index === 2 || index === 4) {
      const y = (v + frame * 7) % 84;
      if (y > 7 && y < 79) {
        box(u + 4 * Math.sin(a), y, index === 2 ? 1 : 2, 1, c);
        if (index === 3) dot(u + 4 * Math.sin(a) + 1, y + 1, "ff99af");
      }
    } else if (Math.sin(a) > -0.55) {
      const x = u + 3 * Math.cos(a),
        y = 29 + v + 2 * Math.sin(a);
      if (Math.sin(a) > 0.8) {
        box(x - 1, y, 3, 1, c);
        box(x, y - 1, 1, 3, c);
      } else dot(x, y, c);
    }
  }
}
function png(path, pixels, w = W, h = H, scale = 1) {
  const u = (n) => {
    const b = Buffer.alloc(4);
    b.writeUInt32BE(n);
    return b;
  };
  const chunk = (s, b) => {
    const a = Buffer.concat([Buffer.from(s), b]);
    return Buffer.concat([u(b.length), a, u(crc32(a))]);
  };
  const raw = Buffer.alloc((1 + w * scale * 4) * h * scale);
  for (let y = 0; y < h * scale; y++)
    for (let x = 0; x < w * scale; x++) {
      const c = pixels[Math.floor(y / scale) * w + Math.floor(x / scale)];
      if (c)
        raw.writeUInt32BE(
          parseInt(c + "ff", 16),
          y * (1 + w * scale * 4) + x * 4 + 1,
        );
    }
  writeFileSync(
    path,
    Buffer.concat([
      Buffer.from("89504e470d0a1a0a", "hex"),
      chunk(
        "IHDR",
        Buffer.concat([
          u(w * scale),
          u(h * scale),
          Buffer.from([8, 6, 0, 0, 0]),
        ]),
      ),
      chunk("IDAT", deflateSync(raw, { level: 9 })),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
}
let serial = 0;
const id = () => "pixel" + ++serial;
function vector({ name, plane }) {
  const paths = new Map();
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W;) {
      const c = plane[y * W + x],
        start = x;
      while (x < W && plane[y * W + x] === c) x++;
      if (c)
        paths.set(
          c,
          (paths.get(c) || "") +
            "M" +
            start +
            " " +
            y +
            "h" +
            (x - start) +
            "v1H" +
            start +
            "Z",
        );
    }
  return {
    id: id(),
    type: "frame",
    layout: "none",
    name,
    width: 640,
    height: 400,
    x: 0,
    y: 0,
    children: [...paths].map(([color, geometry]) => ({
      type: "path",
      id: id(),
      name: name + " / #" + color,
      fill: "#" + color,
      x: 0,
      y: 0,
      width: 640,
      height: 400,
      viewBox: [0, 0, W, H],
      geometry,
    })),
  };
}
const boards = [],
  catalog = [];
for (const [i, [slug, name, paint, colors]] of scenes.entries()) {
  seed = 123 + i * 45;
  layers = [];
  paint();
  ground(colors);
  const main = Array.from({ length: W * H }, (_, k) =>
    layers.reduce((v, l) => l.plane[k] || v, null),
  );
  if (main.some((c) => !c || c.length !== 6)) throw Error(name);
  png(dir + slug + ".png", main);
  png(resolve(work, slug + "@4.png"), main, W, H, 4);
  const children = layers.map(vector);
  const shadow = layer("Contact shadow");
  oval(80, 87, 22, 3, colors.split(" ")[1]);
  png(dir + slug + "-shadow.png", shadow);
  children.push(vector(layers.at(-1)));
  png(
    resolve(work, slug + "-feet.png"),
    main.map((v, k) => shadow[k] || v),
    W,
    H,
    4,
  );
  boards.push({
    type: "frame",
    id: id(),
    name,
    layout: "none",
    x: (i % 2) * 680,
    y: Math.floor(i / 2) * 450,
    width: 640,
    height: 400,
    reusable: true,
    children,
  });
  // Keep terrain and feet registered when the host clips a card or reserves a rail for text.
  for (const [key, w, h, foot, center, subject] of JSON.parse(
    process.env.VIEWS || "[]",
  )) {
    const scale = Math.max(w / 160, h / 125);
    const width = Math.round(w / scale),
      height = Math.round(h / scale);
    const buf = [];
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const sx = Math.floor(x + (80 - center / scale)),
          sy = Math.floor(y + (87 - foot / scale));
        let a = Math.max(0, Math.min(159, sx)),
          b = Math.max(0, Math.min(99, sy));
        let c = main[b * 160 + a];
        if (sy < 0) c = main[74];
        if (sy >= 100) c = colors.split(" ")[0];
        if (sx < 0 || sx >= 160) c = "16243e";
        if (subject && shadow[b * 160 + a] && sx >= 0 && sx < 160)
          c = shadow[b * 160 + a];
        if (center < w * 0.4)
          c = mix(
            c,
            "12203a",
            Math.max(0, Math.min(0.92, (x - center / scale - 8) / 19)),
          );
        if (center > w * 0.6)
          c = mix(
            c,
            "12203a",
            Math.max(0, Math.min(0.92, (center / scale - x - 8) / 20)),
          );
        if (!subject) c = mix(c, "12203a", 0.26);
        buf.push(c);
      }
    png(resolve(work, slug + "-" + key + ".png"), buf, width, height, 5);
  }
  const strip = Array(12 * W * H).fill(null);
  for (let t = 0; t < 12; t++) {
    const wind = layer("Ambient " + t);
    breeze(i, t);
    wind.forEach(
      (c, k) => (strip[Math.floor(k / W) * 12 * W + t * W + (k % W)] = c),
    );
  }
  png(dir + slug + "-ambient.png", strip, W * 12, H);
  catalog.push({
    slug,
    name,
    frames: 12,
    frameMs: [440, 520, 520, 470, 500, 450][i],
    layers: children.map((n) => n.name),
  });
}
writeFileSync(
  resolve(work, "Landscapes.pen"),
  JSON.stringify({
    version: "2.26",
    children: [
      { id: id(), type: "page", name: "Wayborn · Backdrops", children: boards },
    ],
  }),
);
writeFileSync(dir + "catalog.json", JSON.stringify(catalog, null, 2) + "\n");
