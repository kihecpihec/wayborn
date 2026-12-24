import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import { register } from './accountFixture';
import { home, startAdventure } from './adventure';
import { stubGps } from './gps';

// M2 Profile and Settings (plan steps 8 and 9). The browser build has no durable storage, so
// confirmed progress itself is covered by the storage-backed acceptance cases (PROGRESS-04/05);
// these cases check the screens, navigation and sign-out sheet that the browser can render.
const tilePng = readFileSync(join(__dirname, '../assets/wayborn-icon.png'));
const profile = (page: Page) => page.getByTestId('profile-screen');
const settings = (page: Page) => page.getByTestId('settings-screen');
const back = (page: Page, screen: string) => page.getByTestId(screen).getByRole('button', { name: 'Back', exact: true }).click();

async function openSettings(page: Page) {
  await page.getByRole('tab', { name: 'Profile', exact: true }).click();
  await profile(page).getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(settings(page).getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
}

test('PROGRESS-06: the browser build says progress is unavailable instead of showing zero totals', async ({ page }) => {
  await stubGps(page, 'forbid');
  await register(page);
  await page.getByRole('tab', { name: 'Profile', exact: true }).click();
  const state = profile(page).getByTestId('profile-state');
  await expect(state).toContainText("Progress isn't available here");
  // No confirmed level, XP or totals are drawn.
  await expect(profile(page).getByText(/^LV \d+$/)).toHaveCount(0);
  await expect(profile(page).getByText(/ XP$/)).toHaveCount(0);
  await expect(profile(page).getByText('Explored')).toHaveCount(0);
  // The default character is shown; territory, from a later milestone, is not.
  await expect(profile(page).getByRole('img', { name: 'Your character' }).first()).toBeVisible();
  await expect(profile(page).getByRole('button', { name: 'Specialization: Walker. Change' })).toBeVisible();
  await expect(profile(page).getByText(/territory/i)).toHaveCount(0);
});

test('NAV-08: Settings, Account, Location, Map & display and Map data open and return', async ({ page }) => {
  await stubGps(page, 'forbid');
  const { email } = await register(page);
  await openSettings(page);
  // The simplified root names the account only; the email and sign-in methods are one step in, under Account.
  await expect(settings(page).getByTestId('settings-account')).toContainText('Account');
  await expect(settings(page).getByText(email)).toHaveCount(0);
  await expect(settings(page).getByTestId('app-version')).toHaveText(/^Version \d+\.\d+/);
  // M3: the saved specialization is shown; Walker is the default for a player who never chose.
  await expect(settings(page).getByTestId('settings-specialization')).toContainText('Walker');
  // M6 hotfix: a new player shares by default, and the row says with whom: everyone since change 0052.
  await expect(settings(page).getByTestId('settings-sharing')).toContainText('Everyone');
  for (const absent of [/Guild/, /territory/i, /coin/i, /Delete account/])
    await expect(settings(page).getByText(absent)).toHaveCount(0);

  await settings(page).getByTestId('settings-account').click();
  const account = page.getByTestId('account-screen');
  await expect(account.getByTestId('account-email')).toContainText(email);
  await expect(account.getByTestId('account-password')).toContainText('Set');
  await expect(account.getByTestId('account-google')).toContainText('Not connected');
  await back(page, 'account-screen');

  await settings(page).getByRole('button', { name: /^Location, / }).click();
  const location = page.getByTestId('location-screen');
  await expect(location.getByTestId('location-status')).toHaveText(/While using|Not allowed|Not asked yet|Unknown/);
  await expect(location.getByText('It doesn’t record your idle position.', { exact: false })).toBeVisible();
  await expect(location.getByText('Recording can continue with the screen locked', { exact: false })).toBeVisible();
  await expect(location.getByText('Later release')).toHaveCount(0);
  await expect(location.getByText('Your browser manages location access for this page.')).toBeVisible();
  await back(page, 'location-screen');

  await settings(page).getByRole('button', { name: 'Map & display', exact: true }).click();
  await expect(page.getByTestId('map-display-screen').getByRole('radio', { name: 'Pixel map' })).toBeChecked();
  await back(page, 'map-display-screen');

  await settings(page).getByRole('button', { name: 'Map data and licences' }).click();
  const about = page.getByTestId('about-screen');
  // design/journeys K05: the sources open their pages; the licences follow.
  for (const name of ['OpenStreetMap contributors, ODbL', 'OpenFreeMap, Tiles', 'OpenMapTiles, Schema'])
    await expect(about.getByRole('link', { name })).toBeVisible();
  for (const name of ['Leaflet, BSD-2-Clause', 'H3, Apache-2.0', 'Jersey 20, OFL-1.1', 'Signika, OFL-1.1'])
    await expect(about.getByLabel(name, { exact: true })).toBeVisible();
  await back(page, 'about-screen');

  await back(page, 'settings-screen');
  await expect(profile(page).getByRole('button', { name: 'Settings', exact: true })).toBeVisible();
  await expect(page.getByTestId('active-adventure-banner')).toHaveCount(0);
});

test('MAP-06: the standard style chosen in Settings applies to the Map and survives a reload', async ({ page }) => {
  await page.context().route(/tile\.openstreetmap\.org/, (route) => route.fulfill({ contentType: 'image/png', body: tilePng }));
  await stubGps(page, 'forbid');
  await register(page);
  await openSettings(page);
  await settings(page).getByRole('button', { name: 'Map & display', exact: true }).click();
  await page.getByTestId('map-display-screen').getByRole('radio', { name: 'Standard map' }).click();
  await expect(page.getByTestId('map-display-screen').getByRole('radio', { name: 'Standard map' })).toBeChecked();
  const styleButton = home(page).getByTestId('map-style');
  const attribution = home(page).getByTestId('map-credits');
  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await page.getByRole('tab', { name: 'Map', exact: true }).click();
    await expect(styleButton).toHaveAccessibleName(/standard\. Switch to pixel/);
    // The map document loads Leaflet over the network; give it longer than the default 5 s.
    await expect(attribution.getByRole('link', { name: '© OpenStreetMap', exact: true })).toBeVisible({ timeout: 20000 });
    await expect(home(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
    await expect(home(page).getByTestId('map-hud')).toHaveCount(0);
  }
  // The Map's own control and Settings agree.
  await styleButton.click();
  await openSettings(page);
  await expect(settings(page).getByRole('button', { name: 'Map & display', exact: true })).toBeVisible();
});

test('ISOLATION-04: sign-out is not offered while an adventure records', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  await startAdventure(page);
  await openSettings(page);
  await settings(page).getByTestId('settings-account').click();
  await page.getByTestId('account-sign-out').click();
  const sheet = page.getByTestId('sign-out-sheet');
  await expect(sheet.getByRole('heading', { name: 'Finish your walk first' })).toBeVisible();
  await expect(sheet.getByTestId('confirm-sign-out')).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Go to the Map', exact: true }).click();
  await expect(sheet).toHaveCount(0);
  // Still recording on the Map, nothing finished.
  await expect(home(page).getByLabel('Recording with good GPS', { exact: true })).toBeVisible();
  await expect(home(page).getByRole('button', { name: 'Finish adventure', exact: true })).toBeVisible();
  await expect(home(page).getByTestId('map-hud').getByText('0.01 km', { exact: true })).toBeVisible();
});

test('SPECIALIZATION-05: Profile shows the specialization and its Change action selects another', async ({ page }) => {
  await stubGps(page, 'forbid');
  await register(page);
  await page.getByRole('tab', { name: 'Profile', exact: true }).click();
  const profile = page.getByTestId('profile-screen');
  await profile.getByRole('button', { name: 'Specialization: Walker. Change' }).click();
  await page.getByTestId('specialization-cyclist').click();
  await page.getByTestId('specialization-screen').getByRole('button', { name: 'Back' }).click();
  await expect(profile.getByRole('button', { name: 'Specialization: Cyclist. Change' })).toBeVisible();
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
  await page.getByTestId('map-home').getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByTestId('mode-option-cycle')).toBeChecked();
});
