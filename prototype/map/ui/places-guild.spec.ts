// The Guild tab as the guild's hall (design/places/guild and navigation 2): its rules and every frame at 390 × 844. The
// account is real; the guild's answers are made by the test, so each state is exact. The server's own rules are in
// acceptance (the guild suite). PLACES_SHOTS=<folder> also saves one screenshot per frame:
//   SUPABASE_WORKDIR=<isolated supabase copy> PLACES_SHOTS=/tmp/guild npx playwright test ui/places-guild.spec.ts
import { expect, test, type Page } from "@playwright/test";
import { cellToLatLng, gridDisk, latLngToCell } from "h3-js";
import { guildPictures } from "../src/guild/mapPicture";
import type { DiscoverHit, GuildState, GuildSummary, GuildView, RosterEntry, StaffView } from "../src/guild/types";
import type { League } from "../src/scoreboard/LeaguePanel";
import { register } from "./accountFixture";
import { startAdventure } from "./adventure";
import { emulateSafeArea } from "./device";
import { stubGps } from "./gps";
import { bridgeWalkDatabase } from "./sqliteBridge";

const out = process.env.PLACES_SHOTS;
// PLACES_SIZE=375x667 checks another phone.
const [width, height] = (process.env.PLACES_SIZE ?? "390x844").split("x").map(Number);
test.use({ viewport: { width, height }, deviceScaleFactor: 2, timezoneId: "Europe/Ljubljana", locale: "en-GB" });

/** The server counts 2,150 m² for each cell. */
const CELL = 2150;
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const look = (head: string, outfit: string) => ({ head, outfit, pack: "daypack" });
const guild = (n: number, name: string, emblem: GuildSummary["emblem"], more: Partial<GuildSummary> = {}): GuildSummary =>
  ({ id: id(n), name, description: "Waders of the river bend", emblem, policy: "request", members: 6, areaM2: 33 * CELL, mix: { walker: 3, runner: 2, cyclist: 1 }, leader: null, ...more });
const HERON = guild(1, "Heron", "heron");
const EMBER = guild(2, "Ember Watch", "ember", { description: "First out, last home", policy: "open", members: 8, areaM2: 24 * CELL, mix: { walker: 2, runner: 5, cyclist: 1 } });
const NORTHGATE = guild(3, "Northgate", "northgate", { description: "Exploring the trails north of the river", members: 5, areaM2: 19 * CELL });
const MOSSGATE = guild(4, "Mossgate", "mossgate", { members: 3, areaM2: 7 * CELL });
const hit = (g: GuildSummary, more: Partial<DiscoverHit> = {}): DiscoverHit => ({ ...g, nearYou: true, requested: false, ...more });
const member = (name: string, role: RosterEntry["role"], areaM2: number, wears: ReturnType<typeof look> | null, more: Partial<RosterEntry> = {}): RosterEntry =>
  ({ name, role, areaM2, look: wears, specialization: "walker", you: false, ...more });
const ROSTER = [
  member("Maja", "leader", 9 * CELL, look("trail_beanie", "ranger_coat")), member("Trailkeeper", "officer", 6 * CELL, look("gold_cap", "trail_jacket"), { you: true }),
  member("Luka", "member", 5 * CELL, look("ranger_hat", "ranger_coat")), member("Tine", "member", 5 * CELL, look("aviator_goggles", "rain_slicker")),
  member("Eva", "member", 5 * CELL, look("trail_beanie", "trail_jacket")), member("Jan", "member", 4 * CELL, look("straw_hat", "rain_slicker")),
];
/** An uneven patch of ground, as a phone that explored part of it would know it. */
const home = latLngToCell(46.5547, 15.6459, 11);
const GROUND = gridDisk(home, 7).filter((cell) => {
  const [lat, lng] = cellToLatLng(cell);
  return (lat - 46.5547) * 1.3 + (lng - 15.6459) < 0.0024 && (lng - 15.6459) * 0.6 - (lat - 46.5547) < 0.0021;
});
const row = (rank: number, name: string, points: number, more: object = {}) => ({ rank, name, points, toTier: 3, mine: false, emblem: "ember", look: null, profile: false, ...more });
const LEAGUE = {
  status: "ok", round: 3, rounds: 8, endsAt: Date.now() + 6 * 86_400_000, serverNow: Date.now(), phase: "active", tier: 3,
  rows: [row(1, "Ember Watch", 146), row(2, "Heron", 126, { mine: true, emblem: "heron" }), row(3, "Northgate", 90, { emblem: "northgate" })],
} as unknown as League;

type World = {
  offline: boolean;
  state: GuildState;
  view: GuildView;
  hits: DiscoverHit[];
  staff: StaffView;
  cells: string[];
  league: League | null;
  friends: { name: string; look: object }[];
  taken: boolean;
  calls: { name: string; body: Record<string, unknown> | null }[];
};
const nobody: GuildState = { guild: null, role: null, specialization: null, requests: 0, waitMs: 0, pending: [], invites: [] };

