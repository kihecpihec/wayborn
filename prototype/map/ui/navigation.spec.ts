import { register } from './accountFixture';
import { test, expect, type Page } from '@playwright/test';
import { stubGps } from './gps';

test('NAV-04: browse all destinations without starting GPS or a walk', async ({ page }) => {
  await stubGps(page, 'forbid');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await register(page);
  for (const [title, text] of [['Activity', 'No walk this session'], ['Guild', 'Guilds are on the way'], ['Goals', 'Goals are on the way'], ['Profile', 'Sign out']]) {
    await page.getByRole('tab', { name: title, exact: true }).click();
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await expect(page.getByText(text).first()).toBeVisible();
  }
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Start walk', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Finish walk', exact: true })).toHaveCount(0);
  // No adventure, so no tab shows the active-adventure banner.
  await expect(page.getByTestId('active-adventure-banner')).toHaveCount(0);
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

// Visited tabs stay mounted behind the focused one on web, so each check is scoped
// to one screen: a tab's own banner, or the Map screen.
const screen = (page: Page, title: string) => page.getByTestId(title === 'Map' ? 'map-home' : `${title.toLowerCase()}-screen`);
const banner = (page: Page, title: string) => screen(page, title).getByTestId('active-adventure-banner');
const bannerDetail = async (page: Page, title: string) => (await banner(page, title).innerText()).match(/\d+:\d\d · \d+\.\d\d km/)?.[0] ?? '';
const nonMapTabs = ['Activity', 'Guild', 'Goals', 'Profile'];

test('NAV-06: switching tabs never interrupts a recording adventure; other tabs show the live banner', async ({ page }) => {
  await stubGps(page, 'stream');
  await register(page);
  await page.getByRole('button', { name: 'Start walk', exact: true }).click();
  await expect(page.getByText('Recording walk', { exact: true }).first()).toBeVisible();
  // The Map shows its own controls, never the banner.
  await expect(banner(page, 'Map')).toHaveCount(0);
  let previous = 0;
  for (const title of nonMapTabs) {
    await page.getByRole('tab', { name: title, exact: true }).click();
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await expect(banner(page, title)).toBeVisible();
    await expect(banner(page, title).getByText('Recording · Walk', { exact: true })).toBeVisible();
    // While this tab is open the clock keeps running and new samples keep being
    // accepted. Each is awaited on its own: a clock tick can land before a reading.
    const first = await bannerDetail(page, title);
    expect(first).toMatch(/^\d+:\d\d · \d+\.\d\d km$/);
    const time = async () => (await bannerDetail(page, title)).split(' · ')[0];
    const km = async () => Number.parseFloat((await bannerDetail(page, title)).split(' · ')[1]);
    await expect.poll(time, { timeout: 5000 }).not.toBe(first.split(' · ')[0]);
    const floor = Math.max(previous, Number.parseFloat(first.split(' · ')[1]));
    await expect.poll(km, { timeout: 5000 }).toBeGreaterThan(floor);
    previous = await km();
  }
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
  // Same adventure, still recording: never paused, finished or saved by a tab switch.
  const home = screen(page, 'Map');
  await expect(home.getByRole('button', { name: 'Pause walk', exact: true })).toBeVisible();
  await expect(home.getByText('Recording walk', { exact: true })).toBeVisible();
  await expect(banner(page, 'Map')).toHaveCount(0);
  const totals = home.getByText(/^\d+ m · \d+ s active$/);
  const before = Number.parseInt(await totals.innerText(), 10);
  expect(before).toBeGreaterThanOrEqual(Math.round(previous * 1000) - 5);
  await expect.poll(async () => Number.parseInt(await totals.innerText(), 10)).toBeGreaterThan(before);
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(screen(page, 'Activity').getByText(/^Completed · /)).toHaveCount(0);
  await expect(page.getByText(/waiting to sync/)).toHaveCount(0);
});

test('NAV-07: a paused adventure stays paused with unchanged totals across tabs and the banner shortcut', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  await page.getByRole('button', { name: 'Start walk', exact: true }).click();
  await expect(page.getByText(/^1\d m · /).first()).toBeVisible();
  await page.getByRole('button', { name: 'Pause walk', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Resume walk', exact: true })).toBeVisible();
  const home = screen(page, 'Map');
  const totals = await home.getByText(/^1\d m · /).innerText();
  let paused = '';
  for (const title of nonMapTabs) {
    await page.getByRole('tab', { name: title, exact: true }).click();
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await expect(banner(page, title).getByText('Paused · Walk', { exact: true })).toBeVisible();
    const detail = await bannerDetail(page, title);
    expect(detail).toMatch(/^\d+:\d\d · 0\.01 km$/);
    if (paused) expect(detail).toBe(paused);
    paused = detail;
  }
  // Waiting changes nothing: no clock, no distance, no finish.
  await page.waitForTimeout(2500);
  expect(await bannerDetail(page, 'Profile')).toBe(paused);
  // The banner's only action returns to the Map in the same state.
  await banner(page, 'Profile').getByRole('button', { name: 'Return to the Map', exact: true }).click();
  await expect(home.getByRole('button', { name: 'Resume walk', exact: true })).toBeVisible();
  await expect(home.getByRole('button', { name: 'Finish walk', exact: true })).toBeVisible();
  await expect(home.getByText(totals, { exact: true })).toBeVisible();
  await expect(banner(page, 'Map')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  const activity = screen(page, 'Activity');
  await expect(activity.getByText('Walk paused', { exact: true })).toBeVisible();
  await expect(activity.getByText(totals, { exact: true })).toBeVisible();
  await expect(activity.getByText(/^Completed · /)).toHaveCount(0);
  await expect(page.getByText(/waiting to sync/)).toHaveCount(0);
});
