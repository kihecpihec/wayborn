// M5 browser cases against the real local backend: wallet, shop, customization, the map avatar and
// collecting goals. The service role only prepares confirmed data (coins, finished expeditions); everything under
// test goes through the player's own session. Expected values come from docs/m5-economy.md.
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import { gridDisk, latLngToCell } from 'h3-js';
import { register } from './accountFixture';
import { home } from './adventure';
import { stubGps } from './gps';

const admin = () =>
  createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const profile = (page: Page) => page.getByTestId('profile-screen');
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const shots = process.env.M5_SCREENSHOTS;
const shot = async (page: Page, name: string) => {
  if (shots) await page.screenshot({ path: `${shots}/${name}.png` });
};

async function userId(email: string) {
  const client = admin();
  for (let page = 1; ; page++) {
    const { data, error } = await client.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const user = data.users.find((u) => u.email === email);
    if (user) return user.id;
    if (!data.users.length) throw new Error('account not found');
  }
}
async function fund(id: string, coins: number) {
  const { error } = await admin().from('wallets').update({ balance: coins }).eq('user_id', id);
  if (error) throw error;
}
/** A confirmed 3.2 km walk that finished a minute ago with 21 new places. */
async function walk(id: string) {
  const finishedAt = Date.now() - 60_000;
  const cells = gridDisk(latLngToCell(12 + Math.random(), -31 - Math.random(), 11), 3).slice(0, 21);
  const { error } = await admin().rpc('finalize_expedition', {
    p_user: id, p_id: randomUUID(), p_content_hash: 'a'.repeat(64), p_mode: 'walk',
    p_rules_version: 'h3-walk-segments-v1', p_started_at: finishedAt - 3_000_000, p_finished_at: finishedAt,
    p_distance_m: 3200, p_accepted_samples: 300, p_rejected_samples: {}, p_cells: cells,
  });
  if (error) throw error;
}
async function reopen(page: Page, name: string) {
  await page.goto('/');
  await tab(page, name);
}

