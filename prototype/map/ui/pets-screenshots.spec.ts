import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { gridDisk, latLngToCell } from "h3-js";
import { expect, test, type Page } from "@playwright/test";
import { registerOnly } from "./accountFixture";
import { home, pressStart } from "./adventure";
import { touchedCells } from "../src/pets/rules";
import { emulateSafeArea } from "./device";
import { livePosition, moveTo } from "./gps";
import { bridgeWalkDatabase } from "./sqliteBridge";

// Unicorn screens (design/pets) at the 390 × 844 reference viewport, against a disposable local Supabase with
// synthetic data. Runs only with PETS_SHOTS set and only against 127.0.0.1, with the `pets` function served:
//   SUPABASE_WORKDIR=<isolated supabase copy> PETS_SHOTS=/tmp/pets npx playwright test ui/pets-screenshots.spec.ts
// Each screenshot is named after its OpenPencil frame.
const out = process.env.PETS_SHOTS!;
const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
let url: string;
// Asked once: starting the CLI for every query takes longer than the query.
const dbUrl = () => (url ??=
  JSON.parse(execFileSync("npx", ["--yes", "supabase@2.122.1", "status", "-o", "json"], { cwd: process.env.SUPABASE_WORKDIR ?? __dirname + "/../../..", encoding: "utf8" })).DB_URL as string);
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

const touched = (at: { latitude: number; longitude: number }) => touchedCells(at.latitude, at.longitude, 20);

async function walk(user: string, cells: string[], loop: boolean, at = Date.now() - 60_000) {
  const { data, error } = await admin.rpc("finalize_expedition", {
    p_user: user, p_id: randomUUID(), p_content_hash: "e".repeat(64), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
    p_started_at: at - 1_800_000, p_finished_at: at, p_distance_m: 900, p_accepted_samples: 12, p_rejected_samples: {},
    p_cells: loop ? [] : cells, p_received_at: null, p_capture: loop ? { rules: "capture-rules-v2", claimedAt: at, cells, loops: 1, rejected: {} } : null,
  });
  expect(error).toBeNull();
  expect(data.status, JSON.stringify(data)).toBe("accepted");
}

