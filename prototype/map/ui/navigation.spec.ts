import { register } from './accountFixture';
import { test, expect, type Page } from '@playwright/test';
import { stubGps } from './gps';
import { finishFromMap, home, mapFigure, pressStart, startAdventure } from './adventure';

// Visited tabs stay mounted behind the focused one on web, so each check is scoped
// to one screen: a tab's own banner, or the Map screen.
const screen = (page: Page, title: string) => page.getByTestId(title === 'Map' ? 'map-home' : title === 'Frontier' ? 'frontier-overview' : `${title.toLowerCase()}-screen`);
const banner = (page: Page, title: string) => screen(page, title).getByTestId('active-adventure-banner');
// The banner draws "2.10 km | 24:08" (design/journeys 58); its label carries both, read here as "24:08 · 2.10 km".
const bannerDetail = async (page: Page, title: string) => {
  const label = (await banner(page, title).locator('[aria-label*=" km · "]').first().getAttribute('aria-label')) ?? '';
  const [, km, time] = label.match(/(\d+\.\d\d km) · (\d+:\d\d)/) ?? [];
  return km ? `${time} · ${km}` : '';
};
const nonMapTabs = ['Activity', 'Frontier', 'Guild', 'Profile'];
// M7: without a guild the Guild tab's heading is "Guilds".
const heading = (title: string) => (title === 'Guild' ? 'Guilds' : title);
/** Distance and active time as the Map shows them, e.g. "0.01 km|0:12". */
const hudTotals = async (page: Page) => `${await mapFigure(page, 'Distance')}|${await mapFigure(page, 'Active time')}`;
const pausePanel = (page: Page) => home(page).getByTestId('adventure-paused');

