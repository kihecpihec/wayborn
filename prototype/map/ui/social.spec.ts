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
  await expect(home(page).getByText('Recording with good GPS', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await page.getByTestId('open-inbox').filter({ visible: true }).click();
  const inbox = page.getByTestId('inbox-screen');
  await expect(inbox).toBeVisible();
  await expect(inbox.getByText('Territory changed')).toBeVisible();
  await expect(inbox.getByTestId('active-adventure-banner')).toBeVisible();

  await inbox.getByText('Territory changed').click();
  const loss = page.getByTestId('loss-screen');
  await expect(loss.getByRole('heading', { name: 'Territory changed' })).toBeVisible();
  // This loss names no ground the player has revealed: the screen says so and draws no shape.
  await expect(loss.getByText('None of this ground is on your revealed map.')).toBeVisible();
  await expect(loss.getByTestId('loss-shape')).toHaveCount(0);
  // The adventure was neither paused, finished nor discarded by following the alert.
  const banner = loss.getByTestId('active-adventure-banner');
  await expect(banner.getByLabel(/^Recording · Walk, /)).toBeVisible();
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
  await page.getByRole('button', { name: 'Find players', exact: true }).click();
  await page.getByLabel('Search by display name').filter({ visible: true }).fill('zz_nobody');
  await expect(page.getByText('No players found.')).toBeVisible();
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
  const events = page.getByTestId('inbox-screen').getByText('Territory changed');
  await expect(events).toHaveCount(2);
  const outcomes: boolean[] = [];
  for (let i = 0; i < 2; i += 1) {
    await events.nth(i).click();
    const button = page.getByRole('button', { name: 'Show on map' });
    await expect(button).toBeVisible();
    // A shape is drawn exactly for ground that is on the player's map.
    const enabled = await button.isEnabled();
    await expect(page.getByTestId('loss-shape')).toHaveCount(enabled ? 1 : 0);
    outcomes.push(enabled);
    await page.goBack();
  }
  expect(outcomes.sort()).toEqual([false, true]);
  // Following the button opens the Map framed on the lost ground (a spot far from anywhere else the account has been).
  for (let i = 0; i < 2; i += 1) {
    await events.nth(i).click();
    const button = page.getByRole('button', { name: 'Show on map' });
    await expect(button).toBeVisible();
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

// FEED-11: the default audience for new adventures, chosen in Settings. A new account starts with Everyone, says what that
// shares and that earlier adventures are unchanged, and a change to Private is kept.
test('FEED-11: Activity sharing defaults to Everyone for a new player and a change is kept', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await stubGps(page, 'forbid');
  await register(page);
  await page.getByRole('tab', { name: 'Profile', exact: true }).click();
  await page.getByRole('button', { name: /Settings/ }).first().click();
  await expect(page.getByTestId('settings-sharing')).toContainText('Everyone');
  await page.getByTestId('settings-sharing').click();
  const screen = page.getByTestId('sharing-screen');
  await expect(screen.getByTestId('sharing-everyone')).toBeChecked();
  await expect(screen.getByText('Anyone who opens your profile can see summaries of new adventures', { exact: false })).toBeVisible();
  // design/journeys 63: routes stay private and earlier adventures keep their own settings.
  await expect(screen.getByText('Routes and live locations stay private. Earlier adventures keep their settings.', { exact: true })).toBeVisible();
  await screen.getByTestId('sharing-private').click();
  await expect(screen.getByTestId('sharing-private')).toBeChecked();
  await expect(screen.getByText('New adventures are visible only to you.', { exact: false })).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('settings-sharing')).toContainText('Private');
  await page.getByTestId('settings-sharing').click();
  await expect(page.getByTestId('sharing-screen').getByTestId('sharing-private')).toBeChecked();
  expect(errors).toEqual([]);
});

test('FEED-11: a failed refresh hides expired cards and search retry sends a second request', async ({ page }) => {
  await stubGps(page, 'forbid');
  await register(page);
  await page.clock.install();
  let requests = 0;
  await page.route('**/rpc/friends_feed', (route) =>
    ++requests === 1
      ? route.fulfill({
          json: {
            cards: [
              {
                id: crypto.randomUUID(),
                author: 'Forest',
                mode: 'walk',
                minutes: 5,
                distanceM: 300,
                newCells: 4,
                sharedAt: Date.now(),
                areaM2: null,
                silhouette: null,
              },
            ],
            hasMore: false,
          },
        })
      : route.fulfill({ status: 503, json: { message: 'unavailable' } }),
  );
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await page.getByRole('tab', { name: 'Friends', exact: true }).click();
  await expect(page.getByTestId('friend-card')).toBeVisible();
  await page.clock.fastForward(300_001);
  await expect(page.getByTestId('friend-card')).toHaveCount(0);
  await expect.poll(() => requests).toBe(2);

  let searches = 0;
  await page.route('**/rpc/social_search', (route) =>
    ++searches === 1 ? route.fulfill({ status: 400, json: { message: 'unavailable' } }) : route.fulfill({ json: [] }),
  );
  await page.goto('/find');
  await page.getByLabel('Search by display name').fill('Fo');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('No players found.')).toBeVisible();
  expect(searches).toBe(2);
  await page.route('**/rpc/social_search', (route) =>
    route.fulfill({ status: 400, json: { message: 'rate_limited' } }),
  );
  await page.getByLabel('Search by display name').fill('Fox');
  await expect(page.getByText('Search limit reached. Try again in an hour.')).toBeVisible();
});

