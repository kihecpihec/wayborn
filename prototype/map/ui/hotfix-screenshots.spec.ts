import { createClient } from '@supabase/supabase-js';
import { test, expect } from '@playwright/test';
import { register } from './accountFixture';
import { stubGps } from './gps';

// Review screenshots of the M6 hotfix (face chips, Activity sharing). Only runs with SHOTS_DIR set:
//   SHOTS_DIR=/tmp/hotfix npx playwright test ui/hotfix-screenshots.spec.ts
const out = process.env.SHOTS_DIR!;
const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const looks = [
  { head: 'founders_crown', hair: 'braids', hair_colour: 'chestnut', skin: 'deep', detail: 'glasses' },
  { head: 'straw_hat', hair: 'long', hair_colour: 'blond', skin: 'porcelain', base: 'feminine', detail: 'freckles' },
  { head: 'ranger_hat', hair: 'sweep', hair_colour: 'auburn', skin: 'brown', facial_hair: 'beard' },
  { head: 'star_beanie', hair: 'bun', hair_colour: 'ocean', skin: 'honey', base: 'feminine', eyes: 'green', facial_hair: 'none', detail: 'blush' },
];
test('hotfix screenshots', async ({ page }) => {
  test.skip(!process.env.SHOTS_DIR, 'set SHOTS_DIR to take the review screenshots');
  test.setTimeout(180_000);
  await stubGps(page, 'forbid');
  const { email } = await register(page);
  const viewer = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((u) => u.email === email)!;
  for (const [i, look] of looks.entries()) {
    const { data } = await admin.auth.admin.createUser({ email: `${crypto.randomUUID()}@example.test`, email_confirm: true });
    const name = `Friend${i}${Math.random().toString(36).slice(2, 4)}`;
    expect((await admin.from('profiles').update({ display_name: name }).eq('id', data.user!.id)).error).toBeNull();
    expect((await admin.from('appearance').upsert({ user_id: data.user!.id, outfit: 'trail_jacket', pack: 'daypack', updated_at: Date.now(), ...look })).error).toBeNull();
    const [low, high] = viewer.id < data.user!.id ? [viewer.id, data.user!.id] : [data.user!.id, viewer.id];
    expect((await admin.from('friendships').insert({ user_low: low, user_high: high, requester: viewer.id, status: 'accepted' })).error).toBeNull();
  }
  await page.reload();
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await page.getByRole('tab', { name: 'Friends', exact: true }).click();
  await page.getByTestId('open-friends').filter({ visible: true }).click();
  await expect(page.getByText('Friend0').filter({ visible: true }).first()).toBeVisible();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/hotfix-friends-faces.png` });
  await page.goto('/profile/settings');
  await expect(page.getByTestId('settings-sharing')).toContainText('Friends');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/hotfix-settings.png` });
  await page.getByTestId('settings-sharing').click();
  await expect(page.getByTestId('sharing-screen')).toBeVisible();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/hotfix-activity-sharing.png` });
});