test('NAV-04: browse all destinations without starting GPS or a walk', async ({ page }) => {
  await stubGps(page, 'forbid');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await register(page);
  // M7: a player without a guild lands on guild discovery, so the Guild tab's heading is "Guilds".
  for (const [title, text, heading] of [['Activity', 'No adventures yet', 'Activity'], ['Frontier', '', ''], ['Guild', 'Create', 'Guilds'], ['Profile', "Progress isn't available here", 'Profile']]) {
    await page.getByRole('tab', { name: title, exact: true }).click();
    // Frontier's title is the place it shows, which depends on the player's area; its rules are always one tap away.
    if (heading) await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    await expect(text ? page.getByText(text).first() : page.getByTestId('frontier-overview').getByRole('button', { name: 'Rules and rewards', exact: true })).toBeVisible();
  }
  // Five tabs, Frontier in the middle; Goals opens from the Map and leads back to it.
  await expect(page.getByTestId('tab-bar').getByRole('tab')).toHaveText([/Map$/, /Activity$/, /Frontier$/, /Guild$/, /Profile$/]);
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
  await home(page).getByTestId('map-goals').click();
  await expect(page.getByTestId('goals-screen').getByText('Walk 3 km').first()).toBeVisible();
  await page.getByTestId('goals-screen').getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Finish adventure', exact: true })).toHaveCount(0);
  // No adventure, so no tab shows the active-adventure banner.
  await expect(page.getByTestId('active-adventure-banner')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the idle Map shows the level chip; tapping it opens the standing peek, and it hides while recording', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  const chip = home(page).getByTestId('map-player-chip');
  await expect(chip).toBeVisible();
  await expect(chip.getByText(/^Lv\. /)).toBeVisible();
  const box = (await chip.boundingBox())!;
  const map = (await page.getByTestId('map-home').boundingBox())!;
  expect(box.x - map.x).toBeLessThan(40);
  expect(box.y - map.y).toBeLessThan(120);
  await chip.click();
  const peek = page.getByTestId('standing-peek');
  await expect(peek.getByText('Your standing', { exact: true })).toBeVisible();
  await expect(peek.getByTestId('standing-peek-frontier')).toBeVisible();
  await peek.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(peek).toHaveCount(0);
  await startAdventure(page);
  await expect(home(page).getByTestId('map-player-chip')).toHaveCount(0);
});

test('a tab opened from a screen above the tabs is the same tab, never a second copy', async ({ page }) => {
  await stubGps(page, 'forbid');
  // A country with a scoreboard and a league round, whatever this backend has.
  await page.route('**/rest/v1/rpc/scoreboard_settings', (route) => route.fulfill({ json: { status: 'ok', agreement: 'scoreboard-disclosure-v1', agreed: true, local: true, national: true, revision: 1, country: 'SI', municipality: '070', municipalityLabel: 'Maribor', homes: {}, supported: ['SI'] } }));
  await page.route('**/rest/v1/rpc/league_view', (route) => route.fulfill({ json: { status: 'pending', round: 3, rounds: 8, endsAt: Date.now() + 86_400_000, serverNow: Date.now(), phase: 'active', tier: 2 } }));
  await register(page);
  const one = async () => {
    await expect(page.getByTestId('tab-bar')).toHaveCount(1);
    await expect(page.getByTestId('map-home')).toHaveCount(1);
  };
  await home(page).getByTestId('map-player-chip').click();
  await page.getByTestId('standing-peek-frontier').click();
  await expect(page.getByTestId('frontier-overview')).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Frontier', exact: true })).toHaveAttribute('aria-selected', 'true');
  await one();
  // Frontier's own pages stand above the tabs and lead back to it.
  await page.getByTestId('frontier-overview').getByRole('tab', { name: 'League', exact: true }).click();
  await page.getByTestId('league-ranks').click();
  await expect(page.getByTestId('frontier-leagues')).toBeVisible();
  await page.getByTestId('frontier-leagues').getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByTestId('frontier-overview')).toBeVisible();
  await one();
  // Goals stands above the tabs too, and a goal sends the player back to the same Map.
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
  await home(page).getByTestId('map-goals').click();
  await page.getByTestId('goal-daily_distance').click();
  await page.getByTestId('goal-screen').getByRole('button', { name: 'Go to Map', exact: true }).click();
  await expect(home(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect(page.getByTestId('goal-screen')).toHaveCount(0);
  await one();
});

test('NAV-05: completed walks accumulate in Activity', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  const bounds = await page.getByTestId('map-screen').boundingBox();
  expect(bounds!.width).toBeGreaterThanOrEqual(389);
  expect(bounds!.height).toBeGreaterThan(450);
  for (const walk of [1, 2]) {
    await page.getByRole('tab', { name: 'Map', exact: true }).click();
    // Wait for the second reading so the walk really has distance before it is paused.
    await startAdventure(page);
    await home(page).getByRole('button', { name: 'Pause', exact: true }).click();
    await finishFromMap(page);
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await page.getByRole('tab', { name: 'Activity', exact: true }).click();
    // The fire shows the newest one; the full list has them all.
    await expect(screen(page, 'Activity').getByTestId('journal-adventure')).toContainText('0.01 km');
    await screen(page, 'Activity').getByTestId('all-adventures').click();
    const cards = page.getByTestId('adventures-screen').getByTestId('adventure-card');
    await expect(cards).toHaveCount(walk);
    for (let n = 0; n < walk; n++) await expect(cards.nth(n)).toContainText('0.01 km');
    await page.goBack();
  }
  // The Map keeps its Start control.
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
  await expect(home(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
});

test('NAV-03: Activity retains the paused walk and totals when returning to Map', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  await startAdventure(page);
  await home(page).getByRole('button', { name: 'Pause', exact: true }).click();
  // Read the totals only once the pause has rendered; before that a timer tick can still land.
  await expect(pausePanel(page).getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  const totals = await hudTotals(page);
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  // The current session is shown on Activity by its banner.
  await expect(banner(page, 'Activity').getByLabel(/^Paused · Walk, /)).toBeVisible();
  const [km, time] = totals.split('|');
  expect(await bannerDetail(page, 'Activity')).toBe(`${time} · ${km}`);
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
  await expect(pausePanel(page).getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  expect(await hudTotals(page)).toBe(totals);
});

test('NAV-01: cancelling the finish confirmation restores the paused walk and its totals', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  await startAdventure(page);
  await home(page).getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(pausePanel(page).getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  const totals = await hudTotals(page);
  await pausePanel(page).getByRole('button', { name: 'Finish adventure', exact: true }).click();
  const sheet = page.getByTestId('confirm-sheet');
  await expect(sheet.getByRole('button', { name: 'Finish adventure', exact: true })).toBeVisible();
  // While the confirmation is open the tabs cannot be used (D17).
  await expect(page.getByRole('tab', { name: 'Activity', exact: true }).click({ timeout: 1000, trial: true })).rejects.toThrow();
  await sheet.getByRole('button', { name: 'Cancel', exact: true }).click();
  // Same lifecycle state and totals, nothing finished or saved.
  await expect(sheet).toHaveCount(0);
  await expect(page.getByTestId('adventure-result')).toHaveCount(0);
  await expect(pausePanel(page).getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  await expect(pausePanel(page).getByRole('button', { name: 'Finish adventure', exact: true })).toBeVisible();
  expect(await hudTotals(page)).toBe(totals);
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(banner(page, 'Activity').getByLabel(/^Paused · Walk, /)).toBeVisible();
  await expect(screen(page, 'Activity').getByTestId('journal-adventure')).toHaveCount(0);
});

test('NAV-01: cancelling the finish confirmation keeps an active walk recording', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  await startAdventure(page);
  await home(page).getByRole('button', { name: 'Finish adventure', exact: true }).click();
  const sheet = page.getByTestId('confirm-sheet');
  await expect(sheet.getByRole('button', { name: 'Finish adventure', exact: true })).toBeVisible();
  await sheet.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(sheet).toHaveCount(0);
  // Still recording: the walk was neither paused nor finished by opening and cancelling.
  await expect(home(page).getByLabel('Recording with good GPS', { exact: true })).toBeVisible();
  await expect(home(page).getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
  await expect(home(page).getByRole('button', { name: 'Finish adventure', exact: true })).toBeVisible();
  await expect(home(page).getByTestId('map-hud').getByText('0.01 km', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(screen(page, 'Activity').getByTestId('journal-adventure')).toHaveCount(0);
});

test('NAV-06: switching tabs never interrupts a recording adventure; other tabs show the live banner', async ({ page }) => {
  await stubGps(page, 'stream');
  await register(page);
  await pressStart(page);
  await expect(home(page).getByLabel('Recording with good GPS', { exact: true })).toBeVisible();
  // The Map shows its own controls, never the banner.
  await expect(banner(page, 'Map')).toHaveCount(0);
  let previous = 0;
  for (const title of nonMapTabs) {
    await page.getByRole('tab', { name: title, exact: true }).click();
    await expect(title === 'Frontier' ? screen(page, title) : page.getByRole('heading', { name: heading(title), exact: true })).toBeVisible();
    await expect(banner(page, title)).toBeVisible();
    await expect(banner(page, title).getByLabel(/^Recording · Walk, /)).toBeVisible();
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
  await expect(home(page).getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
  await expect(home(page).getByLabel('Recording with good GPS', { exact: true })).toBeVisible();
  await expect(banner(page, 'Map')).toHaveCount(0);
  const distance = async () => Number.parseFloat((await hudTotals(page)).split('|')[0]);
  const before = await distance();
  expect(before).toBeGreaterThanOrEqual(previous);
  await expect.poll(distance).toBeGreaterThan(before);
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(screen(page, 'Activity').getByTestId('journal-adventure')).toHaveCount(0);
});

test('NAV-07: a paused adventure stays paused with unchanged totals across tabs and the banner shortcut', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  await startAdventure(page);
  await home(page).getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(pausePanel(page).getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  const totals = await hudTotals(page);
  let paused = '';
  for (const title of nonMapTabs) {
    await page.getByRole('tab', { name: title, exact: true }).click();
    await expect(title === 'Frontier' ? screen(page, title) : page.getByRole('heading', { name: heading(title), exact: true })).toBeVisible();
    await expect(banner(page, title).getByLabel(/^Paused · Walk, /)).toBeVisible();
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
  await expect(pausePanel(page).getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  await expect(pausePanel(page).getByRole('button', { name: 'Finish adventure', exact: true })).toBeVisible();
  expect(await hudTotals(page)).toBe(totals);
  await expect(banner(page, 'Map')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(banner(page, 'Activity').getByLabel(/^Paused · Walk, /)).toBeVisible();
  await expect(screen(page, 'Activity').getByTestId('journal-adventure')).toHaveCount(0);
});
