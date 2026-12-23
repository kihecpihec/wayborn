// The Activity tab as the campfire at night (design/places/activity): its rules and every frame at 390 × 844. The account
// is real and its adventures lie in the phone's own database; what friends and other players send is answered by the test,
// so each state is exact. PLACES_SHOTS=<folder> also saves one screenshot per frame:
//   SUPABASE_WORKDIR=<isolated supabase copy> PLACES_SHOTS=/tmp/activity npx playwright test ui/places-activity.spec.ts
import type { DatabaseSync } from "node:sqlite";
import { createClient } from "@supabase/supabase-js";
import { test, expect, type Page } from "@playwright/test";
import { gridDisk, latLngToCell, polygonToCells } from "h3-js";
import type { ExpeditionResult } from "../src/contracts/expedition";
import type { Card, FriendsView, InboxPage, LossDetail, Profile, SearchHit } from "../src/social/types";
import { register } from "./accountFixture";
import { startAdventure } from "./adventure";
import { emulateSafeArea } from "./device";
import { stubGps } from "./gps";
import { bridgeWalkDatabase } from "./sqliteBridge";

const out = process.env.PLACES_SHOTS;
// PLACES_SIZE=375x667 checks another phone.
const [width, height] = (process.env.PLACES_SIZE ?? "390x844").split("x").map(Number);
test.use({ viewport: { width, height }, deviceScaleFactor: 2, timezoneId: "Europe/Ljubljana", locale: "en-GB" });

const HOUR = 3_600_000;
const look = (head: string, outfit: string, pack: string, more: object = {}) => ({
  head, outfit, pack, base: "masculine", skin: "sand", hair: "short", hairColour: "umber", eyes: "brown", facialHair: "none", detail: "none", ...more,
});
const LOOKS = {
  maja: look("star_beanie", "rain_slicker", "bedroll", { base: "feminine" }), luka: look("straw_hat", "field_shirt", "daypack"),
  tine: look("ranger_hat", "trail_jacket", "daypack"), nika: look("ranger_hat", "star_coat", "daypack", { base: "feminine" }),
  jure: look("straw_hat", "rain_slicker", "bedroll"),
};
/** Columns taken in each row of a 32 × 12 shape. */
const shape = (rows: readonly (readonly [number, number])[]) =>
  Array.from({ length: 12 }, (_, y) => Array.from({ length: 32 }, (_, x) => (rows[y] && x >= rows[y][0] + 8 && x < rows[y][1] + 8 ? "1" : "0")).join("")).join("");
const MAJA = shape([[5, 11], [3, 13], [2, 14], [3, 15], [1, 15], [2, 14], [2, 13], [4, 12], [5, 9]]);
const TINE = shape([[2, 7], [1, 10], [1, 13], [3, 15], [5, 15], [6, 14], [8, 12]]);
const card = (id: string, author: string, mode: Card["mode"], more: Partial<Card> = {}): Card => ({
  id, author, look: LOOKS[author.toLowerCase() as "maja"], mode, areaM2: null, minutes: 38, distanceM: 6400, newCells: 0, sharedAt: Date.now() - HOUR, silhouette: null, ...more,
});
const CARDS = [
  card("c1", "Maja", "walk", { areaM2: 30_000, silhouette: MAJA }), card("c2", "Luka", "run"),
  card("c3", "Tine", "cycle", { areaM2: 12_000, minutes: 46, silhouette: TINE }),
];

/** The drawn routes, as steps of one star on the sky. */
const LOOP = [[20, 42], [27, 31], [38, 27], [47, 18], [60, 15], [72, 19], [82, 13], [95, 17], [104, 27], [109, 39], [101, 48], [90, 51], [80, 59], [67, 63], [54, 59], [43, 56], [31, 52], [20, 42]];
const LINE = [[14, 55], [22, 46], [33, 49], [42, 38], [41, 27], [52, 20], [63, 25], [72, 34], [84, 33], [93, 22], [104, 18], [113, 27]];