test('COSMETIC-03: buying and equipping an item changes Profile and the map, and persists', async ({ page }) => {
  await stubGps(page, 'forbid');
  const { email } = await register(page);
  await tab(page, 'Profile');
  await expect(profile(page).getByTestId('coin-balance')).toHaveText('0');
  await expect(profile(page).getByTestId('open-collection')).toBeVisible();
  await shot(page, 'profile-new');

  // Not affordable: the price stays visible and nothing can be bought, in Customize or in the Shop.
  await profile(page).getByRole('button', { name: 'Customize avatar' }).click();
  const customize = page.getByTestId('customize-screen');
  await customize.getByRole('tab', { name: 'Head', exact: true }).click();
  await customize.getByTestId('slot-star_beanie').click();
  await expect(customize.getByTestId('trying-note')).toContainText('120 more coins needed');
  await expect(customize.getByTestId('buy-item')).toHaveCount(0);
  await reopen(page, 'Profile');
  await profile(page).getByTestId('open-shop').click();
  const shop = page.getByTestId('shop-screen');
  await expect(shop.getByTestId('shop-star_beanie')).toContainText('120');
  // Everything happens at the stall: no item page opens (design/places/shop).
  await shop.getByTestId('shop-star_beanie').click();
  await expect(page).toHaveURL(/\/profile\/shop$/);
  await expect(shop.getByTestId('buy-item')).toContainText('120 more coins needed');
  await expect(shop.getByRole('button', { name: /^Buy for/ })).toHaveCount(0);
  await expect(shop.getByTestId('trying-note')).toHaveText('You have 0 coins');

  await fund(await userId(email), 410);
  await reopen(page, 'Profile');
  await expect(profile(page).getByTestId('coin-balance')).toHaveText('410');
  await profile(page).getByTestId('open-shop').click();
  await shot(page, 'shop');
  await shop.getByTestId('shop-star_beanie').click();
  await expect(shop.getByTestId('trying-note')).toHaveText('You’ll have 290 coins left');
  await shot(page, 'shop-trying');
  await shop.getByTestId('buy-item').click();
  await expect(shop.getByTestId('trying-note')).toHaveText('Bought. Not worn yet.');
  await expect(shop.getByTestId('save-item')).toBeVisible();
  await expect(shop.getByTestId('coin-balance')).toHaveText('290');

  // Buying does not equip; previewing does not save.
  await reopen(page, 'Profile');
  await profile(page).getByRole('button', { name: 'Customize avatar' }).click();
  await customize.getByRole('tab', { name: 'Head', exact: true }).click();
  await expect(customize.getByTestId('slot-gold_cap')).toHaveAttribute('aria-label', /Equipped$/);
  await expect(customize.getByTestId('save-appearance')).toHaveCount(0);
  await customize.getByTestId('slot-star_beanie').click();
  await expect(customize.getByTestId('slot-star_beanie')).toHaveAttribute('aria-label', /Preview$/);
  await expect(customize.getByTestId('slot-gold_cap')).toHaveAttribute('aria-label', /Equipped$/);
  await expect(customize.getByRole('tab', { name: 'Clothes, unsaved change' })).toBeVisible();
  await shot(page, 'customize-preview');
  await customize.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(customize.getByTestId('slot-star_beanie')).toHaveAttribute('aria-label', /Equipped$/);
  await expect(customize.getByTestId('stage-chip')).toContainText('Saved');

  await page.goto('/');
  await expect(home(page)).toBeVisible();
  await tab(page, 'Profile');
  await profile(page).getByTestId('open-collection').click();
  const collection = page.getByTestId('collection-screen');
  await expect(collection.getByTestId('collection-count')).toHaveText('4 / 14');
  // Listed under Recently collected and again in the catalogue.
  await expect(collection.getByRole('button', { name: 'Star beanie, Equipped' }).first()).toBeVisible();
  await shot(page, 'collection');
  await collection.getByRole('button', { name: 'Back', exact: true }).click();
  await profile(page).getByTestId('coin-balance').click();
  await expect(page.getByTestId('wallet-screen').getByLabel(/^Bought Star beanie, minus 120 coins/)).toBeVisible();
});

