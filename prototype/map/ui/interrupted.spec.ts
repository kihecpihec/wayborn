// An adventure that was interrupted (design/places map 32 to 35): go on, save it or throw it away. The adventure lies in the
// phone's own database, and closing the app is a reload. CONTINUE_SHOTS=<folder> also saves the frames at 390 × 844.
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { register } from "./accountFixture";
import { finishFromMap, home, hudDistance, startAdventure } from "./adventure";
import { emulateSafeArea } from "./device";
import { stubGps } from "./gps";
import { LOOP, day, record, uuid } from "./phoneRecords";
import { bridgeWalkDatabase } from "./sqliteBridge";

const out = process.env.CONTINUE_SHOTS;
// day() counts in this computer's time zone, so the browser uses the same one.
test.use({ deviceScaleFactor: 2, locale: "en-GB", timezoneId: Intl.DateTimeFormat().resolvedOptions().timeZone });

const button = (page: Page, name: string) => home(page).getByRole("button", { name, exact: true });
const sheet = (page: Page) => page.getByTestId("confirm-sheet");
const kilometres = async (page: Page) => parseFloat(await hudDistance(page));
async function shot(page: Page, name: string) {
  if (!out) return;
  await page.waitForTimeout(1_500);
  await page.screenshot({ path: `${out}/${name}.png` });
}

async function start(page: Page, gps: Parameters<typeof stubGps>[1]) {
  await emulateSafeArea(page, { top: 52, bottom: 0 });
  // Readings carry today's time, so the three hours count from them.
  await page.addInitScript(() => Object.assign(window, { __gpsTimeBase: Date.now() - 60_000 }));
  await stubGps(page, gps);
  const sqlite = await bridgeWalkDatabase(page);
  await page.route("**/functions/v1/expeditions/**", (route) => route.abort("internetdisconnected"));
  const { email } = await register(page);
  const walks = () => sqlite.prepare("SELECT id FROM walk").all().map((row) => String(row.id));
  return { sqlite, email, walks };
}

test("STORE-07: an adventure whose app was closed goes on, is saved or thrown away", async ({ page }) => {
  test.setTimeout(180_000);
  const { sqlite, walks } = await start(page, "stream");
  await startAdventure(page);
  await expect.poll(() => kilometres(page)).toBeGreaterThanOrEqual(0.05);
  await page.reload();

  const recovery = home(page).getByTestId("adventure-recovery");
  await expect(recovery).toContainText("Walk interrupted", { timeout: 30_000 });
  await expect(recovery).toContainText(/Wayborn closed at .+\. Go on, save it, or throw it away\?/);
  await expect(button(page, "Continue")).toBeEnabled();
  await expect(button(page, "Finish and save")).toBeVisible();
  await expect(button(page, "Discard adventure")).toBeVisible();
  const [id] = walks();
  const recorded = await kilometres(page);
  expect(recorded).toBeGreaterThanOrEqual(0.05);
  await shot(page, "32-interrupted");
  // The other tabs lead back to it.
  await page.getByRole("tab", { name: "Activity", exact: true }).click();
  await expect(page.getByTestId("active-adventure-banner").filter({ visible: true })).toContainText("Continue it on the Map");
  await shot(page, "banner");
  await page.getByRole("tab", { name: "Map", exact: true }).click();

  // The question can be answered with no.
  await button(page, "Discard adventure").click();
  await expect(sheet(page)).toContainText("Really throw it away?");
  await expect(sheet(page)).toContainText(/Your 0\.\d\d km walk and its (new place|\d+ new places) will be gone for good\./);
  await shot(page, "34-throw-away");
  await sheet(page).getByRole("button", { name: "Keep walk", exact: true }).click();
  await expect(recovery).toBeVisible();

  // On it goes, in the same adventure and from the same distance.
  await button(page, "Continue").click();
  await expect(button(page, "Pause")).toBeVisible();
  await expect.poll(() => kilometres(page), { timeout: 20_000 }).toBeGreaterThan(recorded + 0.03);
  expect(walks()).toEqual([id]);
  await shot(page, "walking-again");
  const segments = sqlite.prepare("SELECT DISTINCT segment FROM walk_sample ORDER BY segment").all().map((row) => row.segment);
  expect(segments).toEqual([0, 1]);

  // Closed once more, and this time thrown away.
  await page.reload();
  await expect(recovery).toBeVisible({ timeout: 30_000 });
  await button(page, "Discard adventure").click();
  await sheet(page).getByRole("button", { name: "Discard adventure", exact: true }).click();
  await expect(button(page, "Play")).toBeVisible();
  await expect(recovery).toHaveCount(0);
  expect(walks()).toEqual([]);
});

