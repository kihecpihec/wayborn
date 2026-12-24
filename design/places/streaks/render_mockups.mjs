// Renders mockups/*.html to 2x pictures. Run after build_mockups.py: node design/places/streaks/render_mockups.mjs [folder]
import { createRequire } from "node:module";
import { readdirSync } from "node:fs";
const { chromium } = createRequire(new URL("../../../prototype/map/package.json", import.meta.url))("@playwright/test");
const folder = new URL(`${process.argv[2] ?? "mockups"}/`, import.meta.url);
const browser = await chromium.launch();
const pages = readdirSync(folder).filter((file) => file.endsWith(".html"));
await Promise.all(pages.map(async (file) => {
  const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 1900, height: 1000 } });
  await page.goto(new URL(file, folder).href);
  await page.evaluate(() => document.fonts.ready);
  await page.locator("#b").screenshot({ path: new URL(file.replace(".html", ".png"), folder).pathname });
}));
await browser.close();