test('GOALS-05: completed goals are collected once and shown in the history', async ({ page }) => {
  await stubGps(page, 'forbid');
  const { email } = await register(page);
  await home(page).getByTestId('map-goals').click();
  const goals = page.getByTestId('goals-screen');
  await expect(goals.getByTestId('goal-daily_distance')).toContainText('0%');
  await expect(goals.getByTestId('goal-daily_distance')).toHaveAccessibleName(/\d+[hdm][^·]* left/);
  await shot(page, 'goals-empty');

  await walk(await userId(email));
  await page.goto('/');
  // The Map counts what is ready to collect (design/places navigation 3).
  await expect(home(page).getByTestId('map-goals')).toHaveAccessibleName(/^Goals, \d+ rewards? ready to collect$/, { timeout: 30_000 });
  await home(page).getByTestId('map-goals').click();
  // A finished goal comes loose with its own Collect button (design/places goals 03).
  await expect(goals.getByTestId('collect-daily_distance')).toBeVisible();
  await expect(goals.getByTestId('collect-daily_places')).toBeVisible();
  await expect(goals.getByTestId('goal-weekly_explore_5_days')).toContainText('1 / 5');
  await shot(page, 'goals-complete');
  await expect(goals.getByTestId('goal-daily_distance')).toContainText('40 XP');
  // One tap asks the server and the result opens: no screen comes between.
  await goals.getByTestId('collect-daily_distance').click();
  const collected = page.getByTestId('collected-screen');
  // 210 discovery XP + 40 goal XP.
  await expect(collected).toContainText('+40 XP');
  await expect(collected).toContainText(/\+\d+ coins/);
  await expect(collected.getByLabel(/, 250 of [\d,]+ XP$/)).toBeVisible();
  await shot(page, 'collected');
  await collected.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(goals.getByTestId('goal-daily_distance')).toContainText('Collected');
  await expect(goals.getByTestId('collect-daily_distance')).toHaveCount(0);

  await goals.getByTestId('goal-daily_places').getByRole('button', { name: /^Explore 20 places/ }).click();
  const detail = page.getByTestId('goal-screen');
  // A complete goal shows what was confirmed and Collect (design/places goals 14), without "What counts?".
  await expect(detail).toContainText('All 20 credits confirmed.');
  await expect(detail.getByRole('button', { name: 'Collect', exact: true })).toBeVisible();
  await expect(detail.getByRole('button', { name: 'What counts?' })).toHaveCount(0);
  await shot(page, 'goal-detail');
  await detail.getByRole('button', { name: 'Back', exact: true }).click();
  // A goal in progress explains what counts on request (design/journeys 13, G01).
  await goals.getByTestId('goal-weekly_explore_5_days').first().click();
  await expect(detail.getByText('Confirmed adventures only')).toHaveCount(0);
  await detail.getByRole('button', { name: 'What counts?' }).click();
  await expect(detail.getByText('Confirmed adventures only')).toBeVisible();
  await expect(detail).toContainText('Days with a confirmed adventure');
  await shot(page, 'goal-expanded');
  await detail.getByRole('button', { name: 'Back', exact: true }).click();

  await goals.getByTestId('goal-history').click();
  const history = page.getByTestId('history-screen');
  await expect(history.getByTestId('history-daily_distance-claimed')).toHaveAttribute('aria-label', /, Collected, 40 XP and \d+ coins$/);
  await shot(page, 'history');

  await page.goto('/');
  await tab(page, 'Profile');
  await profile(page).getByTestId('open-stats').click();
  const statistics = page.getByTestId('statistics-screen');
  await statistics.getByRole('tab', { name: 'Achievements' }).click();
  await expect(statistics.getByTestId('achievement-first_steps')).toHaveAttribute('aria-label', /, Unlocked$/);
  await shot(page, 'achievements');
  await statistics.getByRole('tab', { name: 'Records' }).click();
  await expect(statistics.getByTestId('profile-distance')).toContainText('3.2 km');
  await shot(page, 'records');
});

