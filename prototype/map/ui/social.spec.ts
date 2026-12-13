import { createClient } from '@supabase/supabase-js';
import { test, expect } from '@playwright/test';
import { register } from './accountFixture';
import { stubGps } from './gps';
import { home, pressStart } from './adventure';

// NOTIFY-03: a territory-loss event opened while an adventure is recording shows current territory and leaves the
// recording running. The event is written with the service role, as the server's own takeover trigger would.
test('NOTIFY-03: opening a loss alert during recording keeps the recording', async ({ page }) => {
  await stubGps(page, 'stream');
  const { email } = await register(page);
  const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const users = await admin.auth.admin.listUsers({ perPage: 1000 });
  const user = users.data.users.find((u) => u.email === email)!;
  const { error } = await admin.from('inbox_events').insert({
    user_id: user.id, kind: 'territory_loss', dedupe_key: `loss:${crypto.randomUUID()}`, payload: { count: 3, cells: [] },
  });
  expect(error).toBeNull();

  await pressStart(page);
  await expect(home(page).getByText('GPS good · Recording', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await page.getByTestId('open-inbox').filter({ visible: true }).click();
  const inbox = page.getByTestId('inbox-screen');
  await expect(inbox).toBeVisible();
  await expect(inbox.getByText('took part of your territory')).toBeVisible();
  await expect(inbox.getByTestId('active-adventure-banner')).toBeVisible();

  await inbox.getByText('took part of your territory').click();
  const loss = page.getByTestId('loss-screen');
  await expect(loss.getByText('One grouped event'.toLowerCase(), { exact: false })).toBeVisible();
  await expect(loss.getByTestId('loss-shape')).toBeVisible();
  // The adventure was neither paused, finished nor discarded by following the alert.
  const banner = loss.getByTestId('active-adventure-banner');
  await expect(banner.getByText('Recording · Walk', { exact: true })).toBeVisible();
  const first = (await banner.innerText()).match(/\d+:\d\d/)![0];
  await expect.poll(async () => (await banner.innerText()).match(/\d+:\d\d/)![0], { timeout: 5000 }).not.toBe(first);
});

// Not a specification scenario: every M6 screen opens, loads from the real backend and reports no runtime error.
test('M6 screens: friends, find, feed, notifications and blocked players render', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await stubGps(page, 'forbid');
  await register(page);
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await page.getByRole('tab', { name: 'Friends', exact: true }).click();
  await expect(page.getByText('No shared stories yet')).toBeVisible();
  await page.getByTestId('open-friends').filter({ visible: true }).click();
  await expect(page.getByText('No friends yet')).toBeVisible();
  await page.getByRole('button', { name: 'Find', exact: true }).click();
  await page.getByLabel('Search by display name').filter({ visible: true }).fill('zz_nobody');
  await expect(page.getByText('No players found.')).toBeVisible();
  await expect(page.getByText('No requests waiting.')).toBeVisible();
  await page.goBack();
  await page.goBack();
  await page.getByRole('tab', { name: 'Profile', exact: true }).click();
  await page.getByRole('button', { name: /Settings/ }).first().click();
  await page.getByTestId('settings-notifications').click();
  await expect(page.getByText('Your inbox is always complete')).toBeVisible();
  await expect(page.getByTestId('pref-territory')).toBeVisible();
  await page.goBack();
  await page.getByTestId('settings-blocked').click();
  await expect(page.getByText('Nobody is blocked')).toBeVisible();
  expect(errors).toEqual([]);
});
