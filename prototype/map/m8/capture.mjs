import { chromium } from "playwright";
import { screens } from "./fixtures.ts";
import assert from "node:assert/strict";
const browser = await chromium.launch();
const out = "../../design/m8/summit/screens/";
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(10000);
  page.on("pageerror", console.error);
  async function capture(id, extra = "", name = id, tab) {
    await page.goto("http://127.0.0.1:8188/?screen=" + id + extra);
    await page.getByTestId("frame").waitFor();
    if (tab) await page.getByText(tab, { exact: true }).first().click();
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((img) => img.decode()));
    });
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await page.screenshot({ path: out + name + ".png" });
  }
  for (const id of Object.keys(screens)) await capture(id);
  for (const id of ["overview", "individual", "guilds", "results", "archive", "review"])
    await capture(id, "&style=compact", id + "-compact");
  for (const [id, label] of [
    ["individual", "Run"],
    ["individual", "Cycle"],
    ["rules", "Schedule"],
    ["rules", "Rewards"],
  ])
    await capture(id, "", id + "-" + label.toLowerCase(), label);
  for (const item of [1, 2]) await capture("gear", "&item=" + item, "gear-" + item);
  await page.setViewportSize({ width: 1360, height: 940 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("http://127.0.0.1:8188/?screen=guilds");
  await page.getByTestId("frame").waitFor();
  await page.waitForTimeout(1250);
  await page.screenshot({ path: out + "gallery.png" });
} finally {
  await browser.close();
}

// Keep review evidence local and list every state beside its closest canonical export.
const { readdirSync, writeFileSync } = await import("node:fs");
let comparisons =
  "# Screen comparisons\n\nPlaywright Chromium at 390 × 844 points, exported at 2×. These are first viewports. Scroll in the gallery to inspect longer content. GLD-12 is the only direct competition reference. Other frames show the closest pattern.\n\n| State | Reference | Proposal |\n|---|---|---|\n";
for (const file of readdirSync(out).sort()) {
  if (!file.endsWith(".png") || file === "gallery.png") continue;
  const key = file.split(/[.-]/)[0];
  const [ref, path] =
    key === "gear"
      ? ["COS-04", "profile-cosmetics/X9BuA"]
      : key === "reward"
        ? ["GOL-04", "goals-rewards/NmtsA"]
        : key === "members"
          ? ["GLD-07", "guilds-competition/Yq6ev"]
          : ["GLD-12", "guilds-competition/CsaQs"];
  comparisons +=
    "| " +
    screens[key] +
    " · " +
    file.slice(0, -4) +
    " | ![" +
    ref +
    "](../../exports/" +
    path +
    ".png) | ![" +
    key +
    "](screens/" +
    file +
    ") |\n";
}
writeFileSync(out + "../comparisons.md", comparisons);
