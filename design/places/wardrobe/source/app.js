/* global WB, ART, CSS */
// The catalog as it is on the server (supabase/migrations). Who owns what, the progress and the coins are examples.
const it = (id, slot, name, how) => ({ id, slot, name, how });
const pay = (n) => ({ kind: "shop", price: n });
const goal = (title, now, max, coins, unit = "") => ({ kind: "goal", title, now, max, line: `${now.toLocaleString("en")} of ${max.toLocaleString("en")}${unit}.`, more: `Also brings ${coins} coins.`, go: "See achievement", to: "Opens Collection" });
const level = (n) => ({ kind: "level", level: n, title: `Reach level ${n}`, now: 18360, max: 50 * n * (n - 1), line: `You’re level 19. ${(50 * n * (n - 1) - 18360).toLocaleString("en")} XP to go.`, more: "", go: "See level rewards", to: "Opens Level rewards" });
const DAYS = { loopkeeper: 14, pathfinder: 12, wayfarer: 7 };
const path = (p) => { const n = p[0].toUpperCase() + p.slice(1); return { kind: "path", path: p, title: `Collect 20 ${n} days`, now: DAYS[p], max: 20, line: `${DAYS[p]} of 20 days.`, more: "", go: `See ${n}`, to: `Opens ${n} in Goals` }; };
const own = { kind: "own" };
/** Only a shadow until it is yours. Nothing says what it is or where it is from, there is only a hint. */
const hint = (line) => ({ kind: "secret", line });
const CATALOG = [
  it("none", "head", "No hat", own), it("gold_cap", "head", "Gold cap", own), it("headscarf", "head", "Headscarf", own), it("straw_hat", "head", "Straw hat", own), it("ranger_hat", "head", "Ranger hat", own), it("ridgeline_hat", "head", "Ridgeline hat", own),
  it("flower_crown", "head", "Flower crown", pay(100)), it("star_beanie", "head", "Star beanie", pay(120)), it("goggle_cap", "head", "Goggle cap", pay(150)), it("rain_cloud", "head", "Rain cloud", pay(450)), it("ember_crown", "head", "Ember crown", pay(550)),
  it("windrunner_hood", "head", "Windrunner hood", path("wayfarer")), it("surveyor_visor", "head", "Surveyor visor", level(30)), it("nightfall_hood", "head", "Nightfall hood", level(60)),
  it("s1_cap", "head", "Season 1 cap", hint("Soft felt, and a small gold pin.")), it("s1_laurel", "head", "Season 1 laurel", hint("Golden leaves, tied in a ring.")),
  it("trail_jacket", "outfit", "Trail jacket", own), it("trail_skirt", "outfit", "Trail blouse", own), it("rain_slicker", "outfit", "Rain slicker", own), it("ranger_coat", "outfit", "Ranger coat", own), it("spark_runner", "outfit", "Spark shirt", own),
  it("breeze_set", "outfit", "Breeze shirt", pay(160)), it("overalls", "outfit", "Overalls", pay(180)), it("climber", "outfit", "Climbing top", pay(200)), it("rust_poncho", "outfit", "Rust poncho", pay(220)), it("meadow_dress", "outfit", "Meadow dress", pay(240)), it("puffer", "outfit", "Puffer jacket", pay(260)), it("star_coat", "outfit", "Star coat", pay(300)), it("duster", "outfit", "Duster coat", pay(320)), it("starlight_gown", "outfit", "Starlight gown", pay(400)), it("galaxy_coat", "outfit", "Galaxy coat", pay(500)),
  it("wind_cape", "outfit", "Wind cape", goal("Finish 50 adventures", 48, 50, 100)), it("ridgeline_jacket", "outfit", "Ridgeline jacket", level(20)), it("meridian_mantle", "outfit", "Meridian mantle", path("loopkeeper")), it("map_poncho", "outfit", "Map poncho", goal("Discover 5,000 places", 3120, 5000, 100)), it("surveyor_vest", "outfit", "Surveyor vest", level(40)), it("nightfall_cloak", "outfit", "Nightfall cloak", level(75)), it("atlas_mantle", "outfit", "Atlas mantle", level(100)),
  it("khaki_pants", "pants", "Khaki pants", own), it("swing_skirt", "pants", "Trail skirt", own), it("running_shorts", "pants", "Running shorts", own), it("jeans", "pants", "Jeans", pay(90)), it("linen_pants", "pants", "Linen pants", { ...pay(160), with: "breeze_set" }), it("climbing_pants", "pants", "Climbing pants", { ...pay(200), with: "climber" }),
  it("trail_boots", "shoes", "Trail boots", own), it("spark_shoes", "shoes", "Spark shoes", own), it("sneakers", "shoes", "Sneakers", pay(80)), it("rain_boots", "shoes", "Rain boots", pay(100)), it("snow_boots", "shoes", "Snow boots", pay(120)), it("climbing_shoes", "shoes", "Climbing shoes", { ...pay(200), with: "climber" }),
  it("daypack", "pack", "Daypack", own), it("field_satchel", "pack", "Field satchel", own), it("map_tube_pack", "pack", "Map tube pack", pay(260)), it("lantern_pack", "pack", "Lantern pack", pay(480)), it("glider_wings", "pack", "Glider wings", pay(600)),
  it("bedroll", "pack", "Bedroll", goal("Cover 100 km", 64, 100, 80, " km")), it("firefly_lantern", "pack", "Firefly lantern", goal("Collect 30 daily goals", 18, 30, 50)), it("northlight_pack", "pack", "Northlight pack", path("pathfinder")), it("ridgeline_pack", "pack", "Ridgeline pack", level(25)), it("surveyor_frame_pack", "pack", "Surveyor frame pack", level(50)), it("nightfall_pack", "pack", "Nightfall pack", level(90)), it("s1_pennant", "pack", "Season 1 pennant", hint("A little cloth on a thin pole.")),
];
const BACKDROPS = [["sunward", "Sunward Vale", own], ["beacon", "Beacon Bay", own], ["bloom", "Petal Crossing", path("pathfinder")], ["harvest", "Honeywind Hill", path("wayfarer")], ["hollow", "Prism Hollow", path("loopkeeper")], ["frost", "Frostveil", level(50)]].map(([id, name, how]) => it(id, "backdrop", name, how));
const FLAGS = { green: ["Green", "#69d7a0", "#1f6b48"], turquoise: ["Turquoise", "#22c7d6", "#0b5f74"], gold: ["Gold", "#ffce51", "#8f5a10"], pink: ["Pink", "#ff8fc7", "#a12a6d"], purple: ["Purple", "#a66bff", "#4d2499"], white: ["White", "#fffefb", "#4b5872"] };
const GROUPS = {
  you: { name: "You", tabs: [["base", "Body"], ["hair", "Hair"], ["face", "Face"]] },
  clothes: { name: "Clothes", tabs: [["head", "Head"], ["outfit", "Shirt"], ["pants", "Pants"], ["shoes", "Shoes"], ["pack", "Pack"]] },
  camp: { name: "Camp", tabs: [["backdrop", "Backdrop"], ["pet", "Pet"], ["flag", "Flag"]] },
};
const ME = { head: "gold_cap", outfit: "trail_jacket", pants: "khaki_pants", shoes: "trail_boots", pack: "daypack", base: "masculine", skin: "peach", hair: "crop", hairColour: "ink", eyes: "umber", facialHair: "none", detail: "none", face: "smile", backdrop: "sunward", pet: "unicorn", flag: "green" };
const start = (more = {}) => ({ page: "wardrobe", layout: "A", button: "B", profile: 3, tent: "rack", group: "clothes", tab: "outfit", name: "Trailkeeper", saved: { ...ME }, look: { ...ME }, trying: null, behind: false, coins: 410, bought: [], shop: null, toast: null, scroll: 0, ...more, ...(more.look ? { look: { ...ME, ...more.look } } : {}) });

const img = (name, w, h, style = "", cls = "") => `<img class="${cls}" src="${ART[name]}" width="${w}" height="${h}" alt="" style="${style}">`;
const uri = (src, w, h, style = "") => `<img src="${src}" width="${w}" height="${h}" alt="" style="${style}">`;
const KINDS = { plum: ["#472d3e", "#6a4258", "#2b1a27"], lit: ["#6a4258", "#8a5a76", "#472d3e"], gold: ["#ffce51", null, "#d98a2b"], paper: ["#fffaf0", null, "#dcd3e6"], teal: ["#1f4a50", "#3a6e72", "#123238"],
  // One color for each thing. White words on them have a contrast of at least 4.5.
  shirt: ["#c8443a", "#f08a72", "#8f2c2a"], market: ["#1f7a80", "#5bb8b5", "#12545c"], bars: ["#2f74ad", "#7db6e0", "#1d4f7c"], cup: ["#7a4fb0", "#b594de", "#523080"], buy: ["#3f8040", "#86c073", "#28592c"] };
