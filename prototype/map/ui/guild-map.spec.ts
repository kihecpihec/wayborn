import { createClient } from '@supabase/supabase-js';
import { gridDisk, latLngToCell, cellToLatLng } from 'h3-js';
import { expect, test, type Page } from '@playwright/test';
import { register } from './accountFixture';
import { stubGps } from './gps';
import { bridgeWalkDatabase } from './sqliteBridge';

// The guild layer on the real Map: backend → sync → local storage → map state → renderer, with the app's own fog.
// Nothing is injected into the map. The web build gets a real SQLite through the WalkDatabase test seam.
const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
if (process.env.CAPTURE_SHOTS) test.use({ deviceScaleFactor: 2 });
const PREVIEW = { lat: 46.0514, lng: 14.506 }; // the Map's default position when there is no fix

async function named(label: string) {
  const { data } = await admin.auth.admin.createUser({ email: `${crypto.randomUUID()}@example.test`, email_confirm: true });
  const name = `${label}${Math.random().toString(36).slice(2, 5)}`;
  expect((await admin.from('profiles').update({ display_name: name }).eq('id', data.user!.id)).error).toBeNull();
  return { id: data.user!.id, name };
}
async function capture(userId: string, cells: string[], discovered: string[] = []) {
  const at = Date.now() - 6_000_000;
  const { error } = await admin.rpc('finalize_expedition', {
    p_user: userId, p_id: crypto.randomUUID(), p_content_hash: crypto.randomUUID().replace(/-/g, '').repeat(2), p_mode: 'walk', p_rules_version: 'h3-walk-segments-v1',
    p_started_at: at - 2_280_000, p_finished_at: at, p_distance_m: 3200, p_accepted_samples: 40, p_rejected_samples: {},
    p_cells: discovered, p_received_at: null, p_capture: { rules: 'capture-rules-v1', claimedAt: at, cells, loops: 1, rejected: {} },
  });
  expect(error).toBeNull();
}
const mapFrame = (page: Page) => page.frames().find((f) => f.url().startsWith('about:') || f.url() === '' || f.name() === '') ?? page.mainFrame();
async function view(page: Page) {
  for (const frame of page.frames()) {
    const out = await frame.evaluate(() => {
      const w = window as unknown as { wbTerritory?: { owners(): string[]; guilds(): string[] }; wbView?: { zoom(): number; center(): { lat: number; lng: number } } };
      return w.wbTerritory && w.wbView ? { owners: w.wbTerritory.owners().sort(), guilds: w.wbTerritory.guilds().sort(), zoom: w.wbView.zoom(), centre: w.wbView.center() } : null;
    }).catch(() => null);
    if (out) return out;
  }
  return null;
}
void mapFrame;

