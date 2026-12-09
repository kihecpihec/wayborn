import { cellToBoundary, cellToLatLng, gridDisk, latLngToCell } from 'h3-js';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { register } from './accountFixture';
import { stubGps } from './gps';
import { home, map } from './adventure';

type Probe = {
  at(lat: number, lng: number): string | null;
  pixel(x: number, y: number): number[];
  point(lat: number, lng: number): [number, number];
  edges(): [number, number, number, number][];
  basemapFilter(): string;
  redraws(): number;
};
const mapFrame = (page: Page) => page.frames().find((f) => f.url() === 'about:srcdoc') as Frame;
const probe = <T,>(page: Page, fn: (p: Probe, arg: any) => T, arg?: unknown) =>
  mapFrame(page).evaluate(([source, a]) => new Function('p', 'a', `return (${source})(p, a)`)((window as any).wbFog, a), [fn.toString(), arg] as const) as Promise<T>;

// Ground next to the Ljubljana preview: one confirmed cell, one pending neighbour, fog further out.
const confirmedCell = latLngToCell(46.0514, 14.506, 11);
const pendingCell = gridDisk(confirmedCell, 1).find((c) => c !== confirmedCell)!;
const fogPoint: [number, number] = [46.0514 + 0.0022, 14.506];
const ink = [0x16, 0x24, 0x3e];
const fogColours = [[0xe4, 0xed, 0xf7], [0xc3, 0xd4, 0xea], [0x9d, 0xb3, 0xd0]];
const near = (a: number[], b: number[]) => a.slice(0, 3).every((v, i) => Math.abs(v - b[i]) <= 3);

async function expectFogRendering(page: Page) {
  const [cLat, cLng] = cellToLatLng(confirmedCell);
  const [pLat, pLng] = cellToLatLng(pendingCell);
  await expect.poll(() => probe(page, (p, a) => p.at(a[0], a[1]), [cLat, cLng])).toBe('confirmed');
  await expect.poll(() => probe(page, (p, a) => p.at(a[0], a[1]), [pLat, pLng])).toBe('pending');
  expect(await probe(page, (p, a) => p.at(a[0], a[1]), fogPoint)).toMatch(/^fog-/);
  // Revealed ground (confirmed and pending): the fog canvas is fully transparent, no fill.
  for (const [lat, lng] of [[cLat, cLng], [pLat, pLng]]) {
    const [x, y] = await probe(page, (p, a) => p.point(a[0], a[1]), [lat, lng]);
    expect((await probe(page, (p, a) => p.pixel(a[0], a[1]), [x, y]))[3]).toBe(0);
  }
  // Undiscovered ground: opaque fog in one of the three fog colours.
  const [fx, fy] = await probe(page, (p, a) => p.point(a[0], a[1]), fogPoint);
  const fogPixel = await probe(page, (p, a) => p.pixel(a[0], a[1]), [fx, fy]);
  expect(fogPixel[3]).toBe(255);
  expect(fogColours.some((c) => near(fogPixel, c))).toBe(true);
  // The dashed ink edge exists and belongs to the pending cell only; the confirmed cell has none.
  const edges = await probe(page, (p) => p.edges());
  expect(edges.length).toBeGreaterThan(0);
  const [cx, cy] = await probe(page, (p, a) => p.point(a[0], a[1]), [cLat, cLng]);
  const [px, py] = await probe(page, (p, a) => p.point(a[0], a[1]), [pLat, pLng]);
  for (const [x0, y0, x1, y1] of edges) {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    expect(Math.hypot(mx - px, my - py)).toBeLessThan(Math.hypot(mx - cx, my - cy));
  }
  // The first 4 px of a dash are ink (2 px wide, 4 on 4 off).
  const [x0, y0, x1, y1] = edges[0];
  const len = Math.hypot(x1 - x0, y1 - y0);
  const dash = await probe(page, (p, a) => p.pixel(a[0], a[1]), [x0 + ((x1 - x0) / len) * 2, y0 + ((y1 - y0) / len) * 2]);
  expect(near(dash, ink)).toBe(true);
  // The basemap is not tinted or desaturated, and attribution stays visible.
  expect(await probe(page, (p) => p.basemapFilter())).toBe('none|none');
  await expect(map(page).locator('.leaflet-control-attribution')).toContainText('OpenStreetMap contributors');
  await expect(map(page).locator('.leaflet-control-attribution')).toBeVisible();
}

test('FOG-04: revealed ground shows unchanged terrain, only pending ground is outlined, fog elsewhere, in both styles', async ({ page }) => {
  await stubGps(page, 'forbid');
  await register(page);
  await expect.poll(() => mapFrame(page)?.evaluate(() => !!(window as any).wbFog?.at)).toBe(true);
  await expect(home(page).getByRole('button', { name: 'Start adventure', exact: true })).toBeVisible();
  // The renderer receives the DiscoveryView the session builds (confirmed and pending rings).
  // This account has none, so the test supplies one and keeps the app from replacing it.
  await mapFrame(page).evaluate((discovery) => {
    const w = window as any;
    const update = w.updateWayborn;
    update({ type: 'wayborn-discovery', discovery });
    w.updateWayborn = (data: { type: string }) => data?.type !== 'wayborn-discovery' && update(data);
  }, { confirmed: [cellToBoundary(confirmedCell)], provisional: [cellToBoundary(pendingCell)] });
  await expectFogRendering(page);
  // Standard style: same fog, reveal and outline.
  await home(page).getByTestId('map-style').click();
  await expect(home(page).getByTestId('map-style')).toHaveAccessibleName(/standard\. Switch to pixel/);
  await expectFogRendering(page);
});

test('FOG-04: panning moves the drawn fog with the map and redraws it only near its margin', async ({ page }) => {
  await stubGps(page, 'forbid');
  await register(page);
  await expect.poll(() => mapFrame(page)?.evaluate(() => !!(window as any).wbFog?.at)).toBe(true);
  await mapFrame(page).evaluate((discovery) => {
    const w = window as any;
    const update = w.updateWayborn;
    update({ type: 'wayborn-discovery', discovery });
    w.updateWayborn = (data: { type: string }) => data?.type !== 'wayborn-discovery' && update(data);
  }, { confirmed: [cellToBoundary(confirmedCell)], provisional: [cellToBoundary(pendingCell)] });
  await expectFogRendering(page);
  const box = (await page.getByTestId('map-screen').boundingBox())!;
  const drag = async (dx: number, dy: number) => {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy, { steps: 10 });
    await page.mouse.up();
    // Leaflet keeps gliding after the release (inertia); measure once the map has stopped.
    let last = '';
    await expect.poll(async () => {
      const now = JSON.stringify(await probe(page, (p, a) => p.point(a[0], a[1]), fogPoint));
      const still = now === last;
      last = now;
      return still;
    }, { intervals: [150] }).toBe(true);
  };
  // A short pan (2 grid squares) stays inside the drawn margin: no redraw, fog still in place.
  const before = await probe(page, (p) => p.redraws());
  await drag(24, -24);
  expect(await probe(page, (p) => p.redraws())).toBe(before);
  await expectFogRendering(page);
  // A long pan leaves it: the fog is redrawn and the same ground keeps the same state.
  await drag(-140, 120);
  await expect.poll(() => probe(page, (p) => p.redraws())).toBeGreaterThan(before);
  await expectFogRendering(page);
});
