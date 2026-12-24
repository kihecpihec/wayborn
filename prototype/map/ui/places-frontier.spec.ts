// The Frontier tab as the mountain (design/places/frontier and navigation): its rules and every frame at 390 × 844. The account
// is real; the boards, leagues and seasons are made by the test, so each state is exact. The server's own rules are in
// acceptance (the scoreboard suite). PLACES_SHOTS=<folder> also saves one screenshot per frame:
//   SUPABASE_WORKDIR=<isolated supabase copy> PLACES_SHOTS=/tmp/frontier npx playwright test ui/places-frontier.spec.ts
import { expect, test, type Page } from "@playwright/test";
import type { CompetitionState, HistoryRound, SeasonView } from "../src/competition/types";
import type { GuildState } from "../src/guild/types";
import type { SeasonIntro } from "../src/scoreboard/seasonStart";
import type { OwnStanding, StandingRow, StandingsSettings, StandingsView } from "../src/scoreboard/types";
import { register } from "./accountFixture";
import { startAdventure } from "./adventure";
import { emulateSafeArea } from "./device";
import { stubGps } from "./gps";
import { bridgeWalkDatabase } from "./sqliteBridge";

const out = process.env.PLACES_SHOTS;
// PLACES_SIZE=375x667 checks another phone.
const [width, height] = (process.env.PLACES_SIZE ?? "390x844").split("x").map(Number);
test.use({ viewport: { width, height }, deviceScaleFactor: 2, timezoneId: "Europe/Ljubljana", locale: "en-GB" });

const now = Date.now();
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const look = (head: string, outfit: string) => ({ head, outfit, pack: "daypack" });
const LOOKS: Record<string, Record<string, unknown>> = {
  Trailkeeper: look("gold_cap", "trail_jacket"), Maja: look("star_beanie", "rain_slicker"), Luka: look("ranger_hat", "ranger_coat"), Tine: look("goggle_cap", "rust_poncho"),
  Nika: look("ranger_hat", "star_coat"), Jan: look("straw_hat", "rain_slicker"), Eva: look("star_beanie", "star_coat"),
};
const MARIBOR = { country: "SI", code: "070", label: "Maribor", local: true };
const SLOVENIA = { country: "SI", code: null, label: "Slovenia", local: false };
const row = (rank: number, name: string, points: number, more: Partial<StandingRow> = {}): StandingRow =>
  ({ rank, name, look: LOOKS[name] ?? null, points, mine: name === "Trailkeeper", profile: name !== "Trailkeeper", ...more });
const own = (more: Partial<OwnStanding> = {}): OwnStanding =>
  ({ name: "Trailkeeper", look: LOOKS.Trailkeeper, points: 62, qualified: true, neededCells: 0, published: true, rank: 4, place: null, private: false, gap: 5, ...more });
const round = (more: object = {}) => ({
  id: "round-3", round: 3, rounds: 8, seasonId: 1, season: "Dawnwatch", seasonKind: "official", seasonNumber: 1, status: "active",
  startsAt: now - 8 * DAY, endsAt: now + 6 * DAY + 4 * HOUR + 120_000, releaseAt: null, ...more,
}) as NonNullable<StandingsView["competition"]>;
const board = (more: Partial<StandingsView> = {}): StandingsView => ({
  status: "ok", serverNow: now, competition: round(), phase: "active", scope: MARIBOR, provisional: false, suppressed: false, total: 7, next: null,
  podium: [row(1, "Maja", 84), row(2, "Luka", 71), row(3, "Tine", 66)], rows: [row(5, "Nika", 58), row(6, "Jan", 54), row(7, "Eva", 50)], own: own(), ...more,
});
const NATIONAL = board({ scope: SLOVENIA, total: 40, podium: [row(1, "Maja", 412), row(2, "Luka", 388), row(3, "Tine", 351)],
  rows: [row(25, "Nika", 164), row(26, "Jan", 163, { profile: false }), row(28, "Eva", 159)], own: own({ rank: 27, points: 162, gap: 2 }) });
const REGIONS = ["Ajdovščina", "Ankaran", "Apače", "Beltinci", "Benedikt", "Bistrica ob Sotli", "Bled", "Bloke", "Maribor"]
  .map((label, i) => ({ code: label === "Maribor" ? "070" : String(i + 1).padStart(3, "0"), label }));
