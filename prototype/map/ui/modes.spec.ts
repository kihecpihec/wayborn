import { expect, test, type Page } from '@playwright/test';
import { register } from './accountFixture';
import { finishFromMap, home, pressStart } from './adventure';
import { stubGps } from './gps';

// M3: mode selection before every adventure (M2-02, D13) and the saved specialization.
const option = (page: Page, mode: 'walk' | 'run' | 'cycle') => home(page).getByTestId(`mode-option-${mode}`);
const banner = (page: Page) => page.getByTestId('activity-screen').getByTestId('active-adventure-banner');

async function pickSpecialization(page: Page, name: 'Walker' | 'Runner' | 'Cyclist') {
  await page.getByRole('tab', { name: 'Profile', exact: true }).click();
  await page.getByTestId('profile-screen').getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByTestId('settings-specialization').click();
  await page.getByTestId(`specialization-${name.toLowerCase()}`).click();
  await expect(page.getByTestId(`specialization-${name.toLowerCase()}`)).toContainText('Selected');
  await page.getByTestId('specialization-screen').getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByTestId('settings-screen').getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
}

test('SPECIALIZATION-03: a player who never chose sees Walk as the editable default, without being forced to choose', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  await home(page).getByRole('button', { name: 'Start adventure', exact: true }).click();
  const chooser = home(page).getByTestId('mode-chooser');
  await expect(chooser.getByText('How are you moving?', { exact: true })).toBeVisible();
  await expect(option(page, 'walk')).toHaveAttribute('aria-checked', 'true');
  await expect(option(page, 'walk')).toContainText('Saved default');
  await expect(option(page, 'run')).toHaveAttribute('aria-checked', 'false');
  await expect(chooser).toContainText('Walk is fixed once you start. Your Walker preference only sets the default.');
  // Editable: choosing another mode moves the selection and its explanation.
  await option(page, 'cycle').click();
  await expect(option(page, 'cycle')).toHaveAttribute('aria-checked', 'true');
  await expect(chooser).toContainText('Cycle is fixed once you start.');
  // Cancel returns to the idle Map without starting anything.
  await chooser.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(home(page).getByRole('button', { name: 'Start adventure', exact: true })).toBeVisible();
  await expect(home(page).getByTestId('map-hud')).toHaveCount(0);
});

test('MODE-03: a Walker who chooses Cycle records a cycling adventure and stays a Walker', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  await pressStart(page, 'Cycle');
  await expect(home(page).getByTestId('map-hud').getByText('Cycle', { exact: true })).toBeVisible();
  await expect(home(page).getByText('GPS good · Recording', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(banner(page).getByText('Recording · Cycle', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
  await finishFromMap(page);
  await page.getByTestId('adventure-result').getByRole('button', { name: 'Done', exact: true }).click();
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(page.getByTestId('adventure-card').first()).toContainText(/^Cycle ·/);
  // The saved specialization was not touched.
  await page.getByRole('tab', { name: 'Profile', exact: true }).click();
  await page.getByTestId('profile-screen').getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByTestId('settings-specialization')).toContainText('Walker');
});

test('MODE-05: a paused Run resumes as Run, and only a new adventure can change the mode', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  await pressStart(page, 'Run');
  await expect(home(page).getByText('GPS good · Recording', { exact: true })).toBeVisible();
  await home(page).getByRole('button', { name: 'Pause', exact: true }).click();
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(banner(page).getByText('Paused · Run', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
  // No chooser while paused: the only ways forward are Resume and Finish.
  await expect(home(page).getByTestId('mode-chooser')).toHaveCount(0);
  await expect(home(page).getByTestId('adventure-paused').getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  await expect(home(page).getByTestId('adventure-paused').getByText('Resume within 15 m of this spot to keep a loop joined. Walking while paused never counts.')).toBeVisible();
  await home(page).getByTestId('adventure-paused').getByRole('button', { name: 'Resume', exact: true }).click();
  await expect(home(page).getByTestId('map-hud').getByText('Run', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(banner(page).getByText('Recording · Run', { exact: true })).toBeVisible();
});

test('SPECIALIZATION-02: changing the preference during a Run keeps the Run and defaults the next adventure to Cycle', async ({ page }) => {
  await stubGps(page, 'walk');
  await register(page);
  await pressStart(page, 'Run');
  await expect(home(page).getByText('GPS good · Recording', { exact: true })).toBeVisible();
  await home(page).getByRole('button', { name: 'Pause', exact: true }).click();
  await pickSpecialization(page, 'Cyclist');
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(banner(page).getByText('Paused · Run', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
  await finishFromMap(page);
  await page.getByTestId('adventure-result').getByRole('button', { name: 'Done', exact: true }).click();
  // The next adventure defaults to Cycle; the finished Run kept its own mode.
  await home(page).getByRole('button', { name: 'Start adventure', exact: true }).click();
  await expect(option(page, 'cycle')).toHaveAttribute('aria-checked', 'true');
  await expect(option(page, 'cycle')).toContainText('Saved default');
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(page.getByTestId('adventure-card').first()).toContainText(/^Run ·/);
});
