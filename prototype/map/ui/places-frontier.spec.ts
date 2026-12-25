// The Frontier tab with the stone giant (design/places/frontier/giant): its rules and every frame of its mockups at 390 × 844.
// The account is real; the boards, leagues and seasons are made by the test, so each state is exact. The server's own rules are in
// acceptance (the scoreboard suite). PLACES_SHOTS=<folder> also saves one screenshot per frame:
//   SUPABASE_WORKDIR=<isolated supabase copy> PLACES_SHOTS=/tmp/frontier npx playwright test ui/places-frontier.spec.ts
import { expect, test, type Page } from "@playwright/test";
import type { CompetitionState, SeasonView } from "../src/competition/types";
import type { GuildState } from "../src/guild/types";
import type { SeasonIntro } from "../src/scoreboard/seasonStart";
import type { OwnStanding, SeasonPlaces, StandingRow, StandingsSettings, StandingsView } from "../src/scoreboard/types";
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
  rows: [row(4, "Nika", 344), row(5, "Jan", 318, { profile: false }), row(6, "Eva", 290)], own: own({ rank: 27, points: 162, gap: 2 }) });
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
const CHASING = race({ tier: 2, rows: [peer(1, "Maja", 62, 3), peer(2, "Trailkeeper", 58, 2), peer(3, "Luka", 54, 2), peer(4, "Tine", 45, 1)] });
const GUILDS = race({ tier: 3, contribution: { points: 18, renewals: 6, counted: true }, rows: [
  peer(1, "Northgate", 100, 4, { emblem: "northgate" }), peer(2, "Heron", 80, 3, { emblem: "heron", mine: true }),
  peer(3, "Mossgate", 60, 3, { emblem: "mossgate" }), peer(4, "Ember Watch", 45, 2, { emblem: "ember" })] });
const HERON: GuildState = {
  guild: { id: "00000000-0000-4000-8000-000000000001", name: "Heron", description: "Waders of the river bend", emblem: "heron", policy: "request", members: 6, areaM2: 71_000, mix: { walker: 3, runner: 2, cyclist: 1 }, leader: null },
  role: "member", specialization: "walker", requests: 0, waitMs: 0, pending: [], invites: [],
};
const SEASON = { id: 1, name: "Dawnwatch", kind: "official" as const, number: 1, open: false, startsAt: now - 36 * DAY, endsAt: now + 2 * DAY + 6 * HOUR + 120_000, rounds: 8 };
type SeasonPlace = NonNullable<SeasonPlaces["places"]>[number];
const PAST = (n: number, local: number | null, more: Partial<SeasonPlace> = {}): SeasonPlace => ({ round: n, local, national: 41, league: 2, guild: 1, coins: 15, ...more });
const PLACES: SeasonPlaces = { status: "ok", season: { id: 1, name: "Dawnwatch", kind: "official", number: 1 }, rounds: 8, current: 3, places: [PAST(1, 12), PAST(2, 5, { coins: 55 })] };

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
  /** Null: a server without this read. */
  places: SeasonPlaces | null;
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
    offline: false, release: null, settings: SETTINGS, local: board(), national: NATIONAL, player: SILVER, guilds: GUILDS, guild: HERON, places: PLACES, intro: { status: "none" }, calls: [],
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
  await page.route("**/rest/v1/rpc/frontier_season_places", (route) => (world.places ? route.fulfill({ json: world.places as object }) : route.fulfill({ status: 404, json: { code: "PGRST202", message: "not found" } })));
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

const places = (page: Page) => frontier(page).getByRole("tablist", { name: "Frontier", exact: true });
const go = (page: Page, name: string) => places(page).getByRole("tab", { name, exact: true }).click();
const chosen = (page: Page, name: string) => expect(places(page).getByRole("tab", { name, exact: true })).toHaveAttribute("aria-selected", "true");
const held = (page: Page, label: string) => expect(frontier(page).getByLabel(label, { exact: true })).toHaveCount(1);

