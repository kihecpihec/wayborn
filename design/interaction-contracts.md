# Interaction contracts

Status: previous application screens are draft wireframes, not approved implementation
references. These contracts remain draft interaction intent. The rejected first profile
exploration is documented in PROFILE-EXPLORATION.md (archive page 15); canonical screens are on
`wayborn.pen` pages 04 to 11.

## Navigation

Five persistent destinations: Map, Activity, Guild, Goals, Profile, as platform-native
tabs with a system fallback on unsupported OS versions (confirmed decision 8). The app opens to
account entry without a valid session; there is no guest browsing. Selected icons
and labels use gold plus a semantic selected state. All targets must be at least
48 logical pixels. Settings/shop/inbox are secondary destinations. Back restores
previous camera, filters and activity state. Deep links first restore active work.
The route strings in the manifest are proposals; current App.tsx has no route shell.
The external walkthrough demonstrates screen order, not native Pencil hotspots.

## Shared components

| Component | Variants / behavior |
| --- | --- |
| Hero Badge | Avatar, level, confirmed XP. Pending XP never fills confirmed bar. Opens profile. |
| Float Button | Layers, recenter, inbox. 48-pixel target; camera does not grant progress. |
| Adventure CTA / Action Primary | Idle, pressed, disabled, busy and retry required in implementation; only one dominant action. Busy blocks duplicate submissions. |
| Owner Tag | Mine, guild, rival; text and emblem distinguish color. Never shown through fog. |
| Mode Tile | Idle/selected. Single selection; preference preselects only the next adventure. |
| Reward Row | Discovery, capture, goal; estimated/confirmed/rejected. Separate reward reasons. |
| Stat Block / Live Stat | Distance, active time, elapsed time and area with explicit units. |
| Navigation Primary | Five destinations; selected icon and label; 84-pixel reference includes lower safe region. |
| List Navigation Row | 64-pixel row, text and disclosure; destructive items require confirmation. |
| Contextual Sheet | Mode, territory, result, recovery. Dismiss returns to exact prior state. Scrolling and expansion required for large text. |

## Recording and synchronization

Map → mode → prerequisites → valid fix → active. The player is always signed in
(confirmed decision A); location is requested contextually at the first start. Pause/resume, signal loss and restart create new segments.
Pause and Finish are separate controls. Finish opens confirmation with Cancel;
commit local draft/outbox before showing a saved summary. Save failure keeps the
adventure open. Offline is not a GPS failure; unavailable tiles do not stop storage.
Sync uses the original account/activity ID. Pending, accepted and rejected results
stay visually distinct. A lost response is checked rather than rewarded again.
Mode is immutable after start. Switching means finishing and starting another.

## Capture and rewards

Gold line = accepted movement. Gaps remain visually disconnected. Preview enclosed
area is provisional. Valid closure reveals interior and transfers only overlapping
ownership. Invalid/self-crossing/gapped routes explain zero capture without inventing
rewards. Capture celebration may appear locally but must say pending until confirmed.
Results retain historical geometry after later takeover/reset. Discovery XP and
capture XP remain distinct, with server-confirmed totals replacing estimates.
Recapturing ground you already own earns no capture XP. Revealed ground looks the same
whether it was walked or captured: the fog clears to pixel-art terrain, never to coloured
cells. The first valid capture shows the one-time MAP-24 explanation of ownership, permanent
discovery and overlap takeovers. Discovery is reported as area and as places (H3 cells).

## Accounts

Passwords have at least 8 characters. Verification and reset use 6-digit email codes
that can be resent after a visible cooldown, with server rate limiting. Usernames are
unique, changeable and moderated in-game display names; their validation rules are not
yet defined and must not be invented in UI copy.

## Social, guild and economy

Activity is private by default. Share only confirmed sanitized territory thumbnails;
never raw track endpoints. Revoked access removes cached media. Blocking/reporting
are distinct actions. Guild permission roles and movement specialization are separate.
Competition eligibility is snapshotted; preference/guild changes cannot rewrite earned
scores. Wallet uses confirmed coins only. Purchase has one stable idempotency key;
unknown status is checked before retrying. Goals claim once per published window.
Season reset retains lifetime discovery, XP, inventory and historical cards.

## Accessibility and motion

Pixelify Sans for short headings; Nunito for explanatory text. Do not use pixel text
for long legal/privacy copy. Color is always paired with labels/icons. Respect OS text
size and safe insets; expand/scroll sheets instead of clipping. Form screens need
keyboard-aware scrolling, focus order, persistent labels and inline validation.
Reference frames show default-scale light layouts, not accessibility certification.
Proposed motion: 160–220 ms sheet entry, 400 ms stepped reveal after validated capture,
600 ms XP count-up after confirmation. Reduced motion uses instant state changes;
no reward depends on an animation finishing. Native permission dialogs are OS-owned.

## Review gates

Before implementation approval: resolve auth method, D03/D04 conflicts, owner identity
visibility and D14 balance. Before release: large-text layouts, contrast, screen-reader
navigation, poor GPS, lock/restart, offline finish/retry, account switching, purchase
response loss, season cutoffs and deletion retention evidence. These are not claimed
as passed by the visual atlas.
