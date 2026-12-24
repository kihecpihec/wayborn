// Signing in and the onboarding as one road (design/places/onboarding): its rules and every frame at 390 × 844. Accounts are
// real; only the answers about names, areas and Google come from the test, so each state is exact. The rules of accounts and
// steps themselves are in entry.spec.ts.
// PLACES_SHOTS=<folder> also saves one screenshot per frame:
//   SUPABASE_WORKDIR=<isolated supabase copy> PLACES_SHOTS=/tmp/road npx playwright test ui/places-onboarding.spec.ts
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { test, expect, type Page } from "@playwright/test";
import { signIn } from "./accountFixture";
import { emulateSafeArea, holdStartup } from "./device";

const out = process.env.PLACES_SHOTS;
// PLACES_SIZE=375x667 checks another phone.
const [width, height] = (process.env.PLACES_SIZE ?? "390x844").split("x").map(Number);
test.use({ viewport: { width, height }, deviceScaleFactor: 2, timezoneId: "Europe/Ljubljana", locale: "en-GB" });

const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
const STEPS = ["username", "specialization", "location", "area", "intro"] as const;
type Step = (typeof STEPS)[number];

async function start(page: Page, { largeText = false, reduceMotion = true } = {}) {
  page.setDefaultTimeout(20_000);
  // A phone as short as frame 22 has no notch and no home indicator.
  await emulateSafeArea(page, height < 700 ? { top: 20, bottom: 0 } : { top: 48, bottom: 34 });
  if (reduceMotion) await page.emulateMedia({ reducedMotion: "reduce" });
  if (largeText) await page.addInitScript(() => { (globalThis as Record<string, unknown>).__waybornTestLargeText = true; });
}

/** A signed-in new player who stands at this step. */
async function arrive(page: Page, step: Step) {
  const email = `${randomUUID()}@example.test`;
  const password = randomUUID();
  const done = Object.fromEntries(STEPS.slice(0, STEPS.indexOf(step)).map((name) => [name, "done"]));
  const made = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: Object.keys(done).length ? { wayborn_onboarding: { version: 1, ...done } } : undefined });
  expect(made.error).toBeNull();
  await page.goto("/");
  await signIn(page, email, password);
  await expect(page.getByTestId(`onboarding-${step}`)).toBeVisible();
  return made.data.user!.id;
}

