import type { Page } from '@playwright/test';

/**
 * Test-only: gives the development web build an iPhone's safe-area insets
 * (src/entry/TestSafeArea.tsx). Expo Router's web root otherwise reports zero insets.
 */
export async function emulateSafeArea(page: Page, insets: { top: number; bottom: number }) {
  await page.addInitScript(({ top, bottom }) => {
    (window as unknown as { __waybornTestSafeArea: object }).__waybornTestSafeArea = { top, bottom, left: 0, right: 0 };
  }, insets);
}

/** Portrait iPhones the app is designed for (points and safe areas). */
export const iPhones = {
  'iPhone 14': { width: 390, height: 844, top: 47, bottom: 34 },
  'iPhone 15': { width: 393, height: 852, top: 59, bottom: 34 },
  'iPhone 16 Pro': { width: 402, height: 874, top: 62, bottom: 34 },
} as const;

/** Keeps the root layout on its startup screen, a development-build test hook (TestSafeArea.tsx). */
export async function holdStartup(page: Page) {
  await page.addInitScript(() => Object.assign(window, { __waybornHoldStartup: true }));
}
