import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { cellToLatLng, gridDisk, latLngToCell } from "h3-js";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { registerOnly, skipSpecialization } from "./accountFixture";
import { livePosition } from "./gps";
import { bridgeWalkDatabase } from "./sqliteBridge";

// The unicorn's trips against the real local backend and the served `pets` function. Pets are switched on for these cases
// only and off again afterwards. Time passes by moving the trip's own times into the past.
const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
let url: string;
// Asked once: starting the CLI for every query takes longer than the query.
const dbUrl = () => (url ??=
  JSON.parse(execFileSync("npx", ["--yes", "supabase@2.122.1", "status", "-o", "json"], { cwd: process.env.SUPABASE_WORKDIR ?? __dirname + "/../../..", encoding: "utf8" })).DB_URL as string);
const sql = (text: string) => execFileSync("psql", ["-X", "-q", "-t", "-A", "-v", "ON_ERROR_STOP=1", dbUrl(), "-c", text], { encoding: "utf8" }).trim();

/** An adventure of two hours ago, so a trip that is moved into the past still left after it. */
async function walk(user: string, cells: string[], loop: boolean) {
  const at = Date.now() - 7_200_000;
  const { data, error } = await admin.rpc("finalize_expedition", {
    p_user: user, p_id: randomUUID(), p_content_hash: "e".repeat(64), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
    p_started_at: at - 1_800_000, p_finished_at: at, p_distance_m: 900, p_accepted_samples: 12, p_rejected_samples: {},
    p_cells: loop ? [] : cells, p_received_at: null, p_capture: loop ? { rules: "capture-rules-v2", claimedAt: at, cells, loops: 1, rejected: {} } : null,
  });
  expect(error).toBeNull();
  expect(data.status, JSON.stringify(data)).toBe("accepted");
}

const accounts: string[] = [];
test.afterEach(async () => {
  sql("delete from pet_config; delete from progression_config");
  for (const id of accounts.splice(0)) await admin.auth.admin.deleteUser(id);
});

/** A level 5 player with the unicorn beside them on the Map, standing on a place that a rival holds. */
async function besideTheUnicorn(page: Page, context: BrowserContext) {
  expect(new URL(process.env.EXPO_PUBLIC_SUPABASE_URL!).hostname).toBe("127.0.0.1");
  // A new spot in the open ocean for every run; standing on a place's centre touches that place alone.
  const cell = latLngToCell(-42 - Math.random() * 3, -120 - Math.random() * 10, 11);
  const [latitude, longitude] = cellToLatLng(cell);
  const rivalName = `Luka${randomBytes(3).toString("hex")}`;
  expect((await admin.rpc("progression_activate")).error).toBeNull();
  expect((await admin.rpc("pets_activate")).data.status).toBe("ok");
  expect((await admin.rpc("pet_capture_activate")).data.status).toBe("ok");
  await context.grantPermissions(["geolocation"]);
  await livePosition(page, { latitude, longitude });
  await bridgeWalkDatabase(page);
  const { email } = await registerOnly(page);
  await page.getByLabel("Player name", { exact: true }).fill(`P${randomBytes(4).toString("hex")}`);
  await page.getByRole("button", { name: "Save name", exact: true }).click();
  await skipSpecialization(page);
  // Location was granted in the browser, so its step may answer itself; the area step is optional.
  const intro = page.getByRole("button", { name: "Enter the world", exact: true });
  const later = page.getByRole("button", { name: "Not now", exact: true });
  const area = page.getByTestId("onboarding-area").getByRole("button", { name: "Choose later", exact: true });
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
  const used = () => sql(`select free_used from pet_use_day where user_id = '${player}'`) || "0";

  await page.goto("/");
  const receipt = page.getByTestId("receipt-screen");
  const button = page.getByTestId("map-pet");
  await expect(receipt).toBeVisible({ timeout: 30_000 });
  // Levels 1 to 5 arrive at once here, so the receipt is a list; the pet's own page equips it.
  await receipt.getByRole("button", { name: /^(Close|Not now)$/ }).first().click();
  // Seen on the server too, or it would open again after the next load.
  await expect.poll(() => sql(`select count(*) from reward_grants g where user_id = '${player}' and seq > coalesce((select through from reward_cursor where user_id = g.user_id), 0)`)).toBe("0");
  await page.goto("/profile/pet");
  await expect(page.getByTestId("pet-state")).toHaveText("At home");
  await page.getByRole("button", { name: "Bring your unicorn", exact: true }).click();
  await expect(page.getByTestId("pet-state")).toHaveText("With you");
  await page.getByRole("button", { name: "Go to map", exact: true }).click();
  const sheet = page.getByTestId("pet-sheet");
  const inMap = <T,>(read: () => T) => page.frames().find((frame) => frame !== page.mainFrame())!.evaluate(read);
  /** Minutes that have passed since the unicorn left. */
  const pass = (minutes: number) => sql(`update pet_trip set sent_at = economy_now_ms() - ${minutes * 60_000}, due_at = economy_now_ms() + ${(30 - minutes) * 60_000} where user_id = '${player}' and settled_at is null`);
  return { player, rival, rivalName, cell, button, sheet, inMap, holder, used, pass };
}

