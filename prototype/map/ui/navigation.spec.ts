import { register } from './accountFixture';
import { test, expect } from '@playwright/test';
import { stubGps } from './gps';

test('NAV-04: browse all destinations without starting GPS or a walk', async ({ page }) => {
  await stubGps(page, 'forbid');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await register(page);
  for (const [title, text] of [['Activity', 'No walk this session'], ['Guild', 'Guilds are not available yet'], ['Goals', 'Goals are not available yet'], ['Profile', 'Sign out']]) {
    await page.getByRole('tab', { name: title, exact: true }).click();
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await expect(page.getByText(text).first()).toBeVisible();
  }
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Start walk', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Finish walk', exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('NAV-05: completed walks accumulate in Activity', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  const bounds = await page.getByTestId('map-screen').boundingBox();
  expect(bounds!.width).toBeGreaterThanOrEqual(389);
  expect(bounds!.height).toBeGreaterThan(450);
  for (const walk of [1, 2]) {
    await page.getByRole('tab', { name: 'Map', exact: true }).click();
    await page.getByRole('button', { name: 'Start walk', exact: true }).click();
    await expect(page.getByText('Recording walk', { exact: true }).first()).toBeVisible();
    // Wait for the second reading so the walk really has distance before it is paused.
    await expect(page.getByText(/^1\d m · /).first()).toBeVisible();
    await page.getByRole('button', { name: 'Pause walk', exact: true }).click();
    await page.getByRole('button', { name: 'Finish walk', exact: true }).click();
    await page.getByRole('button', { name: 'Confirm finish', exact: true }).click();
    await page.getByRole('tab', { name: 'Activity', exact: true }).click();
    for (let n = 1; n <= walk; n++) await expect(page.getByRole('heading', { name: `Walk ${n}`, exact: true })).toBeVisible();
    await expect(page.getByText(/^Completed · /)).toHaveCount(walk);
  }
});

test('NAV-03: Activity retains the paused walk and totals when returning to Map', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  await page.getByRole('button', { name: 'Start walk', exact: true }).click();
  await expect(page.getByText(/^1\d m · /).first()).toBeVisible();
  await page.getByRole('button', { name: 'Pause walk', exact: true }).click();
  // Read the totals only once the pause has rendered; before that a timer tick can still land.
  await expect(page.getByRole('button', { name: 'Resume walk', exact: true })).toBeVisible();
  const totals = await page.getByTestId('map-home').getByText(/^1\d m · /).innerText();
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  // The Map tab stays mounted behind Activity, so look only inside the Activity screen.
  const activity = page.getByTestId('activity-screen');
  await expect(activity.getByText('Walk paused', { exact: true })).toBeVisible();
  await expect(activity.getByText(totals, { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Resume walk', exact: true })).toBeVisible();
  await expect(page.getByTestId('map-home').getByText(totals, { exact: true })).toBeVisible();
});

test('NAV-01: cancelling the finish confirmation restores the paused walk and its totals', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  await page.getByRole('button', { name: 'Start walk', exact: true }).click();
  await expect(page.getByText(/^1\d m · /).first()).toBeVisible();
  await page.getByRole('button', { name: 'Pause walk', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Resume walk', exact: true })).toBeVisible();
  const home = page.getByTestId('map-home');
  const totals = await home.getByText(/^1\d m · /).innerText();
  await page.getByRole('button', { name: 'Finish walk', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Confirm finish', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Keep walk', exact: true }).click();
  // Same lifecycle state and totals, nothing finished or saved.
  await expect(page.getByRole('button', { name: 'Confirm finish', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Keep walk', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Resume walk', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Finish walk', exact: true })).toBeVisible();
  await expect(home.getByText(totals, { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  const activity = page.getByTestId('activity-screen');
  await expect(activity.getByText('Walk paused', { exact: true })).toBeVisible();
  await expect(activity.getByText(/^Completed · /)).toHaveCount(0);
  await expect(activity.getByText(/waiting to sync/)).toHaveCount(0);
});

test('NAV-01: cancelling the finish confirmation keeps an active walk recording', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  await page.getByRole('button', { name: 'Start walk', exact: true }).click();
  await expect(page.getByText(/^1\d m · /).first()).toBeVisible();
  await page.getByRole('button', { name: 'Finish walk', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Confirm finish', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Keep walk', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Confirm finish', exact: true })).toHaveCount(0);
  // Still recording: the walk was neither paused nor finished by opening and cancelling.
  await expect(page.getByText('Recording walk', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause walk', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Finish walk', exact: true })).toBeVisible();
  await expect(page.getByText(/^1\d m · /).first()).toBeVisible();
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(page.getByText(/waiting to sync/)).toHaveCount(0);
});
