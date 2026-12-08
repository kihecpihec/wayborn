import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { expect, test, type Page } from '@playwright/test';
import { finishOnboarding, mailboxCode, register, registerOnly, signIn } from './accountFixture';
import { stubGps } from './gps';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = () => createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, options);
const anon = () => createClient(url, key, options);

const tabs = (page: Page) => page.getByRole('tab');
const probes = (page: Page) => page.evaluate(() => (window as unknown as { gpsProbes?: number }).gpsProbes);

async function messagesTo(email: string, subject: string) {
  const inbox = await (await fetch('http://127.0.0.1:54324/api/v1/messages')).json();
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
  await expect(page.getByLabel('Email', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Allow location access' })).toHaveCount(0);
  await expect(page.getByText('Recording walk', { exact: true })).toHaveCount(0);
  expect(await probes(page)).toBeUndefined();
});

test('AUTH-09: a 7-character password is refused on registration and reset; 8 characters proceed', async ({ page }) => {
  // The server enforces the same minimum (supabase/config.toml), whatever the client does.
  const direct = await anon().auth.signUp({ email: `${randomUUID()}@example.test`, password: '1234567' });
  expect(direct.error?.code).toBe('weak_password');

  const email = `${randomUUID()}@example.test`;
  await page.goto('/');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill('1234567');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Use 8 or more characters');
  await expect(page.getByRole('heading', { name: 'Begin your story' })).toBeVisible();
  await page.waitForTimeout(1500);
  expect(await messagesTo(email, 'Verify your Wayborn account')).toBe(0);

  await page.getByLabel('Password', { exact: true }).fill('12345678');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Check your inbox' })).toBeVisible();
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  expect((await mailboxCode(email, 'Verify your Wayborn account')).length).toBe(6);

  // Reset: a confirmed account asks for a new password.
  const reset = `${randomUUID()}@example.test`;
  expect((await admin().auth.admin.createUser({ email: reset, password: 'correct-horse-battery', email_confirm: true })).error).toBeNull();
  await page.goto('/');
  await page.getByRole('button', { name: 'Sign in with email', exact: true }).click();
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await page.getByLabel('Email', { exact: true }).fill(reset);
  await page.getByRole('button', { name: 'Send reset code' }).click();
  await page.getByLabel('Code from your email', { exact: true }).fill(await mailboxCode(reset, 'Reset your Wayborn password'));
  await page.getByLabel('New password', { exact: true }).fill('7654321');
  await page.getByRole('button', { name: 'Reset password' }).click();
  await expect(page.getByRole('alert')).toHaveText('Use 8 or more characters');
  await expect(page.getByRole('heading', { name: 'New password' })).toBeVisible();
  expect((await anon().auth.signInWithPassword({ email: reset, password: 'correct-horse-battery' })).error).toBeNull();

  await page.getByLabel('New password', { exact: true }).fill('87654321');
  await page.getByRole('button', { name: 'Reset password' }).click();
  await expect(page.getByRole('alert')).toHaveText('Password updated. Sign in with your new password.');
  expect((await anon().auth.signInWithPassword({ email: reset, password: '87654321' })).error).toBeNull();
});

test('AUTH-10: resend waits for a visible cooldown, then sends; the rate limit says so and keeps walks', async ({ page }) => {
  await page.clock.install();
  const email = `${randomUUID()}@example.test`;
  await page.goto('/');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill('correct-horse-battery');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Check your inbox' })).toBeVisible();
  await mailboxCode(email, 'Verify your Wayborn account');

  const resend = page.getByRole('button', { name: /^Resend code/ });
  await expect(resend).toHaveText('Resend code in 1:00');
  await expect(resend).toBeDisabled();
  await page.clock.fastForward(30_000);
  await expect(resend).toHaveText('Resend code in 0:30');
  await expect(resend).toBeDisabled();
  expect(await messagesTo(email, 'Verify your Wayborn account')).toBe(1);

  await page.clock.fastForward(31_000);
  await expect(resend).toHaveText('Resend code');
  // The local server's own per-address interval is 1 s of real time (config.toml).
  await page.waitForTimeout(1500);
  await resend.click();
  await expect(page.getByRole('alert')).toHaveText('We sent a new code.');
  await expect(resend).toHaveText('Resend code in 1:00');
  await expect.poll(() => messagesTo(email, 'Verify your Wayborn account'), { timeout: 15000 }).toBe(2);

  // Beyond the server's limit: the server's own wait is shown and nothing is lost.
  await page.route('**/auth/v1/resend**', (route) => route.fulfill({
    status: 429,
    contentType: 'application/json',
    body: JSON.stringify({ code: 429, error_code: 'over_email_send_rate_limit', msg: 'For security purposes, you can only request this after 37 seconds.' }),
  }));
  await page.clock.fastForward(61_000);
  await resend.click();
  await expect(page.getByRole('alert')).toHaveText('Too many attempts. Wait a few minutes and try again. Walks saved on this device are kept.');
  await expect(resend).toHaveText('Resend code in 0:37');
  await expect(resend).toBeDisabled();
  await page.unroute('**/auth/v1/resend**');

  // The newest code verifies the account.
  const inbox = await (await fetch('http://127.0.0.1:54324/api/v1/messages')).json();
  const newest = inbox.messages.find((m: { Subject: string; To: { Address: string }[] }) =>
    m.Subject === 'Verify your Wayborn account' && m.To.some((r) => r.Address === email));
  const content = await (await fetch('http://127.0.0.1:54324/api/v1/message/' + newest.ID)).json();
  await page.getByLabel('Code from your email', { exact: true }).fill(content.Text.match(/\b\d{6}\b/)[0]);
  await page.getByRole('button', { name: 'Verify email' }).click();
  await expect(page.getByRole('heading', { name: 'Walk the world, privately.' })).toBeVisible();
});

test('AUTH-11: onboarding comes before the tabs, resumes after a restart and never returns once finished', async ({ page }) => {
  await stubGps(page, 'walk');
  const { email, password } = await registerOnly(page);

  // ENT-06 before any tab, and nothing asked of the location service yet.
  await expect(page.getByRole('heading', { name: 'Walk the world, privately.' })).toBeVisible();
  await expect(tabs(page)).toHaveCount(0);
  expect(await probes(page)).toBeUndefined();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Walk the world, privately.' })).toBeVisible();
  expect(await probes(page)).toBeUndefined();

  // Allow asks for permission only: one probe, no walk.
  await page.getByRole('button', { name: 'Allow location access' }).click();
  await expect(page.getByRole('heading', { name: 'Lift the fog.' })).toBeVisible();
  expect(await probes(page)).toBe(1);
  await expect(tabs(page)).toHaveCount(0);

  // Reopening resumes at the intro, not at the location step.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Lift the fog.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Allow location access' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your world awaits.' })).toBeVisible();
  // M2 has no display name or specialization, so the design's "Trailkeeper · Walker" chip is absent.
  await expect(page.getByText(/Walker/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Enter the world' }).click();
  await expect(page.getByRole('tab', { name: 'Map', exact: true })).toBeVisible();
  await expect(page.getByText('Recording walk', { exact: true })).toHaveCount(0);

  // Finished onboarding never returns: not after a restart, not after signing in again.
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Map', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Profile', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await signIn(page, email, password);
  await expect(page.getByRole('tab', { name: 'Map', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Walk the world, privately.' })).toHaveCount(0);
  expect(await probes(page)).toBeUndefined();
});

test('AUTH-11: a new player who postpones location reaches the Map without any location request', async ({ page }) => {
  await stubGps(page, 'forbid');
  await registerOnly(page);
  await finishOnboarding(page);
  await expect(page.getByRole('tab', { name: 'Map', exact: true })).toBeVisible();
  expect(await probes(page)).toBeUndefined();
});
