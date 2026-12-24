import { test, expect, type Page } from '@playwright/test';
import { finishOnboarding, registerOnly } from './accountFixture';
import { home } from './adventure';
import { stubGps } from './gps';

// Interface motion (docs/ui-foundation.md "Interface motion") in a real browser: the mode question on the Map.
const sheet = (page: Page) => home(page).getByTestId('mode-chooser');

/** How far the question is below its resting place, on every frame from the moment Play is pressed. */
async function openAndWatch(page: Page) {
  await page.evaluate(() => {
    const seen: number[] = [];
    (window as unknown as { seen: number[] }).seen = seen;
    const look = () => {
      const element = document.querySelector('[data-testid="mode-chooser"]');
      if (element) seen.push(new DOMMatrix(getComputedStyle(element).transform).m42);
      if (seen.length < 40) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await home(page).getByRole('button', { name: 'Play', exact: true }).click();
  await page.waitForFunction(() => (window as unknown as { seen: number[] }).seen.length === 40);
  return page.evaluate(() => (window as unknown as { seen: number[] }).seen);
}
test('the mode question rises into place on the Map and its cross closes it', async ({ page }) => {
  await stubGps(page, 'forbid');
  await registerOnly(page);
  await finishOnboarding(page);
  const seen = await openAndWatch(page);
  expect(seen[0]).toBeGreaterThan(0);
  expect(new Set(seen).size).toBeGreaterThan(4);
  await expect(sheet(page)).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
  await sheet(page).getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(home(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
});

test('with Reduce Motion the mode question is in place on its first frame', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await stubGps(page, 'forbid');
  await registerOnly(page);
  await finishOnboarding(page);
  expect(new Set(await openAndWatch(page))).toEqual(new Set([0]));
});