test("The four places: the first three on metal, your row, and the player ahead of you (giant 1)", async ({ page }) => {
  test.setTimeout(180_000);
  const world = await start(page);
  world.player = CHASING;
  await open(page, "/frontier", "standings-own");
  await expect(visible(page, "nav-back")).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Frontier", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(visible(page, "standings-own")).toHaveAccessibleName("Your place 4, 62 points, 5 pts to take 3rd");
  for (const metal of ["1, Maja, 84 points", "2, Luka, 71 points", "3, Tine, 66 points"]) await held(page, metal);
  // Near the top the list keeps its order.
  await expect(frontier(page).getByLabel("5th, Nika, 58 points", { exact: true })).toBeVisible();
  await chosen(page, "Maribor");
  await shot(page, "1-maribor");
  await go(page, "Slovenia");
  await chosen(page, "Slovenia");
  await expect(visible(page, "standings-area")).toContainText("Slovenia");
  await expect(visible(page, "standings-own")).toContainText("2 pts to take 26th");
  await shot(page, "1-slovenia");
  await go(page, "League");
  await expect(visible(page, "league-ranks")).toContainText("Silver league");
  await held(page, "5 pts to pass");
  await expect(visible(page, "league-own")).toContainText("Holding");
  await shot(page, "1-league");
  await go(page, "Guilds");
  await expect(visible(page, "league-ranks")).toContainText("Gold league");
  await held(page, "21 pts to pass");
  await expect(visible(page, "league-contribution")).toHaveAccessibleName(/18/);
  await shot(page, "1-guilds");
});

test("When you lead or stand in his hands (giant 2)", async ({ page }) => {
  test.setTimeout(180_000);
  const world = await start(page);
  const others = [row(4, "Tine", 66), row(5, "Nika", 58), row(6, "Jan", 54)];
  world.local = board({ podium: [row(1, "Trailkeeper", 85), row(2, "Maja", 84), row(3, "Luka", 71)], rows: others, own: own({ rank: 1, points: 85, gap: null }) });
  await open(page, "/frontier", "frontier-overview");
  await held(page, "1, You, 85 points");
  // You are on his head, so there is no second line about you.
  await expect(visible(page, "standings-own")).toHaveCount(0);
  await shot(page, "2-first");
  world.local = board({ podium: [row(1, "Maja", 84), row(2, "Trailkeeper", 80), row(3, "Luka", 71)], rows: others, own: own({ rank: 2, points: 80, gap: 5 }) });
  await go(page, "Maribor");
  await held(page, "2, You, 80 points");
  await expect(visible(page, "standings-own")).toContainText("5 pts to take 1st");
  await shot(page, "2-second");
  world.player = SILVER;
  await go(page, "League");
  await held(page, "4 pts ahead");
  await expect(visible(page, "league-own")).toContainText("Moving up");
  await shot(page, "2-league");
});

test("Every league has its own giant (giant 3)", async ({ page }) => {
  test.setTimeout(180_000);
  const world = await start(page);
  world.player = CHASING;
  await open(page, "/frontier?section=league", "league-own");
  // Down, so that nothing is celebrated on the way.
  for (const [tier, name] of [[7, "Legend"], [6, "Master"], [5, "Diamond"], [4, "Platinum"], [3, "Gold"], [1, "Bronze"]] as const) {
    if (tier === 7) await page.evaluate(() => { for (const key of Object.keys(localStorage)) if (key.startsWith("wayborn.league-shown")) localStorage.removeItem(key); });
    world.player = { ...CHASING, tier };
    await open(page, "/frontier?section=league", "league-own");
    await expect(visible(page, "league-ranks")).toContainText(`${name} league`);
    await expect(visible(page, "league-promoted")).toHaveCount(0);
    await shot(page, `3-${name.toLowerCase()}`);
  }
});