const SETTINGS: StandingsSettings = {
  status: "ok", agreement: "scoreboard-disclosure-v1", agreed: true, local: true, national: true, revision: 1,
  country: "SI", municipality: "070", municipalityLabel: "Maribor", homes: {}, supported: ["SI"],
};
const peer = (rank: number | null, name: string, points: number, toTier: number | null, more: object = {}) =>
  ({ mine: name === "Trailkeeper", rank, toTier, points, name, look: LOOKS[name] ?? null, emblem: null, ...more });
const race = (more: object) => ({ status: "ok", round: 3, rounds: 8, endsAt: now + 6 * DAY + 4 * HOUR + 120_000, serverNow: now, phase: "active", ...more });
const SILVER = race({ tier: 2, rows: [peer(1, "Trailkeeper", 62, 3), peer(2, "Maja", 58, 2), peer(3, "Luka", 54, 2), peer(4, "Tine", 45, 1)] });
const GUILDS = race({ tier: 3, contribution: { points: 18, renewals: 6, counted: true }, rows: [
  peer(1, "Northgate", 100, 4, { emblem: "northgate" }), peer(2, "Heron", 80, 3, { emblem: "heron", mine: true }),
  peer(3, "Mossgate", 60, 3, { emblem: "mossgate" }), peer(4, "Ember Watch", 45, 2, { emblem: "ember" })] });
const HERON: GuildState = {
  guild: { id: "00000000-0000-4000-8000-000000000001", name: "Heron", description: "Waders of the river bend", emblem: "heron", policy: "request", members: 6, areaM2: 71_000, mix: { walker: 3, runner: 2, cyclist: 1 }, leader: null },
  role: "member", specialization: "walker", requests: 0, waitMs: 0, pending: [], invites: [],
};
const SEASON = { id: 1, name: "Dawnwatch", kind: "official" as const, number: 1, open: false, startsAt: now - 36 * DAY, endsAt: now + 2 * DAY + 6 * HOUR + 120_000, rounds: 8 };
const past = (id: string, more: Partial<HistoryRound>): HistoryRound =>
  ({ ...round({ id, status: "released" }), guild: { name: "Heron", emblem: "heron", rank: 1, points: 90 }, boards: [], coins: 0, beta: false, items: [], flagged: false, ...more }) as HistoryRound;

type World = {
  offline: boolean;
  /** Answers wait until this is called. */
  release: (() => void) | null;
  settings: StandingsSettings;
  local: StandingsView;
  national: StandingsView;
  player: object;
  guilds: object;
  guild: GuildState;
  state: CompetitionState;
  season: SeasonView;
  history: HistoryRound[];
  intro: SeasonIntro;
  calls: { name: string; body: Record<string, unknown> | null }[];
};

async function start(page: Page, options: { gps?: "forbid" | "stream"; largeText?: boolean; reduceMotion?: boolean } = {}) {
  page.setDefaultTimeout(20_000);
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  // Pictures are compared as they rest; the motion has its own test.
  if (options.reduceMotion ?? !!out) await page.emulateMedia({ reducedMotion: "reduce" });
  if (options.largeText) await page.addInitScript(() => { (globalThis as Record<string, unknown>).__waybornTestLargeText = true; });
  if (options.gps) await stubGps(page, options.gps);
  await bridgeWalkDatabase(page);
  const world: World = {
    offline: false, release: null, settings: SETTINGS, local: board(), national: NATIONAL, player: SILVER, guilds: GUILDS, guild: HERON, history: [], intro: { status: "none" }, calls: [],
    state: { now, season: { ...SEASON, firstRoundAt: SEASON.startsAt, resetsAt: SEASON.endsAt }, current: { ...round(), rostered: true, guildRostered: true }, latest: null, upcoming: [], nextSeason: null },
    season: { status: "ok", season: SEASON, final: false, standings: [], myGuild: null, rewards: [], flagged: false },
  };
  const rpc = (name: string, answer: (body: Record<string, unknown> | null) => unknown, held = false) =>
    page.route(`**/rest/v1/rpc/${name}`, async (route) => {
      if (world.offline) return route.abort("internetdisconnected");
      const body = route.request().postDataJSON() as Record<string, unknown> | null;
      world.calls.push({ name, body });
      if (held && world.release) await new Promise<void>((resolve) => { world.release = resolve; });
      return route.fulfill({ json: answer(body) as object });
    });
  await rpc("scoreboard_settings", () => world.settings);
  await rpc("scoreboard_view", (body) => (body?.p_scope === "SI" ? world.national : world.local), true);
  await rpc("scoreboard_regions", () => ({ status: "ok", country: "SI", regions: REGIONS, next: null }));
  await rpc("league_view", (body) => (body?.p_guild ? world.guilds : world.player));
  await rpc("guild_state", () => world.guild);
  await rpc("competition_state", () => world.state);
  await rpc("competition_season", () => world.season);
  await rpc("competition_history", () => ({ rounds: world.history }));
  await rpc("frontier_season_intro", () => world.intro);
  await rpc("frontier_season_seen", () => "ok");
  await register(page);
  return world;
}