/** The Map's box with stepped corners. */
const box = (kind, inner, style = "", ring = "") => {
  const [face, top, low] = KINDS[kind], ink = ring || "#17131f";
  const layer = (o, c) => [0, 2, 4].map((s) => `<i style="top:${o + s}px;bottom:${o + s}px;left:${o + 4 - s}px;right:${o + 4 - s}px;background:${c}"></i>`).join("");
  return `<span class="box" style="${style}">${layer(0, ink)}${layer(2, face)}${top ? `<i style="top:2px;left:8px;right:8px;height:2px;background:${top}"></i>` : ""}<i style="bottom:2px;left:6px;right:6px;height:4px;background:${low}"></i><span>${inner}</span></span>`;
};
/** A pixel box with a symbol and its word, like You, Clothes and Camp. */
const plate = (kind, art, word, h, w) => box(kind, `${img(art, 36, art === "coin-mini" ? 36 : 32)}${word}`, `height:${h}px;width:${w ? `${w}px` : "100%"};font:700 16px/21px S;color:#f9faff`);
const act = (name, value = "") => `data-act="${name}" data-v="${value}"`;
const icon = (d, size = 22) => `<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24">${d}</svg>`;
const TAB_ICONS = { Map: '<path d="M14.1 5.6a2 2 0 0 0 1.8 0l3.7-1.9A1 1 0 0 1 21 4.6v12.8a1 1 0 0 1-.6.9l-4.5 2.2a2 2 0 0 1-1.8 0l-4.2-2.1a2 2 0 0 0-1.8 0l-3.7 1.9A1 1 0 0 1 3 19.4V6.6a1 1 0 0 1 .6-.9l4.5-2.2a2 2 0 0 1 1.8 0zM15 5.8v15M9 3.2v15"/>', Activity: '<path d="M4 16v-2.4C4 11.5 3 10.5 3 8c0-2.7 1.5-6 4.5-6C9.4 2 10 3.8 10 5.5c0 3.1-2 5.7-2 8.7V16a2 2 0 1 1-4 0zM20 20v-2.4c0-2.1 1-3.1 1-5.6 0-2.7-1.5-6-4.5-6C14.6 6 14 7.8 14 9.5c0 3.1 2 5.7 2 8.7V20a2 2 0 1 0 4 0zM16 17h4M4 13h4"/>', Frontier: '<path d="m8 3 4 8 5-5 5 15H2z"/>', Guild: '<path d="M20 13c0 5-3.5 7.5-7.700 9a1 1 0 0 1-.6 0C7.500 20.500 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.500-1.200 6.200-2.700a1.200 1.200 0 0 1 1.600 0C14.500 3.800 17 5 19 5a1 1 0 0 1 1 1z"/>', Profile: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>' };
const BACK = `<path d="m15 18-6-6 6-6"/>`, CHEVRON = `<path d="m9 18 6-6-6-6"/>`, SHIRT = '<path d="M20.400 3.500 16 2a4 4 0 0 1-8 0L3.600 3.500a2 2 0 0 0-1.300 2.200l.6 3.500a1 1 0 0 0 1 .8H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.100a1 1 0 0 0 1-.8l.6-3.500a2 2 0 0 0-1.300-2.200z"/>', STORE = '<path d="m2 7 4.400-4.400A2 2 0 0 1 7.800 2h8.400a2 2 0 0 1 1.400.6L22 7M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4M2 7h20v3a2 2 0 0 1-4 0 2 2 0 0 1-4 0 2 2 0 0 1-4 0 2 2 0 0 1-4 0 2 2 0 0 1-4 0z"/>', CHECK = '<path d="M20 6 9 17l-5-5"/>', GEAR = '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>', PENCIL = '<path d="M21.200 6.800a2.800 2.800 0 0 0-4-4L3.800 16.200a2 2 0 0 0-.5.8L2 21.400a.5.5 0 0 0 .6.6L7 20.700a2 2 0 0 0 .8-.5zM15 5l4 4"/>', STATS = '<path d="M6 20v-5M12 20V4M18 20V10"/>', BAG = '<path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M8 21v-5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v5M8 10h8"/>';
const chrome = `<div class="under"></div><div class="tabs">${Object.entries(TAB_ICONS).map(([k, v]) => `<div class="tab${k === "Profile" ? " on" : ""}"><svg viewBox="0 0 24 24">${v}</svg>${k}</div>`).join("")}</div><div class="home"></div><div class="clock">9:41</div><div class="isl"></div><div class="sys"><svg width="66" height="14" fill="#fff"><rect y="9" width="3" height="4"/><rect x="4" y="6.500" width="3" height="6.500"/><rect x="8" y="4" width="3" height="9"/><rect x="12" y="1" width="3" height="12"/><path d="M20 5a11 11 0 0 1 14 0l-2 2a8 8 0 0 0-10 0zM23.500 8.500a5.500 5.500 0 0 1 7 0L27 12.500z"/><rect x="40" y="1.500" width="21" height="11" rx="3.500" fill="none" stroke="#fff"/><rect x="42" y="3.500" width="17" height="7" rx="2"/></svg></div>`;

/** A character, 21 x 30 drawn pixels, with what moves beside it held still. */
function person(look, x, feet, cell, { behind = false, bare = false } = {}) {
  const a = WB.normalizeAvatar(bare ? { ...look, head: "none" } : look), left = x - 10.5 * cell, top = feet - 30 * cell;
  const side = (which) => WB.movingPieces(a).filter((p) => p[which] && (!behind || p.slot === "head" || p.slot === "shoes")).map((p) => {
    const rows = Math.ceil(p.frames / p.columns), f = p.still ?? 0;
    return `<div style="position:absolute;left:${left - 11 * cell}px;top:${top - 10 * cell}px;width:${43 * cell}px;height:${42 * cell}px;image-rendering:pixelated;background:url(${ART[`${p.id}-${which}`]}) ${-(f % p.columns) * 43 * cell}px ${-Math.floor(f / p.columns) * 42 * cell}px/${p.columns * 43 * cell}px ${rows * 42 * cell}px no-repeat"></div>`;
  }).join("");
  return side("back") + uri(behind ? WB.behindUri(a) : WB.composedLargeUri(a), 21 * cell, 30 * cell, `position:absolute;left:${left}px;top:${top}px`) + side("front");
}
const FLAG = ["kk.........", "kwkkkkk....", "kwccccckkk.", "kwcccccccck", "kwccccccdk.", "kwcccccdk..", "kwccccccck.", "kwddcccccck", "kwkkddddddk", "kwk.kkkkkk.", "kwk........", "kwk........", "kwk........", "kkk........"];
const flag = (id, size) => { const c = { k: "#33191f", w: "#f3ead9", c: FLAGS[id][1], d: FLAGS[id][2] }; return `<svg width="${11 * size}" height="${14 * size}" shape-rendering="crispEdges">${FLAG.flatMap((r, y) => [...r].map((p, x) => p === "." ? "" : `<rect x="${x * size}" y="${y * size}" width="${size}" height="${size}" fill="${c[p]}"/>`)).join("")}</svg>`; };

/** Its shape only, a little lighter than the tile. */
const secret = (id, room) => { const src = WB.seasonIcon(id), [w, h] = { s1_cap: [21, 9], s1_laurel: [21, 9], s1_pennant: [10, 16] }[id], c = Math.floor((room / Math.max(w, h)) * 2) / 2; return `<i style="display:block;width:${w * c}px;height:${h * c}px;background:var(--dim);-webkit-mask:url(${src}) 0 0/100% 100%"></i>`; };
/** A thing the way it is worn (shirts and packs) or lying there. */
function piece(item, look, room = 76) {
  const { id, slot } = item;
  if (isSecret(item)) return `<span class="shadow">${secret(id, Math.min(room, 70))}<b>${img("what", 18, 26)}</b></span>`;
  if (id === "none") return uri(WB.hairUri(look, 4), 63, 51, "align-self:flex-end");
  const worn = WB.putOn(look, { slot, itemId: id });
  if (id === "wind_cape") { const c = room < 65 ? 2 : 3.5, s = 22 * c; return img("item:wind_cape", s, s); }  // the cape hangs behind the arms
  if (slot === "outfit") { const t = WB.shirtTile(id), c = Math.floor((room / t.width) * 2) / 2; return uri(WB.shirtUri(worn), t.width * c, t.height * c); }
  if (slot === "pack" && WB.PIECES.onBack[id]) { const c = room < 60 ? 2.5 : 3.5; return uri(WB.packUri({ ...worn, head: "none" }), 21 * c, 13 * c); }
  const c = WB.cellFor(id, Math.min(slot === "pants" ? 6 : slot === "shoes" ? 6 : 4, room / 12), room), s = WB.itemCells(id) * c;
  return img(`item:${id}`, s, s);
}
const isSecret = (item) => item?.how.kind === "secret";
/** What a piece in a set is bought with. */
const soldAs = (item) => item.how.with ?? item.id;
const isOwn = (st, item) => item.how.kind === "own" || st.bought.includes(item.id);
const shown = (st) => (st.trying && !isSecret(st.trying) ? (st.trying.slot === "backdrop" ? { ...st.look, backdrop: st.trying.id } : { ...WB.putOn(st.look, { slot: st.trying.slot, itemId: st.trying.id }) }) : st.look);
const KEYS = { base: ["base", "skin"], hair: ["hair", "hairColour"], face: ["face", "eyes", "facialHair", "detail"] };
const tabChanged = (st, tab) => (KEYS[tab] ?? [tab]).some((k) => st.look[k] !== st.saved[k]);
const changed = (st) => Object.keys(ME).some((k) => st.look[k] !== st.saved[k]);
/** Where a thing comes from, on its tile. */
const tag = ({ how }) => how.kind === "shop" ? `<span class="tag pay">${img("coin", 14, 14)}${how.price}</span>`
  : how.kind === "level" ? `<span class="tag way">Level ${how.level}</span>`
  : `<span class="tag way">${how.kind === "path" ? img(`sym:${how.path}`, 16, 16) : img("cup", 13, 13)}<span class="bar"><u style="width:${(how.now / how.max) * 100}%"></u></span></span>`;
const HAS = `<svg class="has" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="#33202e" stroke="#ffce51" stroke-width="2"/><path d="m6 10 3 3 5-6" fill="none" stroke="#ffce51" stroke-width="2"/></svg>`;
function tile(st, item, art, { on, has, h, label } = {}) {
  const mine = isOwn(st, item), far = !mine && item.how.kind !== "shop", hidden = isSecret(item);
  return `<button class="tile${on ? " on" : ""}${mine ? "" : " more"}${hidden ? " secret" : far ? " far" : ""}" style="${h ? `height:${h}px` : ""}" ${act("pick", item.id)} aria-label="${hidden ? "Not found yet" : item.name}${mine || hidden ? "" : `, ${item.how.kind === "shop" ? `${item.how.price} coins in the Shop` : item.how.title}`}"><span class="art">${art}</span>${has ? HAS : ""}${mine || hidden ? "" : tag(item)}${far && !hidden ? img("lock", 11, 14, "", "lk") : ""}${label ? `<span class="lab" style="position:absolute;left:0;right:0;top:100%">${item.name}</span>` : ""}</button>`;
}
const sec = (words, count, more = "") => `<div class="sec">${words}${count ? `<small>${count}</small>` : ""}<i></i>${more}</div>`;
const swatches = (st, key, ids, color) => `<div class="sw">${ids.map((id) => `<button class="${st.look[key] === id ? "on" : ""}" style="background:rgb(${color(id)})" ${act("set", `${key}:${id}`)} aria-label="${WB.OPTION_NAMES[key][id]}"></button>`).join("")}</div>`;
const option = (st, key, id, art, h = 80, off = false) => `<button class="tile${st.look[key] === id ? " on" : ""}" style="height:${h}px" ${act("set", `${key}:${id}${off && st.look[key] === id ? ":off" : ""}`)} aria-label="${WB.OPTION_NAMES[key]?.[id] ?? id}"><span class="art">${art}</span>${st.saved[key] === id ? HAS : ""}</button>`;
const grid = (cols, tiles) => `<div class="grid" style="grid-template-columns:repeat(${cols},1fr)">${tiles.join("")}</div>`;

/** Everything in the chosen category, in rows. */
function things(st, cols, shelves = false) {
  const look = shown(st), { tab } = st, room = 78;
  if (GROUPS.clothes.tabs.some(([id]) => id === tab)) {
    const all = CATALOG.filter((i) => i.slot === tab), mine = all.filter((i) => isOwn(st, i)), rest = all.filter((i) => !isOwn(st, i));
    const one = (i) => tile(st, i, piece(i, st.look, room), { on: st.trying ? st.trying.id === i.id : WB.wears(look, { slot: tab, itemId: i.id }), has: WB.wears(st.saved, { slot: tab, itemId: i.id }) });
    if (shelves) {
      const rows = (list) => Array.from({ length: Math.ceil(list.length / cols) }, (_, r) => shelf(st, list.slice(r * cols, r * cols + cols), look, cols)).join("");
      return rows(mine) + `<div style="padding:0 14px">${sec("Not yours yet", rest.length)}</div>` + rows(rest);
    }
    return grid(cols, mine.map(one)) + sec("Not yours yet", rest.length, !st.trying && rest.some((i) => i.how.kind === "shop") ? `<button class="more" ${act("toshop")}>${plate("market", "market-mini", "Shop", 40, 92)}</button>` : "") + grid(cols, rest.map(one));
  }
  const wide = cols === 2 ? 2 : 4;
  if (tab === "base") return grid(2, WB.CHARACTER_OPTIONS.base.map((id) => option(st, "base", id, `<span style="align-self:flex-end">${uri(WB.bodyTileUri({ ...look, base: id, hair: id === "feminine" && look.hair === "crop" ? "long" : look.hair }), 84, 96)}</span>`, 110))) + sec("Skin") + swatches(st, "skin", WB.CHARACTER_OPTIONS.skin, (id) => WB.swatch("skin", id));
  if (tab === "hair") return `<div style="margin-top:4px">${swatches(st, "hairColour", WB.CHARACTER_OPTIONS.hairColour, (id) => WB.swatch("hairColour", id))}</div><div style="height:12px"></div>` + grid(wide, WB.HAIRS.map((id) => option(st, "hair", id, uri(WB.hairUri({ ...look, hair: id }), 76, 62, "align-self:flex-end"))));
  if (tab === "face") return grid(wide, WB.FACES.map((id) => option(st, "face", id, uri(WB.faceTileUri({ ...look, face: id }), 78, 66, "align-self:flex-end"), 66))) + sec("Eyes") + swatches(st, "eyes", WB.CHARACTER_OPTIONS.eyes, (id) => WB.EYES[id])
    + sec("Beard and details") + grid(wide, [...WB.CHARACTER_OPTIONS.facialHair.map((id) => option(st, "facialHair", id, uri(WB.faceTileUri({ ...look, facialHair: id }), 78, 66, "align-self:flex-end"), 66)), ...["freckles", "blush", "glasses"].map((id) => option(st, "detail", id, uri(WB.faceTileUri({ ...look, detail: id }), 78, 66, "align-self:flex-end"), 66, true))]);
  if (tab === "backdrop") return grid(2, BACKDROPS.map((b) => tile(st, b, img(`view:${b.id}`, 172, 100, "object-fit:cover"), { on: look.backdrop === b.id, has: st.saved.backdrop === b.id, h: 84 })));
  if (tab === "pet") return grid(cols === 2 ? 1 : 2, [`<button class="tile${look.pet ? "" : " on"}" style="height:110px" ${act("set", "pet:")} aria-label="No pet"><span class="art">${img("pawless", 0, 0)}<span style="font:700 15px/20px S;color:var(--quiet)">No pet</span></span>${st.saved.pet ? "" : HAS}</button>`, `<button class="tile${look.pet ? " on" : ""}" style="height:110px" ${act("set", "pet:unicorn")} aria-label="Comet"><span class="art">${img("petbig", 97, 94)}</span>${st.saved.pet ? HAS : ""}</button>`]) + `<button class="ask" ${act("toast", "Opens the unicorn’s page")}>${img("petface", 46, 41)}${box("paper", "What does Comet do?", "flex:1;height:48px")}</button>`;
  return grid(cols === 2 ? 2 : 3, Object.keys(FLAGS).map((id) => `<button class="tile${look.flag === id ? " on" : ""}" ${act("set", `flag:${id}`)} aria-label="${FLAGS[id][0]}"><span class="art">${flag(id, 4.5)}</span>${st.saved.flag === id ? HAS : ""}</button>`)) + `<div style="position:relative;height:88px;margin-top:12px;border-radius:12px;overflow:hidden;border:2px solid var(--button)">${img("ground", 346, 100)}<i style="position:absolute;left:0;top:0;width:346px;height:100px;opacity:.42;background:${FLAGS[look.flag][1]};-webkit-mask:url(${ART.cells}) 0 0/346px 100px"></i><i style="position:absolute;left:0;top:0;width:346px;height:100px;background:${FLAGS[look.flag][2]};-webkit-mask:url(${ART.edges}) 0 0/346px 100px"></i></div>`;
}
/** B: things stand on a board, and what isn't yours has its tag on the edge. */
function shelf(st, items, look, cols) {
  const mine = items.every((i) => isOwn(st, i));
  return `<div class="wood" style="height:${mine ? 90 : 112}px"><i style="position:absolute;left:0;right:0;top:70px;height:12px;background:linear-gradient(#dba066 0 3px,#a8713f 3px 9px,#17131f 9px 12px)"></i><div class="grid" style="grid-template-columns:repeat(${cols},1fr)">${items.map((i) => {
    const on = WB.wears(look, { slot: st.tab, itemId: i.id }), own_ = isOwn(st, i), far = !own_ && i.how.kind !== "shop";
    return `<button class="${far ? "tile far" : "tile"}" style="background:${on ? "#6a4258" : "none"};${on ? "" : "box-shadow:none;"}height:70px;border-radius:8px 8px 0 0;${on ? "box-shadow:0 0 0 3px var(--gold)" : ""}" ${act("pick", i.id)} aria-label="${i.name}"><span class="art" style="align-items:flex-end;padding-bottom:2px">${piece(i, st.look, 78)}</span>${WB.wears(st.saved, { slot: st.tab, itemId: i.id }) ? HAS : ""}${own_ ? "" : tag(i).replace('class="tag', 'style="bottom:-28px;z-index:2" class="tag')}</button>`;
  }).join("")}</div></div>`;
}
/** What a category's button shows: what you have on. */
function slotArt(st, tab) {
  const look = shown(st);
  if (["head", "outfit", "pants", "shoes", "pack"].includes(tab)) {
    if (tab === "pants" && WB.isOnePiece(look.outfit)) return `<span style="font:700 13px/17px S;color:var(--quiet)">None</span>`;
    return piece(CATALOG.find((i) => i.id === look[tab]), look, 46);
  }
  if (tab === "base") return uri(WB.miniUri({ ...look, head: "none" }), 39, 45);
  if (tab === "hair") return uri(WB.hairUri(look, 4), 53, 43, "align-self:flex-end");
  if (tab === "face") return uri(WB.faceTileUri(look), 58, 49);
  if (tab === "backdrop") return img(`view:${look.backdrop}`, 82, 48);
  if (tab === "pet") return look.pet ? img("petface", 46, 41) : `<span style="font:700 13px/17px S;color:var(--quiet)">None</span>`;
  return flag(look.flag, 3);
}
const slot = (st, [id, name]) => `<button class="slot${st.tab === id ? " on" : ""}" ${act("tab", id)} aria-label="${name}">${tabChanged(st, id) ? `<b class="dot" style="right:-3px;top:-3px"></b>` : ""}${box(st.tab === id ? "lit" : "plum", slotArt(st, id), "", st.tab === id ? "#ffce51" : "")}<em>${name}</em></button>`;
const groups = (st, style = "") => `<div class="groups" style="${style}">${Object.entries(GROUPS).map(([id, g]) => `<button class="group${st.group === id ? " on" : ""}" ${act("group", id)}>${st.group !== id && g.tabs.some(([t]) => tabChanged(st, t)) ? `<b class="dot" style="right:-2px;top:-2px;position:absolute"></b>` : ""}${box(st.group === id ? "gold" : "plum", g.name)}</button>`).join("")}</div>`;
const nameOf = (st) => {
  const look = shown(st), { tab } = st, list = { backdrop: BACKDROPS }[tab] ?? CATALOG, item = list.find((i) => i.slot === tab && i.id === look[tab]);
  const words = isSecret(st.trying) ? "???" : tab === "pants" && WB.isOnePiece(look.outfit) ? "No pants" : item ? item.name : tab === "pet" ? (look.pet ? "Comet" : "No pet") : tab === "flag" ? FLAGS[look.flag][0] : WB.OPTION_NAMES[tab][look[tab]];
  const state = isSecret(st.trying) ? `<span>Not found yet</span>` : st.trying ? `<span class="try">Trying it on</span>` : tabChanged(st, tab) ? `<span class="try">Not saved yet</span>` : `<span class="is">${tab === "backdrop" ? "Your camp" : ["head", "outfit", "pants", "shoes", "pack"].includes(tab) ? "Wearing it" : "Yours"}</span>`;
  return `<div class="name"><b>${words}</b>${state}</div>`;
};
/** Up to six of your own clothes: the newest first, then shirts, then pants. What you have on is on you, so it doesn't hang there. */
const hung = (st, look) => { const mine = CATALOG.filter((i) => ["outfit", "pants"].includes(i.slot) && isOwn(st, i) && !WB.wears(look, { slot: i.slot, itemId: i.id })), at = (i) => st.bought.indexOf(i.id); return mine.sort((a, b) => at(b) - at(a)).slice(0, 6).map((i) => i.id); };
/** Drawn on the tent’s own pixels, 4 pt each, so nothing stands between two of them. The Spark shirt's picture has shoes, which don't hang. */
const hanger = (id) => { const c = 4, s = WB.itemCells(id) * c, [l, t, r, b] = DRAWN[id], w = (r - l) * s, h = Math.min((b - t) * s, id === "spark_runner" ? 8 * c : 99), left = c * Math.round((2 - w / 2) / c); return `<i style="position:absolute;left:0;top:-8px;width:4px;height:8px;background:#5b6882"></i><span style="position:absolute;left:${left - l * s}px;top:0;width:${s}px;height:${h}px;overflow:hidden">${img(`item:${id}`, s, s, `margin-top:${-t * s}px`)}</span>`; };
/** Six places, three on each of two rods, the newest at the top left. They hang close together, as on any rail. */
const spot = (st, k) => [4 * [10, 21, 32][k % 3] - 1, 4 * (st.tent === "rack" ? 49 : 48) + (st.tent === "rack" ? 84 : 72) * Math.floor(k / 3)];
/** A long name gets smaller until it fits. */
const fits = (name, room, size = 28, line = 34) => { const w = [...name].reduce((n, c) => n + (WIDE[c] ?? 0.5) * size, 0), k = Math.max(0.5, Math.min(1, room / w)); return `<span style="width:${Math.ceil(w * k)}px;flex:none"><span style="display:block;width:max-content;transform:scale(${k.toFixed(3)});transform-origin:0 58%;font:${size}px/${line}px J;white-space:nowrap">${name}</span></span>`; };
/** The picture above: tent, mirror or camp. `up`: points it moved up; `x`: points to the left. */
function scene(st, up, height, x = 0, width = 390) {
  const look = shown(st), camp = st.group === "camp" && st.tab !== "flag", mirrored = st.tab === "hair" || st.tab === "face";
  const at = (l, t, inner) => `<div style="position:absolute;left:${l - x}px;top:${t - up}px">${inner}</div>`;
  const inside = camp ? at(-1, 0, img(`camp:${look.backdrop}`, 392, 424)) + at(3, 200, img("shelf", 140, 152)) + [["loopkeeper", 43, 267], ["wayfarer", 104, 267], ["pathfinder", 43, 335], ["triple_compass", 104, 335]].map(([n, cx, b]) => at(cx - 26, b - 56, img(`sym:${n}`, 52, 52))).join("") + person(look, 191 - x, 388 - up, 4) + (look.pet ? at(241, 276, img("petbig", 112, 108)) : "")
    : mirrored ? at(-3, -32, img("mirror", 396, 456)) + `<div style="position:absolute;left:${69 - x}px;top:${196 - up}px;width:252px;height:228px;overflow:hidden">${person(look, 126, 360, 12, { bare: true })}</div>`
    : st.tent !== "close" ? at(-1, 0, img(`tent-${st.tent}`, 392, 424)) + hung(st, look).map((id, k) => { const [x, y] = spot(st, k); return at(x, y, hanger(id)); }).join("") + person(look, 214 - x, 396 - up, 6, { behind: st.behind }) + (st.tab === "flag" ? at(268, 268, flag(look.flag, 7)) : "")
    : at(-1, -24, img("tent", 392, 448)) + person(look, 195 - x, 408 - up, 8, { behind: st.behind }) + (st.tab === "flag" ? at(270, 246, flag(look.flag, 9)) : "");
  return `<div class="scene" style="left:0;top:0;width:${width}px;height:${height}px;background:#1f4259">${inside}</div>`;
}
const canTurn = (st) => !(st.group === "camp" || st.tab === "hair" || st.tab === "face");
const sym = (name, w, h, style, a, label) => `<button class="sym" style="${style}" ${a} aria-label="${label}">${img(name, w, h)}</button>`;
/** What opens where a thing is earned: the cup, the road ahead, or the path's own symbol. */
const WAY = { goal: () => ["cup-big", 64, 72], level: () => ["sign-big", 68, 76], path: (how) => [`${how.path}-big`, 57, how.path === "wayfarer" ? 60 : 63] };
const press = ([name, w, h], a, label) => `<button class="press" style="width:${w}px;height:${h}px" ${a} aria-label="${label}">${img(name, w, h)}</button>`;
const RAIL = ["rail-big", 84, 82];
/** What it costs or takes, in words. Beside them stands the symbol for what you can do about it, and nothing when you can’t. */
function note(st, bottom = 100) {
  const i = st.trying; if (!i) return "";
  const { how } = i, paper = (title, line, bar, symbols = "") => `<div class="note" style="bottom:${bottom}px">${box("paper", `<div class="in"><div style="flex:1"><h3>${title}</h3>${bar === undefined ? "" : `<div class="bar"><u style="width:${bar * 100}%"></u></div>`}${line ? `<p>${line}</p>` : ""}</div>${symbols}</div>`)}</div>`;
  if (how.kind === "secret") return paper(how.line, "");
  if (how.kind !== "shop") return paper(how.title, `${how.line} ${how.more}`, how.now / how.max, press(WAY[how.kind](how), how.kind === "goal" ? act("achievement", i.id) : act("toast", how.to), how.go));
  const left = st.coins - how.price, set = CATALOG.filter((x) => x !== i && soldAs(x) === soldAs(i)).map((x) => x.name.toLowerCase()), all = set.length ? ` Comes with the ${set.join(" and ")}.` : "";
  if (left < 0) return paper(`${-left} more coins needed`, `You have ${st.coins} of ${how.price}.${all}`, st.coins / how.price);
  const words = [`${how.price} coins`, `You’ll have ${left} left.${all}`], buy = act("buyhere", i.id) + ` aria-label="Buy for ${how.price} coins"`, visit = act("shopwith", soldAs(i)) + ` aria-label="See it in the Shop"`;
  return paper(...words, undefined, `<div class="pair"><button style="width:88px" ${buy}>${plate("buy", "coin-mini", "Buy", 52)}</button><button style="width:98px" ${visit}>${plate("market", "market-mini", "Shop", 52)}</button></div>`);
}
const toast = (st) => (st.toast ? `<div class="toast">${box("paper", st.toast)}</div>` : "");
const covered = (st) => {
  const o = shown(st).outfit, n = { meadow_dress: "dress", starlight_gown: "gown", overalls: "overalls", galaxy_coat: "coat" }[o]; if (!n) return "";
  const words = st.tab === "pants" && WB.isOnePiece(o) ? `The ${n} ${n === "overalls" ? "are" : "is"} worn without pants.|Pick pants to put your shirt back on.` : (st.tab === "pants" && WB.coversPants(o)) || (st.tab === "shoes" && WB.coversShoes(o)) ? `The ${n} covers your ${st.tab}.|You’ll see them with another shirt.` : "";
  const [what, then] = words.split("|");
  return words && `<div class="covered" style="padding:0 ${st.layout === "B" ? 14 : 0}px"><b>${what}</b><p>${then}</p></div>`;
};

const back = (to) => `<button class="back" ${act("page", to)} aria-label="Back">${icon(BACK, 26)}</button>`;
const segmented = (items, on, style, a) => `<div class="seg" style="${style}">${items.map(([id, n]) => `<button class="${id === on ? "on" : ""}" ${act(a, id)}>${n}</button>`).join("")}</div>`;
const LAYOUTS = {
  /** A: the scene on top, what you wear in one row, everything else below it. */
  A(st) {
    const save = changed(st) && !st.trying, any = changed(st) || st.trying;
    return scene(st, 56, 368) + back("profile") + groups(st)
      + (canTurn(st) ? sym("turn-big", 51, 55, st.tent !== "close" ? "right:16px;top:112px" : "left:14px;top:112px", act("turn"), "Turn around") : "")
      + (any ? sym("undo-big", 68, 68, st.tent !== "close" ? "right:12px;top:206px" : "left:10px;top:288px", act("undo"), st.trying ? "Take it off" : "Undo") : "")
      + (save ? sym("check-big", 80, 72, "right:8px;top:284px", act("save"), "Save") : "")
      + `<div class="slots" style="left:0;right:0;top:358px">${GROUPS[st.group].tabs.map((t) => slot(st, t)).join("")}</div>`
      + `<div class="a" style="left:20px;right:20px;top:446px">${nameOf(st)}</div><div class="list" style="left:14px;right:14px;top:478px;bottom:0;padding:6px 6px ${st.trying ? 230 : 116}px">${covered(st)}${things(st, 4)}</div>` + note(st);
  },
  /** B: what you wear hangs around you, and everything stands on shelves. */
  B(st) {
    const save = changed(st) && !st.trying, any = changed(st) || st.trying, tabs = GROUPS[st.group].tabs, half = tabs.length === 5 ? 3 : 2;
    const side = (list, where) => `<div class="slots" style="${where};top:112px;flex-direction:column;gap:7px">${list.map((t) => slot(st, t)).join("")}</div>`;
    const row = `<div class="a" style="left:20px;right:12px;top:386px;height:76px;display:flex;align-items:center;justify-content:space-between">${nameOf(st).replace('class="name"', 'class="name" style="flex-direction:column;gap:0;height:auto"')}<div style="display:flex;gap:6px">${any ? `<button ${act("undo")} aria-label="Undo">${img("undo-big", 68, 68)}</button>` : ""}${save ? `<button ${act("save")} aria-label="Save">${img("check-big", 80, 72)}</button>` : ""}</div></div>`;
    return scene(st, 52, 372) + back("profile") + groups(st) + side(tabs.slice(0, half), "left:12px") + side(tabs.slice(half), "right:12px")
      + (canTurn(st) ? sym("turn-big", 51, 55, "right:18px;top:300px", act("turn"), "Turn around") : "")
      + `<div class="a" style="left:0;right:0;top:372px;bottom:0;background:linear-gradient(#dba066 0 3px,#a8713f 3px 9px,#17131f 9px 12px,#5a3630 12px)"></div>` + row
      + `<div class="list" style="left:0;right:0;top:464px;bottom:0;padding:6px ${st.group === "clothes" ? 6 : 20}px ${st.trying ? 230 : 116}px;">${covered(st)}${things(st, 4, true)}</div><style>.ph.wardrobe.B .under{background:linear-gradient(#5a363000,#5a3630 26px)}</style>` + note(st);
  },
  /** C: you on the left all the time, everything on the right. */
  C(st) {
    const save = changed(st) && !st.trying, any = changed(st) || st.trying;
    const camp = st.group === "camp" && st.tab !== "flag";
    return `<div class="a" style="left:0;top:0;width:390px;height:196px;background:#1f4259"></div><div class="a" style="left:0;top:196px;width:196px;height:404px;overflow:hidden">${scene(st, 20, 404, camp ? 130 : 97, 196)}</div>` + back("profile") + groups(st)
      + `<div class="slots" style="left:0;right:0;top:108px">${GROUPS[st.group].tabs.map((t) => slot(st, t)).join("")}</div>`
      + `<div class="a" style="left:196px;right:0;top:196px;bottom:0;background:var(--ground);border-left:3px solid #17131f;border-top:3px solid #17131f"></div>`
      + `<div class="a" style="left:0;width:196px;top:600px;bottom:0;background:var(--ground)"></div><div class="a" style="left:16px;width:172px;top:608px">${nameOf(st).replace('class="name"', 'class="name" style="flex-direction:column;gap:0"')}</div>`
      + (canTurn(st) ? sym("turn-big", 51, 55, "left:10px;top:208px", act("turn"), "Turn around") : "")
      + (any ? sym("undo-big", 68, 68, "left:14px;top:672px;z-index:8", act("undo"), "Undo") : "") + (save ? sym("check-big", 80, 72, "left:98px;top:670px;z-index:8", act("save"), "Save") : "")
      + `<div class="list" style="left:204px;right:4px;top:204px;bottom:0;padding:6px 8px ${st.trying ? 230 : 116}px 6px">${covered(st)}${things(st, 2)}</div>` + note(st);
  },
  /** As it is now. */
  T(st) {
    const seg = (items, on, top, bg, a) => segmented(items, on, `top:${top}px;background:${bg}`, a);
    const mine = CATALOG.filter((i) => i.slot === st.tab && isOwn(st, i));
    return scene(st, 0, 424) + back("profile") + `<div class="title">Customize</div>` + seg([["you", "Appearance"], ["clothes", "Equipment"], ["camp", "Backdrops"]], "clothes", 100, "#33202e", "none") + seg([["head", "Head"], ["outfit", "Shirt"], ["pants", "Pants"], ["shoes", "Shoes"], ["pack", "Pack"], ["pet", "Pet"], ["flag", "Flag"]], st.tab, 422, "#472d3e", "tab")
      + `<div class="list" style="left:0;right:0;top:470px;height:140px;display:flex;gap:10px;padding:10px 20px;overflow-x:auto">${mine.map((i) => `<button ${act("pick", i.id)} style="flex:none;width:110px"><span class="tile${WB.wears(st.look, { slot: st.tab, itemId: i.id }) ? " on" : ""}" style="height:86px;border-radius:12px"><span class="art">${piece(i, st.look, 105)}</span></span><span class="lab" style="display:block">${i.name}</span></button>`).join("")}</div>`
      + `<div class="a" style="left:20px;top:684px;display:flex;gap:10px"><button ${act("save")} class="btn gold${changed(st) ? "" : " off"}" style="width:244px">${icon(CHECK, 20)}Save appearance</button><button ${act("undo")} class="btn${changed(st) ? "" : " off"}" style="width:96px">Reset</button></div>`;
  },
};