test("Few players, equal points and long names (giant 4)", async ({ page }) => {
  test.setTimeout(180_000);
  const world = await start(page);
  // Decided 24 December 2026: no minimum number of players. One is enough for a board, and nobody leaves his hands empty.
  world.local = board({ total: 1, podium: [row(1, "Trailkeeper", 14)], rows: [], own: own({ rank: 1, points: 14, gap: null }) });
  await open(page, "/frontier", "standings-own");
  await expect(visible(page, "standings-own")).toContainText("You lead");
  await expect(visible(page, "standings-empty")).toHaveCount(0);
  await shot(page, "4-alone");
  world.local = board({ total: 2, podium: [row(1, "Maja", 20), row(2, "Trailkeeper", 14)], rows: [], own: own({ rank: 2, points: 14, gap: 7 }) });
  await go(page, "Maribor");
  await expect(visible(page, "standings-own")).toContainText("7 pts to take 1st");
  await shot(page, "4-two");
  world.local = board({ scope: { country: "SI", code: "160", label: "Hoče-Slivnica", local: true }, total: 0, podium: [], rows: [], own: own({ points: 6, qualified: false, neededCells: 4, rank: null, gap: null }) });
  await go(page, "Maribor");
  await expect(visible(page, "standings-empty")).toBeVisible();
  await expect(visible(page, "standings-own")).toContainText("4 cells to qualify");
  await shot(page, "4-nobody");
  await visible(page, "standings-view-national").click();
  await expect(visible(page, "standings-own")).toContainText("2 pts to take 26th");

  // Equal points go to whoever got there first, and your row says who.
  world.local = board({ rows: [row(5, "Nika", 58), row(6, "Jan", 54)], own: own({ points: 66, gap: 1 }) });
  await go(page, "Maribor");
  await expect(visible(page, "standings-own")).toContainText("Tine reached 66 points first");
  await shot(page, "4-equal");
  world.local = board({ podium: [row(1, "Mountain_Maja", 1284, { look: LOOKS.Maja }), row(2, "Luka_the_Runner", 1171, { look: LOOKS.Luka }), row(3, "Tine", 966)] });
  await go(page, "Maribor");
  await held(page, "1, Mountain_Maja, 1284 points");
  await shot(page, "4-long");

  // Everyone placed is there before you have a place yourself.
  world.local = board({ rows: [row(4, "Nika", 58), row(5, "Jan", 54), row(6, "Eva", 50)], own: own({ points: 6, qualified: false, neededCells: 4, rank: null, gap: null }) });
  await go(page, "Maribor");
  await expect(visible(page, "standings-own")).toContainText("4 cells to qualify");
  await expect(frontier(page).getByText("Nika", { exact: true })).toBeVisible();
  await shot(page, "4-unplaced");
  world.settings = { ...SETTINGS, local: false };
  world.local = board({ rows: [row(4, "Nika", 58), row(5, "Jan", 54)], own: own({ rank: null, place: 4, published: false, private: true, gap: null }) });
  await go(page, "Maribor");
  await expect(visible(page, "standings-hidden")).toBeVisible();
  await expect(visible(page, "standings-own")).toContainText("Private place");
  await shot(page, "4-private");
});