const visible = (page: Page, testId: string) => page.getByTestId(testId).filter({ visible: true });
async function shot(page: Page, name: string) {
  if (!out) return;
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/${name}.png` });
}
async function open(page: Page, path: string, ready: string) {
  await page.goto(path);
  await expect(visible(page, ready).first()).toBeVisible({ timeout: 30_000 });
}
const frontier = (page: Page) => visible(page, "frontier-overview");

test("Standings: the podium, your card, equal points and the activities (01 to 06)", async ({ page }) => {
  test.setTimeout(180_000);
  const world = await start(page);
  await open(page, "/frontier", "standings-own");
  await expect(visible(page, "nav-back")).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Frontier", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(visible(page, "standings-own")).toHaveAccessibleName("Your place 4, 62 points, 5 pts to take 3rd");
  for (const plate of ["1, Maja, 84 points", "2, Luka, 71 points", "3, Tine, 66 points"]) await expect(frontier(page).getByLabel(plate, { exact: true })).toHaveCount(1);
  await shot(page, "01");
  await frontier(page).getByRole("tab", { name: "National", exact: true }).click();
  await expect(frontier(page).getByText("Slovenia", { exact: true })).toBeVisible();
  await expect(visible(page, "standings-own")).toContainText("2 pts to take 26th");
  await shot(page, "02");

  // You stand on the podium yourself and your card says so.
  world.local = board({ podium: [row(1, "Maja", 84), row(2, "Trailkeeper", 80), row(3, "Luka", 71)], rows: [row(4, "Tine", 66), row(5, "Nika", 58), row(6, "Jan", 54)], own: own({ rank: 2, points: 80, gap: 5 }) });
  await open(page, "/frontier?section=local", "standings-own");
  await expect(frontier(page).getByLabel("2, You, 80 points", { exact: true })).toHaveCount(1);
  await shot(page, "03");
  world.local = board({ podium: [row(1, "Trailkeeper", 85), row(2, "Maja", 84), row(3, "Luka", 71)], rows: [row(4, "Tine", 66), row(5, "Nika", 58), row(6, "Jan", 54)], own: own({ rank: 1, points: 85, gap: null }) });
  await open(page, "/frontier", "standings-own");
  await expect(visible(page, "standings-own")).toContainText("You lead");
  await expect(visible(page, "standings-own-progress")).toHaveCount(0);
  await shot(page, "04");

  // Equal points go to whoever got there first, and the board says who.
  world.local = board({ rows: [row(5, "Nika", 58), row(6, "Jan", 54)], own: own({ points: 66, gap: 1 }) });
  await open(page, "/frontier", "standings-tie");
  await expect(visible(page, "standings-tie")).toHaveText("Tine reached 66 points first.");
  await shot(page, "05");

  world.local = board();
  await open(page, "/frontier", "standings-own");
  await visible(page, "standings-filter").click();
  await expect(page.getByRole("radio", { name: "Cycle", exact: true })).toBeVisible();
  await shot(page, "06");
  await page.getByRole("radio", { name: "Walk", exact: true }).click();
  await expect.poll(() => world.calls.filter(({ name }) => name === "scoreboard_view").at(-1)?.body?.p_mode).toBe("walk");
});

test("Scoreboard and Leagues switch over the tab bar, by a tap or a swipe, and each keeps its board (switch A1, A2)", async ({ page }) => {
  test.setTimeout(180_000);
  await start(page);
  await open(page, "/frontier", "standings-own");
  const boards = frontier(page).getByRole("tablist", { name: "Board", exact: true });
  const chosen = (name: string) => expect(boards.getByRole("tab", { name, exact: true })).toHaveAttribute("aria-selected", "true");
  await chosen("Scoreboard");
  const [bar, tabs] = [(await boards.boundingBox())!, (await page.getByTestId("tab-bar").filter({ visible: true }).boundingBox())!];
  expect(tabs.y - (bar.y + bar.height)).toBeCloseTo(8, 0);
  await frontier(page).getByRole("tab", { name: "National", exact: true }).click();
  await expect(frontier(page).getByText("Slovenia", { exact: true })).toBeVisible();
  await boards.getByRole("tab", { name: "Leagues", exact: true }).click();
  await chosen("Leagues");
  await expect(visible(page, "league-own")).toBeVisible();
  // The last row and links can be scrolled clear of the switch.
  await frontier(page).getByText("Season history", { exact: true }).last().scrollIntoViewIfNeeded();
  await page.mouse.move(width / 2, 400);
  await page.mouse.wheel(0, 4000);
  await expect.poll(async () => { const link = (await frontier(page).getByText("Season history", { exact: true }).last().boundingBox())!; return link.y + link.height <= bar.y; }).toBe(true);

  // A finger, not the mouse: a mouse selects text instead.
  const finger = await page.context().newCDPSession(page);
  const drag = async (from: number, to: number, down = 0) => {
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", part = 0) =>
      finger.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: from + (to - from) * part, y: 300 + down * part }] });
    await touch("touchStart");
    for (let i = 1; i <= 8; i++) await touch("touchMove", i / 8);
    await touch("touchEnd");
  };
  // Back to the board it was on. The other way, a short drag and a slanted one change nothing.
  await drag(80, 280);
  await chosen("Scoreboard");
  await expect(frontier(page).getByRole("tab", { name: "National", exact: true })).toHaveAttribute("aria-selected", "true");
  await drag(80, 280);
  await drag(280, 240);
  await drag(280, 180, 120);
  await chosen("Scoreboard");
  await drag(280, 80);
  await chosen("Leagues");
});

test("Everyone with ten cells is on the board; the others see them and how far they still have to go (07, 08, 12)", async ({ page }) => {
  test.setTimeout(180_000);
  const world = await start(page);
  // Decided 24 December 2026: no minimum number of players. You see everyone placed before you have a place yourself.
  world.local = board({ rows: [row(4, "Nika", 58), row(5, "Jan", 54), row(6, "Eva", 50)], own: own({ points: 6, qualified: false, neededCells: 4, rank: null, gap: null }) });
  await open(page, "/frontier", "standings-own");
  await expect(visible(page, "standings-own")).toContainText("4 cells to qualify");
  await expect(visible(page, "standings-own-progress")).toBeVisible();
  await expect(frontier(page).getByLabel("1, Maja, 84 points", { exact: true })).toHaveCount(1);
  await expect(frontier(page).getByText("Nika", { exact: true })).toBeVisible();
  await shot(page, "07");

  world.settings = { ...SETTINGS, local: false };
  world.local = board({ rows: [row(4, "Nika", 58), row(5, "Jan", 54)], own: own({ rank: null, place: 4, published: false, private: true, gap: null }) });
  await open(page, "/frontier", "standings-hidden");
  await expect(visible(page, "standings-own")).toContainText("Private place");
  await shot(page, "08");

  // One player is enough for a board, and nobody at all leaves the steps empty.
  world.settings = SETTINGS;
  world.local = board({ total: 1, podium: [row(1, "Trailkeeper", 14)], rows: [], own: own({ rank: 1, points: 14, gap: null }) });
  await open(page, "/frontier", "standings-own");
  await expect(visible(page, "standings-own")).toContainText("You lead");
  await expect(visible(page, "standings-empty")).toHaveCount(0);
  await shot(page, "12-first");
  world.local = board({ scope: { country: "SI", code: "160", label: "Hoče-Slivnica", local: true }, total: 0, podium: [], rows: [], own: own({ points: 6, qualified: false, neededCells: 4, rank: null, gap: null }) });
  await open(page, "/frontier", "standings-empty");
  await expect(visible(page, "standings-own")).toContainText("4 cells to qualify");
  await shot(page, "12");
  await visible(page, "standings-view-national").click();
  await expect(visible(page, "standings-own")).toContainText("2 pts to take 26th");
});

test("Standings during an adventure (09)", async ({ page }) => {
  test.setTimeout(180_000);
  await start(page, { gps: "stream" });
  await page.goto("/");
  // This player has no name yet. The pencil for it comes a moment after Play and moves Play aside.
  await expect(visible(page, "map-home").getByRole("button", { name: "Choose a name", exact: true })).toBeVisible();
  await startAdventure(page);
  await page.getByRole("tab", { name: "Frontier", exact: true }).click();
  await expect(visible(page, "standings-own")).toBeVisible();
  await expect(visible(page, "active-adventure-banner")).toBeVisible();
  await shot(page, "09");
});

test("Standings and a league in large text (10)", async ({ page }) => {
  test.setTimeout(180_000);
  await start(page, { largeText: true });
  await open(page, "/frontier", "standings-own");
  await shot(page, "10");
  await open(page, "/frontier?section=league", "league-own");
  await shot(page, "10-league");
  // Nothing is cut off at the side.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

test("The round: the weather follows it and the words say it (11, 13 to 18)", async ({ page }) => {
  test.setTimeout(240_000);
  const world = await start(page);
  // A Monday at least two days away.
  const monday = new Date(now);
  monday.setDate(monday.getDate() + ((8 - monday.getDay()) % 7 || 7));
  if (monday.getTime() - now < 2 * DAY) monday.setDate(monday.getDate() + 7);
  monday.setHours(1, 0, 0, 0);
  world.local = { status: "scheduled", serverNow: now, scope: MARIBOR, competition: round({ round: 1, status: "scheduled", startsAt: monday.getTime(), endsAt: monday.getTime() + 14 * DAY }) };
  await open(page, "/frontier", "standings-scheduled");
  await expect(frontier(page).getByText("The round starts Monday", { exact: true })).toBeVisible();
  await expect(frontier(page).getByText("Scheduled", { exact: true })).toBeVisible();
  await shot(page, "11");

  const release = new Date(now + DAY);
  release.setHours(1, 0, 0, 0);
  world.local = board({ phase: "review", competition: round({ status: "final", releaseAt: release.getTime() }) });
  await open(page, "/frontier", "standings-own");
  await expect(visible(page, "standings-own")).toContainText("Final tomorrow at 01:00");
  await shot(page, "13");
  world.local = { status: "unavailable", serverNow: now, scope: MARIBOR, competition: round() };
  await open(page, "/frontier", "standings-updating");
  await expect(frontier(page).getByText("Updating", { exact: true })).toBeVisible();
  await shot(page, "14");

  // Your own final result alone: nobody else is named.
  world.local = board({ phase: "released", podium: [], rows: [], competition: round({ status: "released" }), own: own({ rank: 3, points: 67, gap: null }) });
  await open(page, "/frontier", "standings-released");
  await expect(frontier(page).getByRole("heading", { name: "You finished 3rd in Maribor with 67 points" })).toBeVisible();
  for (const name of ["Maja", "Luka", "Tine"]) await expect(frontier(page).getByText(name, { exact: true })).toHaveCount(0);
  await shot(page, "15");
  world.local = { status: "cancelled", serverNow: now, scope: MARIBOR, competition: round({ status: "cancelled" }) };
  await open(page, "/frontier", "standings-cancelled");
  await shot(page, "16");

  // A failed read shows no rival and no guessed place, and Try again reads the board.
  world.local = board();
  await page.route("**/rest/v1/rpc/scoreboard_view", (route) => (world.offline ? route.abort("internetdisconnected") : route.fallback()));
  world.offline = true;
  // Settings are still readable, so the area stays named.
  await page.route("**/rest/v1/rpc/scoreboard_settings", (route) => route.fulfill({ json: world.settings }));
  await open(page, "/frontier", "standings-offline");
  await expect(visible(page, "standings-own")).toHaveCount(0);
  await expect(frontier(page).getByText("Offline", { exact: true })).toBeVisible();
  await shot(page, "17");
  world.offline = false;
  world.release = () => undefined;
  await frontier(page).getByRole("button", { name: "Try again", exact: true }).click();
  await expect(visible(page, "standings-loading")).toBeVisible();
  await shot(page, "18");
  await expect.poll(() => { world.release?.(); return visible(page, "standings-own").count(); }).toBe(1);
});

test("Areas: another country, no municipality yet and choosing one (19, 20, 36)", async ({ page, context }) => {
  test.setTimeout(180_000);
  const world = await start(page);
  await context.setGeolocation({ latitude: 45.815, longitude: 15.982, accuracy: 10 });
  await context.grantPermissions(["geolocation"]);
  await open(page, "/frontier", "standings-travel");
  await expect(visible(page, "standings-travel")).toContainText("Maribor stays saved for Slovenia.");
  await shot(page, "19");
  await frontier(page).getByRole("button", { name: "Browse Slovenia", exact: true }).click();
  await expect(visible(page, "standings-own")).toBeVisible();

  await context.setGeolocation({ latitude: 46.5547, longitude: 15.6459, accuracy: 10 });
  world.settings = { ...SETTINGS, municipality: null, municipalityLabel: null };
  await page.goto("/frontier");
  await expect(frontier(page).getByRole("heading", { name: "Choose your municipality" })).toBeVisible();
  await shot(page, "20");
  await frontier(page).getByRole("button", { name: "Choose municipality", exact: true }).click();
  await expect(page.getByText("Ajdovščina", { exact: true })).toBeVisible();
  await expect(page.getByText("From your location", { exact: true })).toBeVisible();
  await shot(page, "36");
});

test("Your league: who is near you on the ledge, who moves and what is above (21 to 24)", async ({ page }) => {
  test.setTimeout(180_000);
  const world = await start(page);
  await open(page, "/frontier?section=league", "league-own");
  await expect(visible(page, "league-ranks")).toContainText("Silver league");
  await expect(visible(page, "league-own")).toContainText("Moving up");
  await shot(page, "21");
  world.player = race({ tier: 2, rows: [peer(1, "Maja", 62, 3), peer(2, "Luka", 58, 2), peer(3, "Tine", 54, 2), peer(4, "Trailkeeper", 45, 1)] });
  await open(page, "/frontier?section=league", "league-own");
  await expect(visible(page, "league-own")).toContainText("10 pts to take 3rd");
  await expect(visible(page, "league-outlook")).toContainText("Bronze");
  await shot(page, "22");
  world.player = race({ tier: 2, rows: [peer(1, "Maja", 58, 3), peer(2, "Luka", 54, 2), peer(3, "Tine", 48, 2), peer(null, "Trailkeeper", 3, null)] });
  await open(page, "/frontier?section=league", "league-own");
  await expect(visible(page, "league-own")).toContainText("7 cells to qualify");
  await expect(visible(page, "league-own-progress")).toBeVisible();
  await shot(page, "23");
  // The league's name opens every league, with you on your ledge.
  await visible(page, "league-ranks").click();
  await expect(visible(page, "league-tier-silver")).toContainText("Current");
  await expect(visible(page, "league-tier-gold")).toContainText("Move up");
  await expect(visible(page, "league-tier-bronze")).toContainText("Move down");
  await shot(page, "24");
  await visible(page, "frontier-leagues").getByRole("tab", { name: "Guild", exact: true }).click();
  await expect(visible(page, "league-tier-gold")).toContainText("Current");
  await shot(page, "26");
});

test("The guild's league, your part in it, and no league at all (25, 27 to 32)", async ({ page }) => {
  test.setTimeout(240_000);
  const world = await start(page);
  await open(page, "/frontier?section=guilds", "league-contribution");
  await expect(visible(page, "league-ranks")).toContainText("Gold guild league");
  await expect(visible(page, "league-own")).toContainText("21 pts to take 1st");
  await shot(page, "25");
  await visible(page, "league-contribution").click();
  await expect(visible(page, "frontier-contribution")).toContainText("You’re in Heron’s top 15 this round.");
  await shot(page, "27");
  world.guilds = race({ status: "no_guild", tier: 1 });
  world.guild = { ...HERON, guild: null, role: null };
  await open(page, "/frontier?section=guilds", "league-no-guild");
  await shot(page, "28");
  await frontier(page).getByRole("button", { name: "Find a guild", exact: true }).click();
  await expect(page).toHaveURL(/\/guild$/);
  world.guild = HERON;
  world.guilds = race({ status: "unseated", tier: 1 });
  await open(page, "/frontier?section=guilds", "league-unseated");
  await shot(page, "29");
  world.player = race({ status: "pending", tier: 2 });
  await open(page, "/frontier?section=league", "league-pending");
  await shot(page, "30");
  world.player = race({ status: "released", tier: 2, settledTier: 3, place: 1, points: 62 });
  await open(page, "/frontier?section=league", "league-released");
  await expect(frontier(page).getByRole("heading", { name: "You finished 1st" })).toBeVisible();
  await shot(page, "31");
  world.guilds = race({ status: "released", round: 8, tier: 3, settledTier: 4, nextTier: 2, place: 1, points: 126, name: "Heron" });
  await open(page, "/frontier?section=guilds", "league-released");
  await expect(frontier(page).getByRole("heading", { name: "Heron finished 1st" })).toBeVisible();
  await expect(frontier(page).getByLabel(/^Next season, Silver\./)).toBeVisible();
  await shot(page, "32");
});

test("Seasons start on the trail and your standing opens from the Map (41, 42, 35)", async ({ page }) => {
  test.setTimeout(180_000);
  const world = await start(page);
  await emulateSafeArea(page, { top: 52, bottom: 34 });
  const intro = (more: object): SeasonIntro => ({ status: "show", season: 3, number: 1, rounds: 8, round: 1, roundEndsAt: Date.now() + 14 * DAY - HOUR, startTier: null, bestTier: null, ...more });
  world.intro = intro({});
  await open(page, "/season-start", "season-start");
  await expect(page.getByRole("heading", { name: "The Frontier is open" })).toBeVisible();
  await shot(page, "41");
  world.intro = intro({ season: 4, number: 2, startTier: 2, bestTier: 4 });
  await page.goto("/season-start");
  await expect(page.getByRole("heading", { name: "Season 2 is open" })).toBeVisible();
  await expect(page.getByTestId("season-start")).toContainText("Season 2  ·  Round 1 of 8");
  await shot(page, "42");
  await visible(page, "season-start-enter").click();
  await expect(visible(page, "standings-own")).toBeVisible();
  await expect(page).toHaveURL(/\/frontier/);
  world.intro = { status: "none" };
  await page.goto("/");
  await visible(page, "map-player-chip").click();
  await expect(visible(page, "standing-peek-own")).toBeVisible();
  await expect(page.getByRole("heading", { name: "5 pts to the podium" })).toBeVisible();
  await shot(page, "35");
  await visible(page, "standing-peek-frontier").click();
  await expect(visible(page, "standings-own")).toBeVisible();
});

test("The season, what a reset keeps, the history and the rules (37 to 40)", async ({ page }) => {
  test.setTimeout(180_000);
  const world = await start(page);
  await open(page, "/frontier/season", "frontier-season");
  await expect(visible(page, "frontier-season").getByRole("heading", { name: "Dawnwatch" })).toBeVisible();
  await shot(page, "37");
  await open(page, "/frontier/reset", "frontier-reset");
  await shot(page, "38");
  world.history = [
    past("h2", { round: 2 }), past("h1", { round: 1 }),
    past("b1", { season: "Preseason", seasonKind: "beta", seasonNumber: null, seasonId: 9, round: 1, guild: null, coins: 60, beta: true }),
  ];
  await open(page, "/frontier/history", "frontier-history");
  await expect(page.getByText("Round 2", { exact: true })).toBeVisible();
  await shot(page, "39");
  await open(page, "/frontier/rules?section=league", "frontier-rules");
  await shot(page, "40");
  await open(page, "/frontier/rules?section=local", "frontier-rules");
  await shot(page, "40-standings");
});

test("You climb to a place you gained once; with Reduce Motion the mountain stands still", async ({ browser }) => {
  test.setTimeout(180_000);
  const frames = async (reduceMotion: boolean) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    try {
      const page = await context.newPage();
      const world = await start(page, { reduceMotion });
      await open(page, "/frontier", "standings-own");
      // The place gained while the board was away: the card starts below its place and arrives there.
      world.local = board({ podium: [row(1, "Maja", 84), row(2, "Luka", 71), row(3, "Trailkeeper", 67)], rows: [row(4, "Tine", 66)], own: own({ rank: 3, points: 67, gap: 5 }) });
      await frontier(page).getByRole("button", { name: "Refresh Frontier" }).click();
      await expect(visible(page, "standings-own")).toContainText("5 pts to take 2nd");
      await page.waitForTimeout(1_500);
      // Above the plates and below the header: only the three players, the sky and the mountain.
      const clip = { x: 0, y: 270, width, height: 100 };
      const seen = new Set<string>();
      for (let i = 0; i < 14; i += 1) {
        seen.add((await page.screenshot({ clip })).toString("base64"));
        await page.waitForTimeout(400);
      }
      return seen.size;
    } finally {
      await context.close();
    }
  };
  expect(await frames(true)).toBe(1);
  expect(await frames(false)).toBeGreaterThan(1);
});
