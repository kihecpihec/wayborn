import { expect, test, type Page } from '@playwright/test';
import { register } from './accountFixture';
import { stubGps } from './gps';

// Idle positioning (D21, MAP-07, MAP-08, MAP-10): the player is shown and followed on the open Map
// without an adventure, and nothing is recorded, revealed or rewarded.
const home = (page: Page) => page.getByTestId('map-home');
const frame = (page: Page) => page.frameLocator('iframe[title="Wayborn map"]');
const avatar = (page: Page) => frame(page).getByRole('img', { name: 'Your position' });
const probes = (page: Page) => page.evaluate(() => (window as unknown as { gpsProbes?: number }).gpsProbes);

/** The avatar sits in the open part of the map: horizontally centred, between the chrome. */
async function expectCentred(page: Page) {
  const { width, height } = page.viewportSize()!;
  await expect.poll(async () => {
    const box = await avatar(page).boundingBox();
    if (!box) return 'no avatar';
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    return Math.abs(x - width / 2) < 40 && y > height * 0.2 && y < height * 0.75 ? 'centred' : `${Math.round(x)},${Math.round(y)}`;
  }).toBe('centred');
}

async function pan(page: Page) {
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width / 2, height * 0.45);
  await page.mouse.down();
  await page.mouse.move(width * 0.05, height * 0.2, { steps: 12 });
  await page.mouse.up();
  await expect.poll(async () => {
    const box = await avatar(page).boundingBox();
    return box ? Math.abs(box.x + box.width / 2 - width / 2) > 100 : true;
  }).toBe(true);
}

async function expectNothingRecorded(page: Page) {
  await expect(home(page).getByTestId('map-hud')).toHaveCount(0);
  await expect(home(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(page.getByTestId('activity-screen').getByText('No adventures yet', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
}

test('MAP-07: with permission the open Map shows the avatar at the player and records nothing', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await stubGps(page, 'stream');
  await register(page);
  await expect(avatar(page)).toBeVisible();
  await expectCentred(page);
  await expect(page.getByTestId('confirm-sheet')).toHaveCount(0);
  // The readings move north about 11 m each; after several the ground there is still fog.
  await page.waitForTimeout(3000);
  await expectCentred(page);
  const ground = await page.frames().find((f) => f !== page.mainFrame())!.evaluate(() =>
    (window as unknown as { wbFog: { at(lat: number, lng: number): string | null } }).wbFog.at(46.0004, 14));
  expect(ground).toMatch(/^fog/);
  await expectNothingRecorded(page);
});

test('MAP-08: recenter and returning to the Map centre on the player without an adventure', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await stubGps(page, 'still');
  await register(page);
  await expectCentred(page);
  await pan(page);
  await home(page).getByRole('button', { name: 'Recenter on your position' }).click();
  await expectCentred(page);
  await pan(page);
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
  await expectCentred(page);
  await expectNothingRecorded(page);
});

test('MAP-10: an undecided permission is asked only from recenter, after an explanation', async ({ page }) => {
  await stubGps(page, 'still');
  await register(page);
  await expect(home(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect(avatar(page)).toHaveCount(0);
  expect(await probes(page)).toBeUndefined();
  await home(page).getByRole('button', { name: 'Recenter the map' }).click();
  const sheet = page.getByTestId('confirm-sheet');
  await expect(sheet).toContainText('Shows you on the map');
  await expect(sheet).toContainText('recorded only during an adventure you start');
  expect(await probes(page)).toBeUndefined();
  await sheet.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(avatar(page)).toBeVisible();
  await expectCentred(page);
  expect(await probes(page)).toBeGreaterThanOrEqual(1);
  await expectNothingRecorded(page);
});

test('ACCESS-04: the explanation is not repeated when the permission is undecided again', async ({ page }) => {
  await stubGps(page, 'still');
  // Position must not depend on the raster tiles finishing their downloads.
  let release!: () => void;
  const waiting = new Promise<void>(resolve => { release = resolve; });
  await page.route('https://tile.openstreetmap.org/**', async route => {
    await waiting;
    await route.abort();
  });
  await register(page);
  const sheet = page.getByTestId('confirm-sheet');
  await home(page).getByRole('button', { name: 'Recenter the map' }).click();
  await sheet.getByRole('button', { name: 'Continue', exact: true }).click();
  try {
    await expect(avatar(page)).toBeVisible();
  } finally {
    release();
  }
  // The browser still reports an undecided permission, as iOS does after "Allow Once" and a restart.
  await page.reload();
  await home(page).getByRole('button', { name: 'Recenter the map' }).click();
  await expect(avatar(page)).toBeVisible();
  await expect(sheet).toHaveCount(0);
});

test('MAP-11: Play keeps its place when something else to do arrives beside it', async ({ page }) => {
  // The name is held back until Play can be tapped.
  await stubGps(page, 'forbid');
  await register(page);
  let answer = () => {};
  const held = new Promise<void>((resolve) => { answer = resolve; });
  await page.route('**/rest/v1/profiles?*', async (route) => {
    await held;
    await route.continue();
  });
  const at = async (name: string) => (await home(page).getByRole('button', { name, exact: true }).boundingBox())!;
  for (const width of [390, 375, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    const play = home(page).getByRole('button', { name: 'Play', exact: true });
    await expect(play).toBeEnabled();
    if (width === 390) {
      await expect(home(page).getByRole('button', { name: 'Choose a name', exact: true })).toHaveCount(0);
      const before = await at('Play');
      answer();
      await expect(home(page).getByRole('button', { name: 'Choose a name', exact: true })).toBeVisible();
      expect(await at('Play')).toEqual(before);
    }
    await expect(home(page).getByRole('button', { name: 'Choose a name', exact: true })).toBeVisible();
    const box = await at('Play'), pencil = await at('Choose a name');
    // Play is in the middle and nothing lies where it can be tapped.
    expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThanOrEqual(1);
    expect(pencil.x).toBeGreaterThanOrEqual(0);
    expect(pencil.x + pencil.width).toBeLessThan(box.x);
  }
  await home(page).getByRole('button', { name: 'Play', exact: true }).click();
  await expect(home(page).getByTestId('begin-adventure')).toBeVisible();
});

test('MAP-11: without map tiles Try again stands right of Play, clear of the compass', async ({ page }) => {
  await page.context().route(/tile\.openstreetmap\.org|tiles\.openfreemap\.org|overpass/, (route) => route.abort('internetdisconnected'));
  await stubGps(page, 'forbid');
  await register(page);
  await page.setViewportSize({ width: 375, height: 667 });
  const retry = home(page).getByRole('button', { name: 'Try again', exact: true });
  await expect(retry).toBeVisible({ timeout: 10_000 });
  const play = (await home(page).getByRole('button', { name: 'Play', exact: true }).boundingBox())!;
  const again = (await retry.boundingBox())!, compass = (await home(page).getByTestId('map-recenter').boundingBox())!;
  expect(Math.abs(play.x + play.width / 2 - 375 / 2)).toBeLessThanOrEqual(1);
  expect(again.x).toBeGreaterThan(play.x + play.width);
  // Beside the compass or below it, never under it.
  expect(again.x + again.width <= compass.x || again.y >= compass.y + compass.height).toBe(true);
});