test("Before and after a round he sleeps and the words say why (giant 5)", async ({ page }) => {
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
  await expect(visible(page, "standings-area")).toHaveAccessibleName(/Scheduled/);
  await shot(page, "5-scheduled");

  const release = new Date(now + DAY);
  release.setHours(1, 0, 0, 0);
  world.local = board({ phase: "review", competition: round({ status: "final", releaseAt: release.getTime() }) });
  await open(page, "/frontier", "standings-own");
  await expect(visible(page, "standings-own")).toContainText("Final tomorrow at 01:00");
  await shot(page, "5-review");
  world.local = { status: "unavailable", serverNow: now, scope: MARIBOR, competition: round() };
  await open(page, "/frontier", "standings-updating");
  await expect(frontier(page).getByText("Updating", { exact: true })).toBeVisible();
  await shot(page, "5-updating");

  // Your own final result alone: nobody else is named.
  world.local = board({ phase: "released", podium: [], rows: [], competition: round({ status: "released" }), own: own({ rank: 3, points: 67, gap: null }) });
  world.places = { ...PLACES, places: [...PLACES.places!, PAST(3, 3, { coins: 40 })] };
  await open(page, "/frontier", "standings-released");
  await expect(frontier(page).getByRole("heading", { name: "You finished 3rd in Maribor with 67 points" })).toBeVisible();
  await expect(visible(page, "standings-coins")).toHaveAccessibleName("40 coins");
  for (const name of ["Maja", "Luka", "Tine"]) await expect(frontier(page).getByText(name, { exact: true })).toHaveCount(0);
  await shot(page, "5-result");
  world.local = { status: "cancelled", serverNow: now, scope: MARIBOR, competition: round({ status: "cancelled" }) };
  await open(page, "/frontier", "standings-cancelled");
  await shot(page, "5-cancelled");

  // A failed read shows no rival and no guessed place, and Try again reads the board.
  world.local = board();
  await page.route("**/rest/v1/rpc/scoreboard_view", (route) => (world.offline ? route.abort("internetdisconnected") : route.fallback()));
  world.offline = true;
  // Settings are still readable, so the area stays named.
  await page.route("**/rest/v1/rpc/scoreboard_settings", (route) => route.fulfill({ json: world.settings }));
  await open(page, "/frontier", "standings-offline");
  await expect(visible(page, "standings-own")).toHaveCount(0);
  await expect(frontier(page).getByText("Offline", { exact: true })).toBeVisible();
  await shot(page, "5-offline");
  world.offline = false;
  world.release = () => undefined;
  await frontier(page).getByRole("button", { name: "Try again", exact: true }).click();
  await expect(visible(page, "standings-loading")).toBeVisible();
  await shot(page, "5-loading");
  await expect.poll(() => { world.release?.(); return visible(page, "standings-own").count(); }).toBe(1);
});

test("Leagues: the tower, no place yet, your result, no guild and no seat (giant 6)", async ({ page }) => {
  test.setTimeout(240_000);
  const world = await start(page);
  await open(page, "/frontier?section=league", "league-own");
  // The league's name opens every league, with you on the head of yours.
  await visible(page, "league-ranks").click();
  await expect(visible(page, "league-tier-silver")).toHaveAccessibleName("Silver, Current");
  await expect(visible(page, "league-tier-gold")).toHaveAccessibleName("Gold, Move up");
  await expect(visible(page, "league-tier-bronze")).toHaveAccessibleName("Bronze, Move down");
  await expect(visible(page, "frontier-leagues").getByRole("tablist")).toHaveCount(0);
  await shot(page, "6-leagues");
  world.player = race({ tier: 2, rows: [peer(1, "Maja", 58, 3), peer(2, "Luka", 54, 2), peer(3, "Tine", 48, 2), peer(null, "Trailkeeper", 3, null)] });
  await open(page, "/frontier?section=league", "league-own");
  await held(page, "7 cells to qualify");
  await shot(page, "6-unplaced");
  world.player = race({ tier: 2, rows: [peer(1, "Trailkeeper", 14, 2)] });
  await open(page, "/frontier?section=league", "league-own");
  await held(page, "1st");
  await shot(page, "6-alone");
  world.player = race({ tier: 2, rows: [peer(1, "Hidden", 62, 3, { name: null }), peer(2, "Trailkeeper", 58, 2)] });
  await open(page, "/frontier?section=league", "league-own");
  await expect(frontier(page).getByLabel(/^1st, Private player/)).toBeVisible();
  await shot(page, "6-private");
  world.player = race({ status: "pending", tier: 2 });
  await open(page, "/frontier?section=league", "league-pending");
  await shot(page, "6-pending");
  world.player = race({ status: "released", tier: 2, settledTier: 3, place: 1, points: 62 });
  await open(page, "/frontier?section=league", "league-released");
  await expect(frontier(page).getByRole("heading", { name: "Promoted to Gold" })).toBeVisible();
  await expect(visible(page, "league-released")).toContainText("You finished 1st with 62 pts");
  await shot(page, "6-result");

  world.guilds = race({ status: "no_guild", tier: 1 });
  world.guild = { ...HERON, guild: null, role: null };
  await open(page, "/frontier?section=guilds", "league-no-guild");
  await shot(page, "6-no-guild");
  await frontier(page).getByRole("button", { name: "Find a guild", exact: true }).click();
  await expect(page).toHaveURL(/\/guild$/);
  world.guild = HERON;
  world.guilds = race({ status: "unseated", tier: 1 });
  await open(page, "/frontier?section=guilds", "league-unseated");
  await shot(page, "6-unseated");
  world.guilds = race({ status: "released", round: 8, tier: 3, settledTier: 4, nextTier: 2, place: 1, points: 126, name: "Heron" });
  await open(page, "/frontier?section=guilds", "league-released");
  await expect(visible(page, "league-released")).toContainText("Heron finished 1st with 126 pts");
  await expect(frontier(page).getByLabel(/^Next season, Silver\./)).toBeVisible();
  await shot(page, "6-guild-result");
  world.guilds = GUILDS;
  await open(page, "/frontier?section=guilds", "league-contribution");
  await visible(page, "league-contribution").click();
  await expect(visible(page, "frontier-contribution")).toContainText("You’re in Heron’s top 15 this round.");
  await shot(page, "6-contribution");
});