test('COSMETIC-04: You, Clothes and Camp share one preview, every option of the body, hair and face works on both bases and persists', async ({ page }) => {
  await stubGps(page, 'forbid');
  const { email } = await register(page);
  await tab(page, 'Profile');
  await profile(page).getByRole('button', { name: 'Customize avatar' }).click();
  const customize = page.getByTestId('customize-screen');
  // Clothes open first; You holds the body, with the shipped character chosen.
  await expect(customize.getByRole('tab', { name: 'Clothes' })).toHaveAttribute('aria-selected', 'true');
  await customize.getByRole('tab', { name: 'You' }).click();
  await expect(customize.getByTestId('base-masculine')).toHaveAttribute('aria-selected', 'true');
  await expect(customize.getByTestId('slot-gold_cap')).toHaveCount(0);
  await shot(page, 'appearance-body');

  await customize.getByTestId('base-feminine').click();
  await customize.getByTestId('skin-honey').click();
  await expect(customize.getByRole('tab', { name: 'You, unsaved change' })).toBeVisible();
  await expect(customize.getByRole('button', { name: 'Save', exact: true })).toBeEnabled();
  await customize.getByRole('tab', { name: 'Hair' }).click();
  await customize.getByTestId('hair-braids').click();
  await customize.getByTestId('haircolour-chestnut').click();
  await shot(page, 'appearance-hair');
  await customize.getByRole('tab', { name: 'Face' }).click();
  await customize.getByTestId('eyes-green').click();
  await customize.getByTestId('facial-beard').click(); // facial hair is open to both bases
  await customize.getByTestId('detail-glasses').click();
  await shot(page, 'appearance-face');
  // Clothes are their own section and keep the unsaved preview.
  await customize.getByRole('tab', { name: 'Clothes' }).click();
  await customize.getByRole('tab', { name: 'Head', exact: true }).click();
  await expect(customize.getByTestId('slot-gold_cap')).toBeVisible();
  await expect(customize.getByRole('tab', { name: 'You, unsaved change' })).toBeVisible();
  await customize.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(customize.getByTestId('stage-chip')).toContainText('Saved');
  await expect(customize.getByTestId('save-appearance')).toHaveCount(0);

  const saved = async () => {
    const { data, error } = await admin().from('appearance').select('*').eq('user_id', await userId(email)).single();
    if (error) throw error;
    return data;
  };
  expect(await saved()).toMatchObject({
    base: 'feminine', skin: 'honey', hair: 'braids', hair_colour: 'chestnut', eyes: 'green', facial_hair: 'beard', detail: 'glasses',
    head: 'gold_cap', outfit: 'trail_jacket', pack: 'daypack',
  });
  await reopen(page, 'Profile');
  await expect(profile(page).getByText('Equipped · Saved')).toHaveCount(0);
  await profile(page).getByRole('button', { name: 'Customize avatar' }).click();
  await customize.getByRole('tab', { name: 'You' }).click();
  await expect(customize.getByTestId('base-feminine')).toHaveAttribute('aria-selected', 'true');
  await customize.getByTestId('base-masculine').click();
  await customize.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(customize.getByTestId('base-feminine')).toHaveAttribute('aria-selected', 'true');
  await expect(customize.getByTestId('stage-chip')).toHaveCount(0);
  await expect(customize.getByTestId('save-appearance')).toHaveCount(0);
});

test("COSMETIC-08: the Founder's Crown is among a founder's clothes and nobody else's", async ({ page }) => {
  await stubGps(page, 'forbid');
  const { email } = await register(page);
  await tab(page, 'Profile');
  await profile(page).getByRole('button', { name: 'Customize avatar' }).click();
  const customize = page.getByTestId('customize-screen');
  await customize.getByRole('tab', { name: 'Head', exact: true }).click();
  await expect(customize.getByTestId('slot-gold_cap')).toBeVisible();
  await expect(customize.getByTestId('slot-founders_crown')).toHaveCount(0);
  await tab(page, 'Profile'); // still signed in; open the shop: the crown is not on sale either
  await page.goto('/');
  await tab(page, 'Profile');
  await profile(page).getByTestId('open-collection').click();
  await expect(page.getByTestId('collection-count')).toHaveText('3 / 14');

  const id = await userId(email);
  const { error } = await admin().from('cosmetic_entitlements').insert({ user_id: id, item_id: 'founders_crown', reason: 'test', granted_at: Date.now() });
  if (error) throw error;
  try {
    await reopen(page, 'Profile');
    await profile(page).getByRole('button', { name: 'Customize avatar' }).click();
    await customize.getByRole('tab', { name: 'Head', exact: true }).click();
    await customize.getByTestId('slot-founders_crown').click();
    await expect(customize.getByTestId('slot-founders_crown')).toHaveAttribute('aria-label', /Founder reward, Preview$/);
    await shot(page, 'founders-crown');
    await customize.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(customize.getByTestId('stage-chip')).toContainText('Saved');
    await expect(customize.getByTestId('slot-founders_crown')).toHaveAttribute('aria-label', /Equipped$/);
    // Taking it off is free and keeps it.
    await customize.getByTestId('slot-gold_cap').click();
    await customize.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(customize.getByTestId('slot-gold_cap')).toHaveAttribute('aria-label', /Equipped$/);
    await expect(customize.getByTestId('slot-founders_crown')).toBeVisible();
  } finally {
    // The grant is immutable while the account exists, so the account goes first.
    await admin().auth.admin.deleteUser(id);
    await admin().from('cosmetic_entitlements').delete().eq('user_id', id);
  }
});
