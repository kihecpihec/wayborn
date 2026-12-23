import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { register } from './accountFixture';
import { setGpsAccuracy, stubGps } from './gps';
import { finishFromMap, home, hudDistance, map, pressStart, startAdventure } from './adventure';

const tilePng = readFileSync(join(__dirname, '../assets/wayborn-icon.png'));
const tileHosts = /tile\.openstreetmap\.org|tiles\.openfreemap\.org|overpass|maps\.mail\.ru/;
const styleButton = (page: Page) => home(page).getByTestId('map-style');

test('MAP-01: panning, switching style and recentering leave the walk unchanged', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  await startAdventure(page);
  const before = await hudDistance(page);
  const box = (await page.getByTestId('map-screen').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 150, box.y + box.height / 2 + 120, { steps: 8 });
  await page.mouse.up();
  await styleButton(page).click();
  await expect(styleButton(page)).toHaveAccessibleName(/standard\. Switch to pixel/);
  await styleButton(page).click();
  await expect(styleButton(page)).toHaveAccessibleName(/pixel\. Switch to standard/);
  await home(page).getByRole('button', { name: 'Recenter on your position' }).click();
  await expect(home(page).getByText('Recording with good GPS', { exact: true })).toBeVisible();
  expect(await hudDistance(page)).toBe(before);
  await home(page).getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(home(page).getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  expect(await hudDistance(page)).toBe(before);
});

test('MAP-02: unavailable tiles show retry and the walk is still recorded', async ({ page }) => {
  let tilesUp = false;
  let lastTileRequest = 0;
  await page.context().route(tileHosts, (route) => {
    const raster = /tile\.openstreetmap\.org/.test(route.request().url());
    if (raster) lastTileRequest = Date.now();
    return tilesUp && raster
      ? route.fulfill({ contentType: 'image/png', body: tilePng })
      : route.abort('internetdisconnected');
  });
  await stubGps(page, 'walk');
  await register(page);
  // design/journeys M05: the Map says so in its own sheet; Play still works.
  const unavailable = home(page).getByTestId('map-unavailable-sheet');
  const retry = unavailable.getByRole('button', { name: 'Try again', exact: true });
  await expect(unavailable).toContainText('Map unavailable', { timeout: 10000 });
  await expect(retry).toBeVisible();
  // M05 replaces the recording sheet, so its GPS line is not shown; the HUD still counts.
  await pressStart(page);
  await expect(home(page).getByTestId('map-hud').getByText('0.01 km', { exact: true })).toBeVisible();
  const walked = await hudDistance(page);
  await expect(unavailable).toContainText('Your walk is still recording. Map tiles need a connection.');
  await home(page).getByRole('button', { name: 'Pause', exact: true }).click();
  await finishFromMap(page);
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  const activity = page.getByTestId('activity-screen');
  await expect(activity.getByTestId('journal-adventure')).toHaveCount(1);
  await expect(activity.getByTestId('journal-adventure')).toContainText(walked);
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
  // Still unavailable on return. Showing the map again makes Leaflet ask for raster tiles,
  // and a tile that loads clears the message by itself. So tiles come back only once those
  // requests have failed and Leaflet is idle; then Retry is what loads the map. (The pixel
  // layer keeps retrying OpenFreeMap, which this test never serves.)
  await expect(retry).toBeVisible();
  await expect.poll(() => Date.now() - lastTileRequest, { intervals: [250] }).toBeGreaterThan(1000);
  await expect(retry).toBeVisible();
  tilesUp = true;
  await retry.click();
  await expect(unavailable).toHaveCount(0, { timeout: 10000 });
  await expect(map(page).locator('#map-feedback')).toBeHidden();
});

test('MAP-03: both map styles keep provider attribution', async ({ page }) => {
  await page.context().route(/tile\.openstreetmap\.org/, (route) =>
    route.fulfill({ contentType: 'image/png', body: tilePng }));
  await stubGps(page, 'forbid');
  await register(page);
  const attribution = map(page).locator('.leaflet-control-attribution');
  await expect(attribution).toContainText('OpenStreetMap contributors');
  await expect(attribution).toContainText('OpenMapTiles');
  await expect(attribution).toContainText('OpenFreeMap');
  await styleButton(page).click();
  await expect(styleButton(page)).toHaveAccessibleName(/standard\. Switch to pixel/);
  await expect(attribution).toContainText('OpenStreetMap contributors');
  await expect(attribution).toBeVisible();
});

