# Wayborn Map Home

After sign-in, the Expo app opens to a Ljubljana preview on iOS, Android, and web. Browse, switch between pixel and standard tiles, or recenter the preview. Tap **Start adventure**, choose Walk, Run or Cycle and wait for a valid fix. Pause or finish from the map. Native builds save account-owned drafts and pending walks in SQLite; browser walks are held in memory for the current session.

## Run

Use Node **22.13+** (the included `.nvmrc` selects 22.23.2):

```sh
cd prototype/map  # from the repository root
nvm use
npm ci
npm run web
```

Open the URL printed by Expo. The preview shell opens immediately. While pixel tiles render, standard tiles can fill the map first. If neither source produces a drawable tile within three seconds, use **Retry map** after checking your connection.

For a phone, run `npm start`, then open with an Expo Go version supporting SDK 58. Alternatively use `npm run ios` / `npm run android` with an installed simulator/emulator. A native development build can be created using `npx expo run:ios` or `npx expo run:android` if Expo Go on your device has a different SDK version. Native builds require the appropriate Xcode/Android toolchain.

For an iPhone that cannot reach Metro over Wi-Fi, run `npm run start:iphone` from this directory and scan the QR code. This starts the Expo Go tunnel on port 8092.

Map opens first. Activity shows your journal and friends’ shared summaries. During an adventure,
open Activity and return to Map to verify that switching tabs preserves tracking and pause state.
On a simulator use the OS location controls and a synthetic route such as
[the Ljubljana fixture](fixtures/ljubljana-walk.gpx). Panning never records movement.

## Map