test("Four stones or a swipe change the place, and the lit stone reads it again", async ({ page }) => {
  test.setTimeout(180_000);
  const world = await start(page);
  await open(page, "/frontier", "standings-own");
  const [bar, tabs] = [(await places(page).boundingBox())!, (await page.getByTestId("tab-bar").filter({ visible: true }).boundingBox())!];
  expect(Math.abs(tabs.y - (bar.y + bar.height))).toBeLessThanOrEqual(1);
  // The last row can be scrolled clear of the stones.
  await page.mouse.move(width / 2, 400);
  await page.mouse.wheel(0, 4000);
  await expect.poll(async () => { const last = (await frontier(page).getByLabel("7th, Eva, 50 points", { exact: true }).boundingBox())!; return last.y + last.height <= bar.y; }).toBe(true);
  await page.mouse.wheel(0, -4000);

  // A finger, not the mouse: a mouse selects text instead.
  const finger = await page.context().newCDPSession(page);
  const drag = async (from: number, to: number, down = 0) => {
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", part = 0) =>
      finger.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: from + (to - from) * part, y: 300 + down * part }] });
    await touch("touchStart");
    for (let i = 1; i <= 8; i++) await touch("touchMove", i / 8);
    await touch("touchEnd");
  };
  await drag(280, 80);
  await chosen(page, "Slovenia");
  // The finger needs a page that isn't replaced under it.
  await expect(visible(page, "standings-own")).toBeVisible();
  await drag(280, 80);
  await chosen(page, "League");
  await expect(visible(page, "league-own")).toBeVisible();
  await drag(80, 280);
  await chosen(page, "Slovenia");
  await expect(visible(page, "standings-own")).toBeVisible();
  await drag(80, 280);
  await chosen(page, "Maribor");
  await expect(visible(page, "standings-own")).toBeVisible();
  // Nothing is left of the first place, and a short drag and a slanted one change nothing.
  await drag(80, 280);
  await drag(280, 240);
  await drag(280, 180, 120);
  await chosen(page, "Maribor");

  const reads = () => world.calls.filter(({ name }) => name === "scoreboard_view").length;
  await expect(visible(page, "standings-own")).toBeVisible();
  const before = reads();
  await go(page, "Maribor");
  await expect.poll(reads).toBe(before + 1);

  await visible(page, "standings-filter").click();
  await page.getByRole("radio", { name: "Walk", exact: true }).click();
  await expect.poll(() => world.calls.filter(({ name }) => name === "scoreboard_view").at(-1)?.body?.p_mode).toBe("walk");
});