const WAYS = [["shirt", "Customize", "wardrobe"], ["market", "Shop", "shop"], ["bars", "Stats", "stats"], ["cup", "Collection", "collection"]];
const big = (n) => img(`${n}-big`, { bars: 68, cup: 64 }[n] ?? 72, n === "cup" ? 72 : 70);
const WORD = "font:700 16px/21px S;color:#f9faff";
const BUTTONS = {
  0: () => `<div class="a" style="left:20px;top:526px;display:flex;gap:10px"><button ${act("page", "wardrobe")} class="btn gold" style="width:226px">${icon(SHIRT, 20)}Customize</button><button ${act("page", "shop")} class="btn" style="width:114px"><span style="color:#ffd9b0;display:flex">${icon(STORE, 20)}</span>Shop</button></div>`,
};
/** B: a box in its own color, and the symbol is a little too large for it. */
const boxes = (top, step, h) => WAYS.map(([n, t, to], k) => `<button class="a" ${act("page", to)} style="left:${20 + 178 * (k % 2)}px;top:${top + step * Math.floor(k / 2)}px;width:172px;height:${h + 14}px"><span style="position:absolute;left:6px;bottom:${Math.round((h - 48) / 2)}px;width:72px;z-index:2;display:flex;justify-content:center">${big(n)}</span>${box(n, t, `height:${h}px;margin-top:14px;${WORD}`).replace("<span>", '<span style="padding-left:78px">')}</button>`).join("");
const FACTS = [["heron", 22, 26, "Heron", "Guild"], ["silver", 30, 30, "Silver", "League"], ["walk", 26, 26, "Walker", "Specialty"]];
const TOTALS = [["boot-small", 44, 38, "48", "Adventures"], ["map-small", 44, 36, "3,120", "Explored"], ["flag", 0, 0, "96", "Held now"]];
const counted = (n, w, h, st) => (n === "flag" ? flag(st.saved.flag, 2.5) : img(n, w, h));
const xp = (h, style = "") => `<span style="display:block;position:relative;height:${h}px;background:#17131f;${style}"><i style="position:absolute;left:2px;top:2px;bottom:2px;width:65%;background:linear-gradient(#fff0b8 0 2px,#ffce51 2px ${h - 6}px,#d98a2b ${h - 6}px)"></i></span>`;
const badge = (size, wide = size + 6) => box("gold", "19", `width:${wide}px;height:${size}px;flex:none;font:700 20px/26px S;color:#33191f`);
/** The top of the Profile: who you are, your coins and Settings in one low panel, as wide as everything below it. */
const topRow = (st) => {
  const h = 60, line = `<i style="position:relative;width:2px;height:32px;flex:none;background:#6a4258"></i>`;
  const cell = (w, words, label, inner) => `<button style="position:relative;width:${w}px;height:${h}px;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding-bottom:2px;font:700 14px/18px S;color:var(--gold)" ${act("toast", words)} aria-label="${label}">${inner}</button>`;
  return `<div class="a" style="left:20px;right:20px;top:54px;height:${h}px;z-index:6;display:flex;align-items:center">${box("plum", "", "position:absolute;inset:0")}<div style="position:relative;flex:1;height:${h}px">
    <button class="a" style="inset:0;display:flex;gap:10px;align-items:center;padding:0 12px 2px 11px" ${act("toast", "Opens your level rewards")} aria-label="Level 19, 640 XP to level 20">${box("gold", "19", "width:38px;height:36px;flex:none;font:700 16px/21px S;color:#33191f")}<span style="flex:1;padding-top:24px"><span style="display:block;position:relative;height:6px;background:#17131f"><i style="position:absolute;left:0;top:0;bottom:0;width:65%;background:linear-gradient(#fff0b8 0 2px,#ffce51 2px)"></i></span><span style="display:block;margin-top:2px;font:600 12px/16px S;color:var(--quiet)">640 XP to level 20</span></span></button>
    <button class="a" style="left:59px;right:4px;top:0;height:44px;display:flex;align-items:center;gap:6px;padding-bottom:11px" ${act("toast", "Opens your name")} aria-label="${st.name}. Change your name">${fits(st.name, 152, 22, 28)}${img("pencil-small", 18, 18)}</button></div>${line}${cell(54, "Opens your coins", `${st.coins} coins`, img("coin", 20, 20) + st.coins.toLocaleString("en-US"))}${line}${cell(46, "Opens Settings", "Settings", img("gear-small", 22, 22))}</div>`;
};
/** Under the camp are your facts, where you can go, and your numbers on paper. */
const inTheSky = (st) => topRow(st)
  + factBoxes(416) + boxes(466, 76, 56) + `<div class="a" style="left:20px;right:20px;top:630px;height:100px">${box("paper", "", "position:absolute;inset:0")}<span class="a trio paperish" style="left:8px;right:8px;top:9px;height:80px">${TOTALS.map(([n, w, h, a, b]) => `<span><i>${counted(n, w, h, st)}</i><b>${a}</b><small>${b}</small></span>`).join("")}</span></div>`;
