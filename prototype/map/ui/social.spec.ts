import { createClient } from '@supabase/supabase-js';
import { gridDisk, latLngToCell } from 'h3-js';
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
  await expect(loss.getByRole('heading', { name: 'Territory changed' })).toBeVisible();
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
  await expect(page.getByText('Alerts require the iPhone app')).toBeVisible();
  await expect(page.getByTestId('pref-territory')).toBeVisible();
  // Quiet hours use a real time field (no 30-minute stepping) and the choice is saved.
  await expect(page.getByTestId('quiet-from')).toHaveCount(0);
  await page.getByTestId('pref-quiet').click();
  const from = page.getByTestId('quiet-from').locator('input');
  await from.fill('23:17');
  await expect(from).toHaveValue('23:17');
  await page.goBack();
  await page.getByTestId('settings-notifications').click();
  await expect(page.getByTestId('quiet-from').locator('input')).toHaveValue('23:17');
  await page.goBack();
  await page.getByTestId('settings-blocked').click();
  await expect(page.getByText('Nobody is blocked')).toBeVisible();
  expect(errors).toEqual([]);
});

// "Show on map" (D25 amendment): a loss over ground the player has revealed opens the Map framed on it; a loss over
// ground the server never revealed to them offers no framing, so fog is never uncovered.
test('NOTIFY-10: Show on map is offered only for revealed ground', async ({ page }) => {
  await stubGps(page, 'forbid');
  const { email } = await register(page);
  const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const user = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((u) => u.email === email)!;
  const known = gridDisk(latLngToCell(-48, 103, 11), 2).slice(0, 6);
  const unknown = gridDisk(latLngToCell(-47, 102, 11), 1).slice(0, 3);
  // Capturing needs a display name.
  expect((await admin.from('profiles').update({ display_name: `N${user.id.replace(/-/g, '').slice(0, 10)}` }).eq('id', user.id)).error).toBeNull();
  const at = Date.now() - 60_000;
  const { error: finalizeError } = await admin.rpc('finalize_expedition', {
    p_user: user.id, p_id: crypto.randomUUID(), p_content_hash: 'd'.repeat(64), p_mode: 'walk', p_rules_version: 'h3-walk-segments-v1',
    p_started_at: at - 600_000, p_finished_at: at, p_distance_m: 900, p_accepted_samples: 12, p_rejected_samples: {},
    p_cells: [], p_received_at: null,
    p_capture: { rules: 'capture-rules-v1', claimedAt: at, cells: known, loops: 1, rejected: {} },
  });
  expect(finalizeError).toBeNull();
  const taker = (await admin.auth.admin.createUser({ email: `${crypto.randomUUID()}@example.test`, email_confirm: true })).data.user!;
  for (const [cells, label] of [[known, 'known'], [unknown, 'unknown']] as const) {
    const { error } = await admin.from('inbox_events').insert({
      user_id: user.id, actor_id: taker.id, kind: 'territory_loss', dedupe_key: `loss:${label}:${crypto.randomUUID()}`, payload: { count: cells.length, cells },
    });
    expect(error).toBeNull();
  }
  await page.reload();
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await page.getByTestId('open-inbox').filter({ visible: true }).click();
  const events = page.getByTestId('inbox-screen').getByText('took part of your territory');
  await expect(events).toHaveCount(2);
  const outcomes: boolean[] = [];
  for (let i = 0; i < 2; i += 1) {
    await events.nth(i).click();
    const button = page.getByRole('button', { name: 'Show on map' });
    await expect(button).toBeVisible();
    await expect(page.getByTestId('loss-shape')).toBeVisible();
    outcomes.push(await button.isEnabled());
    await page.goBack();
  }
  expect(outcomes.sort()).toEqual([false, true]);
  // Following the button opens the Map framed on the lost ground (a spot far from anywhere else the account has been).
  for (let i = 0; i < 2; i += 1) {
    await events.nth(i).click();
    const button = page.getByRole('button', { name: 'Show on map' });
    await expect(page.getByTestId('loss-shape')).toBeVisible();
    if (await button.isEnabled()) { await button.click(); break; }
    await page.goBack();
  }
  await expect(page.getByRole('tab', { name: 'Map', exact: true })).toBeVisible();
  await expect
    .poll(async () => {
      for (const frame of page.frames()) {
        const centre = await frame.evaluate(() => (window as unknown as { wbView?: { center(): { lat: number; lng: number } } }).wbView?.center() ?? null).catch(() => null);
        if (centre) return [Math.round(centre.lat), Math.round(centre.lng)];
      }
      return null;
    }, { timeout: 15000 })
    .toEqual([-48, 103]);
  await admin.auth.admin.deleteUser(taker.id);
});

// FEED-11: the default audience for new adventures, chosen in Settings. A new account starts with Friends, says what that
// shares and that earlier adventures are unchanged, and a change to Private is kept.
test('FEED-11: Activity sharing defaults to Friends for a new player and a change is kept', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await stubGps(page, 'forbid');
  await register(page);
  await page.getByRole('tab', { name: 'Profile', exact: true }).click();
  await page.getByRole('button', { name: /Settings/ }).first().click();
  await expect(page.getByTestId('settings-sharing')).toContainText('Friends');
  await page.getByTestId('settings-sharing').click();
  const screen = page.getByTestId('sharing-screen');
  await expect(screen.getByTestId('sharing-friends')).toContainText('Selected');
  await expect(screen.getByText('Your route and location stay private.', { exact: false })).toBeVisible();
  await expect(screen.getByText('Past adventures keep their settings.', { exact: false })).toBeVisible();
  await screen.getByTestId('sharing-private').click();
  await expect(screen.getByTestId('sharing-private')).toContainText('Selected');
  await expect(screen.getByText('New adventures are visible only to you.', { exact: false })).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('settings-sharing')).toContainText('Private');
  await page.getByTestId('settings-sharing').click();
  await expect(page.getByTestId('sharing-screen').getByTestId('sharing-private')).toContainText('Selected');
  expect(errors).toEqual([]);
});
