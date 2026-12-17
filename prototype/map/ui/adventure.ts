import { expect, type Page } from '@playwright/test';

/** Shared steps for the World Map adventure (M2-01 to M2-06). */
export const map = (page: Page) => page.frameLocator('iframe[title="Wayborn map"]');
export const home = (page: Page) => page.getByTestId('map-home');

/** A live figure from the Map: the HUD while recording, the paused sheet while paused. */
export async function mapFigure(page: Page, label: 'Distance' | 'Active time') {
  const surface = home(page).getByTestId('map-hud').or(home(page).getByTestId('adventure-paused'));
  return (await surface.getByLabel(new RegExp(`^${label}: `)).getAttribute('aria-label'))!.slice(label.length + 2);
}

/** The distance on the Map, e.g. "0.01 km". */
export const hudDistance = (page: Page) => mapFigure(page, 'Distance');

/** Opens the mode chooser (M2-02), optionally picks a mode, and presses Begin adventure. */
export async function chooseMode(page: Page, mode?: 'Walk' | 'Run' | 'Cycle') {
  await home(page).getByRole('button', { name: 'Start adventure', exact: true }).click();
  if (mode) await home(page).getByTestId(`mode-option-${mode.toLowerCase()}`).click();
  await home(page).getByRole('button', { name: 'Begin adventure', exact: true }).click();
}

/**
 * Presses Start adventure, chooses the mode and accepts the contextual location explanation when it is shown:
 * the browser's permission stays undecided, but the explanation appears only once per device (ACCESS-04).
 */
export async function pressStart(page: Page, mode?: 'Walk' | 'Run' | 'Cycle') {
  await chooseMode(page, mode);
  const sheet = page.getByTestId('confirm-sheet');
  await expect(sheet.or(home(page).getByTestId('map-hud')).first()).toBeVisible();
  if (await sheet.isVisible()) await sheet.getByRole('button', { name: 'Continue', exact: true }).click();
}

/** Starts an adventure and waits until the second walking reading (about 11 m) is accepted. */
export async function startAdventure(page: Page) {
  await pressStart(page);
  await expect(home(page).getByText('GPS good · Recording', { exact: true })).toBeVisible();
  await expect(home(page).getByTestId('map-hud').getByText('0.01 km', { exact: true })).toBeVisible();
}

/** Finishes from the Map (the flag while recording, or the paused panel) and confirms (M2-05). */
export async function finishFromMap(page: Page) {
  const paused = home(page).getByTestId('adventure-paused');
  if (await paused.isVisible()) await paused.getByRole('button', { name: 'Finish adventure', exact: true }).click();
  else await home(page).getByRole('button', { name: 'Finish adventure', exact: true }).click();
  await page.getByTestId('confirm-sheet').getByRole('button', { name: 'Finish adventure', exact: true }).click();
  await expect(page.getByTestId('adventure-result')).toBeVisible();
}
