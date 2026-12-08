import { expect, type Page } from '@playwright/test';

/** Shared steps for the World Map adventure (M2-01 to M2-06). */
export const map = (page: Page) => page.frameLocator('iframe[title="Wayborn map"]');
export const home = (page: Page) => page.getByTestId('map-home');

/** The HUD distance, e.g. "0.01 km". */
export async function hudDistance(page: Page) {
  return (await home(page).getByTestId('map-hud').getByText(/^\d+\.\d\d km$/).innerText()).trim();
}

/**
 * Presses Start adventure and accepts the contextual location explanation, which the browser
 * always shows because its permission is undecided (players who postponed it in onboarding).
 */
export async function pressStart(page: Page) {
  await home(page).getByRole('button', { name: 'Start adventure', exact: true }).click();
  await page.getByTestId('confirm-sheet').getByRole('button', { name: 'Continue', exact: true }).click();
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