const factBoxes = (top) => `<div class="a" style="left:20px;right:20px;top:${top}px;display:flex;gap:7px">${FACTS.map(([n, w, h, s]) => `<button style="flex:1" ${act("toast", `Opens ${s}`)}>${box("plum", `${img(n, w, h, "object-fit:contain")}${s}`, "height:44px;font:700 15px/20px S;color:#f9faff")}</button>`).join("")}</div>`;
const newProfile = (st) => `<div class="list" style="inset:0"><div style="position:relative;height:844px">` + scene({ ...st, group: "camp", tab: "backdrop", look: st.saved, trying: null }, 0, 424)
  + `<button class="a" style="left:272px;top:236px;width:78px;height:44px;z-index:5;display:flex;align-items:flex-end" ${act("toast", "Opens Comet’s page")}>${box("plum", "Comet", "width:78px;height:30px;font:700 13px/17px S;color:#f9faff")}</button>` + inTheSky(st) + `</div></div>`;
/** The page as the app builds it. Only the buttons differ, and what they push down. */
function profile(st) {
  if (st.profile) return newProfile(st);
  const { totals, rows, row, page } = { 0: { totals: 590, rows: 640, row: 49 }, B: { totals: 690 } }[st.button];
  const facts = [["heron", 22, 26, "Heron"], ["silver", 30, 30, "Silver"], ["walk", 26, 26, "Walker"]].map(([n, w, h, s]) => `<div class="fact">${img(n, w, h, "object-fit:contain")}${s}</div>`).join("");
  return `<div class="list" style="inset:0"><div style="position:relative;height:${page ?? 844}px">` + scene({ ...st, group: "camp", tab: "backdrop", look: st.saved, trying: null }, 0, 424)
    + `<div class="a" style="left:20px;top:56px;font:28px/44px J;z-index:6;display:flex;gap:9px;align-items:center">Trailkeeper${icon(PENCIL, 17)}</div><div class="a" style="right:20px;top:56px;display:flex;gap:8px;z-index:6"><div class="coins">${img("coin", 20, 20)}${st.coins}</div><div class="fact" style="flex:none;width:44px;border-radius:22px">${icon(GEAR, 21)}</div></div>`
    + `<div class="pet"><span>Comet${icon(CHEVRON, 14)}</span></div>`
    + `<div class="a" style="left:20px;right:20px;top:416px;display:flex;gap:7px">${facts}</div><div class="level"><b>Level 19</b><span>640 XP to level 20${icon(CHEVRON, 17)}</span></div><div class="a" style="left:20px;right:20px;top:506px;height:8px;border-radius:3.5px;background:#5a3a4a"><div style="width:66%;height:8px;border-radius:3.5px;background:#ffce51"></div></div>`
    + (st.button === "B" ? boxes(526, 76, 56) : BUTTONS[0]())
    + `<div class="totals" style="top:${totals}px">${[["48", "Adventures"], ["3,120", "Explored"], ["96", "Held now"]].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join("")}</div>`
    + (!rows ? "" : `<div class="a" style="left:20px;right:20px;top:${rows}px"><button class="row ruled" ${act("page", "stats")} style="height:${row}px">${icon(STATS, 21)}${st.old ? "Stats & achievements" : "Stats"}${icon(CHEVRON, 16)}</button><button class="row" ${act("page", "collection")} style="height:${row}px">${icon(BAG, 21)}Collection${icon(CHEVRON, 16)}</button></div>`) + `</div></div>`;
}

