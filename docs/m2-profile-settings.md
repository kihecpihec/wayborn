# M2 Profile and Settings (plan steps 8 and 9)

Status: implemented on branch `t3/m2-profile-settings` and **approved by Ismar on 8 December 2026**
after the iPhone review (visual quality and all four decisions P1 to P4). Steps 8
and 9 of the [UI implementation plan](10-ui-implementation-plan.md), built on the
[UI foundation](ui-foundation.md), [native navigation](native-navigation.md) and the
[World Map and adventure](m2-world-map-adventure.md) work.

Designs: PRF-01 (`S97fui`, page 07) without its M3 to M5 content, and the working subset of
page 11: SET-01 (`FrxIO`), SET-02 (`yxxCj`), SET-04 (`eAzaC`), SET-06 (`t6n926`) and SET-08
(`bcfBn`). PRF-01 has no coin-free design (A-40), and sign-out with pending work has no design
(draft MAP-23). Both use the closest canonical pattern, listed below as deviations.

Not added: coins, cosmetics, Customize avatar, Collection, Achievements and Records,
specialization, display name or username, territory, territory filters, owner names,
notifications, sharing, blocked players, signed-in devices, data export, account deletion
and distance units. They belong to later milestones or are proposals in the designs.

## What changed

| Area | Change | Files |
| --- | --- | --- |
| Profile (PRF-01, M2) | Large title "Profile" with the glass Settings button. "LV n" (Pixelify, gold) with "Confirmed by Wayborn". The XP bar fills from confirmed XP only; finished adventures waiting to sync add a separate dashed estimate segment. Captions read "7,480 / 7,800 XP" and "320 to level 13". The hero card shows the default character on the canonical stage art with three stats: lifetime discovered area, places discovered and adventures completed. Below it are "Distance, confirmed" and, when adventures wait, a "Waiting to sync · 1 adventure · ≈ +60 XP" row that opens Activity. | `src/profile/ProfileScreen.tsx`, `src/profile/profileModel.ts`, `src/ui/Profile.tsx` |
| Profile data | Every confirmed value comes from the account's cached server progress: `sync_progress` totals (XP, level, discovered cells) and `confirmed_result` (count and distance, including adventures from other devices). The estimate uses a new `waitingCells` set in the account walk store, which holds the cells of finished, unsettled adventures only, without drafts, minus confirmed cells, × 10 XP (xp-rules-v1 trial). | `src/storage/accountWalkStore.ts` |
| Profile states | No durable storage or no sync in this build: "Progress isn't available here". Fresh device before its first progress download: "Loading your progress…", or "Waiting for a connection" when offline. Unreadable storage: "Your progress couldn't be read" with Try again. None of these shows level 1 or zero totals as confirmed. | `src/profile/profileModel.ts` |
| Settings (SET-01 subset) | Pushed inside the Profile tab (a nested Stack), so the tabs and the active-adventure banner stay available. Contents: the account card (portrait, email, sign-in method), Map & display, Location, Map data and licences, the red Sign out link and the version. | `src/app/(app)/(tabs)/profile/*`, `src/settings/SettingsScreens.tsx`, `src/navigation/TabScreen.tsx` (`PushedScreen`) |
| Account (SET-02 subset) | Email, sign-in methods (Google Connected / Not connected; Email and password Set / Not set, read from the session's providers and identities), the "Google links automatically by verified email." note and Sign out. | `src/settings/accountIdentity.ts`, `src/settings/useAccountIdentity.ts` |
| Location (SET-06 subset, titled Privacy) | The permission is read without asking (While using, Always, Not allowed, Not asked yet) and read again when the app returns to the foreground. The screen shows "Used only during an adventure you start. Browsing never records.", "Change in system Settings" (`Linking.openSettings`), a warning when precise location is off and a privacy note. (Wording changed and the "Later release" row removed after M3: see [M3](m3-activity-modes.md).) | `src/settings/useLocationAccess.ts` |
| Map & display (SET-04 subset) | Pixel or Standard, with the canonical previews and the world avatar. The choice is saved per account on the device and shared with the Map's layers button, so both always agree (MAP-06). | `src/settings/MapStyle.tsx`, `src/map/MapHome.tsx` |
| Map data and licences (not designed) | OpenStreetMap contributors (ODbL), OpenFreeMap and OpenMapTiles with links, an explanation of both map styles, and the licences of Leaflet, H3, Pixelify Sans, Nunito, React Native and Expo, and the Supabase client. | `src/settings/SettingsScreens.tsx` |
| Sign out (SET-08) | A native form sheet (`/sign-out`, `fitToContents`, like the result sheet). With work not synced yet, two separate notices for this account only: "N finished adventures waiting to sync" (waiting, uploading or retrying) and "N interrupted adventures need recovery" (finish and save or discard them on the Map), then **Sync now, then sign out** (only for finished adventures) (disabled with a reason when offline), **Sign out anyway** and Cancel. Sync now runs a pass, re-reads storage and signs out only when nothing is left; otherwise it says so and keeps the sheet. With only interrupted adventures: **Recover on the Map**, **Sign out anyway** and Cancel. With nothing waiting: a single Sign out. While an adventure is waiting for a fix, recording or paused, the sheet does not offer sign-out and links to the Map instead. Signing out deletes and submits nothing: the account-keyed providers unmount, and the same account finds its queue again (ISOLATION). | `src/profile/SignOutSheet.tsx`, `src/profile/signOutModel.ts`, `src/app/(app)/sign-out.tsx` |
| Sync | `useSync().run(reason)` returns the pass's promise, which the sign-out sheet waits for. | `src/SyncProvider.tsx` |
| Design system | `ProfileHeroCard`, `IdentityCard`, `MapStyleOption`, `SheetNotice`, `ListFootnote`, a `valueTone` option on `ListRow`, a trailing `accessory` on `LargeTitleHeader`, and the `profileLevel`, `sheetTitle` and `footnote` type styles. New artwork copied unchanged from `design/assets`: `profile-stage.png` (cosmetics/stage-wardrobe), `map-style-pixel.png` (map-explorer) and `map-style-standard.png` (settings/standard-preview). The showcase has Profile and Sign out sections. | `src/ui/*`, `assets/ui/*` |

No dependency, migration, storage schema, rules or server change. Recording stays in
`WalkSessionProvider` above the tabs.

## Specification changes (change record 0023)

- PROGRESS: one rule; PROGRESS-05 (Profile values) and PROGRESS-06 (unknown-progress
  states). PROGRESS-04 gains a storage-backed handler.
- ISOLATION: two rules; ISOLATION-03 (unsynced work on sign-out) and ISOLATION-04 (no
  sign-out during an adventure).
- NAV: one rule; NAV-08 (Settings pages, nothing from later milestones).
- MAP: one rule; MAP-06 (saved map style).

Handlers: PROGRESS-04, PROGRESS-05 and ISOLATION-03 record adventures through the production
reducer and recorder into a real SQLite file, apply progress pages through `syncStorage`
and read the production account walk store (`acceptance/exerciseProfile.ts`).
PROGRESS-06 and ISOLATION-04 run the model cases and a browser case. NAV-08 and MAP-06 are
browser cases (`ui/profile.spec.ts`). The existing browser sign-out steps now go through
Settings (`signOutFromProfile` in `ui/accountFixture.ts`).

## Decisions (approved by Ismar in the iPhone review, 8 December 2026)

| # | Decision | Why |
| --- | --- | --- |
| P1 | No sign-out while an adventure waits for a fix, records or is paused. "Go to the Map" instead. | Signing out unmounts the session. The draft would survive as an interrupted adventure, but an accidental end of a live recording is worse than one extra step. |
| P2 | Sync now, then sign out signs out only when nothing is left; otherwise it explains and keeps the sheet. | Never sign out on a partial success the player did not see. |
| P3 | Interrupted (draft) adventures count as unsynced work, but are shown apart from finished adventures waiting to sync: they need recovery (finish and save or discard on the Map) before they can sync, so Sync now does not apply to them. | Requested by Ismar with the approval: a finished adventure only waits for a connection, an interrupted one needs the player. |
| P4 | Map style is saved per account on the device. | SET-04 implies a saved preference. Nothing is sent to the server. |

## Visual comparison

Side-by-side images (design export scaled to 390×844 next to a 390×844 render) are in
[`testing/m2-profile-settings/`](testing/m2-profile-settings/). Profile with progress and the
unsynced and recovery sign-out sheets (`compare-SET-08-sign-out-unsynced.png`, `-recovery.png`, updated after the iPhone review) come from the development showcase, because the browser build has no
storage. Settings, Account, Location, Map & display, Map data and the plain sign-out sheet
are from the running web app. These are **web renders, not device evidence**.

### Visual deviations

| # | Deviation | Reason | Decision needed? |
| --- | --- | --- | --- |
| 1 | Profile title is "Profile" (40 pt) instead of the player name (32 pt), and the coin balance is gone. | No display name in M2 (D15); coins are M5 (A-40). | Design: draw the coin-free M2 profile, or confirm. |
| 2 | "Walker" specialization chip removed; its place on the level row reads "Confirmed by Wayborn". | Specialization is M3. | Confirm copy. |
| 3 | Hero stats: "Places discovered" replaces "Territory held now". No "Equipped · Saved" chip. | Territory is M4, cosmetics M5. The plan asks for area and places (step 8). | Confirm. |
| 4 | Customize avatar, the map avatar tile, the "matches this look" note, the segmented control and Recently collected are gone. They are replaced by a grouped list (Distance, confirmed; Waiting to sync) and a footnote. | M5 content; the list reuses the SET-01 grouped list. | Design: confirm the M2 lower half. |
| 5 | Pending estimate shown as a dashed bar segment plus the "Waiting to sync" row. | PROFILE-01 and PROGRESS-04 require a separately labelled estimate; PRF-01 has none. | No. |
| 6 | Unknown-progress states (unavailable, loading, offline, failed) show the character card without stats and a notice. | Not designed; never show zero as confirmed (PROGRESS-06). | Design: draw the states, or confirm. |
| 7 | Settings: the account card shows the email in Nunito instead of a Pixelify name, plus the sign-in method. Specialization, Notifications, Privacy (sharing), Blocked players, Help and safety, and Terms and privacy policy rows are omitted. "Location" moves to its own Privacy group, and "Map data and licences" is added under About. | No display name; the omitted items are later milestones or have no destination yet (no Help or Terms pages exist). | Product: provide Help, Terms and Privacy policy URLs for M2 exit. |
| 8 | Account: no Username row, no Security section (devices are a proposal), no Delete account. An "email is private" note is added. | D15; A-53; DELETE is planned, not implemented. | Delete account before external beta (DELETE, D12). |
| 9 | Privacy: only the Location section and Screen-lock recording; Sharing and Safety are omitted. The status is drawn in the green, red or neutral tone. | M6 features. | No. |
| 10 | Map & display: only Map style. The On the map territory toggles, Owner names and Units are omitted. | M4 and proposals (A-41, A-54). | No. |
| 11 | Map data and licences has no design. | Plan step 9 asks for attribution and licences. | Design: draw, or confirm the grouped-list pattern. |
| 12 | Sign-out sheet: title "Sign out of Wayborn?" with the email below it, instead of "Sign out of Trailkeeper?". The default character portrait replaces `portrait-me.png`. Extra states: finished and interrupted adventures in separate notices, only interrupted adventures (Recover on the Map, no Sync now), nothing pending (single Sign out), offline (disabled Sync now with a reason), adventure under way (no sign-out; Go to the Map), browser build (adventures not saved). | No display name; only the pending state is drawn. | No (P1 to P3 approved). |
| 13 | Settings screens keep the tab bar visible (pushed inside the Profile tab); the design shows none. | Decision 10: tabs and the active-adventure banner stay usable during an adventure. | No. |
| 14 | Browser only: the sheet is drawn, the tabs are JavaScript tabs and there is no status bar inset. | Platform. | No. |

## Tests and checks (run on this branch, 8 December 2026)

| Check | Result |
| --- | --- |
| `python3 scripts/check_docs.py`, `specifications.py`, `check_baseline.py --base origin/dev`, `test_baseline.py` | Pass |
| `npm run typecheck` | Pass |
| `npm run lint` | 0 errors; 1 existing warning (`sheetCover` in `MapHome.tsx`, unchanged) |
| `npm run test:unit` | 203 of 203 pass |
| `npm run test:acceptance` against the local Supabase with Edge functions served | 114 pass, 87 TODO, 1 fail: **MAP-03**. New and changed cases pass: PROGRESS-04, -05, -06, ISOLATION-03, -04, NAV-04, NAV-08, MAP-06, and AUTH-02, -03 and -11 (sign-out through Settings). |
| `npm run build:web` | Pass |
| After the iPhone review (recovery split): `typecheck`, `lint`, `test:unit` (203 of 203) and the ISOLATION, PROGRESS, NAV-04, NAV-08 and MAP-06 acceptance cases (11 pass, 2 TODO, 0 fail) | Pass; the full suite runs in CI on the PR |

MAP-03 was a pre-existing flaky browser case (root cause, fixed 9 Dec 2026: Leaflet came from unpkg at runtime; it is now inlined, see W8 in [World Map and adventure](m2-world-map-adventure.md)). Its first attribution check waits the default
5 s for the map document, which loads Leaflet over the network. On the unmodified base
commit it failed in 3 of 4 repeated runs, the same as on this branch. MAP-06 hit the same
wait and now allows 20 s for the map to load (6 of 6 repeated runs pass); the assertion
itself is unchanged. FOG-04 failed in one run on both this branch and the base commit, then
passed. The backend cases (API, SYNC, RECONCILE, GEO-01) need the Edge runtime. The shared
local stack had it stopped, which gives a 500 on every request, so the suite was rerun with
`supabase functions serve`.

## iPhone review checklist (test account from the hosted dev project)

1. Profile with no adventures yet on a fresh install: Loading, then LV and totals.
   Offline on a fresh install: Waiting for a connection.
2. Record and finish an adventure offline. Profile shows "Waiting to sync · 1 adventure
   · ≈ +XP" and a dashed bar segment; confirmed numbers unchanged. Go online and the
   numbers update when the server confirms, with no estimate left.
3. Settings: the email and sign-in method are correct. Location shows the real
   permission. "Change in system Settings" opens the app's page, and coming back updates
   the status. Turn Precise Location off and check the warning.
4. Map & display: choose Standard, go to the Map (standard), restart the app (still
   standard). Then use the Map's layers button and check that Settings follows.
5. Map data and licences: the links open in the browser.
6. Sign out with one unsynced adventure: the sheet counts it. Sync now, then sign out
   (online) signs out after the upload. Repeat offline: Sync now is disabled and Sign out
   anyway works. Sign in again: the adventure is still there and syncs.
7. Start an adventure, open Profile > Settings > Sign out: no sign-out offered. Go to the
   Map: recording continued. On iOS 26 the banner stays in the tab bar accessory on the
   Settings pages.
8. VoiceOver on the Profile stats and XP bar; largest Dynamic Type on Settings.

## Device evidence

| Date | Device and build | Scope | Result | Reviewer |
| --- | --- | --- | --- | --- |
| 8 December 2026 | Ismar's iPhone (iOS version not recorded), Expo Go SDK 58 via Expo tunnel, hosted development backend with the reusable pre-verified test account | Profile, Settings, Account, Privacy, Map & display, Map data and the sign-out sheet (checklist above) | Visual quality approved; decisions P1 to P4 approved. Requested change: tell interrupted adventures needing recovery apart from finished adventures waiting to sync (done after the review, covered by ISOLATION-03). | Ismar |

## Remaining limitations

| # | Limitation | Next |
| --- | --- | --- |
| R1 | Device evidence is one iPhone review; the split sign-out notices (added after it) are verified by ISOLATION-03 and the web render, not on the device. No Android evidence. | Check the split notices in the next iPhone review; Android in step 10. |
| R2 | Resolved 9 Dec 2026: until this device has confirmed progress (the same rule as Profile, `confirmedProgressKnown`), the Map's player chip shows "LV –" without an XP bar (VoiceOver: "Level not loaded yet"). Not designed; closest pattern. | Design: confirm the unknown chip. |
| R3 | Distance and adventure counts come from confirmed results cached on this device. A second device shows them after its first progress download (PROGRESS-02). | Covered by PROGRESS-02 integration evidence. |
| R4 | Help, Terms and Privacy policy have no pages, so they are not shown. | Product: provide URLs. |
| R5 | Account deletion (DELETE) is not implemented. | Before external beta (D12). |
| R6 | The map style is stored with `expo-secure-store` (the key-value store the app already ships); it is not secret. | Move it if a general preferences store is added. |
