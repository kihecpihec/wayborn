import { expect, test, type Page } from '@playwright/test';
import { finishOnboarding, registerOnly } from './accountFixture';
import { finishFromMap, home, map, pressStart } from './adventure';
import { stubGps } from './gps';

// M4: capture preview and results in the browser (synthetic square route). Server capture and ownership
// are covered against the real backend in acceptance/capture.test.ts.
async function registerNamed(page: Page) {
  await registerOnly(page);
  const name = `P${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  await page.getByLabel('Player name', { exact: true }).fill(name);
  await page.getByRole('button', { name: 'Save name', exact: true }).click();
  // The username step is done; the rest of onboarding is skipped as usual.
  await expect(page.getByRole('heading', { name: 'How do you travel?' })).toBeVisible();
  await page.getByRole('button', { name: /^Use Walker for now/ }).click();
  await page.getByRole('button', { name: 'Not now', exact: true }).click();
  await page.getByTestId('onboarding-area-continue').click();
  await page.getByRole('button', { name: 'Skip intro', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Map', exact: true })).toBeVisible();
  return name;
}

test('CAPTURE-06: closing a loop previews it, explains ownership once and shows a pending capture', async ({ page }) => {
  await stubGps(page, 'loop');
  const name = await registerNamed(page);
  await expect(home(page).getByRole('button', { name: 'Choose a name', exact: true })).toHaveCount(0);
  await pressStart(page);
  const sheet = page.getByTestId('first-capture');
  await expect(sheet).toContainText(`under your username ${name}`, { timeout: 30000 });
  await sheet.getByRole('button', { name: 'Got it', exact: true }).click();
  await expect(sheet).toHaveCount(0);
  await expect(home(page).getByTestId('capture-estimate')).toContainText(/Estimated capture of [0-9.,]+ (ha|m²)/);
  await expect.poll(() => map(page).locator('body').evaluate(() => (window as unknown as { wbTerritory: { loops(): number } }).wbTerritory.loops())).toBe(1);
  await finishFromMap(page);
  const result = page.getByTestId('adventure-result');
  await expect(result.getByTestId('result-capture')).toContainText('captured');
  await expect(result.getByTestId('result-capture')).toContainText('Capture pending');
  await expect(result.getByTestId('zone-image')).toBeVisible();
  await result.getByRole('button', { name: 'Done', exact: true }).click();
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(page.getByTestId('journal-adventure').getByRole('heading', { name: /Capture pending/ })).toBeVisible();
  await page.getByTestId('all-adventures').click();
  await expect(page.getByTestId('adventure-card').first()).toContainText('Capture pending');
  // The username is shown on Profile.
  await page.getByRole('tab', { name: 'Profile', exact: true }).click();
  await expect(page.getByTestId('profile-username')).toContainText(name);
});

test('CAPTURE-04: a route that closes no loop shows zero capture without a failure', async ({ page }) => {
  await stubGps(page, 'walk');
  await registerNamed(page);
  await pressStart(page);
  await expect(home(page).getByTestId('map-hud').getByText('0.01 km', { exact: true })).toBeVisible();
  await expect(home(page).getByTestId('capture-estimate')).toHaveCount(0);
  await finishFromMap(page);
  const result = page.getByTestId('adventure-result');
  await expect(result.getByRole('heading', { name: 'Adventure complete' })).toBeVisible();
  await expect(result.getByTestId('result-capture')).toContainText('No ground captured');
  await expect(result.getByTestId('result-capture')).not.toContainText('XP');
});

test('CAPTURE-07: a player without a username is offered one on the Map and records without capture', async ({ page }) => {
  await stubGps(page, 'loop');
  await registerOnly(page);
  await finishOnboarding(page);
  await expect(home(page).getByRole('button', { name: 'Choose a name', exact: true })).toBeVisible();
  await pressStart(page);
  await expect(home(page).getByTestId('map-hud').getByText(/^0\.[3-9]\d km$/)).toBeVisible({ timeout: 30000 });
  await expect(page.getByTestId('first-capture')).toHaveCount(0);
  await expect(home(page).getByTestId('capture-estimate')).toHaveCount(0);
  await finishFromMap(page);
  await expect(page.getByTestId('adventure-result').getByTestId('result-capture')).toHaveCount(0);
});

test('CAPTURE-13: a loop over the limit is warned about while recording and explained on the result', async ({ page }) => {
  await stubGps(page, 'huge');
  await registerNamed(page);
  await pressStart(page);
  const warning = home(page).getByTestId('capture-too-large');
  await expect(warning).toContainText('Loop too large', { timeout: 30000 });
  await expect(warning).toContainText('smaller loops');
  await expect(home(page).getByTestId('map-hud').getByText(/^[89]\.\d\d km$/)).toBeVisible({ timeout: 30000 });
  await expect(page.getByTestId('first-capture')).toHaveCount(0);
  await finishFromMap(page);
  const result = page.getByTestId('adventure-result');
  await expect(result.getByTestId('result-capture')).toContainText('too large to capture');
  await expect(result.getByText(/newly discovered/)).toBeVisible();
});