test("PET_CAPTURE-09 the sheet names the places, the rival and the trips left; cancelling uses nothing and focus returns", async ({ page, context }) => {
  test.setTimeout(90_000);
  const { rival, rivalName, button, sheet, inMap, holder, used } = await besideTheUnicorn(page, context);
  await expect(button).toHaveAccessibleName("Unicorn. 3 trips left today. Send it to capture around you");
  // What the map document shows: the places asked for, the circle and whether the close view is on.
  const drawn = () => inMap(() => {
    const pet = (window as unknown as { wbPet: { targets(): number; reach(): string | null; open(): boolean } }).wbPet;
    return [pet.targets(), pet.reach(), pet.open()];
  });
  await button.click();
  await expect(sheet).toContainText("Send your unicorn?");
  await expect(page.getByTestId("pet-line")).toHaveText(`1 place of ${rivalName}’s. It’s back in 30 min.`);
  await expect(page.getByTestId("pet-left")).toHaveText("3 trips left today");
  await expect.poll(drawn).toEqual([1, "solid", true]);
  await sheet.getByRole("button", { name: "Cancel" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(button).toBeFocused();
  await expect.poll(drawn).toEqual([0, null, false]);
  expect([holder(), used()]).toEqual([rival, "0"]);

  await button.click();
  await page.getByTestId("pet-confirm").click();
  await expect(sheet).toContainText("On its way");
  await expect(page.getByTestId("pet-line")).toHaveText(/^Back at \d\d:\d\d with up to 1 place\.$/);
  expect([holder(), used()], "the trip counts now, the place changes hands later").toEqual([rival, "1"]);
  await sheet.getByRole("button", { name: /^(Not now|Keep playing)$/ }).click();
  await expect(sheet).toHaveCount(0);
  await expect(button).toBeFocused();
  await expect(button).toHaveAccessibleName("Unicorn. Away, 30 min to go. Show its trip");
});

test("PET_CAPTURE-17 the trail, the ring and the minutes show the time that has passed, and the result opens by itself once", async ({ page, context }) => {
  test.setTimeout(90_000);
  const { player, button, sheet, inMap, holder, pass } = await besideTheUnicorn(page, context);
  type Trail = { share: number; closed: boolean } | null;
  const trail = () => inMap(() => (window as unknown as { wbPet: { trail(): Trail } }).wbPet.trail());
  await button.click();
  await page.getByTestId("pet-confirm").click();
  await expect(sheet).toContainText("On its way");
  await expect.poll(async () => (await trail())?.share ?? 1).toBeLessThan(0.05);

  // The app is closed and opened again after 18 of the 30 minutes.
  pass(18);
  await page.goto("/");
  await expect(button).toHaveAccessibleName("Unicorn. Away, 12 min to go. Show its trip");
  await expect(button).toContainText("12 min");
  await expect.poll(async () => Math.round(((await trail())?.share ?? 0) * 10)).toBe(6);
  await button.click();
  await expect(sheet).toContainText("12 min to go");
  await sheet.getByRole("button", { name: "Keep playing" }).click();

  // It is back while the app is closed: the server ends the trip, and the Map shows the result once.
  pass(30);
  expect((await admin.rpc("pet_trips_tick")).data.failed).toBe(0);
  expect(holder()).toBe(player);
  await page.goto("/");
  await expect(sheet).toContainText("1 place captured", { timeout: 15_000 });
  await expect(page.getByTestId("pet-line")).toHaveText("It’s yours until someone takes it.");
  await expect(page.getByTestId("pet-left")).toHaveText("2 trips left today");
  await expect.poll(async () => (await trail())?.closed).toBe(true);
  await page.getByTestId("pet-done").click();
  await expect(sheet).toHaveCount(0);
  await expect(button).toHaveAccessibleName("Unicorn. 2 trips left today. Send it to capture around you");
  await expect.poll(() => sql(`select count(*) from pet_trip where user_id = '${player}' and seen_at is null`)).toBe("0");
  await page.goto("/");
  await expect(button).toHaveAccessibleName("Unicorn. 2 trips left today. Send it to capture around you");
  await page.waitForTimeout(2_500);
  await expect(sheet).toHaveCount(0);

  // The inbox keeps it, and without a new result it leads back to the Map.
  await page.goto("/inbox");
  await expect(page.getByText("Your unicorn is back", { exact: true })).toBeVisible();
  await expect(page.getByTestId("inbox-pet_back").getByText(/^1 place captured\s+·\s/)).toBeVisible();
});