type Recorded = {
  mode: "walk" | "run" | "cycle"; at: number; minutes: number; meters: number;
  /** Null: another phone recorded it, so this one has no route. */
  route: number[][] | null;
  state: { xp: number } | "waiting" | "refused";
  captured?: true;
};
type Phone = { sqlite: DatabaseSync; account: string };
const walked = (route: number[][]) => route.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - route[i][0], y - route[i][1]), 0);
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
/** One reading about every 10 s, as a phone records. */
const readings = (route: number[][]) => [...route.slice(1).flatMap(([x, y], i) => Array.from({ length: 14 }, (_, k) => [route[i][0] + ((x - route[i][0]) * k) / 14, route[i][1] + ((y - route[i][1]) * k) / 14])), route[route.length - 1]];
/** Puts an adventure on the phone as recording, syncing and the server's answer left it. */
function record({ sqlite, account }: Phone, n: number, { mode, at, minutes, meters, route, state, captured }: Recorded) {
  const id = uuid(n), end = at + minutes * 60_000, rules = `h3-${mode}-segments-v1`;
  const run = (sql: string, ...values: (string | number | null)[]) => sqlite.prepare(sql).run(...values);
  if (route) {
    run("INSERT INTO walk (account_id, id, started_at) VALUES (?, ?, ?)", account, id, at);
    run("INSERT INTO walk_meta (account_id, walk_id, mode, rules_version) VALUES (?, ?, ?, ?)", account, id, mode, rules);
    // Metres per step, so the summary's distance is the drawn one.
    const step = meters / walked(route) / 111_320;
    const path = readings(route);
    path.forEach(([x, y], i) => run(
      "INSERT INTO walk_sample (account_id, walk_id, sequence, segment, latitude, longitude, accuracy, recorded_at) VALUES (?, ?, ?, 0, ?, ?, 5, ?)",
      account, id, i, 46 - y * step, 14.5 + (x * step) / Math.cos((46 * Math.PI) / 180), Math.round(at + (minutes * 60_000 * i) / (path.length - 1))));
    run("INSERT INTO walk_outbox (account_id, walk_id, finished_at) VALUES (?, ?, ?)", account, id, end);
    if (state === "refused") run("INSERT INTO walk_sync (account_id, walk_id, state, code, updated_at) VALUES (?, ?, 'rejected', 'validation_failed', ?)", account, id, end);
    if (typeof state === "object") run("INSERT INTO walk_sync (account_id, walk_id, state, cursor, updated_at) VALUES (?, ?, 'confirmed', ?, ?)", account, id, n, end);
  }
  if (typeof state !== "object") return;
  const result: ExpeditionResult = {
    id, status: "accepted", schema: "wayborn.expedition.v1", mode, rulesVersion: rules, xpRulesVersion: "test", distanceM: meters, acceptedSamples: 18, rejectedSamples: {},
    newCellCount: 12, revisitedCellCount: 0, xpAwarded: state.xp, totals: { xp: 17_705, level: 19, discoveredCells: 900 }, startedAt: at, finishedAt: end, receivedAt: end, finalizedAt: end, cursor: n,
  };
  run("INSERT INTO confirmed_result (account_id, walk_id, cursor, result_json) VALUES (?, ?, ?, ?)", account, id, n, JSON.stringify(result));
  if (!captured) return;
  // The ground inside the drawn loop.
  const step = (meters / walked(LOOP)) / 111_320;
  const cells = polygonToCells(LOOP.map(([x, y]) => [46 - y * step, 14.5 + (x * step) / Math.cos((46 * Math.PI) / 180)]), 11);
  run("INSERT INTO confirmed_capture (account_id, walk_id, cells_json) VALUES (?, ?, ?)", account, id, JSON.stringify(cells));
}
const day = (back: number, hours: number, minutes: number) => {
  const date = new Date();
  date.setDate(date.getDate() - back);
  date.setHours(hours, minutes, 0, 0);
  return date.getTime();
};
const morning: Recorded = { mode: "walk", at: day(0, 8, 12), minutes: 42, meters: 3200, route: LOOP, state: { xp: 760 }, captured: true };
const run: Recorded = { mode: "run", at: day(1, 17, 40), minutes: 32, meters: 4200, route: LINE, state: { xp: 240 } };
const refused: Recorded = { mode: "walk", at: day(3, 11, 5), minutes: 9, meters: 700, route: LOOP, state: "refused" };
const ride: Recorded = { mode: "cycle", at: day(4, 15, 20), minutes: 48, meters: 11_700, route: null, state: { xp: 315 }, captured: true };
const waiting: Recorded = { mode: "walk", at: day(0, 8, 12), minutes: 24, meters: 2100, route: LOOP, state: "waiting" };

