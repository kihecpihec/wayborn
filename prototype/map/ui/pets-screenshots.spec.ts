import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { gridDisk, latLngToCell } from "h3-js";
import { expect, test, type Page } from "@playwright/test";
import { registerOnly } from "./accountFixture";
import { home, pressStart } from "./adventure";
import { emulateSafeArea } from "./device";
import { livePosition, moveTo } from "./gps";
import { bridgeWalkDatabase } from "./sqliteBridge";

// Unicorn screens (design/pets) at the 390 × 844 reference viewport, against a disposable local Supabase with
// synthetic data. Runs only with PETS_SHOTS set and only against 127.0.0.1, with the `pets` function served:
//   SUPABASE_WORKDIR=<isolated supabase copy> PETS_SHOTS=/tmp/pets npx playwright test ui/pets-screenshots.spec.ts
// Each screenshot is named after its OpenPencil frame.
const out = process.env.PETS_SHOTS!;
const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const dbUrl = () =>
  JSON.parse(execFileSync("npx", ["--yes", "supabase@2.122.1", "status", "-o", "json"], { cwd: process.env.SUPABASE_WORKDIR ?? __dirname + "/../../..", encoding: "utf8" })).DB_URL as string;
const sql = (text: string) => execFileSync("psql", ["-X", "-q", "-t", "-A", "-v", "ON_ERROR_STOP=1", dbUrl(), "-c", text], { encoding: "utf8" }).trim();
const shot = async (page: Page, name: string, wait = 1_200) => {
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${out}/${name}.png` });
};
/** Frees a fixture name held by an earlier run's synthetic account (never a real address). */
const release = (name: string) =>
  sql(`delete from auth.users where email like '%@example.test' and id in (select id from profiles where lower(display_name) = lower('${name}'))`);

// The places of the frames, in central Ljubljana.
const HERE = { latitude: 46.050499, longitude: 14.5072 };
const RIVAL = { latitude: 46.0514, longitude: 14.505998 };
const around = (at: { latitude: number; longitude: number }, rings: number) => gridDisk(latLngToCell(at.latitude, at.longitude, 11), rings);

async function walk(user: string, cells: string[], loop: boolean) {
  const at = Date.now() - 60_000;
  const { data, error } = await admin.rpc("finalize_expedition", {
    p_user: user, p_id: randomUUID(), p_content_hash: "e".repeat(64), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
    p_started_at: at - 1_800_000, p_finished_at: at, p_distance_m: 900, p_accepted_samples: 12, p_rejected_samples: {},
    p_cells: loop ? [] : cells, p_received_at: null, p_capture: loop ? { rules: "capture-rules-v2", claimedAt: at, cells, loops: 1, rejected: {} } : null,
  });
  expect(error).toBeNull();
  expect(data.status, JSON.stringify(data)).toBe("accepted");
}

test.use({ deviceScaleFactor: 2 });
test("Unicorn screens (01 to 11, 16 to 19)", async ({ page, context }) => {
  test.skip(!out, "PETS_SHOTS requires a disposable local Supabase");
  test.setTimeout(300_000);
  page.setDefaultTimeout(15_000);
  expect(new URL(process.env.EXPO_PUBLIC_SUPABASE_URL!).hostname).toBe("127.0.0.1");
  fs.mkdirSync(out, { recursive: true });
  release("Trailkeeper");
  release("Luka");
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  expect((await admin.rpc("pets_activate")).data.status).toBe("ok");
  expect((await admin.rpc("pet_capture_activate")).data.status).toBe("ok");
  try {
    // The web tab bar already holds the home indicator's space, so its 34 pt apply only where no tab bar shows.
    const inset = (bottom: number) => emulateSafeArea(page, { top: 52, bottom });
    await inset(0);
    await livePosition(page, HERE);
    await bridgeWalkDatabase(page);
    const { email } = await registerOnly(page);
    await page.getByLabel("Player name", { exact: true }).fill("Trailkeeper");
    await page.getByRole("button", { name: "Save name", exact: true }).click();
    await page.getByRole("button", { name: /^Use Walker for now/ }).click();
    await page.getByRole("button", { name: "Not now", exact: true }).click();
    await page.getByTestId("onboarding-area-continue").click();
    await page.getByRole("button", { name: "Skip intro", exact: true }).click();
    await expect(page.getByRole("tab", { name: "Map", exact: true })).toBeVisible();
    const me = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((u) => u.email === email)!.id;
    const setXp = async (xp: number) => expect((await admin.from("progress").upsert({ user_id: me, xp }, { onConflict: "user_id" })).error).toBeNull();

    // Revealed ground and a rival's place first, so their own rewards are out of the way.
    const rival = (await admin.auth.admin.createUser({ email: `${randomUUID()}@example.test`, password: randomUUID(), email_confirm: true })).data.user!.id;
    sql(`update profiles set display_name = 'Luka' where id = '${rival}'`);
    await walk(me, [...around(HERE, 4), ...around(RIVAL, 3)].filter((c, i, all) => all.indexOf(c) === i), false);
    const rivalCell = gridDisk(latLngToCell(RIVAL.latitude, RIVAL.longitude, 11), 1).find((c) => c === "8b1e1216b360fff")!;
    await walk(rival, [rivalCell], true);

    // 05: before level 5.
    await setXp(700);
    await page.goto("/profile/pet");
    await expect(page.getByTestId("pet-screen")).toContainText("Reach level 5");
    await shot(page, "05");
    const receipt = page.getByTestId("receipt-screen");
    // The Coins of levels 2 to 4 alone need no receipt; opening a tab's own screen marks them seen.
    await page.goto("/profile");
    await page.waitForTimeout(4_000);
    if (await receipt.isVisible()) await receipt.getByRole("button", { name: "Close" }).first().click();

    // 01: the level 5 reward.
    await setXp(1_010);
    await inset(34);
    await page.goto("/profile");
    await expect(receipt).toContainText("Unicorn", { timeout: 30_000 });
    await shot(page, "01");

    await context.grantPermissions(["geolocation"]);
    await receipt.getByRole("button", { name: "Bring your unicorn" }).click();
    const button = page.getByTestId("map-pet");
    await expect(button).toBeVisible();
    await inset(0);
    await page.goto("/");
    await expect(button).toHaveAccessibleName(/3 free captures left today/);
    await shot(page, "06", 6_000);
    await inset(34);
    await page.goto("/");

    // 07, 08: a capture on open ground.
    const sheet = page.getByTestId("pet-sheet");
    await button.click();
    await expect(sheet).toContainText("Capture here?");
    await expect(page.getByTestId("pet-line")).toHaveText("3 open places");
    await shot(page, "07", 4_000);
    // 16: a poor position.
    await sheet.getByRole("button", { name: "Cancel" }).click();
    await moveTo(page, { ...HERE, accuracy: 40 });
    await button.click();
    await expect(sheet).toContainText("Finding your exact spot");
    await shot(page, "16", 3_000);
    await moveTo(page, { ...HERE, accuracy: 5 });
    await expect(sheet).toContainText("Capture here?");
    // 19: the response goes missing, then the same request is asked again.
    let lose = true;
    await page.route("**/functions/v1/pets/capture", async (route) => {
      if (route.request().method() !== "POST" || !lose) return route.continue();
      await route.fetch();
      await route.abort();
    });
    await page.getByTestId("pet-confirm").click();
    await expect(sheet).toContainText("Checking your capture");
    await shot(page, "19");
    lose = false;
    await expect(sheet).toContainText("3 places captured", { timeout: 20_000 });
    await expect(page.getByTestId("pet-left")).toHaveText("2 free captures left today");
    await shot(page, "08", 2_500);
    await page.getByTestId("pet-done").click();
    await button.click();
    await expect(sheet).toContainText("You hold this ground");
    await shot(page, "17", 3_000);
    // 18: the connection drops with the sheet open.
    await context.setOffline(true);
    await expect(sheet).toContainText("You’re offline");
    await shot(page, "18", 2_500);
    await sheet.getByRole("button", { name: "Close" }).click();
    await context.setOffline(false);

    // 11: today's captures are used up, on ground still open.
    sql(`update pet_use_day set free_used = 3 where user_id = '${me}'`);
    await moveTo(page, { latitude: 46.0491, longitude: 14.5066 });
    await page.goto("/");
    await expect(button).toHaveAccessibleName(/0 free captures left today/);
    await button.click();
    await expect(sheet).toContainText("No free captures left");
    await shot(page, "11", 4_000);
    sql(`update pet_use_day set free_used = 1 where user_id = '${me}'`);
    await moveTo(page, HERE);

    // 02 to 04.
    await inset(0);
    await page.goto("/profile/customize?section=pet");
    await expect(page.getByTestId("pet-unicorn")).toBeVisible();
    await shot(page, "02");
    await page.goto("/profile");
    await expect(page.getByTestId("showcase-pet")).toBeVisible();
    await shot(page, "03");
    await page.goto("/profile/pet");
    await expect(page.getByTestId("pet-state")).toHaveText("With you");
    await shot(page, "04");

    // 09, 10: during a walk, beside a rival.
    await page.goto("/");
    await expect(button).toBeVisible();
    await pressStart(page);
    for (let i = 0; i < 6; i++) {
      await moveTo(page, { latitude: HERE.latitude + ((RIVAL.latitude - HERE.latitude) * i) / 5, longitude: HERE.longitude + ((RIVAL.longitude - HERE.longitude) * i) / 5, accuracy: 5 });
      await page.waitForTimeout(3_500);
    }
    await expect(home(page).getByTestId("map-hud")).toBeVisible();
    await shot(page, "09", 3_000);
    await button.click();
    await expect(page.getByTestId("pet-line")).toHaveText("2 open places and 1 of Luka’s");
    await shot(page, "10", 4_000);
    await page.getByTestId("pet-confirm").click();
    await expect(sheet).toContainText("3 places captured");
    await shot(page, "10b", 2_500);
    await page.getByTestId("pet-done").click();
  } finally {
    sql("delete from pet_config; delete from progression_config");
  }
});
