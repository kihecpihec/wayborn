import type { Page } from '@playwright/test';

// Browser GPS stub: each reading is 10 s and about 11 m after the previous one,
// so the walk logic accepts it as walking. 'walk' sends two readings per watch;
// 'stream' keeps sending one every 700 ms until the watch is cleared. Unexpected
// access can be made to throw, and 'deny' answers the permission probe the way a
// browser does when refused.
// 'silent' grants access but never reports a fix; 'weak' sends two walking readings, then
// readings with 80 m accuracy that the walking rules do not accept. 'controlled' streams like
// 'stream', with the accuracy the test sets through setGpsAccuracy (5 m until then).
export async function stubGps(page: Page, behaviour: 'huge' | 'loop' | 'loops' | 'forbid' | 'walk' | 'stream' | 'deny' | 'silent' | 'weak' | 'controlled' | 'still') {
  await page.addInitScript((mode) => {
    // Readings start at 1970-01-01T00:16:40Z unless a test sets `__gpsTimeBase` first (wall-clock dates on screen).
    const base: number = (window as unknown as { __gpsTimeBase?: number }).__gpsTimeBase ?? 1_000_000;
    let reading = 0;
    let watches = 0;
    const streams = new Map<number, ReturnType<typeof setInterval>>();
    Object.defineProperty(navigator, 'geolocation', { value: {
      watchPosition(success: (p: unknown) => void) {
        if (mode !== 'huge' && mode !== 'loop' && mode !== 'loops' && mode !== 'walk' && mode !== 'stream' && mode !== 'silent' && mode !== 'weak' && mode !== 'controlled' && mode !== 'still') throw new Error('Unexpected GPS watch: ' + mode);
        const send = () => {
          reading += 1;
          const accuracy = (window as unknown as { gpsAccuracy?: number }).gpsAccuracy ?? 5;
          success({ timestamp: base + reading * 10_000, coords: { latitude: 46 + reading * 0.0001, longitude: 14, accuracy, altitude: null, altitudeAccuracy: null, heading: null, speed: null } });
        };
        // expo-location tags events with this id, so each watch needs its own.
        const id = ++watches;
        if (mode === 'silent') return id;
        // A square of 2.1 km sides (over the 4 km² limit), at walking speed in the readings' own time.
        if (mode === 'huge') {
          const metre = 1 / 111_320;
          let step = 0;
          const next = () => {
            if (step > 224) return;
            const side = Math.min(3, Math.floor(step / 56)), along = ((step - side * 56) / 56) * 2100;
            const [x, y] = [[along, 0], [2100, along], [2100 - along, 2100], [0, 2100 - along]][side];
            success({ timestamp: base + step++ * 10_000, coords: { latitude: 46 + y * metre, longitude: 14 + (x * metre) / Math.cos((46 * Math.PI) / 180), accuracy: 5, altitude: null, altitudeAccuracy: null, heading: null, speed: null } });
          };
          setTimeout(next, 50);
          streams.set(id, setInterval(next, 40));
          return id;
        }
        // A square of 120 m, then a second one on its west side. It walks on to the reading in `window.gpsUntil`.
        if (mode === 'loops') {
          const metre = 1 / 111_320, corners = [[0, 0], [120, 0], [120, 120], [0, 120], [0, 0], [-120, 0], [-120, 120], [0, 120]];
          let step = 0;
          const next = () => {
            if (step > 84 || step > ((window as unknown as { gpsUntil?: number }).gpsUntil ?? 0)) return;
            const along = step * 10, side = Math.min(6, Math.floor(along / 120)), rest = (along - side * 120) / 120;
            const x = corners[side][0] + (corners[side + 1][0] - corners[side][0]) * rest, y = corners[side][1] + (corners[side + 1][1] - corners[side][1]) * rest;
            success({ timestamp: base + step++ * 10_000, coords: { latitude: 46 + y * metre, longitude: 14 + (x * metre) / Math.cos((46 * Math.PI) / 180), accuracy: 5, altitude: null, altitudeAccuracy: null, heading: null, speed: null } });
          };
          setTimeout(next, 50);
          streams.set(id, setInterval(next, 60));
          return id;
        }
        // A square of 100 m sides back to the start, one reading per 700 ms, then silence.
        if (mode === 'loop') {
          const metre = 1 / 111_320;
          let step = 0;
          const next = () => {
            if (step > 36) return;
            const side = Math.min(3, Math.floor(step / 9)), along = ((step - side * 9) / 9) * 100;
            const [x, y] = [[along, 0], [100, along], [100 - along, 100], [0, 100 - along]][side];
            success({ timestamp: base + step++ * 10_000, coords: { latitude: 46 + y * metre, longitude: 14 + (x * metre) / Math.cos((46 * Math.PI) / 180), accuracy: 5, altitude: null, altitudeAccuracy: null, heading: null, speed: null } });
          };
          setTimeout(next, 50);
          streams.set(id, setInterval(next, 150));
          return id;
        }
        // The same place again and again: a player standing still.
        if (mode === 'still') {
          const here = () => success({ timestamp: base + ++reading * 1_000, coords: { latitude: 46.5, longitude: 14.5, accuracy: 5, altitude: null, altitudeAccuracy: null, heading: null, speed: null } });
          setTimeout(here, 50);
          streams.set(id, setInterval(here, 700));
          return id;
        }
        if (mode === 'weak') {
          setTimeout(send, 50);
          setTimeout(send, 150);
          setTimeout(() => success({ timestamp: base + 99 * 10_000, coords: { latitude: 46.0005, longitude: 14, accuracy: 80, altitude: null, altitudeAccuracy: null, heading: null, speed: null } }), 600);
          return id;
        }
        if (mode === 'stream' || mode === 'controlled') {
          setTimeout(send, 50);
          streams.set(id, setInterval(send, 700));
          return id;
        }
        setTimeout(send, 50);
        setTimeout(send, 150);
        return id;
      },
      getCurrentPosition(success: (p: unknown) => void, failure?: (e: unknown) => void) {
        if (mode === 'forbid') throw new Error('Unexpected GPS request while browsing');
        const probes = window as unknown as { gpsProbes?: number };
        probes.gpsProbes = (probes.gpsProbes ?? 0) + 1;
        if (mode === 'deny') {
          failure?.({ code: 1, PERMISSION_DENIED: 1, message: 'User denied Geolocation' });
          return;
        }
        // The browser permission probe: grants access without producing a walk fix.
        success({ timestamp: 1, coords: { latitude: 46, longitude: 14, accuracy: 5 } });
      },
      clearWatch(id: number) {
        clearInterval(streams.get(id));
        streams.delete(id);
      },
    } });
  }, behaviour);
}