type World = {
  offline: boolean;
  feed: Card[];
  story: { status: "ok" | "unavailable"; card?: Card };
  friends: FriendsView;
  hits: SearchHit[];
  inbox: InboxPage;
  loss: LossDetail;
  profile: Profile;
  league: { status: "ok" | "hidden"; tier?: number };
  calls: { name: string; body: unknown }[];
};

async function start(page: Page, options: { gps?: "forbid" | "stream"; bridge?: boolean; largeText?: boolean; reduceMotion?: boolean } = {}) {
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  if (options.reduceMotion) await page.emulateMedia({ reducedMotion: "reduce" });
  if (options.largeText) await page.addInitScript(() => { (globalThis as Record<string, unknown>).__waybornTestLargeText = true; });
  await stubGps(page, options.gps ?? "forbid");
  const sqlite = options.bridge === false ? null : await bridgeWalkDatabase(page);
  const world: World = {
    offline: false, feed: CARDS, story: { status: "unavailable" }, friends: { friends: [], incoming: [], outgoing: [] }, hits: [],
    inbox: { events: [], hasMore: false, unread: 0 }, loss: { status: "not_found" }, profile: { status: "not_found" }, league: { status: "hidden" }, calls: [],
  };
  const rpc = (name: string, answer: () => unknown) =>
    page.route(`**/rest/v1/rpc/${name}`, async (route) => {
      if (world.offline) return route.abort("internetdisconnected");
      world.calls.push({ name, body: route.request().postDataJSON() });
      return route.fulfill({ json: answer() });
    });
  const wearing = { ...look("gold_cap", "trail_jacket", "daypack"), updatedAt: Date.now(), backdrop: "sunward", styles: {}, title: null, frame: null, headAt: null, outfitAt: null, packAt: null };
  await rpc("progression_view", () => ({
    status: "ok", version: "test", serverNow: Date.now(), xp: 17_705, level: 19, items: [], inventory: [], appearance: wearing,
    days: { loopkeeper: 19, pathfinder: 36, wayfarer: 7 }, today: { day: 0, places: 0, effortM: 0, loop: false, paths: [], adventures: [] },
    honors: [], pin: null, receipts: [], history: [], unlocks: [], crest: null, unknownLoops: false,
  }));
  await rpc("pet_view", () => ({ status: "ok", version: "test", serverNow: Date.now(), xp: 17_705, level: 19, pets: [{ id: "unicorn", unlockLevel: 5, ownedAt: 1 }], equipped: "unicorn", revision: 1, receipts: [], trip: null }));
  await rpc("friends_feed", () => ({ cards: world.feed, hasMore: false }));
  await rpc("friend_story", () => world.story);
  await rpc("friends_view", () => world.friends);
  await rpc("friend_request", () => ({ status: "requested", friendshipId: "f9" }));
  await rpc("friend_respond", () => ({ status: "friends" }));
  await rpc("friend_cancel", () => ({ status: "ok" }));
  await rpc("social_search", () => world.hits);
  await rpc("inbox_view", () => world.inbox);
  await rpc("inbox_unread", () => world.inbox.unread);
  await rpc("inbox_read", () => 0);
  await rpc("territory_loss_detail", () => world.loss);
  await rpc("player_profile", () => world.profile);
  await rpc("profile_league", () => world.league);
  // An adventure that waits keeps waiting.
  await page.route("**/functions/v1/expeditions/**", (route) => route.abort("internetdisconnected"));
  const { email } = await register(page);
  const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const account = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((user) => user.email === email)!.id;
  return { world, phone: { sqlite: sqlite!, account } satisfies Phone };
}