async function start(page: Page, options: { gps?: "forbid" | "stream"; largeText?: boolean; reduceMotion?: boolean } = {}) {
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  // Pictures are compared as they rest; the motion has its own test.
  if (options.reduceMotion ?? !!out) await page.emulateMedia({ reducedMotion: "reduce" });
  if (options.largeText) await page.addInitScript(() => { (globalThis as Record<string, unknown>).__waybornTestLargeText = true; });
  await stubGps(page, options.gps ?? "forbid");
  await bridgeWalkDatabase(page);
  const world: World = {
    offline: false, hits: [hit(HERON), hit(EMBER), hit(NORTHGATE), hit(MOSSGATE)], cells: GROUND, league: LEAGUE, taken: false, calls: [], staff: { status: "ok", requests: [], invites: [] },
    state: { ...nobody, guild: HERON, role: "officer", specialization: "walker", requests: 1 },
    view: { status: "ok", guild: HERON, member: true, role: "officer", requested: false, roster: ROSTER },
    friends: [{ name: "Nika", look: look("ranger_hat", "rain_slicker") }, { name: "Jure", look: look("straw_hat", "trail_jacket") }],
  };
  const rpc = (name: string, answer: (body: Record<string, unknown> | null) => unknown) =>
    page.route(`**/rest/v1/rpc/${name}`, async (route) => {
      if (world.offline) return route.abort("internetdisconnected");
      const body = route.request().postDataJSON() as Record<string, unknown> | null;
      world.calls.push({ name, body });
      const json = answer(body);
      return json === null ? route.abort("internetdisconnected") : route.fulfill({ json: json as object });
    });
  await rpc("guild_state", () => world.state);
  await rpc("guild_view", (body) => {
    const asked = [HERON, EMBER, NORTHGATE, MOSSGATE].find((g) => g.id === body?.p_guild);
    if (world.view.status === "ok" && world.view.guild.id === body?.p_guild) return world.view;
    if (!asked) return { status: "not_found" };
    return { status: "ok", guild: asked, member: false, role: null, requested: world.state.pending.some((p) => p.guild.id === asked.id), roster: null };
  });
  await rpc("guild_discover", (body) => world.hits.filter(({ name }) => !body?.p_query || name.toLowerCase().includes(String(body.p_query).toLowerCase())));
  await rpc("guild_territory", () => ({ status: "ok", cells: world.cells.map((cell, i) => [cell, i % 3 ? "Maja" : "Trailkeeper", i % 3 === 0]), next: null, totalM2: world.state.guild?.areaM2 ?? 0 }));
  // The map on the wall is drawn by the server from the ground of every member (change 0071).
  await page.route("**/functions/v1/guild-map", (route) => {
    if (world.offline) return route.abort("internetdisconnected");
    const held = [{ name: "Maja", you: false, flag: "pink", cells: world.cells.filter((_, i) => i % 3 > 0) }, { name: "Trailkeeper", you: true, flag: null, cells: world.cells.filter((_, i) => i % 3 === 0) }];
    const members = world.cells.length ? held.map(({ cells, ...member }) => ({ ...member, areaM2: cells.length * 2150 })) : [];
    return route.fulfill({ headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, json: { status: "ok", members, ...guildPictures(held.map(({ cells }) => cells)) } });
  });
  await rpc("guild_requests_view", () => world.staff);
  await rpc("guild_specialization_set", () => ({ status: "ok" }));
  await rpc("guild_name_check", () => ({ status: world.taken ? "taken" : "ok" }));
  // Frontier has its boards, so the league card has somewhere to lead.
  await rpc("scoreboard_settings", () => ({
  status: "ok", agreement: "scoreboard-disclosure-v1", agreed: true, local: true, national: true, revision: 1,
  country: "SI", municipality: "070", municipalityLabel: "Maribor", homes: {}, supported: ["SI"],
}));
  await rpc("league_view", (body) => (body?.p_guild ? world.league : { ...LEAGUE, status: "pending" }));
  await rpc("friends_view", () => ({ friends: world.friends.map((friend, i) => ({ friendshipId: id(90 + i), since: Date.now(), ...friend })), incoming: [], outgoing: [] }));
  await register(page);
  return { world, rpc };
}

const settle = (page: Page, ms = 700) => page.waitForTimeout(ms);
async function shot(page: Page, name: string) {
  if (!out) return;
  await settle(page);
  await page.screenshot({ path: `${out}/${name}.png` });
}
const visible = (page: Page, testId: string) => page.getByTestId(testId).filter({ visible: true });
async function open(page: Page, path: string, ready: string) {
  await page.goto(path);
  await expect(visible(page, ready).first()).toBeVisible({ timeout: 30_000 });
}
const menu = (page: Page) => page.getByRole("menuitem").evaluateAll((items) => items.map((item) => item.getAttribute("aria-label")));
const memberRow = (page: Page, name: string) => visible(page, `member-${name}`);

