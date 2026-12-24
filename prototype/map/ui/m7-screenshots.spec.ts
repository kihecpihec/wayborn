import { createClient } from '@supabase/supabase-js';
import { gridDisk, latLngToCell } from 'h3-js';
import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import { register } from './accountFixture';
import { stubGps } from './gps';
import { bridgeWalkDatabase } from './sqliteBridge';

// Seeds two guilds and photographs every M7 screen. Only runs with SHOTS_DIR set:
//   SHOTS_DIR=/tmp/m7shots npx playwright test ui/m7-screenshots.spec.ts
const out = process.env.SHOTS_DIR!;
const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

async function named(label: string) {
  const { data } = await admin.auth.admin.createUser({ email: `${crypto.randomUUID()}@example.test`, email_confirm: true });
  const name = `${label}${Math.random().toString(36).slice(2, 5)}`;
  expect((await admin.from('profiles').update({ display_name: name }).eq('id', data.user!.id)).error).toBeNull();
  return { id: data.user!.id, name };
}
async function capture(userId: string, cells: string[], agoMs: number, discovered: string[] = []) {
  const at = Date.now() - agoMs;
  const { error } = await admin.rpc('finalize_expedition', {
    p_user: userId, p_id: crypto.randomUUID(), p_content_hash: crypto.randomUUID().replace(/-/g, '').repeat(2), p_mode: 'walk', p_rules_version: 'h3-walk-segments-v1',
    p_started_at: at - 2_280_000, p_finished_at: at, p_distance_m: 3200, p_accepted_samples: 40, p_rejected_samples: {},
    p_cells: discovered, p_received_at: null, p_capture: { rules: 'capture-rules-v1', claimedAt: at, cells, loops: 1, rejected: {} },
  });
  expect(error).toBeNull();
}
async function guild(name: string, emblem: string, description: string, policy: string, members: { id: string; role: string; spec: string }[]) {
  const { data, error } = await admin.from('guilds').insert({ name, name_key: name.toLowerCase(), emblem, description, join_policy: policy }).select('id').single();
  expect(error).toBeNull();
  for (const m of members) {
    expect((await admin.from('guild_members').insert({ user_id: m.id, guild_id: data!.id, role: m.role, specialization: m.spec })).error).toBeNull();
    expect((await admin.from('guild_membership_log').insert({ guild_id: data!.id, user_id: m.id, role: m.role, joined_at: new Date().toISOString() })).error).toBeNull();
  }
  return data!.id as string;
}
const shot = async (page: Page, name: string) => {
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/${name}.png` });
};

test('M7 screenshots', async ({ page }) => {
  test.skip(!process.env.SHOTS_DIR, 'set SHOTS_DIR to take the review screenshots');
  test.setTimeout(300_000);
  fs.mkdirSync(out, { recursive: true });
  await bridgeWalkDatabase(page);
  await stubGps(page, 'forbid');
  const { email } = await register(page);
  const viewer = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((u) => u.email === email)!;
  const myName = 'Trail' + Math.random().toString(36).slice(2, 4);
  expect((await admin.from('profiles').update({ display_name: myName }).eq('id', viewer.id)).error).toBeNull();
  const maja = await named('Maja'), jure = await named('Jure'), tine = await named('Tine'), nika = await named('Nika'), ana = await named('Ana');
  const oleg = await named('Oleg'), pia = await named('Pia'), zan = await named('Zan');
  const ground = gridDisk(latLngToCell(46.045 + Math.random() * 0.02, 14.49 + Math.random() * 0.03, 11), 6);
  await capture(maja.id, ground.slice(0, 14), 8_000_000);
  await capture(jure.id, ground.slice(14, 24), 7_000_000);
  await capture(viewer.id, ground.slice(24, 30), 6_000_000, ground.slice(0, 30));
  await capture(tine.id, ground.slice(60, 66), 5_000_000);
  // The viewer has revealed part of the guild's ground only.
  await admin.from('capture_reveals').insert(ground.slice(0, 24).map((cell) => ({ user_id: viewer.id, cell })));
  const heron = await guild('Heron' + Math.random().toString(36).slice(2, 4), 'heron', 'Waders of the river bend', 'request', [
    { id: maja.id, role: 'leader', spec: 'walker' }, { id: jure.id, role: 'officer', spec: 'cyclist' },
    { id: tine.id, role: 'member', spec: 'runner' }, { id: nika.id, role: 'member', spec: 'cyclist' }, { id: ana.id, role: 'member', spec: 'walker' },
  ]);
  await guild('Ember Watch', 'ember', 'Night route keepers', 'open', [{ id: oleg.id, role: 'leader', spec: 'runner' }, { id: pia.id, role: 'member', spec: 'runner' }]);
  const mossgate = await guild('Mossgate', 'mossgate', 'Orchard walkers', 'request', [{ id: zan.id, role: 'leader', spec: 'walker' }]);
  // An invitation from a friend (Maja) and a pending request elsewhere.
  const [low, high] = maja.id < viewer.id ? [maja.id, viewer.id] : [viewer.id, maja.id];
  await admin.from('friendships').insert({ user_low: low, user_high: high, requester: maja.id, status: 'accepted' });
  const { data: invite } = await admin.from('guild_invites').insert({ guild_id: heron, invitee: viewer.id, inviter: maja.id }).select('id').single();
  await admin.from('inbox_events').insert({ user_id: viewer.id, kind: 'guild_invite', dedupe_key: `ginv:${invite!.id}`, actor_id: maja.id, payload: { guildId: heron, name: 'Heron', emblem: 'heron', ref: invite!.id } });
  await admin.from('guild_requests').insert({ guild_id: mossgate, user_id: viewer.id });
  await page.reload();

  const guildTab = () => page.getByRole('tab', { name: 'Guild', exact: true }).click();
  // Proposal 10: offline. The guild call is refused, so the tab explains it and offers a retry.
  await page.route('**/rest/v1/rpc/guild_state', (route) => route.abort());
  await page.reload();
  await guildTab();
  await expect(page.getByText(/Can[’']t reach Wayborn/).first()).toBeVisible();
  await shot(page, '12-offline');
  await page.unroute('**/rest/v1/rpc/guild_state');
  await page.reload();
  await guildTab();
  // Proposals 2, 3: an invitation, and a request already sent.
  await expect(page.getByTestId('guild-invite')).toBeVisible();
  await shot(page, '01-discover-invitation-and-request-sent');
  await page.getByLabel('Search guilds').filter({ visible: true }).fill('Ember');
  await expect(page.getByTestId('guild-row-Ember Watch')).toBeVisible();
  await shot(page, '02-discover-search');
  await page.getByLabel('Search guilds').filter({ visible: true }).fill('Nothinglikethis');
  await expect(page.getByText('No guild with that name')).toBeVisible();
  await shot(page, '02b-discover-empty');
  await page.getByLabel('Search guilds').filter({ visible: true }).fill('');
  await page.getByTestId('create-guild').click();
  await page.getByLabel('Guild name').fill('Riverbend');
  await page.getByLabel('Description').fill('Along the water');
  await page.getByTestId('emblem-riverbend').click();
  await shot(page, '03-create-guild');
  await page.goto('/guild/' + heron);
  await expect(page.getByTestId('guild-join')).toBeVisible();
  await shot(page, '04-guild-about-non-member');
  // Proposal 12: report a guild.
  await page.getByTestId('guild-detail-menu').click();
  await page.getByRole('menuitem', { name: 'Report guild' }).filter({ visible: true }).first().click();
  await shot(page, '05-report-guild');
  await page.getByRole('button', { name: 'Cancel' }).filter({ visible: true }).first().click();
  // Proposal 10: a guild that is gone.
  await page.goto('/guild/00000000-0000-4000-8000-000000000000');
  await expect(page.getByText('Guild not available')).toBeVisible();
  await shot(page, '05b-guild-not-available');
  // Join as an Officer: the viewer sees the roster, requests and territory.
  await admin.from('guild_requests').update({ status: 'cancelled' }).eq('user_id', viewer.id);
  await admin.from('guild_invites').update({ status: 'accepted' }).eq('id', invite!.id);
  await admin.from('guild_members').insert({ user_id: viewer.id, guild_id: heron, role: 'officer', specialization: 'walker' });
  await admin.from('guild_membership_log').insert({ guild_id: heron, user_id: viewer.id, role: 'officer', joined_at: new Date().toISOString() });
  const asker = await named('Lena');
  await admin.from('guild_requests').insert({ guild_id: heron, user_id: asker.id });
  // Blocking inside the guild: the viewer blocked Nika, who stays a member.
  await admin.from('blocks').insert({ blocker: viewer.id, blocked: nika.id });
  await page.goto('/');
  await guildTab();
  // design/places guild 01: the hall says a request waits; Members answers it.
  await expect(page.getByTestId('guild-requests-row')).toBeVisible();
  await shot(page, '06-guild-overview');
  await page.getByTestId('guild-members').click();
  await expect(page.getByTestId(`member-${maja.name}`)).toBeVisible();
  await shot(page, '07-guild-members-requests-and-blocked');
  await page.getByRole('button', { name: `More for ${tine.name}` }).click();
  await shot(page, '08-member-menu');
  await page.getByRole('menuitem', { name: 'Remove from guild' }).filter({ visible: true }).first().click();
  await expect(page.getByTestId('confirm-sheet')).toContainText('wait 24 hours');
  await shot(page, '09-remove-confirmation');
  await page.getByTestId('confirm-sheet').getByRole('button', { name: 'Cancel' }).click();
  await page.goto('/guild/' + heron + '?tab=territory');
  await expect(page.getByTestId('guild-show-on-map')).toBeVisible();
  await shot(page, '10-guild-territory');
  // Guild options: a link to the own guild opens the About sheet on the Guild tab.
  await page.goto('/guild/' + heron);
  await expect(page.getByTestId('guild-about-sheet')).toBeVisible();
  await shot(page, '11-guild-about-member');
  // Leadership passes to the viewer (a Leader's menu, proposals 6 and 7).
  await admin.from('guild_members').update({ role: 'officer' }).eq('user_id', maja.id);
  await admin.from('guild_members').update({ role: 'leader' }).eq('user_id', viewer.id);
  await page.goto('/');
  await guildTab();
  await page.getByTestId('guild-more').click();
  await expect(page.getByTestId('guild-about-sheet')).toContainText('To leave, open a member’s options and choose Make Leader.');
  await shot(page, '12-guild-menu-leader');
  await page.getByRole('menuitem', { name: 'Disband guild' }).filter({ visible: true }).first().click();
  await shot(page, '13a-disband-confirmation');
  await page.getByTestId('confirm-sheet').getByRole('button', { name: 'Cancel' }).click();
  await page.goto('/guild/edit');
  await expect(page.getByTestId('guild-create-submit')).toBeVisible();
  await shot(page, '13b-edit-guild');
  // A leader with members hands over first, so the sheet offers no Leave (Guild options 06).
  await page.goto('/guild/' + heron);
  await expect(page.getByTestId('guild-about-sheet')).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Leave guild' })).toHaveCount(0);
  await shot(page, '13c-leave-hint');
  await page.goto('/guild/invite');
  await expect(page.getByTestId(`invite-${maja.name}`)).toBeVisible();
  await shot(page, '14-invite-friend');
  await page.goto('/inbox');
  await expect(page.getByTestId('inbox-guild_invite')).toBeVisible();
  await shot(page, '15-inbox-guild');
  await page.goto('/profile/notifications');
  await expect(page.getByTestId('pref-guild')).toBeVisible();
  await shot(page, '16-notifications-guild');
  // Profile integration: a friend in the same guild, and the own profile.
  await page.goto(`/players/${maja.name}`);
  await expect(page.getByTestId('profile-guild')).toBeVisible();
  await shot(page, '17-friend-profile-guild');
  await page.goto('/');
  await page.getByRole('tab', { name: 'Profile', exact: true }).click();
  await expect(page.getByTestId('profile-guild')).toBeVisible();
  await shot(page, '18-own-profile-guild');
  // The map layer: guild ground in the guild colour, owners keep their names and portraits.
  await page.goto('/profile/map-display');
  await expect(page.getByTestId('pref-guild-layer')).toBeVisible();
  await shot(page, '19-map-display-guild-territory');
  await page.goto('/guild/' + heron + '?tab=territory');
  await page.getByTestId('guild-show-on-map').click();
  await expect(page.getByTestId('map-screen')).toBeVisible();
  await page.waitForTimeout(7000);
  for (const f of page.frames()) { try { console.log('DBG', await f.evaluate(() => { const w = window as any; return w.wbTerritory ? [w.wbTerritory.owners(), w.wbView.zoom(), JSON.stringify(w.wbView.center())] : 'none'; })); } catch { console.log('DBGERR'); } }
  await shot(page, '20-map-guild-layer-on');
  // Zoomed in one level the owner tags show their names, with the guild colour kept.
  await page.mouse.move(195, 420);
  await page.mouse.wheel(0, -300);
  await page.waitForTimeout(1500);
  await shot(page, '20b-map-guild-layer-names');
  await page.goto('/profile/map-display');
  await page.getByTestId('pref-guild-layer').click();
  await page.goto('/guild/' + heron + '?tab=territory');
  await page.getByTestId('guild-show-on-map').click();
  await page.waitForTimeout(7000);
  await shot(page, '21-map-guild-layer-off');
  await page.goto('/profile/map-display');
  await page.getByTestId('pref-guild-layer').click();
  // Proposal 9: the waiting period after leaving.
  await admin.from('guild_members').delete().eq('user_id', viewer.id);
  await admin.from('guild_exits').upsert({ user_id: viewer.id, left_at: new Date().toISOString(), reason: 'left' });
  await page.goto('/');
  await guildTab();
  await expect(page.getByText('Waiting period')).toBeVisible();
  await shot(page, '22-waiting-period');
  fs.writeFileSync(`${out}/names.json`, JSON.stringify({ maja: maja.name, me: myName }));
});