const visible = (page: Page, id: string) => page.getByTestId(id).filter({ visible: true });
async function shot(page: Page, name: string, wait = 1500) {
  if (!out) return;
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${out}/${name}.png` });
}
async function open(page: Page, path: string, ready: string) {
  await page.goto(path);
  await expect(visible(page, ready).first()).toBeVisible({ timeout: 30_000 });
}

test("Journal: one adventure at a time, its route only from this phone, and the whole list", async ({ page }) => {
  test.setTimeout(180_000);
  const { phone } = await start(page);
  await open(page, "/activity", "journal");
  await expect(page.getByText("No adventures yet")).toBeVisible();
  await expect(visible(page, "campfire-cold")).toBeVisible();
  await shot(page, "07");

  [ride, refused, run, morning].forEach((adventure, i) => record(phone, i + 1, adventure));
  await open(page, "/activity", "journal-adventure");
  const journal = visible(page, "journal");
  await expect(journal.getByRole("heading", { name: /^Morning walk, / })).toBeVisible();
  await expect(journal.getByLabel("Distance: 3.20 km").or(journal.getByLabel("Distance: 3.2 km"))).toBeVisible();
  await expect(journal.getByLabel("Active time: 42 min")).toBeVisible();
  await expect(journal.getByLabel("Earned: +760 XP")).toBeVisible();
  await expect(visible(page, "sky-route")).toBeVisible();
  await expect(visible(page, "journal-newer")).toBeDisabled();
  await shot(page, "01");

  await visible(page, "journal-older").click();
  await expect(journal.getByRole("heading", { name: /^\w+ run, / })).toBeVisible();
  await expect(journal.getByLabel("Earned: +240 XP")).toBeVisible();
  await shot(page, "02");
  await visible(page, "journal-older").click();
  await expect(journal.getByLabel("Not accepted: –")).toBeVisible();
  await shot(page, "04");
  // A ride another phone recorded: only the ground it took, never a route.
  await visible(page, "journal-older").click();
  await expect(journal.getByLabel("Earned: +315 XP")).toBeVisible();
  await expect(visible(page, "sky-route")).toHaveCount(0);
  await expect(visible(page, "sky-zone")).toBeVisible();
  await expect(visible(page, "journal-older")).toBeDisabled();
  await shot(page, "05");
  await visible(page, "open-adventure").click();
  await expect(visible(page, "adventure-result")).toBeVisible();
  await shot(page, "result");
  await page.goBack();
  // The fire keeps the adventure that was open.
  await expect(journal.getByLabel("Earned: +315 XP")).toBeVisible();

  record(phone, 5, { ...waiting, at: waiting.at + HOUR });
  await open(page, "/activity", "journal-adventure");
  await expect(journal.getByLabel("After sync: Pending")).toBeVisible();
  await expect(visible(page, "sync-now")).toBeVisible();
  await shot(page, "03");
  await visible(page, "all-adventures").click();
  await expect(visible(page, "adventures-screen")).toBeVisible();
  await expect(visible(page, "adventure-card")).toHaveCount(5);
  await expect(visible(page, "adventure-card").first()).toContainText("Pending");
  await shot(page, "06");
});

test("Journal while recording and with large text", async ({ page }) => {
  test.setTimeout(150_000);
  const { phone } = await start(page, { gps: "stream" });
  record(phone, 1, run);
  record(phone, 2, morning);
  await page.goto("/");
  await startAdventure(page);
  await page.getByRole("tab", { name: "Activity", exact: true }).click();
  await expect(visible(page, "journal-adventure")).toBeVisible();
  await expect(visible(page, "active-adventure-banner")).toBeVisible();
  await shot(page, "09");
  // Reopened after the app was closed: the banner says it once, as on every tab.
  await open(page, "/activity", "journal-adventure");
  await expect(visible(page, "active-adventure-banner")).toContainText("Interrupted");
  await expect(page.getByText(/interrupted/i)).toHaveCount(1);
  await shot(page, "08");
});

test("Journal with large text has one figure per line and no arrows in the sky", async ({ page }) => {
  const { phone } = await start(page, { largeText: true });
  record(phone, 1, run);
  record(phone, 2, morning);
  await open(page, "/activity", "journal-adventure");
  await expect(visible(page, "sky-route")).toHaveCount(0);
  await expect(visible(page, "journal-older")).toContainText("Older");
  await shot(page, "10");
});

test("SOC-01 friends at the fire: the newest zone, never a route", async ({ page }) => {
  test.setTimeout(120_000);
  const { world } = await start(page);
  const friends = async () => {
    await open(page, "/activity", "journal");
    await page.getByRole("tab", { name: "Friends", exact: true }).click();
  };
  await friends();
  await expect(visible(page, "friend-card")).toHaveCount(3);
  await expect(visible(page, "friend-zone")).toHaveCount(1);
  await expect(visible(page, "sky-route")).toHaveCount(0);
  await expect(visible(page, "friend-card").first()).toHaveAccessibleName(/^Maja, Walk, 38 min, 3.0 ha, with its captured zone, /);
  await shot(page, "11");
  world.feed = [];
  await friends();
  await expect(page.getByText("No shared stories yet")).toBeVisible();
  await shot(page, "12");
  world.offline = true;
  await friends();
  await expect(page.getByText("Can’t reach Wayborn")).toBeVisible();
  await shot(page, "13");
  world.offline = false;
  await open(page, "/activity?view=friends&story=00000000-0000-4000-8000-000000000001", "story-unavailable");
  await shot(page, "14");
});

test("SOC-03 friends and every request on one screen, and finding players", async ({ page }) => {
  test.setTimeout(120_000);
  const { world } = await start(page);
  await open(page, "/friends", "friends-screen");
  await expect(page.getByText("No friends yet")).toBeVisible();
  await shot(page, "18");
  world.friends = {
    friends: [["f1", "Maja"], ["f2", "Luka"], ["f3", "Tine"]].map(([friendshipId, name]) => ({ friendshipId, name, look: LOOKS[name.toLowerCase() as "maja"], lastShared: null })),
    incoming: [{ friendshipId: "f4", name: "Nika", look: LOOKS.nika, at: Date.now() }], outgoing: [],
  };
  await open(page, "/friends", "friend-requests");
  await shot(page, "15");
  // What waits for others is here too, not on a screen of its own.
  world.friends = { ...world.friends, incoming: [], outgoing: [{ friendshipId: "f5", name: "Eva", look: LOOKS.nika, at: Date.now() - 30 * HOUR }] };
  await open(page, "/friends", "sent-requests");
  await shot(page, "17");
  await visible(page, "sent-Eva").getByRole("button", { name: /Cancel/ }).click();
  await expect.poll(() => world.calls.filter(({ name }) => name === "friend_cancel").map(({ body }) => body)).toEqual([{ p_friendship: "f5" }]);
  world.hits = [
    { name: "Nika", look: LOOKS.nika, relation: "none", friendshipId: null }, { name: "Nika_7", look: LOOKS.jure, relation: "requested", friendshipId: "f7" },
  ];
  await page.getByTestId("find-players").filter({ visible: true }).click();
  await page.getByLabel("Search by display name").filter({ visible: true }).fill("Nika");
  await expect(page.getByText("Nika_7")).toBeVisible();
  await page.getByText("Players", { exact: true }).click();
  await shot(page, "16");
});

test("SOC-13 the mailbox and the hill with another flag", async ({ page }) => {
  test.setTimeout(120_000);
  const { world } = await start(page);
  await open(page, "/inbox", "inbox-screen");
  await expect(page.getByText("All quiet")).toBeVisible();
  await shot(page, "20");
  const event = (id: string, kind: InboxPage["events"][number]["kind"], hours: number, more: object = {}) => ({ id, kind, at: Date.now() - hours * HOUR, read: false, actor: null, look: null, ...more });
  world.inbox = {
    unread: 3, hasMore: false, events: [
      event("e1", "territory_loss", 0.2, { areaM2: 8700, actor: "Luka", look: LOOKS.luka }),
      event("e2", "friend_request", 0.6, { actor: "Nika", look: LOOKS.nika, friendshipId: "f4", state: "pending" }),
      event("e3", "pet_back", 0.9, { count: 7 }),
      event("e4", "guild_invite", 26, { actor: "Maja", guild: "Heron", emblem: "heron", state: "pending", read: true }),
      event("e5", "friend_accepted", 50, { actor: "Luka", look: LOOKS.luka, read: true }),
    ],
  };
  await open(page, "/inbox", "inbox-territory_loss");
  await shot(page, "19");
  const taken = gridDisk(latLngToCell(46.05, 14.5, 11), 1);
  world.loss = { status: "ok", event: world.inbox.events[0], cells: taken.slice(0, 5).map((cell) => [cell, "Luka", false]) };
  await visible(page, "inbox-territory_loss").click();
  await expect(visible(page, "loss-shape")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Luka claimed this area" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Show on map" })).toBeEnabled();
  await shot(page, "21");
  world.loss = { status: "not_found" };
  await open(page, "/inbox/e9", "loss-screen");
  await expect(page.getByText("Update unavailable")).toBeVisible();
  await shot(page, "22");
});

test("SOC-14 visiting another player's camp", async ({ page }) => {
  test.setTimeout(120_000);
  const { world } = await start(page);
  world.league = { status: "ok", tier: 2 };
  world.profile = {
    status: "ok", name: "Maja", look: LOOKS.maja, backdrop: "bloom", pet: "unicorn", relation: "friend", friendshipId: "f1", level: 24, since: 2026, sharedCount: 12,
    guild: { id: uuid(9), name: "Heron", emblem: "heron" },
    cards: [card("p1", "Maja", "walk", { areaM2: 30_000, silhouette: MAJA }), card("p2", "Maja", "run", { minutes: 41 }), card("p3", "Maja", "cycle", { distanceM: 14_000, minutes: 52 })],
  };
  await open(page, "/players/Maja", "profile-connection");
  await expect(visible(page, "profile-guild")).toHaveAccessibleName("Guild: Heron");
  await expect(visible(page, "profile-league")).toHaveAccessibleName("Silver League");
  await expect(visible(page, "friend-card")).toHaveCount(3);
  await shot(page, "23");
  world.league = { status: "ok", tier: 5 };
  world.profile = { status: "ok", name: "Jure", look: LOOKS.jure, backdrop: "harvest", pet: null, relation: "none", friendshipId: null };
  await open(page, "/players/Jure", "profile-league");
  // Only friends and fellow members are told a guild; a stranger's stays unknown, never "No guild".
  await expect(visible(page, "profile-guild")).toHaveCount(0);
  await expect(page.getByText(/no guild/i)).toHaveCount(0);
  await shot(page, "24");
  await page.getByRole("button", { name: "Add friend", exact: true }).click();
  await expect.poll(() => world.calls.filter(({ name }) => name === "friend_request").map(({ body }) => body)).toEqual([{ p_name: "Jure" }]);
  world.league = { status: "hidden" };
  world.profile = { status: "ok", name: "Nika", look: LOOKS.nika, backdrop: "hollow", pet: null, relation: "incoming", friendshipId: "f4" };
  await open(page, "/players/Nika", "player-screen");
  await expect(page.getByRole("button", { name: "Accept request", exact: true })).toBeVisible();
  await expect(visible(page, "profile-league")).toHaveCount(0);
  await shot(page, "25");
  world.profile = { status: "not_found" };
  await open(page, "/players/Nobody?from=territory", "profile-unavailable");
  await expect(page.getByRole("button", { name: "Back to map", exact: true })).toBeVisible();
  await shot(page, "26");
});

test("The route draws itself once and is there at once with Reduce Motion", async ({ page }) => {
  const { phone } = await start(page, { reduceMotion: true });
  record(phone, 1, morning);
  await open(page, "/activity", "sky-route");
  await shot(page, "M01-still", 0);
});
