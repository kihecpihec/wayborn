import { createClient } from '@supabase/supabase-js';
import { gridDisk, latLngToCell } from 'h3-js';
import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import { register } from './accountFixture';
import { stubGps } from './gps';

// Seeds a small social world and photographs every M6 screen. Only runs with SHOTS_DIR set:
//   SHOTS_DIR=/tmp/m6shots npx playwright test ui/m6-screenshots.spec.ts
const out = process.env.SHOTS_DIR!;
const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const blob = (cols: number[]) => cols.map((w, y) => { const row = Array(32).fill('0'); const start = 4 + (y % 3) * 2; for (let x = 0; x < w; x += 1) row[(start + x) % 32] = '1'; return row.join(''); }).join('');
const shape = blob([10, 14, 18, 20, 22, 22, 20, 18, 16, 12, 8, 6]);

async function named(label: string) {
  const { data } = await admin.auth.admin.createUser({ email: `${crypto.randomUUID()}@example.test`, email_confirm: true });
  const name = `${label}${Math.random().toString(36).slice(2, 5)}`;
  expect((await admin.from('profiles').update({ display_name: name }).eq('id', data.user!.id)).error).toBeNull();
  return { id: data.user!.id, name };
}
async function adventure(userId: string, cells: string[], agoMs: number, mode = 'walk', distance = 3200) {
  const id = crypto.randomUUID();
  const at = Date.now() - agoMs;
  const { error } = await admin.rpc('finalize_expedition', {
    p_user: userId, p_id: id, p_content_hash: crypto.randomUUID().replace(/-/g, '').repeat(2), p_mode: mode, p_rules_version: `h3-${mode}-segments-v1`,
    p_started_at: at - 2_280_000, p_finished_at: at, p_distance_m: distance, p_accepted_samples: 40, p_rejected_samples: {},
    p_cells: [], p_received_at: null,
    p_capture: cells.length ? { rules: 'capture-rules-v1', claimedAt: at, cells, loops: 1, rejected: {} } : null,
  });
  expect(error).toBeNull();
  return id;
}
const friends = async (a: string, b: string, requester: string, status = 'accepted') => {
  const [low, high] = a < b ? [a, b] : [b, a];
  const { data, error } = await admin.from('friendships').insert({ user_low: low, user_high: high, requester, status }).select('id').single();
  expect(error).toBeNull();
  return data!.id as string;
};
const shot = async (page: Page, name: string) => {
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/${name}.png` });
};

test('M6 screenshots', async ({ page }) => {
  test.skip(!process.env.SHOTS_DIR, 'set SHOTS_DIR to take the review screenshots');
  test.setTimeout(240_000);
  fs.mkdirSync(out, { recursive: true });
  await stubGps(page, 'forbid');
  const { email } = await register(page);
  const viewer = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((u) => u.email === email)!;
  expect((await admin.from('profiles').update({ display_name: 'Ismar' + Math.random().toString(36).slice(2, 4) }).eq('id', viewer.id)).error).toBeNull();
  const maja = await named('Maja'), luka = await named('Luka'), ana = await named('Ana'), tilen = await named('Tilen'), rok = await named('Rok'), zala = await named('Zala');
  const ground = gridDisk(latLngToCell(-70 + Math.random() * 8, -150 + Math.random() * 300, 11), 4);
  const mine = ground.slice(0, 10);
  await adventure(viewer.id, mine, 7_200_000);
  const majaCells = ground.slice(20, 34);
  const majaAdventure = await adventure(maja.id, majaCells, 3_600_000);
  const lukaAdventure = await adventure(luka.id, [], 5_400_000, 'run', 6400);
  await adventure(ana.id, ground.slice(40, 46), 9_000_000, 'cycle', 12_500);
  await friends(viewer.id, maja.id, maja.id);
  await friends(viewer.id, luka.id, viewer.id);
  await friends(viewer.id, ana.id, ana.id);
  const pending = await friends(viewer.id, tilen.id, tilen.id, 'pending');
  // Confirmed adventures can already have an automatic Friends share. Set the fixture shape and time on that row.
  const hour = new Date(Math.floor(Date.now() / 3_600_000) * 3_600_000).toISOString();
  expect((await admin.from('capture_shares').upsert({ user_id: maja.id, expedition_id: majaAdventure, audience: 'friends', silhouette: shape, shared_at: hour })).error).toBeNull();
  expect((await admin.from('capture_shares').upsert({ user_id: luka.id, expedition_id: lukaAdventure, audience: 'friends', silhouette: null, shared_at: new Date(Date.parse(hour) - 3_600_000).toISOString() })).error).toBeNull();
  // Maja takes part of the viewer's ground: the takeover trigger writes the inbox event itself.
  await adventure(maja.id, mine.slice(0, 4), 600_000);
  await admin.from('inbox_events').insert([
    { user_id: viewer.id, kind: 'friend_request', dedupe_key: `req:${tilen.id}`, actor_id: tilen.id, friendship_id: pending, payload: {} },
    { user_id: viewer.id, kind: 'friend_share', dedupe_key: `share:${majaAdventure}`, actor_id: maja.id, payload: { expeditionId: majaAdventure } },
  ]);
  await admin.from('blocks').insert({ blocker: viewer.id, blocked: rok.id });
  await page.reload();

  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await shot(page, '01-activity-journal-header');
  await page.getByRole('tab', { name: 'Friends', exact: true }).click();
  await expect(page.getByTestId('friend-card').first()).toBeVisible();
  await shot(page, '02-friends-feed');
  await page.getByTestId('friend-card').nth(1).scrollIntoViewIfNeeded();
  await shot(page, '03-friends-feed-summary-card');
  await page.getByTestId('open-friends').filter({ visible: true }).click();
  await expect(page.getByText(maja.name).filter({ visible: true }).first()).toBeVisible();
  await shot(page, '04-friends-list');
  // Remove, Block and Report are on the friend's profile.
  await page.getByTestId(`friend-${maja.name}`).getByRole('link').click();
  await page.getByRole('button', { name: `More for ${maja.name}` }).click();
  await shot(page, '05-friend-action-menu');
  await page.getByRole('menuitem', { name: 'Report' }).filter({ visible: true }).first().click();
  await shot(page, '05b-report-sheet');
  await page.getByRole('button', { name: 'Cancel' }).filter({ visible: true }).first().click();
  await page.getByRole('button', { name: `More for ${maja.name}` }).click();
  await page.getByRole('menuitem', { name: 'Block' }).filter({ visible: true }).first().click();
  await shot(page, '05c-block-confirmation');
  await page.getByRole('button', { name: 'Cancel' }).filter({ visible: true }).first().click();
  await page.goto('/friends');
  await page.getByLabel('Search by username').filter({ visible: true }).fill('Ma');
  await expect(page.getByText(maja.name).filter({ visible: true }).first()).toBeVisible();
  await shot(page, '06-find-players');
  await page.goto('/inbox');
  await expect(page.getByText('Territory changed').first()).toBeVisible();
  await shot(page, '07-inbox');
  await page.getByText('Territory changed').first().click();
  await expect(page.getByTestId('loss-shape')).toBeVisible();
  await shot(page, '08-territory-loss');
  await page.goto(`/players/${maja.name}`);
  await expect(page.getByText(maja.name).filter({ visible: true }).first()).toBeVisible();
  await shot(page, '09-friend-profile');
  await page.goto(`/players/${tilen.name}`);
  await shot(page, '10-incoming-request-profile');
  await page.goto(`/players/${zala.name}`);
  await shot(page, '10b-stranger-profile');
  await page.goto('/profile/notifications');
  await expect(page.getByTestId('pref-quiet')).toBeVisible();
  await page.getByTestId('pref-quiet').click();
  await shot(page, '11-notifications-quiet-hours');
  await page.goto('/profile/blocked');
  await expect(page.getByText(rok.name)).toBeVisible();
  await shot(page, '12-blocked-players');
  fs.writeFileSync(`${out}/names.json`, JSON.stringify({ maja: maja.name, luka: luka.name }));
});