test("STORE-07: cancelling the GPS search brings the three choices back, and saving keeps one adventure", async ({ page }) => {
  test.setTimeout(180_000);
  const { sqlite, walks } = await start(page, "stream");
  await startAdventure(page);
  await expect.poll(() => kilometres(page)).toBeGreaterThanOrEqual(0.03);
  await page.reload();
  await expect(home(page).getByTestId("adventure-recovery")).toBeVisible({ timeout: 30_000 });
  const recorded = await hudDistance(page);
  // No GPS this time.
  await page.evaluate(() => { navigator.geolocation.watchPosition = () => 99; });
  await button(page, "Continue").click();
  await expect(home(page).getByTestId("gps-search")).toContainText("Finding GPS…");
  await expect(home(page).getByTestId("gps-search")).toContainText("Your walk goes on once GPS is ready.");
  expect(await hudDistance(page)).toBe(recorded);
  await shot(page, "35-finding-gps");
  await button(page, "Cancel GPS search").click();
  const interrupted = home(page).getByTestId("adventure-interrupted");
  await expect(interrupted).toContainText(/Recording stopped at .+\. Go on, save it, or throw it away\?/);
  await expect(button(page, "Continue")).toBeVisible();
  await expect(button(page, "Discard adventure")).toBeVisible();
  const last = Number(sqlite.prepare("SELECT MAX(recorded_at) AS at FROM walk_sample").get()!.at);
  await button(page, "Finish and save").click();
  await sheet(page).getByRole("button", { name: "Finish adventure", exact: true }).click();
  await expect(page.getByTestId("adventure-result")).toBeVisible();
  // It ends at its last reading, not when it was saved.
  expect(sqlite.prepare("SELECT walk_id AS id, finished_at AS at FROM walk_outbox").all().map((row) => ({ ...row }))).toEqual([{ id: walks()[0], at: last }]);
});

test("STORE-07: recording stopped while the app stayed open can be thrown away, and a new adventure starts", async ({ page }) => {
  test.setTimeout(120_000);
  const { walks } = await start(page, "stream");
  await startAdventure(page);
  await page.evaluate(() => {
    for (const [value, hidden] of [["hidden", true], ["visible", false]] as const) {
      Object.defineProperty(document, "visibilityState", { value, configurable: true });
      Object.defineProperty(document, "hidden", { value: hidden, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }
  });
  await expect(home(page).getByTestId("adventure-interrupted")).toContainText("Walk interrupted");
  const [first] = walks();
  await button(page, "Discard adventure").click();
  await sheet(page).getByRole("button", { name: "Discard adventure", exact: true }).click();
  await expect(button(page, "Play")).toBeVisible();
  await expect(home(page).getByTestId("map-hud")).toHaveCount(0);
  expect(walks()).toEqual([]);
  await startAdventure(page);
  await finishFromMap(page);
  expect(walks()).toHaveLength(1);
  expect(walks()).not.toContain(first);
});

test("STORE-07: after three hours it can only be saved or thrown away", async ({ page }) => {
  test.setTimeout(120_000);
  const { sqlite, email } = await start(page, "forbid");
  const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const account = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((user) => user.email === email)!.id;
  record({ sqlite, account }, 1, { mode: "run", at: day(1, 18, 18), minutes: 24, meters: 2100, route: LOOP, state: "waiting" });
  sqlite.exec("DELETE FROM walk_outbox");
  await page.reload();
  const recovery = home(page).getByTestId("adventure-recovery");
  await expect(recovery).toContainText("Your run stopped yesterday at 18:42. Save it, or throw it away?", { timeout: 30_000 });
  await expect(button(page, "Continue")).toHaveCount(0);
  await shot(page, "33-too-late");
  await button(page, "Finish and save").click();
  await sheet(page).getByRole("button", { name: "Finish adventure", exact: true }).click();
  await expect(page.getByTestId("adventure-result")).toBeVisible();
  expect(sqlite.prepare("SELECT walk_id AS id, finished_at AS at FROM walk_outbox").all().map((row) => ({ ...row }))).toEqual([{ id: uuid(1), at: day(1, 18, 42) }]);
});
