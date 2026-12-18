import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { gridDisk, latLngToCell } from "h3-js";
import { test, expect, type Page } from "@playwright/test";
import { registerOnly, skipSpecialization } from "./accountFixture";
import { stubGps } from "./gps";
import { bridgeWalkDatabase } from "./sqliteBridge";

// SCOREBOARD screens (design/scoreboard) against a disposable local Supabase with a SYNTHETIC boundary fixture.
// Runs only with SCOREBOARD_SHOTS set and only against 127.0.0.1:
//   SCOREBOARD_SHOTS=/tmp/sbshots npx playwright test ui/scoreboard-screenshots.spec.ts
const out = process.env.SCOREBOARD_SHOTS!;
const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const dbUrl = () =>
  JSON.parse(execFileSync("npx", ["--yes", "supabase@2.122.1", "status", "-o", "json"], { cwd: __dirname + "/../../..", encoding: "utf8" })).DB_URL as string;
const sql = (text: string) => execFileSync("psql", ["-X", "-q", "-t", "-A", "-v", "ON_ERROR_STOP=1", dbUrl(), "-c", text], { encoding: "utf8" }).trim();

const release = `fixture-si-ui-${randomBytes(3).toString("hex")}`;
const pool = gridDisk(latLngToCell(-38, -120, 11), 30).sort();
let next = 0;
function cellsIn(count: number, code: string) {
  const cells = pool.slice(next, (next += count));
  sql(`insert into cell_regions (version, cell, code, outside) values ${cells.map((c) => `('${release}', '${c}', '${code}', false)`).join(",")}`);
  return cells;
}
async function capture(user: string, cells: string[]) {
  const at = Date.now() - 200;
  const { data, error } = await admin.rpc("finalize_expedition", {
    p_user: user, p_id: randomUUID(), p_content_hash: "e".repeat(64), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
    p_started_at: at - 1_800_000, p_finished_at: at, p_distance_m: 900, p_accepted_samples: 12, p_rejected_samples: {},
    p_cells: [], p_received_at: null, p_capture: { rules: "capture-rules-v2", claimedAt: at, cells, loops: 1, rejected: {} },
  });
  expect(error).toBeNull();
  expect(data.status, JSON.stringify(data)).toBe("accepted");
}
async function rival(name: string, cells: number) {
  const email = `${randomUUID()}@example.test`, password = randomUUID();
  const { data } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  const id = data.user!.id;
  expect((await admin.rpc("account_class_set", { p_user: id, p_class: "player" })).data.status).toBe("ok");
  const client = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  await client.auth.signInWithPassword({ email, password });
  expect((await client.rpc("set_display_name", { p_name: name + randomBytes(2).toString("hex") })).data.status).toBe("ok");
  expect((await client.rpc("scoreboard_agree", { p_agreement: "scoreboard-disclosure-v1" })).data.status).toBe("ok");
  await capture(id, cellsIn(cells, "070"));
}
const shot = async (page: Page, name: string) => {
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/${name}.png` });
};

test.use({ deviceScaleFactor: 2 });
test.afterAll(async () => {
  if (out && !process.env.KEEP) sql("delete from competitions where round >= 90000");
});
test("SCOREBOARD screens with a synthetic local round", async ({ page }) => {
  test.skip(!out, "SCOREBOARD_SHOTS requires a disposable local Supabase");
  test.setTimeout(180_000);
  page.setDefaultTimeout(10_000);
  expect(new URL(process.env.EXPO_PUBLIC_SUPABASE_URL!).hostname).toBe("127.0.0.1");
  fs.mkdirSync(out, { recursive: true });

  sql("insert into competition_settings values ('test_controls', 'on') on conflict do nothing");
  sql(`insert into boundary_releases (version, country, digest, source, licence, attribution, algorithm, fixture)
       values ('${release}', 'SI', '${randomBytes(32).toString("hex")}', 'synthetic UI fixture', 'test only', 'Synthetic fixture',
               'h3-r11-centre-inclusive-lower-code-v1', true)`);
  sql(`insert into municipalities values ('${release}', '070', 'Maribor'), ('${release}', '160', 'Hoče - Slivnica'), ('${release}', '001', 'Ajdovščina')`);
  sql(`update boundary_releases set sealed_at = now() where version = '${release}'`);
  const last = (await admin.from("competitions").select("round").eq("season_id", 1).order("round", { ascending: false }).limit(1).maybeSingle()).data?.round ?? 0;
  const { data: round } = await admin.from("competitions")
    .insert({ season_id: 1, round: Math.max(last + 1, 90_000), starts_at: new Date(Date.now() + 3_000).toISOString(), ends_at: new Date(Date.now() + 6 * 86_400_000).toISOString() })
    .select("id").single();
  expect((await admin.rpc("scoreboard_register_round", { p_competition: round!.id, p_boundary: release })).data.status).toBe("registered");
  await new Promise((resolve) => setTimeout(resolve, 3_500));
  expect((await admin.rpc("competition_tick", { p_now: new Date().toISOString(), p_competition: round!.id })).data.started).toBe(1);

  await bridgeWalkDatabase(page);
  await stubGps(page, "forbid");
  const { email } = await registerOnly(page);
  await page.getByLabel("Username", { exact: true }).fill(`Trail${randomBytes(2).toString("hex")}`);
  await page.getByRole("button", { name: "Save name", exact: true }).click();
  await skipSpecialization(page);
  await page.getByRole("button", { name: "Not now", exact: true }).click();
  // S27: no fix, so nothing is prefilled; the player chooses by hand.
  await expect(page.getByRole("heading", { name: "Where do you play?" })).toBeVisible();
  await shot(page, "S27-onboarding-area");
  await page.getByTestId("onboarding-area-pick").click();
  await page.getByText("Maribor", { exact: true }).click();
  await expect(page.getByText("Maribor", { exact: true })).toBeVisible();
  await shot(page, "S17-onboarding-area-chosen");
  await page.getByTestId("onboarding-area-continue").click();
  await page.getByRole("button", { name: "Skip intro", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Map", exact: true })).toBeVisible();

  const viewer = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((u) => u.email === email)!;
  expect((await admin.rpc("account_class_set", { p_user: viewer.id, p_class: "player" })).data.status).toBe("ok");
  for (const [name, n] of [["Maja", 24], ["Luka", 21], ["Tine", 19], ["Nika", 15], ["Jan", 13], ["Eva", 11]] as const) await rival(name, n);
  await capture(viewer.id, cellsIn(17, "070"));

  await page.goto("/frontier");
  await expect(page.getByTestId("frontier-overview")).toBeVisible();
  // Before the agreement: a private place and the invitation to join.
  await expect(page.getByTestId("standings-join")).toBeVisible();
  await shot(page, "S07-local-before-joining");
  await page.getByTestId("standings-join").click();
  await expect(page.getByTestId("standings-agreement")).toBeVisible();
  await shot(page, "S13-agreement");
  await page.getByTestId("standings-agree").click();
  await expect(page.getByTestId("standings-own")).toContainText("4");
  await expect(page.getByTestId("standings-own")).toContainText("3 pts to take 3rd");
  await shot(page, "S01-local");
  await page.getByRole("tab", { name: "National", exact: true }).click();
  await expect(page.getByText("Slovenia", { exact: true })).toBeVisible();
  await shot(page, "S02-national");
  await page.getByRole("tab", { name: "Guilds", exact: true }).click();
  await shot(page, "S03-guilds");

  await page.goto("/profile/standings");
  await expect(page.getByTestId("standings-settings")).toBeVisible();
  await shot(page, "S16-settings-standings");
  await page.getByRole("switch", { name: "Local standings" }).click();
  await expect(page.getByRole("switch", { name: "Local standings" })).not.toBeChecked();
  await page.goto("/profile/settings");
  await expect(page.getByTestId("settings-standings")).toContainText("National only");
  await shot(page, "S15-settings");
  await page.goto("/frontier?section=local");
  await expect(page.getByTestId("standings-own")).toContainText("Private place");
  await shot(page, "S07-local-hidden");
  await page.goto("/standings-area?mode=browse");
  await expect(page.getByText("Ajdovščina", { exact: true })).toBeVisible();
  await shot(page, "S14-browse");
});
