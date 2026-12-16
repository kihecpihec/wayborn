import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { register } from "./accountFixture";
import { stubGps } from "./gps";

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
    await open("/goals", "goals-hero");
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
    await open("/goals", "goals-hero");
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