test("Your hall: who you are together, your ground, your league and one tap to the rest", async ({ page }) => {
  test.setTimeout(180_000);
  const { world } = await start(page);
  await open(page, "/guild", "guild-league");
  const hall = visible(page, "guild-screen");
  await expect(hall.getByRole("heading", { name: "Heron" })).toBeVisible();
  await expect(hall).toContainText("Waders of the river bend");
  for (const total of ["Members: 6", "Guild territory: 33 cells", "You hold: 6 cells"]) await expect(hall.getByLabel(total, { exact: true })).toBeVisible();
  // Decided 24 December 2026: the league card stands where the Frontier button was.
  await expect(visible(page, "guild-league")).toHaveAccessibleName("2nd in the Gold league, 21 pts to take 1st");
  await expect(hall.getByText("Go to Frontier")).toHaveCount(0);
  await expect(visible(page, "guild-requests-row")).toHaveAccessibleName("Join requests, 1 waiting");
  await expect(visible(page, "guild-invite")).toHaveCount(0);
  await expect(visible(page, "guild-members")).toHaveAccessibleName("Members, You’re an Officer");
  await expect(visible(page, "guild-territory")).toHaveAccessibleName("Guild territory");
  await expect(hall.getByLabel(/^Map of Heron’s ground\. Maja: \d+ cells, You: \d+ cells$/)).toHaveCount(1);
  await shot(page, "01");
  await visible(page, "guild-league").click();
  // It opens on the guild league in the Frontier tab, and the request is honoured once.
  await expect(visible(page, "frontier-overview")).toBeVisible();
  await expect(page).toHaveURL(/\/frontier$/);
  await expect(page.getByRole("tab", { name: "Frontier", exact: true })).toHaveAttribute("aria-selected", "true");
  const overview = visible(page, "frontier-overview");
  await expect(overview.getByRole("tab", { name: "Guilds", exact: true })).toHaveAttribute("aria-selected", "true");
  await shot(page, "frontier");
  // The player can move on, and the card leads back to the guild league.
  await overview.getByRole("tab", { name: "League", exact: true }).click();
  await expect(overview.getByRole("tab", { name: "League", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Guild", exact: true }).click();
  await visible(page, "guild-league").click();
  await expect(overview.getByRole("tab", { name: "Guilds", exact: true })).toHaveAttribute("aria-selected", "true");

  // 02: a member sees neither requests nor invitations.
  world.state = { ...world.state, guild: EMBER, role: "member", requests: 0 };
  world.view = { status: "ok", guild: EMBER, member: true, role: "member", requested: false, roster: ROSTER.map((entry) => (entry.you ? { ...entry, role: "member" as const, areaM2: 2 * CELL } : entry)) };
  await open(page, "/guild", "guild-members");
  await expect(hall.getByLabel("You hold: 2 cells", { exact: true })).toBeVisible();
  await expect(visible(page, "guild-requests-row")).toHaveCount(0);
  await expect(visible(page, "guild-invite")).toHaveCount(0);
  await expect(visible(page, "guild-members")).toHaveAccessibleName("Members, You’re a Member");
  await shot(page, "02");

  // 03: a new guild, with nothing on the wall yet and no place in a league.
  const owls = guild(9, "Night Owls", "starfall", { description: "Out after sunset", members: 1, areaM2: 0 });
  world.state = { ...world.state, guild: owls, role: "leader" };
  world.view = { status: "ok", guild: owls, member: true, role: "leader", requested: false, roster: [{ ...ROSTER[1], role: "leader", areaM2: 0 }] };
  world.cells = [];
  world.league = { ...LEAGUE, status: "unseated" };
  await open(page, "/guild", "guild-invite");
  await expect(hall.getByLabel("Member: 1", { exact: true })).toBeVisible();
  await expect(visible(page, "guild-league")).toHaveAccessibleName("Guild league, No seat this round");
  await expect(visible(page, "guild-territory")).toHaveAccessibleName("Guild territory, Nothing yet");
  await expect(visible(page, "guild-ground")).toHaveCount(0);
  await shot(page, "03");
});

test("Out of reach, large text and during an adventure", async ({ browser }) => {
  test.setTimeout(240_000);
  const one = async (options: Parameters<typeof start>[1], run: (page: Page, given: Awaited<ReturnType<typeof start>>) => Promise<void>) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    try { await run(page, await start(page, options)); } finally { await context.close(); }
  };
  await one({}, async (page, { world }) => {
    world.offline = true;
    await open(page, "/guild", "guild-screen");
    await expect(visible(page, "guild-screen")).toContainText("Connect to the internet to load your guild.");
    await shot(page, "05");
    world.offline = false;
    await visible(page, "guild-screen").getByRole("button", { name: "Try again" }).click();
    await expect(visible(page, "guild-league")).toBeVisible();
    // Once known, the hall stays while the server is away.
    world.offline = true;
    await page.getByRole("tab", { name: "Activity", exact: true }).click();
    await page.getByRole("tab", { name: "Guild", exact: true }).click();
    await expect(visible(page, "guild-stale")).toBeVisible();
    await expect(visible(page, "guild-screen").getByLabel("Members: 6", { exact: true })).toBeVisible();
    await shot(page, "stale");
  });
  await one({ largeText: true }, async (page) => {
    await open(page, "/guild", "guild-league");
    await expect(visible(page, "guild-members")).toHaveAccessibleName("Members, You’re an Officer");
    await shot(page, "06");
  });
  await one({ gps: "stream" }, async (page) => {
    await open(page, "/", "choose-name");
    await startAdventure(page);
    await page.getByRole("tab", { name: "Guild", exact: true }).click();
    await expect(visible(page, "guild-league")).toBeVisible();
    await expect(visible(page, "active-adventure-banner")).toBeVisible();
    await shot(page, "04");
  });
});

test("Members, their options, About and leaving", async ({ page }) => {
  test.setTimeout(180_000);
  const { world, rpc } = await start(page);
  world.staff = { status: "ok", requests: [{ requestId: id(70), name: "Nika", look: look("ranger_hat", "rain_slicker"), at: Date.now() }], invites: [] };
  await rpc("guild_request_respond", (body) => {
    world.staff = { status: "ok", requests: [], invites: [] };
    world.state = { ...world.state, requests: 0 };
    return { status: body?.p_accept ? "accepted" : "declined" };
  });
  await open(page, "/guild", "guild-requests-row");
  await visible(page, "guild-requests-row").click();
  const members = visible(page, "guild-members-screen");
  await expect(members.getByRole("heading", { name: "Join request", exact: true })).toBeVisible();
  await expect(visible(page, "request-Nika")).toContainText("Wants to join");
  await expect(members.getByRole("heading", { name: "6 members" })).toBeVisible();
  await expect(memberRow(page, "Trailkeeper")).toContainText("Officer  ·  You");
  // An Officer manages Members only.
  await expect(members.getByRole("button", { name: "More for Maja" })).toHaveCount(0);
  await shot(page, "07");
  await members.getByRole("button", { name: "Accept Nika" }).click();
  await expect(members).toContainText("Request accepted.");
  await expect(visible(page, "guild-requests")).toHaveCount(0);
  await members.getByRole("button", { name: "More for Luka" }).click();
  await expect.poll(() => menu(page)).toEqual(["Report", "Block", "Remove from guild"]);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await members.getByRole("button", { name: "Back", exact: true }).click();
  await expect(visible(page, "guild-invite")).toBeVisible();

  await visible(page, "guild-more").click();
  const about = page.getByTestId("guild-about-sheet");
  for (const mix of ["Walkers: 3", "Runners: 2", "Cyclist: 1"]) await expect(about.getByLabel(mix, { exact: true })).toBeVisible();
  await expect(about.getByLabel("By request. A leader or officer reviews each request.")).toBeVisible();
  await expect.poll(() => menu(page)).toEqual(["Report guild", "Leave guild"]);
  await shot(page, "09");
  await page.getByRole("menuitem", { name: "Leave guild" }).click();
  await expect(page.getByTestId("confirm-sheet")).toContainText("You’ll need to wait 24 hours before joining or creating another guild.");
  await shot(page, "11");
  await page.getByTestId("confirm-sheet").getByRole("button", { name: "Cancel" }).click();

  // The Leader.
  world.state = { ...world.state, role: "leader" };
  const led = ROSTER.map((entry) => (entry.you ? { ...entry, role: "leader" as const } : entry.name === "Maja" ? { ...entry, role: "officer" as const } : entry));
  world.view = { status: "ok", guild: HERON, member: true, role: "leader", requested: false, roster: [led[1], led[0], ...led.slice(2)] };
  await open(page, "/guild", "guild-members");
  await visible(page, "guild-more").click();
  await expect.poll(() => menu(page)).toEqual(["Edit guild", "Report guild", "Disband guild"]);
  await expect(about).toContainText("To leave, open a member’s options and choose Make Leader.");
  await shot(page, "10");
  await about.getByRole("button", { name: "Done" }).click();
  await visible(page, "guild-members").click();
  await members.getByRole("button", { name: "More for Luka" }).click();
  await expect.poll(() => menu(page)).toEqual(["Make Officer", "Make Leader", "Report", "Block", "Remove from guild"]);
  await shot(page, "08");
});

test("TEAM-21: new clothes are worn in the guild at once, without opening the app again", async ({ page }) => {
  test.setTimeout(120_000);
  const { world, rpc } = await start(page);
  // Your own wardrobe: the real answer with a headscarf in it, which the server saves.
  let worn = "gold_cap";
  await rpc("equip_appearance", (body) => { worn = String(body?.p_head); return { status: "ok" }; });
  await page.route("**/rest/v1/rpc/economy_state", async (route) => {
    const state = await (await route.fetch()).json();
    const cap = state.catalog.find((item: { id: string }) => item.id === "gold_cap");
    state.catalog = [...state.catalog.filter((item: { id: string }) => item.id !== "headscarf"), { ...cap, id: "headscarf", name: "Headscarf" }];
    state.inventory = [...state.inventory, { itemId: "headscarf", source: "starter", at: 0 }];
    state.appearance = { ...state.appearance, head: worn };
    await route.fulfill({ json: state });
  });
  // The guild's answer from when the app opened: you in the gold cap, and Eva in what you are about to put on.
  world.view = { status: "ok", guild: HERON, member: true, role: "officer", requested: false,
    roster: ROSTER.map((entry) => (entry.name === "Eva" ? { ...entry, look: look("headscarf", "trail_jacket") } : entry)) };
  await open(page, "/guild", "guild-members");
  await visible(page, "guild-members").click();
  const members = visible(page, "guild-members-screen");
  const face = (name: string) => members.getByTestId(`member-${name}`).locator("img").first().getAttribute("src");
  await expect(members.getByTestId("member-Eva").locator("img").first()).toBeAttached();
  expect(await face("Trailkeeper")).not.toBe(await face("Eva"));
  await members.getByRole("button", { name: "Back", exact: true }).click();

  // The page is never loaded again from here on.
  await page.evaluate(() => { (globalThis as Record<string, unknown>).sameRun = true; });
  await page.getByRole("tab", { name: "Profile", exact: true }).click();
  await page.getByRole("button", { name: /^Customize/ }).filter({ visible: true }).first().click();
  const customize = visible(page, "customize-screen");
  await customize.getByRole("tab", { name: "Head", exact: true }).click();
  await customize.getByTestId("slot-headscarf").click();
  await customize.getByRole("button", { name: "Save", exact: true }).click();
  await expect(customize.getByTestId("slot-headscarf")).toHaveAccessibleName("Headscarf, Equipped");
  await page.getByRole("tab", { name: "Guild", exact: true }).click();
  await shot(page, "01-new-clothes");
  await visible(page, "guild-members").click();
  await expect.poll(async () => (await face("Trailkeeper")) === (await face("Eva"))).toBe(true);
  expect(await page.evaluate(() => (globalThis as Record<string, unknown>).sameRun)).toBe(true);
});

test("TEAM-22: another member's new clothes show the next time the guild is opened, without opening the app again", async ({ page }) => {
  test.setTimeout(120_000);
  const { world } = await start(page);
  const wearing = (head: string) => ({ status: "ok" as const, guild: HERON, member: true, role: "officer" as const, requested: false,
    roster: ROSTER.map((entry) => (entry.name === "Luka" ? { ...entry, look: look(head, "trail_jacket") } : entry.name === "Eva" ? { ...entry, look: look("headscarf", "trail_jacket") } : entry)) });
  world.view = wearing("ranger_hat");
  await open(page, "/guild", "guild-members");
  await page.evaluate(() => { (globalThis as Record<string, unknown>).sameRun = true; });
  await visible(page, "guild-members").click();
  const members = visible(page, "guild-members-screen");
  const face = (name: string) => members.getByTestId(`member-${name}`).locator("img").first().getAttribute("src");
  expect(await face("Luka")).not.toBe(await face("Eva"));
  await members.getByRole("button", { name: "Back", exact: true }).click();
  await page.getByRole("tab", { name: "Profile", exact: true }).click();

  // Luka changes on their own phone. Opening the guild asks for it once more, and the members' page shows the answer.
  world.view = wearing("headscarf");
  const asked = () => world.calls.filter(({ name }) => name === "guild_view").length;
  const before = asked();
  await page.getByRole("tab", { name: "Guild", exact: true }).click();
  await expect.poll(asked).toBe(before + 1);
  // Nothing more arrives, so what the members' page shows comes from that visit.
  world.offline = true;
  await visible(page, "guild-members").click();
  await expect.poll(async () => (await face("Luka")) === (await face("Eva"))).toBe(true);
  expect(await page.evaluate(() => (globalThis as Record<string, unknown>).sameRun)).toBe(true);
});

test("TEAM-19, TEAM-20: a plus sends a friend request to a member who is not a friend yet, and a tap opens their profile", async ({ page }) => {
  test.setTimeout(180_000);
  const { world, rpc } = await start(page);
  // As a Member: everyone can add friends, not only the staff. Jan and the player blocked each other.
  world.state = { ...world.state, role: "member", requests: 0 };
  world.view = { status: "ok", guild: HERON, member: true, role: "member", requested: false,
    roster: ROSTER.map((entry) => (entry.you ? { ...entry, role: "member" as const } : entry.name === "Jan" ? { ...entry, look: null, blocked: true } : entry)) };
  const person = (n: number, name: string) => ({ friendshipId: id(n), name, look: look("ranger_hat", "ranger_coat"), at: Date.now(), lastShared: null });
  const friends = { friends: [person(90, "Luka")], incoming: [person(91, "Tine")], outgoing: [] as ReturnType<typeof person>[] };
  let answer: string | null = "request_limit";
  await rpc("friends_view", () => friends);
  await rpc("friend_request", (body) => {
    if (answer === "requested") friends.outgoing.push(person(92, String(body?.p_name)));
    return answer && { status: answer };
  });
  await rpc("friend_respond", () => {
    friends.friends.push(...friends.incoming.splice(0));
    return { status: "friends" };
  });
  await open(page, "/guild/members", "befriend-Maja");
  const members = visible(page, "guild-members-screen");
  const plus = (name: string) => members.getByRole("button", { name: `Add ${name} as a friend` });
  await expect(plus("Maja")).toHaveCount(1);
  await expect(plus("Eva")).toHaveCount(1);
  // Not for yourself, a friend, someone who already asked you, or across a block.
  for (const name of ["Trailkeeper", "Luka", "Tine", "Jan"]) await expect(plus(name)).toHaveCount(0);
  await shot(page, "07-add-friend");

  // A refusal and a lost connection say so, and the plus stays.
  await plus("Eva").click();
  await expect(members).toContainText("You have 20 requests waiting.");
  answer = null;
  await plus("Eva").click();
  await expect(members).toContainText("Can’t reach Wayborn. The request was not sent.");
  await expect(plus("Eva")).toHaveCount(1);

  answer = "requested";
  await plus("Eva").click();
  await expect(members).toContainText("Request sent.");
  await expect(memberRow(page, "Eva")).toContainText("Requested");
  await expect(plus("Eva")).toHaveCount(0);
  expect(world.calls.filter(({ name }) => name === "friend_request").at(-1)?.body).toEqual({ p_name: "Eva" });
  await members.getByRole("button", { name: "Accept Tine’s friend request" }).click();
  await expect(members).toContainText("You are friends.");
  await expect(memberRow(page, "Tine")).not.toContainText("Accept");
  expect(world.calls.find(({ name }) => name === "friend_respond")?.body).toEqual({ p_friendship: id(91), p_accept: true });
  await shot(page, "07-requested");

  // A tap on a member opens their profile and Back returns; there is no way in to yourself or across a block (TEAM-15).
  await rpc("player_profile", (body) => ({ status: "ok", name: body?.p_name, look: look("trail_beanie", "ranger_coat"), relation: "none", friendshipId: null }));
  await members.getByRole("button", { name: "Maja, Leader", exact: true }).click();
  await expect(visible(page, "player-screen").getByRole("heading", { name: "Maja" })).toBeVisible();
  expect(world.calls.filter(({ name }) => name === "player_profile").at(-1)?.body).toEqual({ p_name: "Maja" });
  await visible(page, "player-screen").getByRole("button", { name: "Back", exact: true }).click();
  await expect(members).toBeVisible();
  for (const name of ["Trailkeeper", "Jan"]) await expect(members.getByRole("button", { name: new RegExp(`^${name},`) })).toHaveCount(0);
});

test("Guild territory shows whose ground is whose, and friends can be invited", async ({ page }) => {
  test.setTimeout(180_000);
  const { world, rpc } = await start(page);
  await open(page, "/guild", "guild-territory");
  await visible(page, "guild-territory").click();
  const table = visible(page, "guild-territory-screen");
  await expect(table).toContainText("Ground that is far apart is drawn closer together.");
  for (const name of ["Maja", "You"]) await expect(visible(page, "guild-ground-colors").getByText(name, { exact: true })).toBeVisible();
  await expect(table.getByLabel("Guild territory: 33 cells", { exact: true })).toBeVisible();
  await expect(table.getByLabel(/^Map of Heron’s ground/)).toHaveCount(1);
  await shot(page, "12");
  await visible(page, "guild-show-on-map").click();
  await expect(page.getByTestId("map-home")).toBeVisible();
  // It is the same Map, not a second one over the page.
  await expect(page.getByTestId("guild-territory-screen")).toHaveCount(0);

  world.cells = [];
  await open(page, "/guild/territory", "guild-go-to-map");
  await expect(table).toContainText("No guild territory yet");
  await expect(visible(page, "guild-ground")).toHaveCount(0);
  await shot(page, "13");

  world.staff = { status: "ok", requests: [], invites: [{ inviteId: id(80), name: "Jure", look: look("straw_hat", "trail_jacket") }], inGuild: [] };
  await rpc("guild_invite", () => ({ status: "invited" }));
  await open(page, "/guild/invite", "invite-Jure");
  await expect(visible(page, "invite-Jure")).toContainText("Invitation sent");
  await expect(visible(page, "invite-Jure")).toContainText("Withdraw");
  await shot(page, "14");
  await visible(page, "invite-Nika").click();
  await expect(visible(page, "guild-invite-screen")).toContainText("Invitation sent to Nika.");
  expect(world.calls.find(({ name }) => name === "guild_invite")?.body).toMatchObject({ p_name: "Nika" });

  // Nika has joined a guild: there is nothing left to invite them to. With everyone in a guild the page says so.
  world.staff = { ...world.staff, inGuild: ["Nika"] } as typeof world.staff;
  await open(page, "/guild/invite", "invite-Jure");
  await expect(visible(page, "invite-Nika")).toHaveCount(0);
  world.staff = { status: "ok", requests: [], invites: [], inGuild: ["Jure", "Nika", "Maja", "Tine", "Ana", "Luka"] };
  await page.goto("/guild/invite");
  await expect(visible(page, "guild-invite-screen")).toContainText("All your friends are in a guild already.");
  await shot(page, "14-nobody");
});

test("The guild street: finding a guild, being invited, asking and waiting", async ({ page }) => {
  test.setTimeout(180_000);
  const { world, rpc } = await start(page);
  world.state = nobody;
  world.view = { status: "not_found" };
  await open(page, "/guild", "guild-row-Heron");
  const street = visible(page, "guild-screen");
  await expect(street.getByRole("heading", { name: "Guilds" })).toBeVisible();
  await expect(visible(page, "guild-row-Heron")).toHaveAccessibleName("Heron, 6 members, 33 cells");
  await expect(street.getByRole("tab", { name: "Near you" })).toHaveAttribute("aria-selected", "true");
  await expect(street.getByText("Frontier")).toHaveCount(0);
  await shot(page, "15");

  world.state = { ...nobody, invites: [{ inviteId: id(60), guild: HERON, by: "Maja" }] };
  await open(page, "/guild", "guild-invite");
  await expect(visible(page, "guild-invite")).toContainText("Maja invited you to Heron");
  await shot(page, "16");

  // A guild you asked stands above the list, once.
  world.state = { ...nobody, pending: [{ requestId: id(61), guild: HERON }] };
  world.hits = [hit(HERON, { requested: true }), hit(EMBER), hit(NORTHGATE), hit(MOSSGATE)];
  await open(page, "/guild", "guild-pending");
  await expect(visible(page, "guild-pending")).toContainText("Request sent to Heron");
  await expect(visible(page, "guild-row-Ember Watch")).toBeVisible();
  await expect(visible(page, "guild-row-Heron")).toHaveCount(0);
  await shot(page, "17");
  await visible(page, "guild-search").getByRole("textbox").fill("heron");
  await expect(visible(page, "guild-row-Heron")).toHaveAccessibleName("Heron, 6 members, 33 cells, request sent");
  await rpc("guild_request_cancel", () => {
    world.state = nobody;
    return { status: "ok" };
  });
  await visible(page, "guild-pending").getByRole("button", { name: "Cancel request to Heron" }).click();
  await expect(visible(page, "guild-pending")).toHaveCount(0);

  world.hits = [hit(HERON), hit(EMBER)];
  world.state = { ...nobody, waitMs: 22.5 * 3_600_000 };
  await open(page, "/guild", "guild-wait");
  await expect(visible(page, "guild-wait")).toContainText("You can join or create a guild in 23 h.");
  await expect(visible(page, "create-guild")).toBeDisabled();
  await shot(page, "18");

  world.state = nobody;
  await open(page, "/guild", "guild-row-Heron");
  await visible(page, "guild-search").getByRole("textbox").fill("Foxglove");
  await expect(street).toContainText("No guild with that name");
  await visible(page, "guild-search").getByRole("textbox").blur();
  await shot(page, "19");
  // The way to a guild of your own is on the empty plot too.
  await street.getByRole("button", { name: "Create guild" }).last().click();
  await expect(visible(page, "create-guild-screen")).toBeVisible();
});

test("At a guild's door", async ({ page }) => {
  test.setTimeout(180_000);
  const { world, rpc } = await start(page);
  world.state = nobody;
  world.view = { status: "not_found" };
  const door = visible(page, "guild-detail-screen");
  await open(page, `/guild/${HERON.id}`, "guild-join");
  await expect(door.getByLabel("By request. A leader or officer reviews your request.")).toBeVisible();
  await shot(page, "21");
  await open(page, `/guild/${EMBER.id}`, "guild-join");
  await expect(visible(page, "guild-join")).toHaveAccessibleName("Join guild");
  await shot(page, "22");

  await rpc("guild_request", () => {
    world.state = { ...nobody, pending: [{ requestId: id(61), guild: HERON }] };
    return { status: "requested", requestId: id(61) };
  });
  await open(page, `/guild/${HERON.id}`, "guild-join");
  await visible(page, "guild-join").click();
  await expect(visible(page, "guild-request-sent")).toContainText("You can still compete in Frontier.");
  await expect(visible(page, "guild-cancel-request")).toBeEnabled();
  await shot(page, "23");

  // A full guild, and the wait after leaving one, say why the button rests.
  world.state = { ...nobody, waitMs: 3_600_000 };
  await open(page, `/guild/${EMBER.id}`, "guild-join");
  await expect(visible(page, "guild-join")).toBeDisabled();
  await expect(door).toContainText("You can join a guild in 1 h.");
  await shot(page, "door-wait");

  world.state = { ...nobody, guild: HERON, role: "member", specialization: "walker" };
  await open(page, `/guild/${NORTHGATE.id}?from=profile`, "guild-back");
  await expect(door.getByLabel("You’re a member of Heron. You can only belong to one guild at a time.")).toBeVisible();
  await expect(visible(page, "guild-join")).toHaveCount(0);
  await expect(visible(page, "guild-back")).toHaveAccessibleName("Back to profile");
  await shot(page, "24");

  world.state = nobody;
  await page.goto(`/guild/${id(99)}`);
  await expect(door).toContainText("Guild not available");
  await shot(page, "25");
  await door.getByRole("button", { name: "Back to Guild" }).click();
  await expect(visible(page, "guild-row-Heron")).toBeVisible();
});

test("A link to your own guild opens the hall, its members or its territory, and joining walks you in", async ({ page }) => {
  test.setTimeout(180_000);
  const { world, rpc } = await start(page);
  for (const [tab, screen] of [["members", "guild-members-screen"], ["territory", "guild-territory-screen"]]) {
    await page.goto(`/guild/${HERON.id}?tab=${tab}`);
    await expect(visible(page, screen)).toBeVisible({ timeout: 30_000 });
    await expect(visible(page, "guild-detail-screen")).toHaveCount(0);
  }
  await page.goto(`/guild/${HERON.id}`);
  await expect(page.getByTestId("guild-about-sheet")).toBeVisible({ timeout: 30_000 });
  await expect(visible(page, "guild-detail-screen")).toHaveCount(0);

  const mine = world.view;
  world.state = nobody;
  world.view = { status: "not_found" };
  await rpc("guild_request", () => {
    world.state = { ...nobody, guild: HERON, role: "member", specialization: "walker" };
    world.view = mine;
    return { status: "joined" };
  });
  await open(page, `/guild/${HERON.id}`, "guild-join");
  await visible(page, "guild-join").click();
  await expect(visible(page, "guild-league")).toBeVisible();
  await expect(page.getByTestId("guild-about-sheet")).toHaveCount(0);
});

test("The workshop: creating a guild and editing it", async ({ page }) => {
  test.setTimeout(180_000);
  const { world, rpc } = await start(page);
  world.state = nobody;
  await open(page, "/guild/create", "guild-create-submit");
  await expect(visible(page, "guild-create-submit")).toBeDisabled();
  await visible(page, "emblem-starfall").click();
  await expect(visible(page, "emblem-starfall")).toHaveAttribute("aria-checked", "true");
  const name = visible(page, "guild-name").getByRole("textbox");
  await name.fill("Night Owls");
  await visible(page, "guild-description").getByRole("textbox").fill("Out after sunset");
  await visible(page, "guild-description").getByRole("textbox").blur();
  await expect(visible(page, "guild-name")).toContainText("Night Owls is available");
  await expect(visible(page, "guild-create-submit")).toBeEnabled();
  await shot(page, "26");
  world.taken = true;
  await name.fill("Night Owl");
  await name.fill("Night Owls");
  await name.blur();
  await expect(visible(page, "guild-name")).toContainText("That name is taken. Try another.");
  await expect(visible(page, "guild-create-submit")).toBeDisabled();
  await shot(page, "27");

  world.state = { ...nobody, guild: HERON, role: "leader", specialization: "walker" };
  await rpc("guild_edit", () => ({ status: "ok" }));
  await open(page, "/guild/edit", "guild-create-submit");
  await expect(visible(page, "create-guild-screen")).toContainText("Can’t be changed");
  await expect(name).toHaveValue("Heron");
  await expect(name).not.toBeEditable();
  await shot(page, "28");
  await visible(page, "emblem-riverbend").click();
  await visible(page, "guild-create-submit").click();
  await expect.poll(() => world.calls.find(({ name: call }) => call === "guild_edit")?.body).toMatchObject({ p_emblem: "riverbend", p_policy: "request" });
});

test("The street is out of reach behind fog", async ({ page }) => {
  const { world, rpc } = await start(page);
  world.state = nobody;
  await page.unroute("**/rest/v1/rpc/guild_discover");
  await rpc("guild_discover", () => null);
  await page.goto("/guild");
  await expect(visible(page, "guild-screen")).toContainText("Connect to the internet to load guilds.", { timeout: 30_000 });
  await shot(page, "20");
});

test("With Reduce Motion the hall stands still; otherwise its members breathe", async ({ browser }) => {
  test.setTimeout(120_000);
  const frames = async (reduceMotion: boolean) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    try {
      await start(page, { reduceMotion });
      await open(page, "/guild", "guild-ground");
      await settle(page, 1500);
      const seen = new Set<string>();
      for (let i = 0; i < 10; i++) {
        seen.add((await page.screenshot({ clip: { x: 60, y: 300, width: 270, height: 170 } })).toString("base64"));
        await settle(page, 200);
      }
      return seen.size;
    } finally { await context.close(); }
  };
  expect(await frames(true)).toBe(1);
  expect(await frames(false)).toBeGreaterThan(2);
});

test("Creating a guild walks you from the street into your own hall", async ({ page }) => {
  test.setTimeout(120_000);
  const { world, rpc } = await start(page);
  world.state = { ...nobody, specialization: "walker" };
  const owls = guild(9, "Night Owls", "starfall", { members: 1, areaM2: 0 });
  await rpc("guild_create", () => {
    world.state = { ...world.state, guild: owls, role: "leader" };
    world.view = { status: "ok", guild: owls, member: true, role: "leader", requested: false, roster: [{ ...ROSTER[1], role: "leader", areaM2: 0 }] };
    return { status: "ok", id: owls.id };
  });
  await open(page, "/guild", "create-guild");
  await visible(page, "create-guild").click();
  await visible(page, "guild-name").getByRole("textbox").fill("Night Owls");
  await expect(visible(page, "guild-create-submit")).toBeEnabled();
  await visible(page, "guild-create-submit").click();
  await expect(visible(page, "guild-screen").getByRole("heading", { name: "Night Owls" })).toBeVisible();
  // One hall, one set of tabs: nothing is left standing over or under it.
  await expect(page.getByTestId("create-guild-screen")).toHaveCount(0);
  await expect(page.getByTestId("tab-bar")).toHaveCount(1);
});