test('FEED-11: cross-device results show only verified sharing, correct XP and reachable controls', async ({
  page,
}) => {
  const { bridgeWalkDatabase } = await import('./sqliteBridge');
  await bridgeWalkDatabase(page);
  await stubGps(page, 'forbid');
  const { email } = await register(page);
  const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
  const user = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((u) => u.email === email)!;
  await admin
    .from('profiles')
    .update({ display_name: 'R' + crypto.randomUUID().slice(0, 8) })
    .eq('id', user.id);
  const cells = gridDisk(latLngToCell(45, 15, 11), 1);
  const id = crypto.randomUUID(),
    at = Date.now();
  const { error } = await admin.rpc('finalize_expedition', {
    p_user: user.id,
    p_id: id,
    p_content_hash: 'b'.repeat(64),
    p_mode: 'walk',
    p_rules_version: 'h3-walk-segments-v1',
    p_started_at: at - 300000,
    p_finished_at: at,
    p_distance_m: 345,
    p_accepted_samples: 32,
    p_rejected_samples: {},
    p_cells: cells.slice(0, 4),
    p_received_at: null,
    p_capture: { rules: 'capture-rules-v1', claimedAt: at, cells, loops: 1, rejected: {} },
  });
  expect(error).toBeNull();
  await page.route(
    '**/rpc/capture_audience_get',
    (route) => route.fulfill({ status: 400, json: { message: 'offline' } }),
    { times: 1 },
  );
  await page.goto('/activity');
  await expect(page.getByTestId('journal-adventure').getByRole('heading', { name: /\+110 XP\. 1 of 1$/ })).toBeVisible();
  await page.getByTestId('open-adventure').click();
  const sheet = page.getByTestId('adventure-result');
  await expect(sheet.getByText('Only you can see this')).toHaveCount(0);
  // The split is under "XP breakdown"; the confirmed total stays on top.
  await sheet.getByTestId('result-breakdown').click();
  await expect(sheet.getByText('+40 XP', { exact: true })).toBeVisible();
  await expect(sheet.getByTestId('result-capture')).toContainText('+70 XP');
  await expect(sheet.getByTestId('result-total')).toContainText('+110 XP');
  await sheet.getByRole('button', { name: 'Retry sharing check' }).click();
  // The row opens "Share this walk" with Everyone, Friends and Private (design/journeys E12).
  await sheet.getByText('Everyone can see this').click();
  const share = page.getByTestId('share-sheet');
  await expect(share.getByText('Share this walk')).toBeVisible();
  for (const name of ['Everyone', 'Friends', 'Private']) await expect(share.getByRole('menuitem', { name })).toBeVisible();
  await share.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(share).toBeHidden();
  for (const [width, height] of [
    [390, 844],
    [375, 667],
  ]) {
    await page.setViewportSize({ width, height });
    for (const control of [sheet.getByRole('heading'), sheet.getByRole('button', { name: 'Done', exact: true })]) {
      await control.scrollIntoViewIfNeeded();
      await expect(control).toBeInViewport({ ratio: 0.99 });
    }
  }
  await page.route('**/rpc/capture_audience_set', (route) =>
    route.fulfill({ status: 400, json: { message: 'offline' } }),
  );
  await page.route('**/rpc/capture_audience_get', (route) =>
    route.fulfill({ status: 400, json: { message: 'offline' } }),
  );
  await sheet.getByText('Everyone can see this').click();
  await share.getByRole('menuitem', { name: 'Private' }).click();
  await expect(sheet.getByRole('button', { name: 'Retry sharing check' })).toBeVisible();
  await expect(sheet.getByText('Everyone can see this')).toHaveCount(0);
  await expect(sheet.getByText('Only you can see this')).toHaveCount(0);
  await page.goto('/adventure/unknown');
  await expect(page.getByText('Recovery unavailable')).toBeVisible();
  await expect(page.getByText('Can’t open this adventure')).toBeVisible();
  await expect(page.getByText('Adventure complete')).toHaveCount(0);
});

