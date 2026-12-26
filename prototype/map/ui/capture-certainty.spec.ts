import { expect, test, type Page } from '@playwright/test';
import { enterWorld, registerOnly, skipArea, skipSpecialization } from './accountFixture';
import { finishFromMap, home, map, pressStart } from './adventure';
import { stubGps } from './gps';

// Knowing what you captured, and the color of it (change 0071; design/places map 36 to 43). Set CAPTURE_SHOTS to a folder for
// the pictures of each frame.
const out = process.env.CAPTURE_SHOTS;
const shot = async (page: Page, name: string) => { if (out) await page.screenshot({ path: `${out}/${name}.png` }); };
type Captured = { cells: number; fill: string; playing: boolean } | null;
const captured = (page: Page) => map(page).locator('body').evaluate(() => (window as unknown as { wbTerritory: { captured(): Captured } }).wbTerritory.captured());
test.use({ deviceScaleFactor: 2 });
const walkTo = (page: Page, reading: number) => page.evaluate((until) => { (window as unknown as { gpsUntil: number }).gpsUntil = until; }, reading);

async function named(page: Page) {
  await stubGps(page, 'loops');
  await registerOnly(page);
  await page.getByLabel('Player name', { exact: true }).fill(`F${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`);
  await page.getByRole('button', { name: 'Save name', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'How do you travel?' })).toBeVisible();
  await skipSpecialization(page);
  await page.getByRole('button', { name: 'Not now', exact: true }).click();
  await skipArea(page);
  await enterWorld(page);
  await expect(page.getByRole('tab', { name: 'Map', exact: true })).toBeVisible();
}

test('CAPTURE-21, TERRITORY-05: a closed loop is captured at once, in the color of your flag, and every later one says what it added', async ({ page }) => {
  test.setTimeout(150_000);
  await named(page);

  // TERRITORY-05: the flag is chosen in the tent, previewed and saved for everyone.
  await page.goto('/profile/customize?section=flag');
  await expect(page.getByTestId('flag-green')).toHaveAttribute('aria-selected', 'true');
  await page.getByTestId('flag-purple').click();
  await expect(page.getByTestId('flag-on-map')).toHaveAccessibleName('Your ground on the map in purple. Everyone sees this color.');
  await page.waitForTimeout(500);
  await shot(page, '41');
  await page.getByRole('button', { name: 'Save appearance', exact: true }).click();
  await expect(page.getByTestId('stage-chip')).toBeVisible();
  await page.goto('/profile/customize?section=flag');
  await expect(page.getByTestId('flag-purple')).toHaveAccessibleName('Purple, Your flag');

  await page.goto('/');
  await page.getByRole('tab', { name: 'Map', exact: true }).waitFor();
  await pressStart(page);
  const flag = home(page).getByTestId('hud-captured');
  await walkTo(page, 38);
  // The hint shows before the walk gets there, with a smaller loop.
  await expect(home(page).getByTestId('map-hud').getByText('0.38 km', { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(home(page).getByTestId('close-loop')).toContainText(/\d+ m to close your loop!/, { timeout: 30_000 });
  await expect(flag).toHaveAccessibleName('Captured: 0 cells');
  await page.waitForTimeout(600);
  await shot(page, '35');
  // Finishing now would lose the loop, and the question says so.
  await home(page).getByRole('button', { name: 'Finish adventure', exact: true }).click();
  const question = page.getByTestId('confirm-sheet');
  await expect(question).toContainText('Your loop is still open');
  await expect(question).toContainText(/Walk \d+ m more for about \d+ cells, or finish now without them\?/);
  await page.waitForTimeout(400);
  await shot(page, '40');
  await question.getByRole('button', { name: 'Cancel', exact: true }).click();

  await walkTo(page, 48);
  const bubble = home(page).getByTestId('loop-captured');
  await expect(bubble).toContainText(/Captured! \d+ cells/, { timeout: 20_000 });
  await expect(bubble).toContainText('They count when you finish your walk.');
  const first = Number((await bubble.textContent())!.match(/Captured! (\d+)/)![1]);
  await page.waitForTimeout(500);
  await shot(page, '36-filling');
  await expect.poll(async () => (await captured(page))?.playing).toBe(false);
  await shot(page, '36');
  await expect(flag).toHaveAccessibleName(`Captured: ${first} cells`);
  expect(await captured(page)).toEqual({ cells: first, fill: '#a66bff', playing: false });
  // The explanation of ownership waits until the player has seen it.
  const sheet = page.getByTestId('first-capture');
  await expect(sheet).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Got it', exact: true }).click({ timeout: 15_000 });
  await expect(bubble).toHaveCount(0);
  await expect(flag).toHaveAccessibleName(`Captured: ${first} cells`);

  await walkTo(page, 60);
  await expect(home(page).getByTestId('discovery-estimate')).toContainText('new places so far');
  await page.waitForTimeout(600);
  await shot(page, '37');
  expect((await captured(page))?.cells).toBe(first);

  await walkTo(page, 84);
  await expect(bubble).toContainText(/\d+ more cells!/, { timeout: 20_000 });
  const more = Number((await bubble.textContent())!.match(/(\d+) more/)![1]);
  await expect(bubble).toContainText(`You have ${first + more} on this walk.`);
  await expect.poll(async () => (await captured(page))?.playing).toBe(false);
  await shot(page, '38');
  await expect(flag).toHaveAccessibleName(`Captured: ${first + more} cells`);

  await home(page).getByRole('button', { name: 'Finish adventure', exact: true }).click();
  await expect(question).toContainText('Finish adventure?');
  await expect(question).toContainText(`You captured ${first + more} cells.`);
  await expect(question).toContainText('You can’t resume after this.');
  await page.waitForTimeout(400);
  await shot(page, '39');
  await question.getByRole('button', { name: 'Cancel', exact: true }).click();
  // The result repeats the number the player saw on the way.
  await finishFromMap(page);
  await expect(page.getByTestId('adventure-result').getByLabel(`To capture: ${first + more} cells`, { exact: true })).toBeVisible();
});

test('CAPTURE-21: with Reduce Motion the ground is simply there', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await named(page);
  await pressStart(page);
  await walkTo(page, 48);
  await expect(home(page).getByTestId('loop-captured')).toContainText('Captured!', { timeout: 30_000 });
  expect(await captured(page)).toMatchObject({ fill: '#69d7a0', playing: false });
});
