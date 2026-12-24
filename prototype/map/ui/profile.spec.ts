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

test('SCOREBOARD-33: Location shows where you compete and changes the default municipality', async ({ page }) => {
  await stubGps(page, 'forbid');
  const regions = [{ code: '160', label: 'Hoče-Slivnica' }, { code: '061', label: 'Ljubljana' }, { code: '070', label: 'Maribor' }];
  let code = '070', refuse = false, offline = false;
  const opened: (string | null)[] = [], chosen: unknown[] = [];
  const answer = (status = 'ok') => ({
    status, agreement: 'scoreboard-disclosure-v1', agreed: true, local: true, national: true, revision: 1, country: 'SI', municipality: code,
    municipalityLabel: regions.find((region) => region.code === code)!.label, homes: { SI: code }, supported: ['SI'],
  });
  await page.route('**/rest/v1/rpc/scoreboard_settings', (route) => (offline ? route.abort('internetdisconnected') : route.fulfill({ json: answer() })));
  await page.route('**/rest/v1/rpc/scoreboard_regions', (route) => route.fulfill({ json: { status: 'ok', country: 'SI', regions, next: null } }));
  await page.route('**/rest/v1/rpc/scoreboard_select', (route) => {
    const body = route.request().postDataJSON() as { p_code: string };
    chosen.push(body);
    if (refuse) return route.fulfill({ json: answer('invalid') });
    code = body.p_code;
    return route.fulfill({ json: answer() });
  });
  await page.route('**/rest/v1/rpc/scoreboard_view', (route) => {
    opened.push((route.request().postDataJSON() as { p_scope: string | null }).p_scope);
    return route.fulfill({ json: { status: 'no_round', serverNow: Date.now() } });
  });
  await register(page);
  await openSettings(page);
  await settings(page).getByRole('button', { name: /^Location, / }).click();
  const location = page.getByTestId('location-screen');
  await expect(location.getByRole('heading', { name: 'Where you compete' })).toBeVisible();
  // Only the municipality can be changed for now.
  await expect(location.getByLabel('Country, Slovenia', { exact: true })).toBeVisible();
  await expect(location.getByRole('button', { name: /^Country/ })).toHaveCount(0);
  const municipality = (name: string) => location.getByRole('button', { name: `Municipality, ${name}`, exact: true });
  await municipality('Maribor').click();
  const list = page.getByTestId('standings-area');
  await expect(list.getByRole('radio', { name: 'Maribor' })).toBeChecked();
  await expect(list).toContainText('Your Local scoreboard opens here.');

  // A refused choice says so and changes nothing.
  refuse = true;
  await list.getByRole('radio', { name: 'Ljubljana' }).click();
  await expect(list).toContainText('Couldn’t save your choice. Try again.');
  refuse = false;
  await list.getByRole('radio', { name: 'Ljubljana' }).click();
  await expect(municipality('Ljubljana')).toBeVisible();
  expect(chosen.at(-1)).toEqual({ p_country: 'SI', p_code: '061' });

  // Frontier opens there now; looking at another board does not change the default.
  await page.getByRole('tab', { name: 'Frontier', exact: true }).click();
  await expect.poll(() => opened.at(-1)).toBe('061');
  await page.goto('/standings-area?mode=browse');
  await expect(list).toContainText('Browsing doesn’t change where you score.');
  await list.getByRole('radio', { name: 'Hoče-Slivnica' }).click();
  await expect.poll(() => opened.at(-1)).toBe('160');
  expect(code).toBe('061');

  // The Scoreboard settings show the same choice.
  await page.goto('/profile/standings');
  await expect(page.getByTestId('standings-settings').getByRole('button', { name: 'Municipality, Ljubljana', exact: true })).toBeVisible();

  offline = true;
  await page.goto('/profile/location');
  await expect(location).toContainText('Couldn’t load where you compete. Check your connection.');
  offline = false;
  await location.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(municipality('Ljubljana')).toBeVisible();
});