test("One sheet has your season, the rules and what the server pays (giant 8)", async ({ page }) => {
  test.setTimeout(180_000);
  const world = await start(page);
  await open(page, "/frontier", "standings-own");
  const sheet = visible(page, "frontier-info-sheet");
  await visible(page, "frontier-info").click();
  await expect(sheet).toContainText("Season 1");
  await expect(sheet).toContainText("Round 3 of 8");
  await expect(visible(page, "season-round-1")).toHaveAccessibleName("Round 1, you came 12th");
  await expect(visible(page, "season-round-3")).toHaveAccessibleName("Round 3, now");
  await expect(visible(page, "season-round-8")).toHaveAccessibleName("Round 8, still to come");
  await expect(sheet.getByLabel("First three in walk, run or cycle: 1st 60 coins, 2nd 40 coins, 3rd 25 coins", { exact: true })).toHaveCount(1);
  await shot(page, "8-scoreboard");
  await page.getByRole("button", { name: "Close", exact: true }).click({ position: { x: 20, y: 20 } });
  await expect(sheet).toHaveCount(0);
  await go(page, "League");
  await visible(page, "frontier-info").click();
  await expect(sheet).toContainText("Best move up, last move down");
  await expect(sheet).not.toContainText("Coins after the round");
  await shot(page, "8-league");
  await page.getByRole("button", { name: "Close", exact: true }).click({ position: { x: 20, y: 20 } });
  // A server without your past places: the finished rounds have a check and nothing is made up.
  world.places = null;
  await open(page, "/frontier?section=guilds", "league-own");
  await visible(page, "frontier-info").click();
  await expect(visible(page, "season-round-1")).toHaveAccessibleName("Round 1, finished");
  await expect(sheet).toContainText("Champion laurel and 300 coins");
  await shot(page, "8-guilds");
});

test("Areas: another country, no municipality yet and choosing one (giant 7)", async ({ page, context }) => {
  test.setTimeout(180_000);
  const world = await start(page);
  await context.setGeolocation({ latitude: 45.815, longitude: 15.982, accuracy: 10 });
  await context.grantPermissions(["geolocation"]);
  await open(page, "/frontier", "standings-travel");
  await expect(visible(page, "standings-travel")).toContainText("Maribor stays saved for Slovenia.");
  await shot(page, "7-abroad");
  await frontier(page).getByRole("button", { name: "Browse Slovenia", exact: true }).click();
  await expect(visible(page, "standings-own")).toBeVisible();

  await context.setGeolocation({ latitude: 46.5547, longitude: 15.6459, accuracy: 10 });
  world.settings = { ...SETTINGS, municipality: null, municipalityLabel: null };
  await page.goto("/frontier");
  await expect(frontier(page).getByRole("heading", { name: "Choose your municipality" })).toBeVisible();
  await shot(page, "7-municipality");
  await frontier(page).getByRole("button", { name: "Choose municipality", exact: true }).click();
  await expect(page.getByText("Ajdovščina", { exact: true })).toBeVisible();
  await expect(page.getByText("From your location", { exact: true })).toBeVisible();
  await shot(page, "7-choose");
});

test("Standings during an adventure (giant 7)", async ({ page }) => {
  test.setTimeout(180_000);
  await start(page, { gps: "stream" });
  await page.goto("/");
  // This player has no name yet. The pencil for it comes a moment after Play and moves Play aside.
  await expect(visible(page, "map-home").getByRole("button", { name: "Choose a name", exact: true })).toBeVisible();
  await startAdventure(page);
  await page.getByRole("tab", { name: "Frontier", exact: true }).click();
  await expect(visible(page, "standings-own")).toBeVisible();
  await expect(visible(page, "active-adventure-banner")).toBeVisible();
  await shot(page, "7-adventure");
});

