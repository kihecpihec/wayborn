import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { cellToLatLng, gridDisk, latLngToCell } from "h3-js";
import { expect, test } from "@playwright/test";
import { registerOnly } from "./accountFixture";
import { livePosition } from "./gps";
import { bridgeWalkDatabase } from "./sqliteBridge";

// The capture sheet against the real local backend and the served `pets` function. Pets are switched on for this case
// only and off again afterwards.
const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const dbUrl = () =>
  JSON.parse(execFileSync("npx", ["--yes", "supabase@2.122.1", "status", "-o", "json"], { cwd: process.env.SUPABASE_WORKDIR ?? __dirname + "/../../..", encoding: "utf8" })).DB_URL as string;
const sql = (text: string) => execFileSync("psql", ["-X", "-q", "-t", "-A", "-v", "ON_ERROR_STOP=1", dbUrl(), "-c", text], { encoding: "utf8" }).trim();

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

test("PET_CAPTURE-09 the sheet names the places, the rival and the captures left; cancelling uses nothing and focus returns", async ({ page, context }) => {
  test.setTimeout(120_000);
  expect(new URL(process.env.EXPO_PUBLIC_SUPABASE_URL!).hostname).toBe("127.0.0.1");
  const accounts: string[] = [];
  // A new spot in the open ocean for every run; standing on a place's centre touches that place alone.
  const cell = latLngToCell(-42 - Math.random() * 3, -120 - Math.random() * 10, 11);
  const [latitude, longitude] = cellToLatLng(cell);
  const rivalName = `Luka${randomBytes(3).toString("hex")}`;
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  expect((await admin.rpc("pets_activate")).data.status).toBe("ok");
  expect((await admin.rpc("pet_capture_activate")).data.status).toBe("ok");
  try {
    await context.grantPermissions(["geolocation"]);
    await livePosition(page, { latitude, longitude });
    await bridgeWalkDatabase(page);
    const { email } = await registerOnly(page);
    await page.getByLabel("Player name", { exact: true }).fill(`P${randomBytes(4).toString("hex")}`);
    await page.getByRole("button", { name: "Save name", exact: true }).click();
    await page.getByRole("button", { name: /^Use Walker for now/ }).click();
    // Location was granted in the browser, so its step may answer itself; the area step is optional.
    const intro = page.getByRole("button", { name: "Skip intro", exact: true });
    const later = page.getByRole("button", { name: "Not now", exact: true });
    const area = page.getByTestId("onboarding-area-continue");
    for (const step of [later, area]) {
      await expect(step.or(area).or(intro).first()).toBeVisible();
      if (await step.isVisible()) await step.click();
    }
    await intro.click();
    await expect(page.getByRole("tab", { name: "Map", exact: true })).toBeVisible();

    const { data: me } = await admin.auth.admin.listUsers({ perPage: 1000 });
    const player = me.users.find((user) => user.email === email)!.id;
    const rival = (await admin.auth.admin.createUser({ email: `${randomUUID()}@example.test`, password: randomUUID(), email_confirm: true })).data.user!.id;
    accounts.push(player, rival);
    sql(`update profiles set display_name = '${rivalName}' where id = '${rival}'`);
    await walk(rival, [cell], true);
    await walk(player, gridDisk(cell, 2), false);
    expect((await admin.from("progress").upsert({ user_id: player, xp: 1_000 }, { onConflict: "user_id" })).error).toBeNull();
    const holder = () => sql(`select owner_id from territory where cell = '${cell}'`);
    const used = () => sql(`select count(*) from pet_use where user_id = '${player}'`);

    await page.goto("/");
    const receipt = page.getByTestId("receipt-screen");
    const button = page.getByTestId("map-pet");
    await expect(receipt).toBeVisible({ timeout: 30_000 });
    // Levels 1 to 5 arrive at once here, so the receipt is a list; the pet's own page equips it.
    await receipt.getByRole("button", { name: /^(Close|Not now)$/ }).first().click();
    await page.goto("/profile/pet");
    await expect(page.getByTestId("pet-state")).toHaveText("At home");
    await page.getByRole("button", { name: "Bring your unicorn", exact: true }).click();
    await expect(page.getByTestId("pet-state")).toHaveText("With you");
    await page.getByRole("button", { name: "Go to map", exact: true }).click();
    await expect(button).toHaveAccessibleName("Unicorn. 3 free captures left today. Capture around you");

    const sheet = page.getByTestId("pet-sheet");
    // What the map document shows: the places asked for, the circle and whether the close view is on.
    const drawn = () => page.frames().find((frame) => frame !== page.mainFrame())!.evaluate(() => {
      const pet = (window as unknown as { wbPet: { targets(): number; reach(): string | null; open(): boolean } }).wbPet;
      return [pet.targets(), pet.reach(), pet.open()];
    });
    await button.click();
    await expect(sheet).toContainText("Capture here?");
    await expect(page.getByTestId("pet-line")).toHaveText(`1 place of ${rivalName}’s`);
    await expect(page.getByTestId("pet-left")).toHaveText("3 free captures left today");
    await expect.poll(drawn).toEqual([1, "solid", true]);
    await sheet.getByRole("button", { name: "Cancel" }).click();
    await expect(sheet).toHaveCount(0);
    await expect(button).toBeFocused();
    await expect.poll(drawn).toEqual([0, null, false]);
    expect([holder(), used()]).toEqual([rival, "0"]);

    await button.click();
    await page.getByTestId("pet-confirm").click();
    await expect(sheet).toContainText("1 place captured");
    // One quick lap around the place, then the unicorn is back beside the player.
    const running = () => page.frames().find((frame) => frame !== page.mainFrame())!.evaluate(() =>
      (window as unknown as { wbPet: { lap(): boolean } }).wbPet.lap());
    await expect.poll(running, { intervals: [50] }).toBe(true);
    await expect.poll(running, { timeout: 6_000 }).toBe(false);
    await expect(page.getByTestId("pet-left")).toHaveText("2 free captures left today");
    expect([holder(), used()]).toEqual([player, "1"]);
    await page.getByTestId("pet-done").click();
    await expect(sheet).toHaveCount(0);
    await expect(button).toHaveAccessibleName("Unicorn. 2 free captures left today. Capture around you");
  } finally {
    sql("delete from pet_config; delete from progression_config");
    for (const id of accounts) await admin.auth.admin.deleteUser(id);
  }
});