test('FRIENDS-02: an unsuccessful block leaves the profile open and authorization expires offline', async ({
  page,
}) => {
  await stubGps(page, 'forbid');
  await register(page);
  await page.clock.install();
  const card = {
    id: crypto.randomUUID(),
    author: 'Forest',
    mode: 'cycle',
    minutes: 95,
    distanceM: 12300,
    newCells: 145,
    sharedAt: Date.now(),
    areaM2: null,
    silhouette: null,
  };
  let reads = 0;
  await page.route('**/rpc/player_profile', (route) =>
    ++reads === 1
      ? route.fulfill({ json: { status: 'ok', name: 'Forest', relation: 'friend', cards: [card] } })
      : route.fulfill({ status: 400, json: { message: 'offline' } }),
  );
  await page.route('**/rpc/player_block', (route) => route.fulfill({ json: { status: 'not_found' } }));
  await page.goto('/players/Forest');
  await expect(page.getByTestId('friend-card')).toBeVisible();
  await page.getByRole('button', { name: 'More for Forest' }).click();
  await page.getByRole('menuitem', { name: 'Block' }).click();
  // design/journeys J04: the confirmation reads "Block player".
  await page.getByRole('button', { name: 'Block player', exact: true }).click();
  await expect(page.getByText('Player unavailable. Nothing was blocked.')).toBeVisible();
  await expect(page.getByTestId('friend-card')).toBeVisible();
  await page.clock.fastForward(300_001);
  await expect(page.getByTestId('friend-card')).toHaveCount(0);
  await expect(page.getByText("Can’t reach Wayborn")).toBeVisible();
});

test('Back dismisses Report player without submitting or losing the profile', async ({ page }) => {
  await stubGps(page, 'forbid');
  await register(page);
  await page.route('**/rpc/player_profile', (route) =>
    route.fulfill({ json: { status: 'ok', name: 'Forest', relation: 'friend', cards: [] } }),
  );
  let reports = 0;
  await page.route('**/rpc/player_report', (route) => {
    reports++;
    return route.fulfill({ json: { status: 'ok' } });
  });
  await page.goto('/players/Forest');
  const menu = page.getByRole('button', { name: 'More for Forest' });
  await menu.click();
  await page.getByRole('menuitem', { name: 'Report' }).click();
  await expect(page.getByTestId('report-screen')).toContainText('Report Forest');
  await page.goBack();
  await expect(menu).toBeVisible();
  expect(reports).toBe(0);
});