[Leaflet 1.9.4](https://leafletjs.com/) renders standard [OpenStreetMap](https://www.openstreetmap.org/copyright) raster tiles, with visible attribution. Web uses an iframe; native uses `react-native-webview`. Leaflet is bundled with the app. Tiles require internet. A slow tile request does not delay the player marker. Map loading failures display an inline message. Offline maps are unavailable. Native clients upload private recorded samples in authenticated chunks for server validation. Confirmed summaries follow the account’s Activity sharing preference. Tile requests reveal the viewed map area to the tile provider. Follow the [OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/) if expanding beyond this low-traffic demo.

### Pixel world

The map opens in **pixel mode** (toggle with the **Pixel / Map** button beside the target button). From zoom 16 up, `src/map/pixelRenderer.ts` turns [OpenFreeMap](https://openfreemap.org) vector tiles into pixel art, one 256 px Leaflet tile at a time.

1. **Data source.** OpenFreeMap (free, no key; [OpenMapTiles](https://openmaptiles.org) schema, Mapbox Vector Tile format). The tile URL template and max zoom come from the TileJSON at `https://tiles.openfreemap.org/planet` (cached 6 h in IndexedDB, re-read if a tile 404s). Tiles stop at zoom 14, so zooms 16–19 reuse z14 tiles: their geometry is scaled and clipped per display tile. A small hand-written MVT decoder lives in the renderer string, so there are no new dependencies and the same code runs in Node tests and the worker.
2. **Classify.** `water`/`waterway` → water; `landcover` grass/wood/farmland/sand/wetland; `landuse` residential → yard, commercial/retail/industrial (and schools etc.) → lot, pitches; `park` → grass; `transportation` motorway…tertiary → road, minor/service → street, path/track → path, pedestrian → paving, rail/transit → rail, bridges outlined, tunnels skipped; `building` with `render_height`. OpenMapTiles merges buildings into multipolygons, which are split back into one building per exterior ring.
3. **Draw per tile.** An `L.GridLayer` creates one canvas per tile. A tile draws the 3×3-screen-px art grid (anchored to the world, ~85×85 art px) from its source tile plus every neighbouring source tile within a 24-art-pixel margin, so kerbs, banks, shadows, extrusions and trees that cross edges match exactly; hash noise is world-anchored. Objects are drawn by every tile their pixels reach, owned (counted) by the tile holding their foot point, sorted by foot. Tests draw 2×2 blocks separately and as one area at zooms 16–19 and compare every pixel.
4. **Worker.** Decoding and drawing run in a Web Worker built from a Blob of the renderer + engine (`src/map/tileEngine.ts`), started before Leaflet initialization so TileJSON and IndexedDB can load concurrently. Pixels come back as a transferable buffer. If Workers fail, the same engine runs on the main thread.
5. **Caching.** Drawn tiles: memory LRU of 300. Raw source tiles: IndexedDB keyed `RENDER_VERSION/z/x/y`, capped at 64 MB (source tiles and detail cells) (least recently used evicted); bumping `RENDER_VERSION` in `pixelRenderer.ts` makes old entries unreachable and they are purged on open. Failed fetches are retried with backoff (300 ms, 600 ms, 1.2 s, then the tile job retries up to 10 s apart), never cached, and never aborted by panning or GPS fixes. The normal OSM raster tile stays underneath until a pixel tile arrives, and below zoom 16.
6. **Detail layer.** The tiles lack individually mapped trees, small paths and a lot of land use, so those come from OpenStreetMap through [Overpass](https://wiki.openstreetmap.org/wiki/Overpass_API), one z16 cell at a time (`natural=tree`, footways/paths/steps/cycleways/tracks/pedestrian ways, gardens, orchards, pitches, parking, squares, piers and other land use; no sidewalks or crossings). Tiles are always drawn at once from the vector tiles; missing cells are fetched in the background (2 at a time, hedged across two servers, `overpass-api.de` and `overpass.private.coffee`, retried with backoff) and cached prepared in IndexedDB. When all cells a tile needs are on hand it is redrawn with them (about 5 ms). A busy or failing Overpass only delays the extras, never the map. From zoom 17 the OSM paths replace the tile paths; at zoom 16 the tile paths stay.
7. **Not too cluttered.** Mapped trees are thinned to one per world-anchored cell (7–11 art px, by zoom) and skipped on water, roads and rails; scattered park/wood trees stay out of their way. Zoomed out, sheds and tiny annexes are dropped (zoom 16 below 10 art px², zoom 17 below 3) and house outlines take the roof's dark shade instead of black at zoom 16.
8. **Prefetch.** One ring of tiles around the view (vector tiles only; their detail is fetched when they scroll in), plus 3 tiles ahead along the heading of the last GPS fixes (`path`), with their detail cells. The renderer supports a ground-then-objects two-pass draw (`TWO_PASS` in `mapDocument.ts`); measured gain was ~15 ms for a screenful, so it is off.

The status chip indicates when the pixel view is loading or when the zoom level is too low for pixel tiles. Attribution: © OpenMapTiles © OpenStreetMap contributors · OpenFreeMap. Individually mapped trees and some small paths/land-use are not in the tiles; trees are scattered in parks and woods instead.

Location handling follows [Expo Location](https://docs.expo.dev/versions/latest/sdk/location/); the native map uses [Expo WebView](https://docs.expo.dev/versions/latest/sdk/webview/).

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run build:web
npx expo export --platform ios --platform android --output-dir dist-native
```

Tests cover OpenMapTiles classification, decoding a real tile (`fixtures/ljubljana-14-8852-5825.pbf`), z14→z17 rescaling, seamless tile edges, the OSM detail layer (classifier, query, seam-free tiles with detail, tree thinning, path replacement), cache keys/version invalidation/size cap, fills, thin lines, palette-only output and world-anchored rendering, as well as coordinate validation, walking distance, GPS jitter/accuracy, teleports, and pause, resume, finish and starting another adventure. Bundle export verifies compilation; real-device permissions and outdoor GPS need physical device testing. No native simulator is available in the current workspace environment.

## Walk storage integration

Migration 001 in `src/storage/walkStorage.ts` defines SQLite tables for account-owned walks,
ordered samples with segment IDs, and a completion outbox. A completion row removes
a walk from the draft query and adds it to the outbox in one statement. The storage
adapter takes the authenticated account ID and an open SQLite connection. Run the
migration once when opening that connection, before starting reads or writes.

The on-disk acceptance test uses Node SQLite and checks reopen, cross-account
access, a failed completion write and a retried finish. The native UI opens SQLite before permitting recording. The (app) route group supplies the signed-in
user ID, and Activity offers explicit keep/discard recovery for interrupted drafts.
Finish pauses recording and waits for all sample writes plus the outbox insert before
showing a completed walk. Failed writes remain retryable in the same session; after
process termination only the durable prefix can be recovered. Database writes are
serialized across accounts so discard transactions cannot absorb recording writes.
The browser reports in-memory recording. On native builds, the sync worker sends
pending adventures for the signed-in account and pulls confirmed history. Results
from another device appear in the journal without creating an upload. Check
restart and recovery on a physical phone before release.

## M0 screen-lock test build

The `location-test` EAS profile creates a separate development app named
Wayborn Location Test with background location enabled. It is used to collect
M0 feasibility evidence. Its screen stores update counts and timestamps locally.
The ordinary Expo Go start command continues to open the foreground app.

After linking an EAS project and registering the iPhone for internal distribution:

```sh
npx eas-cli@latest build --platform ios --profile location-test
EXPO_PUBLIC_LOCATION_SPIKE=1 npx expo start --dev-client --tunnel
```

Install the signed build using its EAS link. Start the test outdoors, lock and walk
for two minutes, unlock, then stop. Record total/background updates, errors, last
fix time, device model and exact iOS version in the validation record.

## Hosted accounts and email

Copy the public `EXPO_PUBLIC_SUPABASE_URL` and
`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the `development` profile in `eas.json`
into an ignored `.env` when running Metro against the hosted backend. Restart Metro
after changing them. EAS uses those public values for the development build.
SMTP credentials belong only in Supabase, never in the app environment.

See [authentication email setup](../../docs/auth-email-setup.md) for DNS, SMTP,
templates and the explicit hosted two-account check. Local acceptance/UI tests
always use the local Supabase backend and its test mailbox.

The SDK-compatible `expo-crypto` module generates recording UUIDs on native builds;
it avoids relying on a browser-only `globalThis.crypto` implementation. Rebuild the
native development client after adding the module. JavaScript bundle exports do
not validate device permissions, secure session storage or SQLite recovery.

### Local M2 submission and sync

From the repository root, start the local backend and apply pending migrations (do not
reset a shared local database):

```sh
npx --yes supabase@2.122.1 start -x studio,storage-api,imgproxy,realtime,logflare,vector,supavisor
npx --yes supabase@2.122.1 migration up --local
npx --yes supabase@2.122.1 functions serve --no-verify-jwt
```

The function validates bearer tokens with Supabase Auth itself and returns the M2 error
contract, including `session_expired`. Never deploy it without its handler authentication.
The app uses its existing public Supabase URL/key and obtains a current token for the
recording account before every request. Browser builds have no durable walk database and
do not submit walks. On a phone, the Supabase URL must be reachable from the device.
Migrations and the `expeditions` function must be deployed together before hosted sync works;
this branch has not deployed them. No service credential belongs in the app environment.

`npm test` requires the local function and database, `psql` on PATH, and Playwright Chromium
(`npx playwright install chromium`). The acceptance adapters run each database suite once
and share a browser run. Run a focused database suite with
`node --import tsx --test acceptance/competition.suite.ts` from the app directory.
Use a disposable local project because the tests create users and change competition settings. See [integration evidence](../../docs/testing/m2-edge-sync-integration.md)
for current coverage and remaining phone/hosted gates.