test('LIFE-01: denied location shows the denial and browsing continues without progress', async ({ page }) => {
  await stubGps(page, 'deny');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await register(page);
  await pressStart(page);
  const notice = home(page).getByTestId('map-notice');
  await expect(notice).toHaveAttribute('role', 'alert');
  await expect(notice).toContainText('Location is off');
  await expect(notice).toContainText('You can browse the map. Allow precise location to start an adventure.');
  await expect(home(page).getByRole('button', { name: 'Play', exact: true })).toBeEnabled();
  await expect(home(page).getByRole('button', { name: 'Finish adventure', exact: true })).toHaveCount(0);
  await expect(home(page).getByTestId('map-hud')).toHaveCount(0);
  await expect(page.getByTestId('map-screen')).toBeVisible();
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  const activity = page.getByTestId('activity-screen');
  await expect(activity.getByText('No adventures yet', { exact: true })).toBeVisible();
  await expect(activity.getByTestId('journal-adventure')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Guild', exact: true }).click();
  await expect(page.getByTestId('guild-screen').getByText('Create guild').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
  await expect(home(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('LIFE-10: weak GPS keeps recording, shows M2-12 and the attention banner, and tracking resumes by itself', async ({ page }) => {
  await stubGps(page, 'controlled');
  await register(page);
  await startAdventure(page);
  // Readings turn inaccurate (80 m): recording continues, nothing is counted.
  await setGpsAccuracy(page, 80);
  // As drawn in design/journeys 11: the status line turns to weak GPS and the message replaces the guidance.
  await expect(home(page).getByTestId('gps-status')).toContainText('Weak GPS while recording');
  await expect(home(page).getByTestId('map-notice')).toContainText('Move to open sky. Missing distance won’t count.');
  await expect(home(page).getByText('Recording with good GPS', { exact: true })).toHaveCount(0);
  const weakDistance = await hudDistance(page);
  await page.waitForTimeout(2500); // several more rejected readings
  expect(await hudDistance(page)).toBe(weakDistance);
  await expect(home(page).getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
  await expect(home(page).getByRole('button', { name: 'Resume', exact: true })).toHaveCount(0);
  // Other tabs show the attention banner while the adventure keeps recording.
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  const activity = page.getByTestId('activity-screen');
  await expect(activity.getByTestId('active-adventure-banner').getByLabel(/^Recording · weak GPS, /)).toBeVisible();
  // Valid readings return: tracking resumes without the player doing anything.
  await setGpsAccuracy(page, 5);
  await expect(activity.getByTestId('active-adventure-banner').getByLabel(/^Recording · Walk, /)).toBeVisible();
  await expect(activity.getByTestId('journal-adventure')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
  await expect(home(page).getByText('Recording with good GPS', { exact: true })).toBeVisible();
  await expect(home(page).getByTestId('map-notice')).toHaveCount(0);
  // The first valid reading starts a new segment; later readings add distance again.
  await expect.poll(() => hudDistance(page).then((d) => parseFloat(d)), { timeout: 10000 }).toBeGreaterThan(parseFloat(weakDistance));
});

test('LIFE-03: waiting on the idle map accrues no time or walk', async ({ page }) => {
  await stubGps(page, 'forbid');
  await page.clock.install();
  await register(page);
  await page.clock.runFor(120_000);
  await expect(home(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect(home(page).getByTestId('map-hud')).toHaveCount(0);
  await expect(home(page).getByTestId('discovery-estimate')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(page.getByTestId('activity-screen').getByText('No adventures yet', { exact: true })).toBeVisible();
});

test('ACCESS-03: location use is explained before any request and walk controls are labeled', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  const probes = () => page.evaluate(() => (window as unknown as { gpsProbes?: number }).gpsProbes);
  // Onboarding explains location; the idle Map shows no permanent explanation.
  await expect(home(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect(home(page).getByText(/Shows you on the map while/)).toHaveCount(0);
  expect(await probes()).toBeUndefined();
  const tall = async (name: string, scope = home(page)) => {
    const button = scope.getByRole('button', { name, exact: true });
    await expect(button).toBeVisible();
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    return button;
  };
  await (await tall('Play')).click();
  await (await tall('Start walk')).click();
  // Before the request: the same explanation in context, and still no location request.
  const sheet = page.getByTestId('confirm-sheet');
  await expect(sheet).toContainText(
    'Shows you on the map while Wayborn is open, without recording. Your route is recorded only during an adventure you start, even with the screen locked or in another app.');
  await expect(sheet).toContainText(
    "Stay aware and respect private land; routes aren't checked.");
  expect(await probes()).toBeUndefined();
  // Not now keeps the player browsing without any request.
  await (await tall('Not now', sheet)).click();
  expect(await probes()).toBeUndefined();
  await expect(home(page).getByTestId('map-hud')).toHaveCount(0);
  await (await tall('Start walk')).click(); // the chooser stays open after Not now
  await (await tall('Continue', sheet)).click();
  await expect(home(page).getByTestId('map-hud').getByText('0.01 km', { exact: true })).toBeVisible();
  expect(await probes()).toBeGreaterThanOrEqual(1);
  await (await tall('Pause')).click();
  await (await tall('Finish adventure', home(page).getByTestId('adventure-paused'))).click();
  await (await tall('Finish adventure', page.getByTestId('confirm-sheet'))).click();
  await expect(page.getByTestId('adventure-result').getByRole('heading', { name: 'Adventure complete' })).toBeVisible();
  await (await tall('Done', page.getByTestId('adventure-result'))).click();
  await expect(home(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
});

test('STARTUP-01: a returning player opens to the map within 3 s on a slow network', async ({ page }) => {
  await stubGps(page, 'forbid');
  await register(page);
  // The saved access token has run out, so restoring needs a refresh the network is slow to answer.
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.endsWith('-auth-token'))!;
    const session = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify({ ...session, expires_at: Math.floor(Date.now() / 1000) - 60 }));
  });
  await page.route(/\/auth\/v1\//, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 8000));
    await route.continue().catch(() => undefined);
  });
  const opened = Date.now();
  await page.reload();
  await expect(home(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible({ timeout: 3000 });
  expect(Date.now() - opened).toBeLessThan(3000);
  await expect(page.getByLabel('Email', { exact: true }).filter({ visible: true })).toHaveCount(0);
  await expect(home(page).getByTestId('map-hud')).toHaveCount(0);
});