test('TEAM-17: the guild layer marks guild ground only, inside the revealed map', async ({ page }) => {
  test.setTimeout(180_000);
  await bridgeWalkDatabase(page);
  await stubGps(page, 'forbid');
  const { email } = await register(page);
  const viewer = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((u) => u.email === email)!;
  const myName = 'Trail' + Math.random().toString(36).slice(2, 5);
  expect((await admin.from('profiles').update({ display_name: myName }).eq('id', viewer.id)).error).toBeNull();
  const mate = await named('Mate'), rival = await named('Rival'), hidden = await named('Hidden');
  // Ground about 7 km east of the default position, so recentering is distinguishable from framing it.
  const ground = gridDisk(latLngToCell(46.0514, 14.6, 11), 6);
  const mine = ground.slice(0, 6), mates = ground.slice(6, 20), rivals = ground.slice(20, 30), secret = ground.slice(60, 66);
  await capture(viewer.id, mine, [...mine, ...mates, ...rivals]);
  await capture(mate.id, mates);
  await capture(rival.id, rivals);
  await capture(hidden.id, secret); // a guild mate's ground that the viewer has not revealed
  await page.reload();

  // Without a guild nothing is marked, and ownership is unchanged.
  await page.getByTestId('map-screen').waitFor();
  await expect.poll(async () => (await view(page))?.owners.length, { timeout: 30_000 }).toBe(3);
  const solo = (await view(page))!;
  expect(solo.owners).toEqual([mate.name, rival.name, 'You'].sort());
  expect(solo.guilds).toEqual([]);

  // Join a guild with the mate and the hidden member.
  const { data: g } = await admin.from('guilds').insert({ name: 'Layer' + Math.random().toString(36).slice(2, 5), name_key: crypto.randomUUID(), emblem: 'heron', description: '', join_policy: 'request' }).select('id').single();
  for (const [id, role] of [[mate.id, 'leader'], [viewer.id, 'member'], [hidden.id, 'member']] as const) {
    expect((await admin.from('guild_members').insert({ user_id: id, guild_id: g!.id, role, specialization: 'walker' })).error).toBeNull();
    await admin.from('guild_membership_log').insert({ guild_id: g!.id, user_id: id, role, joined_at: new Date().toISOString() });
  }
  await page.reload();
  await expect.poll(async () => (await view(page))?.guilds.length, { timeout: 30_000 }).toBe(2);
  const on = (await view(page))!;
  // Marked: the viewer's own ground and the mate's. Not marked: the rival. Not drawn at all: the unrevealed member's ground.
  expect(on.guilds).toEqual([mate.name, 'You'].sort());
  expect(on.owners).toEqual(solo.owners);
  expect(on.owners).not.toContain(hidden.name);

  // A territory refresh keeps the marks, even while the guild's ground cannot be read again. They used to clear on
  // every sync until the new answer arrived, which is what made the read above intermittently come back empty.
  let refused = 0;
  await page.route('**/rest/v1/rpc/guild_territory*', (route) => { refused++; return route.abort(); });
  // Coming back to the foreground syncs the territory, at most once in 30 s: ask until the app takes it.
  await expect.poll(async () => {
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    return refused;
  }, { timeout: 45_000, intervals: [1000] }).toBeGreaterThan(0);
  for (let sample = 0; sample < 10; sample++) {
    expect((await view(page))!.guilds).toEqual(on.guilds);
    await page.waitForTimeout(100);
  }
  await page.unroute('**/rest/v1/rpc/guild_territory*');

  // The map setting turns the layer off; owners and names do not change.
  await page.goto('/profile/map-display');
  await page.getByTestId('pref-guild-layer').click();
  await page.goto('/');
  await expect.poll(async () => (await view(page))?.owners.length, { timeout: 30_000 }).toBe(3);
  const off = (await view(page))!;
  expect(off.guilds).toEqual([]);
  expect(off.owners).toEqual(on.owners);
  await page.goto('/profile/map-display');
  await page.getByTestId('pref-guild-layer').click();

  // Show on map frames the revealed ground at a zoom where it is drawn; recentering returns to the player's own place.
  await page.goto('/guild/' + g!.id + '?tab=territory');
  await page.getByTestId('guild-show-on-map').click();
  await expect(page.getByTestId('map-screen')).toBeVisible();
  // The Map opens at zoom 17 on its default place, so wait for the framing itself: the centre must reach the ground.
  const [lat, lng] = cellToLatLng(ground[10]);
  await expect.poll(async () => Math.abs(((await view(page))?.centre.lng ?? 0) - lng), { timeout: 20_000 }).toBeLessThan(0.02);
  const framed = (await view(page))!;
  expect(framed.zoom).toBeGreaterThanOrEqual(16);
  expect(Math.abs(framed.centre.lat - lat)).toBeLessThan(0.02);
  expect(Math.abs(framed.centre.lng - lng)).toBeLessThan(0.02);
  expect(framed.guilds).toEqual([mate.name, 'You'].sort());
  await page.getByTestId('map-recenter').click();
  await expect.poll(async () => Math.abs(((await view(page))?.centre.lng ?? 0) - PREVIEW.lng), { timeout: 10_000 }).toBeLessThan(0.02);
});

