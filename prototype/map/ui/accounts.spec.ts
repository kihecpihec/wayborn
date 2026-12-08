import { register, mailboxCode } from './accountFixture';
import { test, expect } from '@playwright/test';

test('AUTH-04: direct links require sign-in', async ({ page }) => {
  for (const path of ['/', '/activity', '/profile']) {
    await page.goto(path);
    // Account entry opens on Welcome (ENT-01): Google and email sign-in, nothing else.
    await expect(page.getByRole('button', {name:'Continue with Google', exact:true})).toBeVisible();
    await expect(page.getByRole('button', {name:'Sign in with email', exact:true})).toBeVisible();
    await expect(page.getByRole('tab')).toHaveCount(0);
  }
});

test('AUTH-01: verified account restores and sees only its own profile', async ({ page, browser }) => {
  const first = await register(page);
  await page.reload();
  await expect(page.getByRole('tab',{name:'Map',exact:true})).toBeVisible();
  const second = await browser.newPage();
  try {
    await register(second);
    for (const current of [page,second]) {
      const session = await current.evaluate(() => {
        const key = Object.keys(localStorage).find(k=>k.endsWith('-auth-token'))!;
        return JSON.parse(localStorage.getItem(key)!);
      });
      const response = await fetch(process.env.EXPO_PUBLIC_SUPABASE_URL + '/rest/v1/profiles?select=id',{
        headers:{apikey:process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,Authorization:'Bearer '+session.access_token},
      });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual([{id:session.user.id}]);
      if (current === page) expect(session.user.email).toBe(first.email);
    }
  } finally {await second.close();}
});
test('AUTH-03: recover account using emailed code', async ({ page }) => {
  const {email,password} = await register(page);
  await page.getByRole('tab',{name:'Profile'}).click();
  await page.getByRole('button',{name:'Sign out'}).click();
  await page.getByRole('button',{name:'Forgot password?'}).click();
  await expect(page.getByRole('heading', { name: 'Forgot password?' })).toBeVisible();
  await page.getByLabel('Email',{exact:true}).filter({ visible: true }).last().fill(email);
  await page.getByRole('button',{name:'Send reset code'}).click();
  await expect(page.getByRole('heading', { name: 'New password' })).toBeVisible();
  await page.getByLabel('Code from your email',{exact:true}).filter({ visible: true }).last().fill(await mailboxCode(email,'Reset your Wayborn password'));
  await page.getByLabel('New password',{exact:true}).filter({ visible: true }).last().fill(password+'new');
  await page.getByRole('button',{name:'Reset password'}).click();
  await page.getByLabel('Password',{exact:true}).filter({ visible: true }).last().fill(password);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText(/incorrect/i);
  await page.getByLabel('Password',{exact:true}).filter({ visible: true }).last().fill(password+'new');
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page.getByRole('tab',{name:'Map',exact:true})).toBeVisible();
});

test('AUTH-06: a cancelled or failed Google sign-in keeps the player signed out with a message', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button',{name:'Continue with Google'})).toBeVisible();
  const locationRequests: string[] = [];
  page.on('request', r => { if (/geolocation|location/i.test(r.url())) locationRequests.push(r.url()); });
  const cases: [string, RegExp][] = [
    ['?error=access_denied&error_description=User+denied+access', /cancelled/i],
    ['?error=server_error&error_description=boom', /try again/i],
    ['', /try again/i],
  ];
  for (const [query, message] of cases) {
    await page.goto('/auth/callback' + query);
    await expect(page.getByRole('alert')).toContainText(message);
    await expect(page.getByRole('button',{name:'Sign in', exact:true})).toBeVisible();
    await expect(page.getByRole('tab')).toHaveCount(0);
    expect(await page.evaluate(() => Object.keys(localStorage).some(k => k.endsWith('-auth-token')))).toBe(false);
  }
  expect(locationRequests).toEqual([]);
});
