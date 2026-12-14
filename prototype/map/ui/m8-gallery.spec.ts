import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Photographs every M8 design frame into SHOTS_DIR. Needs the gallery build:
//   EXPO_PUBLIC_M8_GALLERY=1 SHOTS_DIR=../../design/m8/screenshots npx playwright test ui/m8-gallery.spec.ts
const out = process.env.SHOTS_DIR!;
// Frame ids come from the gallery source so the spec never imports React Native.
const source = readFileSync(__dirname + '/../src/ui/m8gallery/frames.tsx', 'utf8');
const ids = [...source.matchAll(/\bf\("([a-z0-9-]+)"/g)].map((m) => m[1]);
const weeklyIds = [...source.matchAll(/\bweekly\("([a-z]+)",[^)]*?(?:"(territory|rules)")?\),/g)].map((m) => `gld12-${m[1]}${m[2] ? '-' + m[2] : ''}`);
test('m8 gallery screenshots', async ({ page }) => {
  test.skip(!process.env.SHOTS_DIR, 'set SHOTS_DIR to take the review screenshots');
  test.setTimeout(300_000);
  for (const id of [...ids, ...weeklyIds]) {
    await page.goto(`/?frame=${id}&bare=1`);
    await page.getByTestId('m8-frame').waitFor();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/${id}.png` });
  }
});
