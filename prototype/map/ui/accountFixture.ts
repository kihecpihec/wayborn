import { expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

export async function mailboxCode(email: string, subject: string) {
  let code = "";
  await expect
    .poll(
      async () => {
        const inbox = await (
          await fetch(process.env.MAILPIT_URL + "/api/v1/messages")
        ).json();
        const message = inbox.messages.find(
          (m: { Subject: string; To: { Address: string }[] }) =>
            m.Subject === subject &&
            m.To.some((recipient) => recipient.Address === email),
        );
        if (message) {
          const content = await (
            await fetch(process.env.MAILPIT_URL + "/api/v1/message/" + message.ID)
          ).json();
          code = content.Text.match(/\b\d{6}\b/)?.[0] ?? "";
        }
        return code.length;
      },
      { timeout: 15000 },
    )
    .toBe(6);
  return code;
}

/** Creates and verifies an account from Welcome (ENT-01 > ENT-03 > ENT-16), stopping at onboarding. */
export async function registerOnly(page: Page) {
  const email = randomUUID() + "@example.test";
  const password = randomUUID();
  await page.goto("/");
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Create account" })).toBeVisible();
  await page.getByLabel("Email", { exact: true }).filter({ visible: true }).last().fill(email);
  await page.getByLabel("Password", { exact: true }).filter({ visible: true }).last().fill(password);
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await page
    .getByLabel("Code from your email", { exact: true }).filter({ visible: true })
    .fill(await mailboxCode(email, "Verify your Wayborn account"));
  await page.getByRole("button", { name: "Verify email" }).click();
  return { email, password };
}

/** Walks the onboarding without choosing anything: no name, Walker, no location, no municipality, and into the world. */
export async function finishOnboarding(page: Page) {
  await skipUsername(page);
  await skipSpecialization(page);
  await page.getByRole("button", { name: "Not now", exact: true }).click();
  await skipArea(page);
  await enterWorld(page);
}

/** "Where do you play?" is left for later (SCOREBOARD-20); with a municipality from before, or without any standings, there is only Continue. */
export const areaSkip = (page: Page) => page.getByTestId("onboarding-area").getByRole("button", { name: /^(Choose later|Continue)$/ }).last();
export async function skipArea(page: Page) {
  await areaSkip(page).click();
}

/** The last stop: one page about the world, then the app. */
export async function enterWorld(page: Page) {
  await page.getByRole("button", { name: "Enter the world", exact: true }).click();
}

/** The name is left for later. */
export async function skipUsername(page: Page) {
  await page.getByTestId("onboarding-username").getByRole("button", { name: "Choose later", exact: true }).click();
}

/** Walker is already chosen: the player starts as Walker. */
export async function skipSpecialization(page: Page) {
  await page.getByRole("button", { name: "Continue as Walker", exact: true }).click();
}

/** Signs in with email and password from wherever account entry opened. */
export async function signIn(page: Page, email: string, password: string) {
  const fromWelcome = page.getByRole("button", { name: "Sign in with email", exact: true });
  const signInTitle = page.getByRole("heading", { name: "Sign in", exact: true });
  // Entry opens on Welcome for a new device and on Sign in after a sign-out.
  await expect(fromWelcome.or(signInTitle).first()).toBeVisible();
  if (await fromWelcome.isVisible()) await fromWelcome.click();
  await expect(signInTitle).toBeVisible();
  await page.getByLabel("Email", { exact: true }).filter({ visible: true }).last().fill(email);
  await page.getByLabel("Password", { exact: true }).filter({ visible: true }).last().fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

/**
 * Waits until the account's onboarding progress is in the saved session. The upload
 * finishes after the Map appears, and its response rewrites the saved session, so a
 * test that edits or revokes the session before then races it (AUTH-02, STARTUP-01).
 */
export async function onboardingSaved(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const key = Object.keys(localStorage).find((k) => k.endsWith("-auth-token"));
        const saved = key ? JSON.parse(localStorage.getItem(key)!) : null;
        const progress = saved?.user?.user_metadata?.wayborn_onboarding;
        return progress?.location === "done" && progress?.intro === "done";
      }),
    )
    .toBe(true);
}

export async function register(page: Page) {
  const account = await registerOnly(page);
  await finishOnboarding(page);
  await expect(page.getByRole("tab", { name: "Map", exact: true })).toBeVisible();
  await onboardingSaved(page);
  return account;
}

/** Signs out the way a player does: Profile > Settings > Account > Sign out, then confirms in the sheet (SET-08). */
export async function signOutFromProfile(page: Page) {
  await page.getByRole("tab", { name: "Profile", exact: true }).click();
  await page.getByTestId("profile-screen").getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByTestId("settings-account").click();
  await page.getByTestId("account-sign-out").click();
  await page.getByTestId("sign-out-sheet").getByTestId("confirm-sign-out").click();
}