const SAYS = { flower_crown: "Picked this<br>morning, for you.", star_beanie: "A warm knit<br>with a star.", galaxy_coat: "Those stars<br>are real.", meadow_dress: "Smells of<br>summer grass.", puffer: "Like walking in<br>a warm cloud.", glider_wings: "Flap twice,<br>friend.", rain_cloud: "It follows you.<br>It means well.", ember_crown: "Careful,<br>it’s hot!", climber: "Made for<br>steep places.", duster: "For roads that<br>never end.", overalls: "Pockets for<br>every pebble." };
function shop(st) {
  const item = CATALOG.find((i) => i.id === st.shop), kind = item?.slot ?? st.shopSlot ?? "head", goods = CATALOG.filter((i) => i.slot === kind && i.how.kind === "shop" && !i.how.with).sort((a, b) => a.how.price - b.how.price);
  const yours = item && isOwn(st, item), worn = item && WB.wears(st.saved, { slot: item.slot, itemId: item.id }), look = item ? WB.putOn(st.saved, { slot: item.slot, itemId: item.id }) : st.saved;
  const says = worn ? "Look at you!<br>It suits you." : yours ? "All yours!<br>Walk far in it." : item ? SAYS[item.id] ?? "A fine choice,<br>friend." : "Hello, friend!<br>What’ll it be?";
  const left = item ? st.coins - item.how.price : 0;
  const button = !item || worn ? "" : yours ? `<button class="btn gold go" style="margin-top:12px" ${act("wear", item.id)}>${icon(SHIRT, 20)}Wear it now</button>` : left >= 0 ? `<button class="btn gold go" style="margin-top:12px" ${act("buy", item.id)}>${img("coin", 20, 20)}Buy for ${item.how.price} coins</button>` : `<div class="btn go" style="margin-top:12px">${-left} more coins needed</div>`;
  return `<div class="a" style="left:0;top:0;width:390px;height:844px;background:#123238"></div><div class="scene" style="left:0;top:0;width:390px;height:548px"><div style="left:-1px;top:0">${img("stall", 392, 548)}</div>${person(look, 97, 506, 3)}<div style="left:290px;top:332px">${img(worn || yours ? "trader-happy" : "trader", 96, 112)}</div><div style="left:136px;top:350px">${img("bubble", 160, 68)}</div><div style="left:138px;top:354px;width:148px;height:58px;display:grid;place-items:center;text-align:center;font:700 15px/20px S;color:#33191f">${says}</div></div>`
    + back(st.from ?? "profile") + `<div class="title">Shop</div><div class="a coins" style="right:20px;top:56px;background:#123238">${img("coin", 20, 20)}${st.coins}</div>`
    + `` + segmented(GROUPS.clothes.tabs, kind, "top:100px;background:#123238", "goods")
    + `<div class="a rail" style="left:26px;top:216px;width:338px;height:118px;overflow-x:auto;display:flex;gap:6px;scrollbar-width:none">${goods.map((i) => { const c = Math.min(4, 90 / WB.itemCells(i.id)), s = WB.itemCells(i.id) * c; return `<button class="hang${i.id === st.shop ? " on" : ""}" ${act("goto", i.id)}><i style="position:absolute;left:47px;top:2px;width:4px;height:14px;background:#e8eefb"></i><span style="position:absolute;left:0;right:0;top:16px;height:58px;display:grid;place-items:center;opacity:${i.id === st.shop ? 0.18 : 1}">${img(`item:${i.id}`, s, s)}</span><div class="t">${i.name}<div>${isOwn(st, i) ? "✓ Owned" : `${img("coin", 13, 13)}${i.how.price}`}</div></div></button>`; }).join("")}</div>`
    + `<div class="a" style="left:20px;right:20px;top:556px"><div style="display:flex;gap:12px;align-items:center;height:48px"><div style="flex:none;width:48px;height:48px;border-radius:12px;background:#629150;display:grid;place-items:end center;overflow:hidden">${uri(WB.miniUri(look), 36, 42, "margin-bottom:3px")}</div><div style="flex:1"><b style="font:700 19px/25px S">${item?.name ?? "Your look"}</b><br><span style="font:600 14px/18px S;color:var(--quiet)">${!item ? "Tap something to try it on" : worn ? "You’re wearing it" : yours ? "Bought. Not worn yet." : left >= 0 ? `You’ll have ${left} coins left` : `You have ${st.coins} coins`}</span></div></div>${button}</div>`;
}
/*COLLECTION*/
const PAGES = { profile, shop, stats, collection, wardrobe: (st) => LAYOUTS[st.layout](st) };
const html = (st) => PAGES[st.page](st) + toast(st) + chrome;