test.use({ deviceScaleFactor: 2 });
test("Unicorn screens (01 to 05, T01 to T13, 16 to 19)", async ({ page, context }) => {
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
    await walk(rival, [rivalCell], true, Date.now() - 7_200_000);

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
    await expect(button).toHaveAccessibleName(/3 trips left today/);
    await shot(page, "06", 6_000);
    await inset(34);
    await page.goto("/");
    const pass = (minutes: number) => sql(`update pet_trip set sent_at = economy_now_ms() - ${minutes * 60_000}, due_at = economy_now_ms() + ${(30 - minutes) * 60_000} where user_id = '${me}' and settled_at is null`);
    const bringBack = async () => {
      pass(30);
      expect((await admin.rpc("pet_trips_tick")).data.failed).toBe(0);
    };

    // 16 and T01: a poor position, then the question.
    const sheet = page.getByTestId("pet-sheet");
    const line = page.getByTestId("pet-line");
    await moveTo(page, { ...HERE, accuracy: 40 });
    await button.click();
    await expect(sheet).toContainText("Finding your exact spot");
    await shot(page, "16", 3_000);
    await moveTo(page, { ...HERE, accuracy: 5 });
    await expect(line).toHaveText("3 open places. It’s back in 30 min.");
    await shot(page, "T01", 4_000);
    // 19: the response goes missing, then the same request is asked again.
    let lose = true;
    await page.route("**/functions/v1/pets/trip", async (route) => {
      if (route.request().method() !== "POST" || !lose) return route.continue();
      await route.fetch();
      await route.abort();
    });
    await page.getByTestId("pet-confirm").click();
    await expect(sheet).toContainText("Checking your trip");
    await shot(page, "19");
    lose = false;
    await expect(sheet).toContainText("On its way", { timeout: 20_000 });
    await expect(line).toHaveText(/with up to 3 places\.$/);
    await shot(page, "T02", 2_500);
    await sheet.getByRole("button", { name: /^(Not now|Keep playing)$/ }).click();

    // T03, T04: 12 of the 30 minutes have passed and the player walked on.
    pass(12);
    await inset(0);
    await moveTo(page, { latitude: 46.05085, longitude: 14.50655, accuracy: 5 });
    await page.goto("/");
    await expect(button).toContainText("18 min");
    await shot(page, "T03", 6_000);
    pass(18);
    await inset(34);
    await page.goto("/");
    await expect(button).toContainText("12 min");
    await button.click();
    await expect(sheet).toContainText("12 min to go");
    await shot(page, "T04", 4_000);
    await sheet.getByRole("button", { name: "Keep playing" }).click();

    // T07: back with everything. The result opens by itself.
    await bringBack();
    await page.goto("/");
    await expect(sheet).toContainText("3 places captured", { timeout: 20_000 });
    await expect(page.getByTestId("pet-left")).toHaveText("2 trips left today");
    await shot(page, "T07", 3_500);
    await page.getByTestId("pet-done").click();
    await moveTo(page, HERE);
    await button.click();
    await expect(sheet).toContainText("You hold this ground");
    await shot(page, "17", 3_000);
    // 18: the connection drops with the sheet open.
    await context.setOffline(true);
    await expect(sheet).toContainText("You’re offline");
    await shot(page, "18", 2_500);
    await sheet.getByRole("button", { name: "Close" }).click();
    await context.setOffline(false);

    // T08, T09: Luka walks around one of the places, then around all of them. The second trip is given back.
    const send = async (at: { latitude: number; longitude: number }) => {
      const cells = touched(at);
      expect((await admin.rpc("pet_trip_send", { p_user: me, p_key: randomUUID(), p_pet: "unicorn", p_reach: 20, p_cells: cells, p_refuse: null })).data.status).toBe("ok");
      return cells;
    };
    const faster = await send(RIVAL);
    await walk(rival, [faster.find((c) => c !== rivalCell)!], true, Date.now() + 1_000);
    await bringBack();
    await moveTo(page, RIVAL);
    await page.goto("/");
    await expect(sheet).toContainText("2 places captured", { timeout: 20_000 });
    await expect(line).toHaveText("Luka walked around the other one first.");
    await shot(page, "T08", 3_500);
    await page.getByTestId("pet-done").click();
    const lost = await send({ latitude: 46.0491, longitude: 14.5066 });
    await walk(rival, lost, true, Date.now() + 1_000);
    await bringBack();
    await moveTo(page, { latitude: 46.0491, longitude: 14.5066 });
    await page.goto("/");
    await expect(sheet).toContainText("No places this time", { timeout: 20_000 });
    await expect(page.getByTestId("pet-left")).toHaveText("You get this trip back. 1 left today.");
    await shot(page, "T09", 3_500);
    await page.getByTestId("pet-done").click();

    // T10: today's trips are used up.
    sql(`update pet_use_day set free_used = 3 where user_id = '${me}'`);
    await page.goto("/");
    await expect(button).toHaveAccessibleName(/0 trips left today/);
    await button.click();
    await expect(sheet).toContainText("No trips left");
    await shot(page, "T10", 4_000);
    sql(`update pet_use_day set free_used = 1 where user_id = '${me}'`);

    // T13: the inbox.
    await page.goto("/inbox");
    await expect(page.getByText("Your unicorn is back", { exact: true }).first()).toBeVisible();
    await shot(page, "T13");

    // T12 and T11: 35 km together.
    sql(`insert into pet_bond (user_id, pet_id, metres, seen_reach_m) values ('${me}', 'unicorn', 35000, 22) on conflict (user_id, pet_id) do update set metres = 35000, seen_reach_m = 22`);
    await page.goto("/");
    await expect(page.getByTestId("pet-grew")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("pet-grew-reach")).toHaveText("Reach 23 m");
    await shot(page, "T12");
    await page.getByTestId("pet-grew-continue").click();
    await inset(0);
    await expect.poll(() => sql(`select seen_reach_m from pet_bond where user_id = '${me}'`)).toBe("23");
    sql(`update pet_bond set metres = 47000 where user_id = '${me}'`);
    await page.goto("/profile/customize?section=pet");
    await expect(page.getByTestId("pet-unicorn")).toBeVisible();
    await shot(page, "02");
    await page.goto("/profile");
    await expect(page.getByTestId("showcase-pet")).toBeVisible();
    await shot(page, "03");
    await page.goto("/profile/pet");
    await expect(page.getByTestId("pet-state")).toHaveText("With you");
    await expect(page.getByTestId("pet-reach")).toHaveText("Reach 23 m");
    await shot(page, "T11");

    // T05: a trip during a walk.
    await moveTo(page, HERE);
    await page.goto("/");
    await expect(button).toBeVisible();
    await pressStart(page);
    for (let i = 0; i < 4; i++) {
      await moveTo(page, { latitude: HERE.latitude + ((RIVAL.latitude - HERE.latitude) * i) / 5, longitude: HERE.longitude + ((RIVAL.longitude - HERE.longitude) * i) / 5, accuracy: 5 });
      await page.waitForTimeout(3_500);
    }
    await expect(home(page).getByTestId("map-hud")).toBeVisible();
    await button.click();
    await expect(sheet).toContainText("Send your unicorn?");
    await page.getByTestId("pet-confirm").click();
    await expect(sheet).toContainText("Carry on. It keeps going.");
    await sheet.getByRole("button", { name: /^(Not now|Keep playing)$/ }).click();
    await shot(page, "T05", 3_000);
  } finally {
    sql("delete from pet_config; delete from progression_config");
  }
});