/** Accuracy of the next 'controlled' readings, in metres (above 50 m the walking rules reject them). */
export async function setGpsAccuracy(page: Page, metres: number) {
  await page.evaluate((m) => { (window as unknown as { gpsAccuracy?: number }).gpsAccuracy = m; }, metres);
}

type Place = { latitude: number; longitude: number; accuracy?: number };
/** A phone reporting its position twice a second in real time, wherever `moveTo` last put it, also after a reload. */
export async function livePosition(page: Page, at: Place) {
  await page.addInitScript((start) => {
    if (window !== window.top) return;
    const watches: ReturnType<typeof setInterval>[] = [];
    const here = () => {
      const place = JSON.parse(sessionStorage.getItem('gps') ?? JSON.stringify(start));
      return { timestamp: Date.now(), coords: { accuracy: 5, ...place, altitude: null, altitudeAccuracy: null, heading: null, speed: null } };
    };
    Object.defineProperty(navigator, 'geolocation', { value: {
      watchPosition(success: (p: unknown) => void) {
        // expo-location expects the ids a browser gives: 1, 2, 3.
        const id = watches.push(setInterval(() => success(here()), 500));
        setTimeout(() => success(here()), 50);
        return id;
      },
      getCurrentPosition: (success: (p: unknown) => void) => setTimeout(() => success(here()), 20),
      clearWatch: (id: number) => clearInterval(watches[id - 1]),
    } });
  }, at);
}
export const moveTo = (page: Page, place: Place) => page.evaluate((value) => sessionStorage.setItem('gps', JSON.stringify(value)), place);