test("Standings and a league in large text (giant 7)", async ({ page }) => {
  test.setTimeout(180_000);
  await start(page, { largeText: true });
  await open(page, "/frontier", "standings-own");
  await shot(page, "7-large");
  await open(page, "/frontier?section=league", "league-own");
  await shot(page, "7-large-league");
  // Nothing is cut off at the side.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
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

test("The season and what a reset keeps", async ({ page }) => {
  test.setTimeout(180_000);
  await start(page);
  await open(page, "/frontier/season", "frontier-season");
  await expect(visible(page, "frontier-season").getByRole("heading", { name: "Dawnwatch" })).toBeVisible();
  await shot(page, "season");
  await open(page, "/frontier/reset", "frontier-reset");
  await shot(page, "season-reset");
});

test("Moving up a league breaks the old shell once; a lower league is just shown", async ({ page }) => {
  test.setTimeout(180_000);
  const world = await start(page, { reduceMotion: false });
  await open(page, "/frontier?section=league", "league-own");
  world.player = { ...CHASING, round: 4, tier: 3 };
  await go(page, "League");
  await expect(visible(page, "league-promoted")).toHaveAccessibleName("You moved up to Gold");
  await expect(visible(page, "league-ranks")).toContainText("Silver league");
  for (const ms of out ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : []) { await page.screenshot({ path: `${out}/promoted-${String(ms).padStart(2, "0")}.png` }); await page.waitForTimeout(300); }
  await expect(visible(page, "league-own")).toBeVisible();
  await expect(visible(page, "league-ranks")).toContainText("Gold league");
  // Once: also after the app is opened again.
  await open(page, "/frontier?section=league", "league-own");
  await expect(visible(page, "league-promoted")).toHaveCount(0);
  world.player = { ...CHASING, round: 5, tier: 2 };
  await go(page, "League");
  await expect(visible(page, "league-ranks")).toContainText("Silver league");
  await expect(visible(page, "league-promoted")).toHaveCount(0);
});

test("He wakes up once and then always moves a little; with Reduce Motion he stands still", async ({ browser }) => {
  test.setTimeout(180_000);
  const watch = async (reduceMotion: boolean) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    try {
      const page = await context.newPage();
      await start(page, { reduceMotion });
      await open(page, "/frontier", "standings-own");
      // The names are cut into his forehead and his hands, so where they are is where he is. Hidden: he hasn't lifted them yet.
      const look = (samples: number) => page.evaluate(async ({ names, samples }) => {
        const seen: { x: number; y: number; shown: boolean }[][] = names.map(() => []);
        for (let i = 0; i < samples; i += 1) {
          names.forEach((name, part) => {
            const words = [...document.querySelectorAll(`[aria-label="${name}"]`)].find((node) => node.getBoundingClientRect().width)!;
            let shown = true;
            for (let node: Element | null = words; node; node = node.parentElement) shown &&= Number(getComputedStyle(node).opacity) > 0.5;
            const { x, y } = words.getBoundingClientRect();
            seen[part].push({ x, y, shown });
          });
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
        return seen;
      }, { names: ["1, Maja, 84 points", "2, Luka, 71 points", "3, Tine, 66 points"], samples });
      const first = (await look(1)).map(([{ shown }]) => shown);
      await page.waitForTimeout(3_000);
      const [head, left, right] = await look(65);
      const reach = (part: { x: number; y: number }[], axis: "x" | "y") => Math.max(...part.map((at) => at[axis])) - Math.min(...part.map((at) => at[axis]));
      await go(page, "Slovenia");
      await expect(visible(page, "standings-area")).toContainText("Slovenia");
      await go(page, "Maribor");
      await expect(frontier(page).getByLabel("2, Luka, 71 points", { exact: true })).toHaveCount(1);
      return { first, again: (await look(1)).map(([{ shown }]) => shown), sideways: [head, left, right].map((part) => reach(part, "x")), upright: [head, left, right].map((part) => reach(part, "y")) };
    } finally {
      await context.close();
    }
  };
  const still = await watch(true);
  expect(still).toEqual({ first: [true, true, true], again: [true, true, true], sideways: [0, 0, 0], upright: [0, 0, 0] });
  const alive = await watch(false);
  expect(alive.first).toContain(false);
  expect(alive.again).toEqual([true, true, true]);
  // His head goes from side to side, his hands up and down, and never far.
  const small = (reach: number) => reach > 5 && reach <= 9.1;
  expect([alive.sideways.map(small), alive.upright.map(small)]).toEqual([[true, false, false], [false, true, true]]);
});
