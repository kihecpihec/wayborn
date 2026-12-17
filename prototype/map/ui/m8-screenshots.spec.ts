import { createClient } from "@supabase/supabase-js";
import { gridDisk, latLngToCell } from "h3-js";
import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { register } from "./accountFixture";
import { stubGps } from "./gps";
import { bridgeWalkDatabase } from "./sqliteBridge";

// Seeds a disposable local beta round and photographs production views. Only runs with M8_SHOTS set:
//   M8_SHOTS=/tmp/m8shots npx playwright test ui/m8-screenshots.spec.ts
const out = process.env.M8_SHOTS!;
const admin = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: { persistSession: false },
  },
);

async function named(label: string) {
  const { data } = await admin.auth.admin.createUser({
    email: `${crypto.randomUUID()}@example.test`,
    email_confirm: true,
  });
  const name = `${label}${Math.random().toString(36).slice(2, 5)}`;
  expect(
    (
      await admin
        .from("profiles")
        .update({ display_name: name })
        .eq("id", data.user!.id)
    ).error,
  ).toBeNull();
  return { id: data.user!.id, name };
}
async function capture(
  userId: string,
  cells: string[],
  agoMs: number,
  discovered: string[] = [],
) {
  const at = Date.now() - agoMs;
  const { error } = await admin.rpc("finalize_expedition", {
    p_user: userId,
    p_id: crypto.randomUUID(),
    p_content_hash: crypto.randomUUID().replace(/-/g, "").repeat(2),
    p_mode: "walk",
    p_rules_version: "h3-walk-segments-v1",
    p_started_at: at - 2_280_000,
    p_finished_at: at,
    p_distance_m: 3200,
    p_accepted_samples: 40,
    p_rejected_samples: {},
    p_cells: discovered,
    p_received_at: null,
    p_capture: {
      rules: "capture-rules-v1",
      claimedAt: at,
      cells,
      loops: 1,
      rejected: {},
    },
  });
  expect(error).toBeNull();
}
async function guild(
  name: string,
  emblem: string,
  description: string,
  policy: string,
  members: { id: string; role: string; spec: string }[],
) {
  const { data, error } = await admin
    .from("guilds")
    .insert({
      name,
      name_key: name.toLowerCase(),
      emblem,
      description,
      join_policy: policy,
    })
    .select("id")
    .single();
  expect(error).toBeNull();
  for (const m of members) {
    expect(
      (
        await admin
          .from("guild_members")
          .insert({
            user_id: m.id,
            guild_id: data!.id,
            role: m.role,
            specialization: m.spec,
          })
      ).error,
    ).toBeNull();
    expect(
      (
        await admin
          .from("guild_membership_log")
          .insert({
            guild_id: data!.id,
            user_id: m.id,
            role: m.role,
            joined_at: new Date().toISOString(),
          })
      ).error,
    ).toBeNull();
  }
  return data!.id as string;
}
const shot = async (page: Page, name: string) => {
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/${name}.png` });
};

test.use({ deviceScaleFactor: 2 });
test("Weekly Frontier production navigation and real local round", async ({
  page,
}) => {
  test.skip(
    !out,
    "M8_SHOTS requires a disposable local Supabase with rehearsal controls",
  );
  test.setTimeout(100000);
  page.setDefaultTimeout(7500);
  expect(new URL(process.env.EXPO_PUBLIC_SUPABASE_URL!).hostname).toBe(
    "127.0.0.1",
  );
  fs.mkdirSync(out, { recursive: true });
  await bridgeWalkDatabase(page);
  await stubGps(page, "forbid");
  const { email } = await register(page);
  const viewer = (
    await admin.auth.admin.listUsers({ perPage: 1000 })
  ).data.users.find((u) => u.email === email)!;
  expect(
    (
      await admin
        .from("profiles")
        .update({ display_name: "Luka" + viewer.id.slice(0, 3) })
        .eq("id", viewer.id)
    ).error,
  ).toBeNull();
  const open = async () => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Guild", exact: true }).click();
    await page.getByText("Weekly Frontier", { exact: true }).last().click();
    await expect(page.getByTestId("frontier-overview")).toBeVisible();
  };
  const press = async (label: string) =>
    page
      .getByText(label, { exact: true })
      .filter({ visible: true })
      .last()
      .click();
  await open();
  await expect(page.getByText("No active round")).toBeVisible();
  await shot(page, "preseason");
  const ids: string[] = [];
  for (const [name, emblem] of [
    ["Heron", "heron"],
    ["Northgate", "northgate"],
    ["Mossgate", "mossgate"],
    ["Starfall", "starfall"],
  ]) {
    const a = ids.length ? await named("Trail") : viewer,
      b = await named("Peak");
    ids.push(a.id);
    await guild(
      name + viewer.id.slice(0, 2),
      emblem,
      "On the frontier",
      "open",
      [
        { id: a.id, role: "leader", spec: "walker" },
        { id: b.id, role: "member", spec: "runner" },
      ],
    );
  }
  const { data: id, error } = await admin.rpc("competition_test_round", {
    p_starts: new Date(Date.now()).toISOString(),
    p_seconds: 3600,
  });
  expect(error).toBeNull();
  async function tick(delta: number) {
    expect(
      (
        await admin.rpc("competition_tick", {
          p_now: new Date(Date.now() + delta).toISOString(),
          p_competition: id,
        })
      ).error,
    ).toBeNull();
  }
  await page.waitForTimeout(100);
  await tick(0);
  const cells = gridDisk(latLngToCell(37.8, -25.5, 11), 15);
  for (const [i, n] of [86, 126, 60, 44].entries())
    await capture(ids[i], cells.slice(i * 130, i * 130 + n), 5000);
  await open();
  await expect(page.getByText("Standings", { exact: true })).toBeVisible();
  await shot(page, "overview");
  await press("Standings");
  await expect(page.getByText("126 pts").last()).toBeVisible();
  await shot(page, "podium");
  await press("Your contribution");
  await expect(
    page
      .getByText("Member contributions")
      .or(page.getByText("Your activity"))
      .last(),
  ).toBeVisible();
  await shot(page, "contributions");
  await page.getByLabel("Back", { exact: true }).last().click();
  await press("Individual");
  await press("Who can see your ranking");
  await expect(page.getByRole("switch").last()).not.toBeChecked();
  await shot(page, "visibility");
  await press("Done");
  await tick(3700000);
  await page.getByLabel("Back", { exact: true }).last().click();
  await press("Under review");
  await expect(page.getByText("Rankings may change")).toBeVisible();
  await shot(page, "review");
  await tick(26 * 3600000);
  await page.getByLabel("Back", { exact: true }).last().click();
  await press("Round results");
  await press("Reveal rewards");
  await expect(page.getByText("Guild reward")).toBeVisible();
  await shot(page, "reward");
  await press("Season history");
  await expect(page.getByText("View season standings").last()).toBeVisible();
  await shot(page, "history");
  // Owned preview through the ordinary catalog, without launching an official season.
  expect(
    (
      await admin.from("inventory").insert(
        ["s1_cap", "s1_pennant", "s1_laurel"].map((item_id) => ({
          user_id: viewer.id,
          item_id,
          source: "season",
          acquired_at: Date.now(),
        })),
      )
    ).error,
  ).toBeNull();
  await page.goto("/item/s1_cap");
  await expect(page.getByTestId("item-owned")).toBeVisible();
  await shot(page, "cap");
  await press("Customize");
  await expect(page.getByTestId("customize-screen")).toBeVisible();
  await press("Equipment");
  await page.getByTestId("slot-s1_cap").click();
  await shot(page, "wardrobe");
});
