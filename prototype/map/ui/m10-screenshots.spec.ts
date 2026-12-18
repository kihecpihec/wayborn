import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { gridDisk, latLngToCell } from "h3-js";
import { finishOnboarding, register, registerOnly } from "./accountFixture";
import { finishFromMap, home, pressStart } from "./adventure";
import { stubGps } from "./gps";
import { bridgeWalkDatabase } from "./sqliteBridge";

// Seeds one disposable level 19 player on the local backend and photographs the M10.1 views at 390 x 844. Progression
// is switched on for the run and off again afterwards. Only runs with M10_SHOTS set:
//   M10_SHOTS=/tmp/m10shots npx playwright test ui/m10-screenshots.spec.ts
const out = process.env.M10_SHOTS;
const admin = () =>
  createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const shot = async (page: Page, name: string) => {
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/${name}.png` });
};

async function userId(email: string) {
  for (let page = 1; ; page++) {
    const { data, error } = await admin().auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const user = data.users.find((u) => u.email === email);
    if (user) return user.id;
    if (!data.users.length) throw new Error("account not found");
  }
}

test("M10.1 screens", async ({ page }) => {
  test.skip(!out, "set M10_SHOTS to photograph the screens");
  test.setTimeout(300_000);
  await stubGps(page, "forbid");
  const { email } = await register(page);
  const id = await userId(email);
  const service = admin();
  const today = Math.floor(Date.now() / 86_400_000);
  const days = (path: string, count: number) =>
    Array.from({ length: count }, (_, i) => ({ user_id: id, path, day: today - 100 - i, expedition_id: randomUUID() }));
  expect((await service.from("mastery_days").insert([...days("loopkeeper", 19), ...days("pathfinder", 50), ...days("wayfarer", 7)])).error).toBeNull();
  expect((await service.from("progress").upsert({ user_id: id, xp: 18_360 }, { onConflict: "user_id" })).error).toBeNull();
  expect((await service.rpc("progression_activate")).error).toBeNull();
  try {
    const open = async (path: string, ready: string) => {
      await page.goto(path);
      await expect(page.getByTestId(ready).filter({ visible: true }).first()).toBeVisible({ timeout: 30_000 });
    };
    await page.goto("/profile");
    await expect(page.getByTestId("receipt-screen")).toBeVisible({ timeout: 30_000 });
    await shot(page, "receipt-past");
    await page.getByTestId("receipt-screen").getByRole("button", { name: "Close" }).click();
    await shot(page, "profile");
    await open("/profile/level", "level-screen");
    await shot(page, "level");
    await open("/profile/level-rewards", "roadmap-screen");
    await shot(page, "roadmap");
    await open("/goals", "goals-now");
    await shot(page, "goals");
    await page.getByRole("tab", { name: "Mastery", exact: true }).click();
    await shot(page, "mastery");
    await page.getByRole("tab", { name: "Trials", exact: true }).click();
    await shot(page, "trials");
    await open("/goals/mastery/loopkeeper", "path-screen");
    await shot(page, "path");
    await open("/goals/rewards/loopkeeper", "path-rewards-screen");
    await shot(page, "path-rewards");
    await open("/goals/mastery-how", "mastery-how-screen");
    await shot(page, "how");
    await open("/goals/trial", "trial-screen");
    await shot(page, "trial");
    await open("/profile/collection", "collection-screen");
    await shot(page, "collection");
    await page.getByRole("tab", { name: "Honors", exact: true }).click();
    await shot(page, "honors");
    await open("/profile/past-rewards", "past-rewards-screen");
    await shot(page, "past-rewards");
    await open("/profile/signature/northlight_pack", "signature-screen");
    await shot(page, "signature");
    await open("/profile/customize", "customize-screen");
    await page.getByRole("tab", { name: "Backdrops", exact: true }).click();
    await shot(page, "backdrops");
    await page.getByTestId("backdrop-bloom").click();
    await shot(page, "backdrops-preview");
    await page.getByRole("button", { name: "Save appearance" }).click();
    await shot(page, "backdrops-saved");
    await open("/item/ridgeline_hat", "item-sheet");
    await shot(page, "item");
    await open("/goals/mastery/loopkeeper", "path-screen");
    await page.getByRole("button", { name: "Pin objective" }).click();
    await open("/goals", "goals-now");
    await shot(page, "goals-pinned");
    await page.getByRole("tab", { name: "Mastery", exact: true }).click();
    await shot(page, "mastery-pinned");
    // One level from one sync (L02), then several at once (L07).
    for (const [xp, name] of [[19_120, "receipt-level-up"], [30_100, "receipt-levels"]] as const) {
      expect((await service.from("progress").update({ xp }).eq("user_id", id)).error).toBeNull();
      await page.goto("/profile");
      await expect(page.getByTestId("receipt-screen")).toBeVisible({ timeout: 30_000 });
      await shot(page, name);
      await page.getByTestId("receipt-screen").getByRole("button", { name: "Close" }).click();
    }
  } finally {
    // Never leave the shared local backend activated.
    await service.from("progression_config").delete().neq("activated_at", -1);
  }
});

const DAY = 86_400_000;
const pool = gridDisk(latLngToCell(-21 - Math.random(), -131, 11), 20).sort();

/** One accepted adventure, finalized as the upload function finalizes it. */
async function adventure(user: string, walk: { cells: string[]; meters: number; loop?: boolean; finished: number }) {
  const { error } = await admin().rpc("finalize_expedition", {
    p_user: user, p_id: randomUUID(), p_content_hash: "d".repeat(64), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
    p_started_at: walk.finished - 1_800_000, p_finished_at: walk.finished, p_distance_m: walk.meters, p_accepted_samples: 10,
    p_rejected_samples: {}, p_cells: walk.cells,
    p_capture: walk.loop ? { rules: "capture-rules-v2", cells: walk.cells, loops: 1 } : null,
  });
  expect(error).toBeNull();
}

async function close(page: Page) {
  const receipt = page.getByTestId("receipt-screen");
  await expect(receipt).toBeVisible({ timeout: 30_000 });
  await receipt.getByRole("button", { name: /^(Close|Back)$/ }).first().click();
  await expect(receipt).toHaveCount(0);
}

test("M10.1 replay, trials, late sync and states", async ({ page }) => {
  test.skip(!out, "set M10_SHOTS to photograph the screens");
  test.setTimeout(400_000);
  await stubGps(page, "forbid");
  // A username, so that walks can capture and close the loop the trial needs.
  const { email } = await registerOnly(page);
  await page.getByLabel("Username", { exact: true }).fill(`P${Date.now().toString(36)}`);
  await page.getByRole("button", { name: "Save name", exact: true }).click();
  await page.getByRole("button", { name: /^Use Walker for now/ }).click();
  await page.getByRole("button", { name: "Not now", exact: true }).click();
  await page.getByTestId("onboarding-area-continue").click();
  await page.getByRole("button", { name: "Skip intro", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Map", exact: true })).toBeVisible();
  const id = await userId(email);
  const service = admin();
  const now = Date.now();
  const today = Math.floor(now / DAY);
  expect((await service.rpc("progression_activate")).error).toBeNull();
  const open = async (path: string, ready: string) => {
    await page.goto(path);
    await expect(page.getByTestId(ready).filter({ visible: true }).first()).toBeVisible({ timeout: 30_000 });
  };
  try {
    // S02, then S01: progression cannot be read, then is still on its way.
    const view = "**/rest/v1/rpc/progression_view";
    await page.route(view, (route) => route.abort());
    await open("/profile/level", "progress-offline");
    await shot(page, "state-offline");
    await page.unroute(view);
    await page.route(view, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 20_000));
      await route.continue().catch(() => {});
    });
    await open("/profile/level", "progress-loading");
    await shot(page, "state-loading");
    await page.unroute(view);
    // S05: nothing was added from earlier play.
    await open("/profile/past-rewards", "past-empty");
    await shot(page, "state-up-to-date");

    // Nineteen Pathfinder days and level 19, already seen. Then a walk from three days ago syncs now (T08).
    expect((await service.from("mastery_days").insert(Array.from({ length: 19 }, (_, i) =>
      ({ user_id: id, path: "pathfinder", day: today - 40 - i, expedition_id: randomUUID() })))).error).toBeNull();
    expect((await service.rpc("progression_reconcile", { p_user: id })).error).toBeNull();
    expect((await service.from("progress").upsert({ user_id: id, xp: 18_900 }, { onConflict: "user_id" })).error).toBeNull();
    await page.goto("/profile");
    await close(page);
    await adventure(id, { cells: pool.slice(0, 20), meters: 1_000, finished: (today - 3) * DAY + DAY / 2 });
    await page.goto("/profile");
    await expect(page.getByTestId("receipt-late")).toBeVisible({ timeout: 30_000 });
    await shot(page, "late-sync");
    await close(page);

    // D06: the level that walk crossed, replayed from the roadmap.
    await open("/profile/level-rewards", "roadmap-screen");
    await page.getByTestId("reward-ridgeline_jacket").click();
    await expect(page.getByTestId("level-replay-screen")).toContainText("You reached level 20 on this walk.");
    await shot(page, "level-replay");
    await page.getByRole("button", { name: "Replay celebration" }).click();

    // The saved backdrop (Petal Crossing, from day 20) on every showcase.
    await open("/profile/customize?section=backdrops", "customize-screen");
    await page.getByRole("tab", { name: "Backdrops", exact: true }).click();
    await page.getByTestId("backdrop-bloom").click();
    await page.getByRole("button", { name: "Save appearance" }).click();
    await page.waitForTimeout(1500);
    for (const [path, ready, name] of [
      ["/profile", "profile-screen", "everywhere-profile"], ["/goals", "goals-now", "everywhere-goals"],
      ["/profile/level", "level-screen", "everywhere-level"], ["/profile/customize", "customize-screen", "everywhere-customize"],
      ["/profile/collection", "collection-screen", "everywhere-collection"],
    ] as const) {
      await open(path, ready);
      await shot(page, name);
    }

    // D07 and S08: an earned piece while the server is deciding, then confirmed.
    const save = "**/rest/v1/rpc/appearance_save";
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(save, async (route) => {
      await held;
      await route.continue();
    });
    await open("/item/ridgeline_jacket", "item-sheet");
    await page.getByTestId("save-item").click();
    await expect(page.getByTestId("still-equipped")).toBeVisible();
    await shot(page, "saving");
    release();
    await expect(page.getByTestId("saved-appearance")).toBeVisible({ timeout: 30_000 });
    await shot(page, "equipped");
    await page.unroute(save);
    // S04: the server refuses a piece the collection still shows.
    await page.route(save, (route) => route.fulfill({ json: { status: "not_owned", itemId: "ridgeline_hat" } }));
    await open("/item/ridgeline_hat", "item-sheet");
    await page.getByTestId("save-item").click();
    await expect(page.getByTestId("collection-stale")).toBeVisible();
    await shot(page, "state-stale");
    await page.unroute(save);

    // S07: Reduce Motion on the signature screen.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open("/profile/signature/northlight_pack", "signature-screen");
    await expect(page.getByTestId("reduce-motion-note")).toBeVisible();
    await shot(page, "state-reduce-motion");
    await page.emulateMedia({ reducedMotion: "no-preference" });

    // T04: two walks today move all three paths, neither is the trial.
    await adventure(id, { cells: pool.slice(20, 32), meters: 1_800, loop: true, finished: now - 3_600_000 });
    await adventure(id, { cells: pool.slice(32, 40), meters: 1_400, finished: now - 1_800_000 });
    await page.goto("/profile");
    await close(page);
    await open("/goals/trial-result", "trial-result-screen");
    await expect(page.getByTestId("trial-walks")).toBeVisible();
    await shot(page, "trial-result");
    await page.getByRole("button", { name: "View mastery" }).click();
    await expect(page.getByTestId("path-loopkeeper")).toBeVisible();
    await open("/goals/trial", "trial-screen");
    await shot(page, "trial-open");
    // T03: one adventure that meets all three.
    await adventure(id, { cells: pool.slice(40, 62), meters: 3_200, loop: true, finished: now - 60_000 });
    await page.goto("/profile");
    await close(page);
    await open("/goals/trial", "trial-screen");
    await expect(page.getByTestId("trial-earned")).toBeVisible();
    await shot(page, "trial-earned");

    // R08: a goal claim that crosses a level.
    const level = (await service.from("progress").select("xp").eq("user_id", id).single()).data!.xp as number;
    let next = 2;
    while (50 * next * (next - 1) <= level) next++;
    expect((await service.from("progress").update({ xp: 50 * next * (next - 1) - 20 }).eq("user_id", id)).error).toBeNull();
    await open("/goals", "goals-now");
    await page.getByTestId("claim-daily_distance").click();
    await page.getByTestId("claim-sheet").getByTestId("collect-reward").click();
    await expect(page.getByTestId("collected-level-reward")).toBeVisible({ timeout: 30_000 });
    await shot(page, "goal-level");
    await page.getByTestId("collected-screen").getByRole("button", { name: "Done", exact: true }).click();
    // GOL-04 without a new level, on the saved scene.
    await page.getByTestId("claim-daily_places").click();
    await page.getByTestId("claim-sheet").getByTestId("collect-reward").click();
    await expect(page.getByTestId("collected-screen")).toContainText("Goal collected", { timeout: 30_000 });
    await shot(page, "goal-collected");
  } finally {
    await service.from("progression_config").delete().neq("activated_at", -1);
  }
});

test("M10.1 rejected adventure", async ({ page }) => {
  test.skip(!out, "set M10_SHOTS to photograph the screens");
  test.setTimeout(200_000);
  await bridgeWalkDatabase(page);
  await stubGps(page, "walk");
  await page.route("**/functions/v1/expeditions/**", (route) =>
    route.fulfill({ status: 400, json: { error: { code: "invalid_time" } } }));
  const service = admin();
  expect((await service.rpc("progression_activate")).error).toBeNull();
  try {
    await registerOnly(page);
    await finishOnboarding(page);
    await pressStart(page);
    await expect(home(page).getByTestId("map-hud").getByText("0.01 km", { exact: true })).toBeVisible();
    await finishFromMap(page);
    await expect(page.getByTestId("result-rejected-state")).toBeVisible({ timeout: 30_000 });
    await shot(page, "state-rejected");
  } finally {
    await service.from("progression_config").delete().neq("activated_at", -1);
  }
});