async function shot(page: Page, name: string) {
  if (!out) return;
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/${name}.png` });
}

/** The page's own scroll view and the controls on it: nothing is cut off, and nothing needs scrolling. */
/** Nothing scrolls. On a phone as short as frame 22 a form may, as long as its main button is in view. */
async function fits(page: Page, main?: string) {
  if (main && height < 700) return expect(button(page, main)).toBeInViewport({ ratio: 1 });
  const scroll = page.getByTestId("entry-scroll").filter({ visible: true }).last();
  await expect.poll(() => scroll.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
}
const field = (page: Page, label: string) => page.getByLabel(label, { exact: true }).filter({ visible: true }).last();
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).filter({ visible: true }).last();
const away = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

test("Welcome stands at the gate, and the launch before it at the same one", async ({ page }) => {
  await start(page);
  await page.goto("/");
  await expect(button(page, "Continue with Google")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Wayborn", exact: true })).toBeVisible();
  await fits(page);
  await shot(page, height < 700 ? "22" : "01");
  await holdStartup(page);
  await page.reload();
  await expect(page.getByText("Opening your world…", { exact: true })).toBeVisible();
  await shot(page, "00");
});

test("Signing in, creating an account and a wrong password", async ({ page }) => {
  await start(page);
  await page.goto("/");
  await button(page, "Sign in with email").click();
  await field(page, "Email").fill("player@example.com");
  await field(page, "Password").fill("lantern-07");
  await away(page);
  await fits(page, "Sign in");
  await shot(page, "07");
  await button(page, "Sign in").click();
  await expect(page.getByRole("alert")).toHaveText(/incorrect/);
  await fits(page, "Sign in");
  await shot(page, "14");
  await button(page, "Create account").click();
  await expect(page.getByTestId("register-screen")).toBeVisible();
  await field(page, "Password").fill("lantern-07");
  await away(page);
  await fits(page, "Create account");
  await shot(page, "08");

  // While typing, the title and the player never share the little space above the fields.
  await page.addInitScript(() => { (globalThis as Record<string, unknown>).__waybornTestKeyboard = true; });
  await page.setViewportSize({ width, height: height - (height < 700 ? 260 : 336) });
  await page.goto("/sign-in");
  await field(page, "Email").fill("player@example.com");
  await expect(field(page, "Password")).toBeInViewport({ ratio: 1 });
  await shot(page, "typing-sign-in");
});

test("Every screen that waits for an email has the letterbox: the code, a wrong code, a new password", async ({ page }) => {
  await start(page);
  const email = `player-${randomUUID().slice(0, 6)}@example.test`;
  await page.goto("/register");
  await field(page, "Email").fill(email);
  await field(page, "Password").fill("lantern-07");
  await button(page, "Create account").click();
  await expect(page.getByRole("heading", { name: "Verify email" })).toBeVisible();
  await field(page, "Code from your email").fill("482");
  await expect(button(page, "Verify email")).toBeDisabled();
  await fits(page);
  await shot(page, "09");
  await page.route("**/auth/v1/verify**", (route) => route.fulfill({ status: 403, json: { code: 403, error_code: "otp_expired", msg: "Token has expired or is invalid" } }));
  await field(page, "Code from your email").fill("482913");
  await button(page, "Verify email").click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Resend code/ })).toBeVisible();
  await away(page);
  await fits(page);
  await shot(page, "10");
  await page.goto("/forgot-password");
  await field(page, "Email").fill("player@example.com");
  await away(page);
  await fits(page);
  await shot(page, "11");
  await page.route("**/auth/v1/recover**", (route) => route.fulfill({ json: {} }));
  await button(page, "Send reset code").click();
  await expect(page.getByRole("heading", { name: "New password" })).toBeVisible();
  await field(page, "Code from your email").fill("482913");
  await field(page, "New password (at least 8 characters)").fill("lantern-08");
  await away(page);
  await fits(page);
  await shot(page, "12");
});

test("Opening Wayborn while Google finishes", async ({ page }) => {
  await start(page);
  // Google's side is simulated: it sends the browser straight back, and the code exchange never answers.
  await page.route("**/auth/v1/authorize**", (route) => {
    const back = new URL(new URL(route.request().url()).searchParams.get("redirect_to")!);
    back.searchParams.set("code", "synthetic");
    return route.fulfill({ status: 302, headers: { location: back.toString() } });
  });
  await page.route("**/auth/v1/token**", () => {});
  await page.goto("/");
  await button(page, "Continue with Google").click();
  await expect(page.getByTestId("opening-screen")).toBeVisible();
  await expect(page.getByText("Signing you in…")).toBeVisible();
  await shot(page, "13");
});

test("The board says your name while you type it, and stays in view over the keyboard", async ({ page }) => {
  await start(page);
  await arrive(page, "username");
  const road = page.getByTestId("road");
  await expect(page.getByRole("heading", { name: "Set up, step 1 of 4" })).toBeVisible();
  await expect(button(page, "Save name")).toBeDisabled();
  await field(page, "Player name").fill("Trailkeeper");
  await expect(road).toContainText("Trailkeeper");
  await away(page);
  await fits(page);
  await shot(page, "02");
  await page.route("**/rest/v1/rpc/*name*", (route) => route.fulfill({ json: { status: "taken" } }));
  await button(page, "Save name").click();
  await expect(page.getByRole("alert")).toHaveText("That name is taken.");
  await fits(page);
  await shot(page, "16");

  // The browser has no keyboard: the page gets as short as the keyboard would leave it.
  await page.addInitScript(() => { (globalThis as Record<string, unknown>).__waybornTestKeyboard = true; });
  await page.setViewportSize({ width, height: height - (height < 700 ? 260 : 336) });
  await page.reload();
  await field(page, "Player name").fill("Trailke");
  await expect(page.getByRole("heading", { name: "Choose a name" })).toHaveCount(0);
  await expect(button(page, "Save name")).toBeInViewport({ ratio: 1 });
  const board = await road.getByText("Trailke", { exact: true }).boundingBox();
  expect(board!.y).toBeGreaterThan(height < 700 ? 0 : 48);
  await shot(page, "15");
});

test("How you travel: Walker is chosen, and Continue as is the only way on", async ({ page }) => {
  await start(page);
  const player = await arrive(page, "specialization");
  await expect(page.getByRole("radio", { name: "Walker" })).toBeChecked();
  await expect(page.getByRole("radio")).toHaveCount(3);
  await fits(page);
  await shot(page, "03");
  await button(page, "Continue as Walker").click();
  await expect(page.getByTestId("onboarding-location")).toBeVisible();
  await fits(page);
  await shot(page, "04");
  // Keeping Walker is a choice too: it is saved.
  await expect.poll(async () => (await admin.auth.admin.getUserById(player)).data.user?.user_metadata.wayborn_specialization?.value).toBe("walker");
});

test("Large text: the choices stack and the page scrolls to its button", async ({ page }) => {
  await start(page, { largeText: true });
  await arrive(page, "specialization");
  const [walker, runner] = await Promise.all(["Walker", "Runner"].map((name) => page.getByRole("radio", { name }).boundingBox()));
  expect(runner!.y).toBeGreaterThan(walker!.y + walker!.height);
  await shot(page, "21");
  await button(page, "Continue as Walker").scrollIntoViewIfNeeded();
  await button(page, "Continue as Walker").click();
  await expect(page.getByTestId("onboarding-location")).toBeVisible();
});

test("Where you play: your town on the sign, or a list, a country without standings, and no connection", async ({ page, context }) => {
  test.setTimeout(90_000);
  await start(page);
  let answers = true;
  await page.route("**/rest/v1/rpc/scoreboard_settings", async (route) => {
    if (!answers) return route.abort("internetdisconnected");
    // A fresh database has no boundaries yet; this case needs one country with standings.
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...(await response.json()), supported: ["SI"] } });
  });
  await page.route("**/rest/v1/rpc/scoreboard_regions", (route) => route.fulfill({ json: { status: "ok", next: null, regions:
    ["Ajdovščina", "Ankaran", "Apače", "Beltinci", "Benedikt", "Bistrica ob Sotli", "Bled", "Bloke", "Bohinj", "Maribor"].map((label, i) => ({ code: `SI-TEST-${i}`, label })) } }));
  await arrive(page, "area");
  const road = page.getByTestId("road");

  // 17, 18: nothing to continue with yet, so the button opens the list; Back leaves everything as it was.
  await expect(button(page, "Choose municipality")).toBeVisible();
  await expect(button(page, "Continue")).toHaveCount(0);
  await fits(page);
  await shot(page, "17");
  await button(page, "Choose municipality").click();
  await expect(page.getByText("Ajdovščina", { exact: true })).toBeVisible();
  await button(page, "Back").click();
  await expect(button(page, "Choose municipality")).toBeVisible();

  // 05: with permission the town is suggested.
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 46.5547, longitude: 15.6459, accuracy: 10 });
  await page.reload();
  await expect(page.getByTestId("onboarding-area-pick")).toContainText("Suggested from your location");
  await expect(road).toContainText("Maribor");
  await expect(button(page, "Choose later")).toBeVisible();
  await fits(page);
  await shot(page, "05");
  await page.getByTestId("onboarding-area-pick").click();
  await expect(page.getByRole("heading", { name: "From your location" })).toBeVisible();
  await expect(page.getByText("Ajdovščina", { exact: true })).toBeVisible();
  await shot(page, "18");

  // 19: a country without standings has one way on.
  await context.setGeolocation({ latitude: 45.815, longitude: 15.982, accuracy: 10 });
  await page.reload();
  await expect(page.getByText(/Croatia has no scoreboard yet/)).toBeVisible();
  await expect(road).toContainText("Croatia");
  await expect(page.getByTestId("onboarding-area-pick")).toHaveCount(0);
  await expect(button(page, "Choose later")).toHaveCount(0);
  await expect(button(page, "Continue")).toBeVisible();
  await fits(page);
  await shot(page, "19");

  // 20: without a connection it says so, and Try again asks again.
  answers = false;
  await page.reload();
  await expect(page.getByText("Municipalities are unavailable. Check your connection.")).toBeVisible();
  await expect(page.getByText(/aren’t available in your country/)).toHaveCount(0);
  await fits(page);
  await shot(page, "20");
  answers = true;
  await context.setGeolocation({ latitude: 46.5547, longitude: 15.6459, accuracy: 10 });
  await button(page, "Try again").click();
  await expect(road).toContainText("Maribor");

  // Continue keeps the suggestion; when saving fails the step stays open.
  await page.route("**/rest/v1/rpc/scoreboard_select", (route) => route.abort("internetdisconnected"));
  await button(page, "Continue").click();
  await expect(page.getByRole("alert")).toHaveText("Couldn’t save your area. Try again or choose later.");
  await page.unroute("**/rest/v1/rpc/scoreboard_select");
  let saved: unknown;
  await page.route("**/rest/v1/rpc/scoreboard_select", (route) => {
    saved = route.request().postDataJSON();
    return route.fulfill({ json: { status: "ok" } });
  });
  await button(page, "Continue").click();
  await expect(page.getByTestId("onboarding-intro")).toBeVisible();
  expect(JSON.stringify(saved)).toContain('"SI"');
  await expect(page.getByRole("heading", { name: "Lift the fog" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Make your mark" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Skip/ })).toHaveCount(0);
  await fits(page);
  await shot(page, "06");
  await button(page, "Enter the world").click();
  await expect(page.getByRole("tab", { name: "Map", exact: true })).toBeVisible();
});

test("One road: it stays while the steps change, and the walk ends at the next stop", async ({ page }) => {
  await start(page, { reduceMotion: false });
  await arrive(page, "specialization");
  const road = page.getByTestId("road");
  await road.evaluate((el) => { (el as HTMLElement & { same?: boolean }).same = true; });
  await button(page, "Continue as Walker").click();
  await expect(page.getByTestId("onboarding-location")).toBeVisible();
  for (let i = 0; out && i < 5; i++) {
    await page.screenshot({ path: `${out}/walk-${i}.png` });
    await page.waitForTimeout(120);
  }
  expect(await road.evaluate((el) => (el as HTMLElement & { same?: boolean }).same)).toBe(true);
  await shot(page, "walk-end");
});