test('TEAM-23, TERRITORY-05: the hall shows the ground of every member in their own color, also unexplored, and no phone learns where it is', async ({ page }) => {
  test.setTimeout(120_000);
  const shots = process.env.CAPTURE_SHOTS;
  await bridgeWalkDatabase(page);
  await stubGps(page, 'forbid');
  const { email } = await register(page);
  const viewer = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((u) => u.email === email)!;
  expect((await admin.from('profiles').update({ display_name: 'Trail' + Math.random().toString(36).slice(2, 5) }).eq('id', viewer.id)).error).toBeNull();
  const maja = await named('Maja'), luka = await named('Luka'), ana = await named('Ana'), rival = await named('Rival');
  const at = (lat: number, lng: number, rings: number) => gridDisk(latLngToCell(lat, lng, 11), rings);
  const taken = new Set<string>();
  const free = (cells: string[]) => cells.filter((cell) => !taken.has(cell) && taken.add(cell));
  const ground = {
    // Ana's is 60 km away; the viewer has explored only their own and the rival's.
    [viewer.id]: free(at(46.0514, 14.506, 3)), [maja.id]: free([...at(46.0535, 14.512, 4), ...at(46.049, 14.5, 1)]),
    [luka.id]: free(at(46.0482, 14.511, 3)), [ana.id]: free(at(46.4, 15.1, 3)), [rival.id]: free(at(46.056, 14.505, 2)),
  };
  for (const [id, cells] of Object.entries(ground)) await capture(id, cells, id === viewer.id ? [...cells, ...ground[rival.id]] : []);
  const wear = (id: string, flag: string | null) => admin.from('appearance').upsert({ user_id: id, head: 'gold_cap', outfit: 'trail_jacket', pack: 'daypack', updated_at: Date.now(), flag });
  for (const [id, flag] of [[maja.id, 'pink'], [luka.id, 'gold'], [ana.id, null], [rival.id, 'turquoise'], [viewer.id, 'purple']] as const) expect((await wear(id, flag)).error).toBeNull();
  const { data: g } = await admin.from('guilds').insert({ name: 'Flags' + Math.random().toString(36).slice(2, 5), name_key: crypto.randomUUID(), emblem: 'heron', description: '', join_policy: 'request' }).select('id, name').single();
  for (const [id, role] of [[maja.id, 'leader'], [viewer.id, 'member'], [luka.id, 'member'], [ana.id, 'member']] as const)
    expect((await admin.from('guild_members').insert({ user_id: id, guild_id: g!.id, role, specialization: 'walker' })).error).toBeNull();

  const answers: string[] = [];
  page.on('response', async (response) => { if (response.url().endsWith('/functions/v1/guild-map') && response.request().method() === 'POST') answers.push(await response.text()); });
  await page.goto('/guild');
  const cells = (id: string) => `${ground[id].length} cells`;
  const words = `Map of ${g!.name}’s ground. ${maja.name}: ${cells(maja.id)}, `;
  const wall = page.getByTestId('guild-ground').filter({ visible: true });
  await expect(wall).toHaveAccessibleName(new RegExp(`^${words}`), { timeout: 30_000 });
  for (const part of [`You: ${cells(viewer.id)}`, `${luka.name}: ${cells(luka.id)}`, `${ana.name}: ${cells(ana.id)}`]) expect(await wall.getAttribute('aria-label')).toContain(part);
  expect(await wall.getAttribute('aria-label')).not.toContain(rival.name);
  // The map draws itself in when its ground is new.
  if (shots) { await page.waitForTimeout(4000); await page.screenshot({ path: `${shots}/hall.png` }); }
  // Squares and names only: no place, no coordinate and no account.
  const answer = JSON.parse(answers.at(-1)!);
  expect(Object.keys(answer).sort()).toEqual(['members', 'status', 'table', 'wall']);
  for (const member of answer.members) expect(Object.keys(member).sort()).toEqual(['areaM2', 'flag', 'name', 'you']);
  for (const row of [...answer.wall, ...answer.table]) expect(row).toMatch(/^[A-D.]+$/);

  await page.getByTestId('guild-territory').filter({ visible: true }).click();
  const colors = page.getByTestId('guild-ground-colors').filter({ visible: true });
  for (const name of ['You', maja.name, luka.name, ana.name]) await expect(colors.getByText(name, { exact: true })).toBeVisible();
  await page.waitForTimeout(700);
  if (shots) await page.screenshot({ path: `${shots}/table.png` });

  // The World Map keeps to explored ground: Maja, Luka and Ana hold none of it there. Everyone's color is the one they chose.
  await page.getByTestId('guild-show-on-map').click();
  await expect.poll(async () => (await view(page))?.owners.length, { timeout: 30_000 }).toBe(2);
  expect((await view(page))!.owners).toEqual([rival.name, 'You'].sort());
  const colours = await page.frameLocator('iframe[title="Wayborn map"]').locator('body').evaluate(() => (window as unknown as { wbTerritory: { colours(): [string, string][] } }).wbTerritory.colours());
  expect(Object.fromEntries(colours)).toEqual({ You: '#a66bff', [rival.name]: '#22c7d6' });
  await page.waitForTimeout(1200);
  if (shots) await page.screenshot({ path: `${shots}/map.png` });
});
