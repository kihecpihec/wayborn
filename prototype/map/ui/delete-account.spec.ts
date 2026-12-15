import { test, expect, type Page } from '@playwright/test';
import { register, signIn } from './accountFixture';
import { stubGps } from './gps';

// DELETE-01: the SET-09 sheet against the real local backend, with accounts created for this test only.
const sheet = (page: Page) => page.getByTestId('delete-account-sheet');
async function openSheet(page: Page) {
  await page.getByRole('tab', { name: 'Profile', exact: true }).click();
  await page.getByTestId('profile-screen').getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByTestId('settings-account').click();
  await page.getByTestId('account-delete').click();
  await expect(sheet(page).getByRole('heading', { name: 'Delete your account?' })).toBeVisible();
}

test('DELETE-01: deletion needs the typed word, can be cancelled, keeps the account when the call fails, then removes it', async ({ page }) => {
  await stubGps(page, 'forbid');
  const { email, password } = await register(page);
  await openSheet(page);
  const confirm = sheet(page).getByTestId('confirm-delete-account');
  const field = sheet(page).getByRole('textbox');
  await expect(confirm).toBeDisabled();
  await field.fill('delet');
  await expect(confirm).toBeDisabled();
  await sheet(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(sheet(page)).toHaveCount(0);

  await page.getByTestId('account-delete').click();
  await field.fill('delete');
  await page.route('**/rest/v1/rpc/account_erase', (route) => route.abort());
  await confirm.click();
  await expect(sheet(page).getByText('Your account was not deleted.', { exact: false })).toBeVisible();
  await page.unroute('**/rest/v1/rpc/account_erase');

  await confirm.click();
  await expect(page.getByRole('heading', { name: /Welcome back|Sign in/ }).or(page.getByRole('button', { name: 'Create account', exact: true })).first()).toBeVisible();
  const leftovers = await page.evaluate(() => Object.keys(localStorage).filter((key) => /^wayborn\.(economy|map-style|guild-layer|specialization|onboarding|capture-explained|display-name|push)\./.test(key)));
  expect(leftovers).toEqual([]);
  // The account no longer exists.
  await signIn(page, email, password);
  await expect(page.getByRole('tab', { name: 'Map', exact: true })).toHaveCount(0);
  await expect(page.getByText(/incorrect|invalid|wrong/i).first()).toBeVisible();
});