/** One live phone. */
function mount(el, st) {
  const draw = () => {
    const list = el.querySelector(".list"), rail = el.querySelector(".rail"); if (list) st.scroll = [list.scrollTop, list.scrollLeft]; const railAt = rail?.scrollLeft;
    el.className = `ph ${st.page} ${st.layout}`; el.innerHTML = html(st);
    const now = el.querySelector(".list"); if (now && st.scroll) { now.scrollTop = st.scroll[0] ?? st.scroll; now.scrollLeft = st.scroll[1] ?? 0; }
    if ((st.trying || st.bring) && now) { st.bring = false; const on = now.querySelector(".tile.on"); if (on) { const at = on.getBoundingClientRect(), list = now.getBoundingClientRect().top, end = (el.querySelector(".note") ?? el.querySelector(".tabs")).getBoundingClientRect().top - 10; now.scrollTop += at.top < list + 8 ? at.top - list - 8 : Math.max(0, at.bottom - end); } }
    const r = el.querySelector(".rail"), on = el.querySelector(".hang.on"); if (r) { if (railAt !== undefined) r.scrollLeft = railAt; if (on && (on.offsetLeft < r.scrollLeft || on.offsetLeft + 98 > r.scrollLeft + 338)) r.scrollLeft = on.offsetLeft - 120; }
  };
  const top = () => { const l = el.querySelector(".list"); if (l) l.scrollTop = 0; st.scroll = 0; };
  const say = (words) => { st.toast = words; draw(); clearTimeout(st.timer); st.timer = setTimeout(() => { st.toast = null; draw(); }, 1700); };
  const acts = {
    page(v) { if (v === "wardrobe" && st.page === "profile") { st.look = { ...st.saved }; st.trying = null; } if (v === "shop") { st.shop = null; st.shopSlot = "head"; } st.from = "profile"; st.page = v; st.behind = false; st.trophy = null; if (v !== "wardrobe") st.scroll = 0; },
    group(v) { st.group = v; st.tab = GROUPS[v].tabs[0][0]; st.trying = null; st.behind = false; top(); },
    tab(v) { st.tab = v; st.trying = null; st.behind = v === "pack"; top(); },
    turn() { st.behind = !st.behind; },
    pick(v) {
      const item = [...CATALOG, ...BACKDROPS].find((i) => i.id === v && (i.slot === st.tab));
      if (isOwn(st, item)) { st.trying = null; st.look = item.slot === "backdrop" ? { ...st.look, backdrop: v } : item.slot === "outfit" ? { ...st.look, outfit: v } : WB.putOn(st.look, { slot: item.slot, itemId: v }); }
      else st.trying = st.trying?.id === v ? null : item;
    },
    toshop() { st.shop = null; st.shopSlot = st.tab; st.from = "wardrobe"; st.page = "shop"; },
    shopwith(v) { st.shop = v; st.from = "wardrobe"; st.page = "shop"; },
    buyhere(v) { const i = CATALOG.find((x) => x.id === v); acts.buy(soldAs(i)); st.look = WB.putOn(st.look, { slot: i.slot, itemId: v }); st.trying = null; st.bring = true; say("It’s yours. The tick keeps it on."); },
    part(v) { st.part = v; st.trophy = null; top(); },
    trophy(v) { st.trophy = st.trophy === v ? null : v; },
    achievement(v) { st.page = "collection"; st.part = "achievements"; st.trophy = ACHIEVEMENTS.find((a) => a.item?.id === v).id; st.trying = null; top(); },
    wearing(v) { const i = CATALOG.find((x) => x.id === v); st.page = "wardrobe"; st.group = "clothes"; st.tab = i.slot; st.look = { ...st.saved }; st.trying = null; st.trophy = null; if (isOwn(st, i)) st.look = WB.putOn(st.look, { slot: i.slot, itemId: v }); else st.trying = i; },
    set(v) { const [k, id, off] = v.split(":"); st.look = { ...st.look, [k]: off ? "none" : id || null }; if (k === "base" && id === "feminine" && st.look.hair === "crop") st.look.hair = "long"; },
    undo() { if (st.trying) st.trying = null; else st.look = { ...st.saved }; },
    save() { if (!changed(st)) return; st.saved = { ...st.look }; say("Saved"); },
    toast(v) { say(v); },
    goods(v) { st.shopSlot = v; st.shop = null; const r = el.querySelector(".rail"); if (r) r.scrollLeft = 0; },
    goto(v) { st.shop = st.shop === v ? null : v; st.shopSlot = CATALOG.find((i) => i.id === v).slot; },
    buy(v) { const i = CATALOG.find((x) => x.id === v); st.coins -= i.how.price; st.bought.push(v, ...CATALOG.filter((x) => x.how.with === v).map((x) => x.id)); },
    wear(v) { const i = CATALOG.find((x) => x.id === v); st.saved = WB.putOn(st.saved, { slot: i.slot, itemId: v }); st.look = { ...st.saved }; },
    asis(v) { if (v === "achievements") say("Stays as it is in the app"); },
    none() {},
  };
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (!b) return; acts[b.dataset.act](b.dataset.v); draw(); });
  draw(); return { st, draw };
}

