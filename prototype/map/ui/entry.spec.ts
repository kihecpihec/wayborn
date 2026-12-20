import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { expect, test, type Page } from '@playwright/test';
import { finishOnboarding, mailboxCode, register, registerOnly, signIn, skipSpecialization, skipUsername, signOutFromProfile } from './accountFixture';
import { emulateSafeArea, iPhones } from './device';
import { stubGps } from './gps';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = () => createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, options);
const anon = () => createClient(url, key, options);

const tabs = (page: Page) => page.getByRole('tab');
const probes = (page: Page) => page.evaluate(() => (window as unknown as { gpsProbes?: number }).gpsProbes);

async function messagesTo(email: string, subject: string) {
  const inbox = await (await fetch(process.env.MAILPIT_URL + '/api/v1/messages')).json();
  return inbox.messages.filter((m: { Subject: string; To: { Address: string }[] }) =>
    m.Subject === subject && m.To.some((r) => r.Address === email)).length as number;
}

test('AUTH-08: a returning player opens the Map without account entry or a location request', async ({ page }) => {
  await stubGps(page, 'forbid');
  await register(page);
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Map', exact: true })).toBeVisible();
  await expect(page.getByTestId('map-home')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in with email' })).toHaveCount(0);
  await expect(page.getByLabel('Email', { exact: true }).filter({ visible: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Allow location access' })).toHaveCount(0);
  await expect(page.getByTestId('map-hud')).toHaveCount(0);
  expect(await probes(page)).toBeUndefined();
});

test('AUTH-09: a 7-character password is refused on registration and reset; 8 characters proceed', async ({ page }) => {
  // The server enforces the same minimum (supabase/config.toml), whatever the client does.
  const direct = await anon().auth.signUp({ email: `${randomUUID()}@example.test`, password: '1234567' });
  expect(direct.error?.code).toBe('weak_password');

  const email = `${randomUUID()}@example.test`;
  await page.goto('/');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByLabel('Email', { exact: true }).filter({ visible: true }).last().fill(email);
  await page.getByLabel('Password', { exact: true }).filter({ visible: true }).last().fill('1234567');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Use 8 or more characters');
  await expect(page.getByRole('heading', { name: 'Create account' })).toBeVisible();
  await page.waitForTimeout(1500);
  expect(await messagesTo(email, 'Verify your Wayborn account')).toBe(0);

  await page.getByLabel('Password', { exact: true }).filter({ visible: true }).last().fill('12345678');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Verify email' })).toBeVisible();
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  expect((await mailboxCode(email, 'Verify your Wayborn account')).length).toBe(6);

  // Reset: a confirmed account asks for a new password.
  const reset = `${randomUUID()}@example.test`;
  expect((await admin().auth.admin.createUser({ email: reset, password: 'correct-horse-battery', email_confirm: true })).error).toBeNull();
  await page.goto('/');
  await page.getByRole('button', { name: 'Sign in with email', exact: true }).click();
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await expect(page.getByRole('heading', { name: 'Forgot password?' })).toBeVisible();
  await page.getByLabel('Email', { exact: true }).filter({ visible: true }).last().fill(reset);
  await page.getByRole('button', { name: 'Send reset code' }).click();
  await expect(page.getByRole('heading', { name: 'New password' })).toBeVisible();
  await page.getByLabel('Code from your email', { exact: true }).filter({ visible: true }).last().fill(await mailboxCode(reset, 'Reset your Wayborn password'));
  await page.getByLabel('New password (at least 8 characters)', { exact: true }).filter({ visible: true }).last().fill('7654321');
  await page.getByRole('button', { name: 'Reset password' }).click();
  await expect(page.getByRole('alert')).toHaveText('Use 8 or more characters');
  await expect(page.getByRole('heading', { name: 'New password' })).toBeVisible();
  expect((await anon().auth.signInWithPassword({ email: reset, password: 'correct-horse-battery' })).error).toBeNull();

  await page.getByLabel('New password (at least 8 characters)', { exact: true }).filter({ visible: true }).last().fill('87654321');
  await page.getByRole('button', { name: 'Reset password' }).click();
  await expect(page.getByRole('alert')).toHaveText('Password updated. Sign in with your new password.');
  expect((await anon().auth.signInWithPassword({ email: reset, password: '87654321' })).error).toBeNull();
});

test('AUTH-10: resend waits for a visible 30 s cooldown that the server also enforces; the rate limit says so', async ({ page }) => {
  test.setTimeout(120_000);
  await page.clock.install();
  const email = `${randomUUID()}@example.test`;
  await page.goto('/');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByLabel('Email', { exact: true }).filter({ visible: true }).last().fill(email);
  await page.getByLabel('Password', { exact: true }).filter({ visible: true }).last().fill('correct-horse-battery');
  const sentAt = Date.now();
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Verify email' })).toBeVisible();
  await mailboxCode(email, 'Verify your Wayborn account');

  const resend = page.getByRole('button', { name: /^Resend code/ });
  await expect(resend).toHaveText('Resend in 0:30');
  await expect(resend).toBeDisabled();
  // The server enforces the same interval, whatever a client does (config.toml max_frequency).
  const early = await anon().auth.resend({ type: 'signup', email });
  expect(early.error?.status).toBe(429);
  await page.clock.fastForward(15_000);
  await expect(resend).toHaveText('Resend in 0:15');
  await expect(resend).toBeDisabled();
  expect(await messagesTo(email, 'Verify your Wayborn account')).toBe(1);

  await page.clock.fastForward(16_000);
  await expect(resend).toHaveText('Resend code');
  // Let the server's real-time interval pass too before asking it.
  await page.waitForTimeout(Math.max(0, 31_000 - (Date.now() - sentAt)));
  await resend.click();
  await expect(page.getByRole('alert')).toHaveText('We sent a new code.');
  await expect(resend).toHaveText('Resend in 0:30');
  await expect.poll(() => messagesTo(email, 'Verify your Wayborn account'), { timeout: 15000 }).toBe(2);

  // Beyond the server's limit: the server's own wait is shown and nothing is lost.
  await page.route('**/auth/v1/resend**', (route) => route.fulfill({
    status: 429,
    contentType: 'application/json',
    body: JSON.stringify({ code: 429, error_code: 'over_email_send_rate_limit', msg: 'For security purposes, you can only request this after 37 seconds.' }),
  }));
  await page.clock.fastForward(31_000);
  await resend.click();
  await expect(page.getByRole('alert')).toHaveText('Too many attempts. Wait a few minutes and try again. Walks saved on this device are kept.');
  await expect(resend).toHaveText('Resend in 0:37');
  await expect(resend).toBeDisabled();
  await page.unroute('**/auth/v1/resend**');

  // The newest code verifies the account.
  const inbox = await (await fetch(process.env.MAILPIT_URL + '/api/v1/messages')).json();
  const newest = inbox.messages.find((m: { Subject: string; To: { Address: string }[] }) =>
    m.Subject === 'Verify your Wayborn account' && m.To.some((r) => r.Address === email));
  const content = await (await fetch(process.env.MAILPIT_URL + '/api/v1/message/' + newest.ID)).json();
  await page.getByLabel('Code from your email', { exact: true }).filter({ visible: true }).last().fill(content.Text.match(/\b\d{6}\b/)[0]);
  await page.getByRole('button', { name: 'Verify email' }).click();
  await expect(page.getByRole('heading', { name: 'Choose a name' })).toBeVisible();
});

test('AUTH-11: onboarding comes before the tabs, resumes after a restart and never returns once finished, on any device', async ({ page, browser }) => {
  await stubGps(page, 'walk');
  const { email, password } = await registerOnly(page);

  // ENT-04, ENT-05, then ENT-06, before any tab, and nothing asked of the location service yet.
  await expect(page.getByRole('heading', { name: 'Choose a name' })).toBeVisible();
  await expect(tabs(page)).toHaveCount(0);
  await skipUsername(page);
  await expect(page.getByRole('heading', { name: 'How do you travel?' })).toBeVisible();
  await expect(tabs(page)).toHaveCount(0);
  await skipSpecialization(page);
  await expect(page.getByRole('heading', { name: 'Find yourself on the map' })).toBeVisible();
  await expect(tabs(page)).toHaveCount(0);
  expect(await probes(page)).toBeUndefined();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Find yourself on the map' })).toBeVisible();
  expect(await probes(page)).toBeUndefined();

  // Allow asks for permission only: one probe, no walk.
  await page.getByRole('button', { name: 'Allow location access' }).click();
  await expect(page.getByRole('heading', { name: 'Where do you play?' })).toBeVisible();
  await page.getByTestId('onboarding-area-continue').click();
  await expect(page.getByRole('heading', { name: 'Lift the fog' })).toBeVisible();
  expect(await probes(page)).toBe(1);
  await expect(tabs(page)).toHaveCount(0);

  // Reopening resumes at the intro, not at the location step.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Lift the fog' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Allow location access' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Make your mark' })).toBeVisible();
  // There is no display name yet, so the design's "Trailkeeper · Walker" chip is absent.
  await expect(page.getByText(/Walker/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Enter the world' }).click();
  await expect(page.getByRole('tab', { name: 'Map', exact: true })).toBeVisible();
  await expect(page.getByTestId('map-hud')).toHaveCount(0);

  // Finished onboarding never returns: not after a restart, not after signing in again.
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Map', exact: true })).toBeVisible();
  await signOutFromProfile(page);
  await signIn(page, email, password);
  await expect(page.getByRole('tab', { name: 'Map', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Find yourself on the map' })).toHaveCount(0);
  expect(await probes(page)).toBeUndefined();

  // Completion is stored with the account, without any location permission result.
  const users = await admin().auth.admin.listUsers({ perPage: 1000 });
  const user = users.data.users.find((u) => u.email === email)!;
  expect(user.user_metadata.wayborn_onboarding).toEqual({ version: 1, username: 'done', specialization: 'done', location: 'done', area: 'done', intro: 'done' });

  // Another device (fresh storage): signing in opens the Map, not onboarding.
  const other = await browser.newContext();
  try {
    const phone = await other.newPage();
    await stubGps(phone, 'forbid');
    await phone.goto('/');
    await signIn(phone, email, password);
    await expect(phone.getByRole('tab', { name: 'Map', exact: true })).toBeVisible();
    await expect(phone.getByRole('heading', { name: 'Find yourself on the map' })).toHaveCount(0);
    await expect(phone.getByRole('button', { name: 'Allow location access' })).toHaveCount(0);
    expect(await probes(phone)).toBeUndefined();
  } finally {
    await other.close();
  }
});

test('AUTH-11: onboarding started on one device resumes on another at the first unfinished step', async ({ page, browser }) => {
  await stubGps(page, 'forbid');
  const { email, password } = await registerOnly(page);
  await skipUsername(page);
  await skipSpecialization(page);
  await page.getByRole('button', { name: 'Not now', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Where do you play?' })).toBeVisible();
  await page.getByTestId('onboarding-area-continue').click();
  await expect(page.getByRole('heading', { name: 'Lift the fog' })).toBeVisible();
  const other = await browser.newContext();
  try {
    const phone = await other.newPage();
    await phone.goto('/');
    await signIn(phone, email, password);
    await expect(phone.getByRole('heading', { name: 'Lift the fog' })).toBeVisible();
    await expect(phone.getByRole('tab')).toHaveCount(0);
  } finally {
    await other.close();
  }
});

test('AUTH-09: an account whose password predates the 8-character minimum still signs in', async ({ page }) => {
  const email = `${randomUUID()}@example.test`;
  const created = await admin().auth.admin.createUser({ email, password: 'correct-horse-battery', email_confirm: true });
  expect(created.error).toBeNull();
  // Set a 6-character password the way it was stored before the minimum changed.
  // The stack under test: an isolated copy (SUPABASE_WORKDIR) when one is set, never another agent's database.
  const workdir = process.env.SUPABASE_WORKDIR ?? join(__dirname, '../../..');
  const project = /project_id = "([^"]+)"/.exec(readFileSync(join(workdir, 'supabase/config.toml'), 'utf8'))![1];
  execFileSync('docker', ['exec', `supabase_db_${project}`, 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-c',
    `update auth.users set encrypted_password = crypt('abc123', gen_salt('bf')) where id = '${created.data.user!.id}'`]);
  await stubGps(page, 'forbid');
  await page.goto('/');
  await signIn(page, email, 'abc123');
  await expect(page.getByRole('heading', { name: 'Choose a name' })).toBeVisible();
});

// Fixed native screens: on the reference iPhones (real sizes and safe areas) no
// authentication or onboarding screen scrolls; a small display still scrolls so every
// action stays reachable.
async function expectFixed(page: Page) {
  const scroll = page.getByTestId('entry-scroll').filter({ visible: true }).last();
  await expect.poll(() => scroll.evaluate((el) => ({ fits: el.scrollHeight <= el.clientHeight + 1, locked: getComputedStyle(el).overflowY === 'hidden' })))
    .toEqual({ fits: true, locked: true });
}

for (const [name, phone] of Object.entries(iPhones)) {
  test(`Entry layout: authentication and onboarding screens do not scroll on ${name}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: phone.width, height: phone.height });
    await emulateSafeArea(page, phone);
    await stubGps(page, 'forbid');
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Sign in with email' })).toBeVisible();
    await expectFixed(page);
    await page.getByRole('button', { name: 'Sign in with email' }).click();
    await expect(page.getByRole('heading', { name: 'Sign in', exact: true })).toBeVisible();
    await expectFixed(page);
    await page.getByRole('button', { name: 'Forgot password?' }).click();
    await expect(page.getByRole('heading', { name: 'Forgot password?' })).toBeVisible();
    await expectFixed(page);
    await page.goto('/new-password');
    await expect(page.getByRole('heading', { name: 'New password' })).toBeVisible();
    await expectFixed(page);
    await page.goto('/register');
    const email = `${randomUUID()}@example.test`;
    await page.getByLabel('Email', { exact: true }).filter({ visible: true }).last().fill(email);
    await page.getByLabel('Password', { exact: true }).filter({ visible: true }).last().fill('correct-horse-battery');
    await expectFixed(page);
    await page.getByRole('button', { name: 'Create account', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Verify email' })).toBeVisible();
    await expectFixed(page);
    await page.getByLabel('Code from your email', { exact: true }).filter({ visible: true }).last().fill(await mailboxCode(email, 'Verify your Wayborn account'));
    await page.getByRole('button', { name: 'Verify email' }).click();
    await expect(page.getByRole('heading', { name: 'Choose a name' })).toBeVisible();
    await expectFixed(page);
    await skipUsername(page);
    await expect(page.getByRole('heading', { name: 'How do you travel?' })).toBeVisible();
    await expectFixed(page);
    await skipSpecialization(page);
    await expect(page.getByRole('heading', { name: 'Find yourself on the map' })).toBeVisible();
    await expectFixed(page);
    await page.getByRole('button', { name: 'Not now', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Where do you play?' })).toBeVisible();
    await page.getByTestId('onboarding-area-continue').click();
    await expect(page.getByRole('heading', { name: 'Lift the fog' })).toBeVisible();
    await expectFixed(page);
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Make your mark' })).toBeVisible();
    await expectFixed(page);

    // A small display: the same screen scrolls instead of cutting off its action.
    await page.setViewportSize({ width: 320, height: 480 });
    const scroll = page.getByTestId('entry-scroll').filter({ visible: true }).last();
    await expect.poll(() => scroll.evaluate((el) => getComputedStyle(el).overflowY)).not.toBe('hidden');
    await page.getByRole('button', { name: 'Enter the world' }).scrollIntoViewIfNeeded();
    await page.getByRole('button', { name: 'Enter the world' }).click();
    await expect(page.getByRole('tab', { name: 'Map', exact: true })).toBeVisible();
  });
}

test('AUTH-11: a new player who postpones location reaches the Map without any location request', async ({ page }) => {
  await stubGps(page, 'forbid');
  await registerOnly(page);
  await finishOnboarding(page);
  await expect(page.getByRole('tab', { name: 'Map', exact: true })).toBeVisible();
  expect(await probes(page)).toBeUndefined();
});

test('SPECIALIZATION-04: a new player chooses a specialization that preselects the first adventure', async ({ page }) => {
  await stubGps(page, 'forbid');
  const { email } = await registerOnly(page);
  await skipUsername(page);
  const screen = page.getByTestId('onboarding-specialization');
  await expect(screen.getByRole('heading', { name: 'How do you travel?' })).toBeVisible();
  await expect(screen.getByRole('heading', { name: 'Set up, step 2 of 4' })).toBeVisible();
  await expect(screen.getByRole('radio', { name: /^Walker/ })).toBeChecked();
  await expect(screen.getByRole('button', { name: 'Continue as Walker' })).toBeVisible();
  await screen.getByRole('radio', { name: /^Cyclist/ }).click();
  await screen.getByRole('radio', { name: /^Runner/ }).click();
  await expect(screen.getByRole('radio', { name: /^Runner/ })).toBeChecked();
  await expect(screen.getByRole('radio', { name: /^Walker/ })).not.toBeChecked();
  await screen.getByRole('button', { name: 'Continue as Runner' }).click();
  await expect(page.getByRole('heading', { name: 'Find yourself on the map' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Set up, step 3 of 4' })).toBeVisible();
  await page.getByRole('button', { name: 'Not now', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Where do you play?' })).toBeVisible();
  // design/journeys S17: step 4 uses the same setup header as steps 1 to 3.
  await expect(page.getByRole('heading', { name: 'Set up, step 4 of 4' })).toBeVisible();
  await page.getByTestId('onboarding-area-continue').click();
  await page.getByRole('button', { name: 'Skip intro' }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByTestId('mode-option-run')).toBeChecked();
  await expect.poll(async () => {
    const users = await admin().auth.admin.listUsers({ perPage: 1000 });
    return users.data.users.find((u) => u.email === email)?.user_metadata.wayborn_specialization?.value;
  }).toBe('runner');
});

test('SPECIALIZATION-04: a player who onboarded before M3 is never asked again', async ({ page }) => {
  await stubGps(page, 'forbid');
  const email = `${randomUUID()}@example.test`;
  const password = randomUUID();
  const created = await admin().auth.admin.createUser({
    email, password, email_confirm: true,
    user_metadata: { wayborn_onboarding: { version: 1, location: 'done', intro: 'done' } },
  });
  expect(created.error).toBeNull();
  await page.goto('/');
  await signIn(page, email, password);
  await expect(page.getByRole('tab', { name: 'Map', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'How do you travel?' })).toHaveCount(0);
  // Settings is where an existing player changes it.
  await page.getByRole('tab', { name: 'Profile', exact: true }).click();
  await page.getByTestId('profile-screen').getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('button', { name: /Specialization/ })).toBeVisible();
});