const way = (id) => CATALOG.concat(BACKDROPS).find((i) => i.id === id);
const FRAMES = {
  "1-ways": { title: "Your clothes: A", sub: "Chosen on 26 December 2026. The other two stay here for comparison.", frames: [
    ["Today", "One row that scrolls sideways. You only see what you own.", { layout: "T", tent: "close" }],
    ["A · Rows under you ✓", "The pictures of what you wear are the buttons. Four in a row, and the page goes down instead of sideways.", { look: { outfit: "ranger_coat" } }],
    ["B · The wardrobe", "What you wear hangs around you. Everything else stands on shelves, with the price on the edge.", { layout: "B", tent: "close", look: { outfit: "ranger_coat" } }],
    ["C · Side by side", "You stay large on the left. Two in a row on the right.", { layout: "C", tent: "close", look: { outfit: "ranger_coat" } }]] },
  "2-buttons": { title: "Your Profile with a lower top row", sub: "Only the top row changed. Everything below it is as it was.", frames: [
    ["Your Profile", "The panel is lower, and the name, level, bar, coins and gear in it are smaller.", { page: "profile" }],
    ["A long name, more coins", "Twenty letters, the longest there is, get a little smaller until they fit.", { page: "profile", name: "WanderingTrailkeeper", coins: 12400 }]] },
  "3-buy": { title: "Buy it right where you are: 1 ✓", sub: "Chosen on 26 December 2026, with the Shop button beside “Not yours yet”.", frames: [
    ["Further down", "Shop stands beside “Not yours yet”. It opens the Shop with the same kind of things.", { scroll: 120 }],
    ["Tap a price", "It’s on you. Buy it here, or open the Shop with it already on.", { trying: way("meadow_dress") }],
    ["Bought", "It stays on you. The tick keeps it, the arrow puts your old shirt back. It’s yours either way.", { bought: ["meadow_dress"], coins: 170, look: { outfit: "meadow_dress" }, toast: "It’s yours. The tick keeps it on.", bring: true }],
    ["Part of an outfit", "It says what comes with it, for one price.", { tab: "pants", trying: way("climbing_pants") }],
    ["Not enough coins", "Only how much is missing. No buttons.", { trying: way("galaxy_coat") }]] },
  "7-tent": { title: "Your clothes in the tent", sub: "Up to six of your own shirts and pants, three on a rod, the newest first. What you have on isn’t there.", frames: [
    ["The open rack ✓", "The rail from your tent, now with two rods and a shelf below.", {}],
    ["Something changed", "A new Meadow dress hangs first. The Ranger coat is on you, so your Trail jacket hangs there.", { look: { outfit: "ranger_coat" }, bought: ["meadow_dress"], coins: 170 }]] },
  "4-the-rest": { title: "Everything else in Customize", sub: "Three groups: You, Clothes and Camp. Pet and Flag move to Camp, beside your backdrop.", frames: [
    ["You · Body", "Two bodies and the skin colors, all in view.", { group: "you", tab: "base" }],
    ["You · Hair", "All 21 in rows with the colors on top, so Short, Long and the other group names can go.", { group: "you", tab: "hair" }],
    ["You · Face", "Faces, eyes, beard and details on one page.", { group: "you", tab: "face" }],
    ["Clothes · Head", "Your own hair is “No hat”.", { tab: "head", look: { head: "ridgeline_hat" } }],
    ["Camp · Pet", "Moved here from Equipment.", { group: "camp", tab: "pet" }],
    ["Camp · Flag", "Real flags instead of colored squares.", { group: "camp", tab: "flag", look: { flag: "purple" } }]] },
  "5-earn": { title: "Earn it, or wonder what it is", sub: "What you can earn is faded with a lock. The secret pieces are only a shadow, last in their own category.", frames: [
    ["From an achievement", "You try it on, and the note says what to do. The cup opens it in Collection.", { trying: way("wind_cape")}],
    ["From a level", "The signpost opens your level rewards.", { trying: way("ridgeline_jacket") }],
    ["A backdrop", "Your camp already stands there. The path’s own symbol opens it in Goals.", { group: "camp", tab: "backdrop", trying: way("hollow") }],
    ["The secret ones", "A shadow and a question mark, among the hats. Nothing says where they’re from.", { tab: "head", scroll: 340 }],
    ["Tap one", "It isn’t tried on and has no name. You only get a hint.", { tab: "head", trying: way("s1_laurel") }],
    ["Tap another", "Every shadow has its own hint.", { tab: "head", trying: way("s1_cap") }]] },
  "6-collection": { title: "Collection", sub: "Clothes are now all in Customize. Collection is what you earned. Stats stays as it is in the app.", frames: [
    ["Collection · Achievements", "The cabinet stands here. A shadow has your progress on its board, and everything can be tapped.", { page: "collection" }],
    ["Tap one", "What to do, how far you are and what you get. The rail opens Customize with it on you.", { page: "collection", trophy: "veteran" }],
    ["Collection · Honors", "As it is now: your title, your frame and your shelf.", { page: "collection", part: "honors" }]] },
};
