# Settings and account (native direction)

Page **11 Settings & Account** in `wayborn.pen` (page 22 before the 7 Dec 2026 consolidation). Seven screens and sheets; 2x exports in
`exports/settings-account/`. Follows `DESIGN_GUIDELINES.md`. Nothing was tested on a device.

| ID | Screen | Node |
| --- | --- | --- |
| SET-01 | Settings | FrxIO |
| SET-02 | Account | yxxCj |
| SET-04 | Map & display | eAzaC |
| SET-05 | Notifications | nrsE0 |
| SET-06 | Privacy and location | t6n926 |
| SET-08 | Sign out (sheet) | bcfBn |
| SET-09 | Delete account (sheet) | fOKqN |

IDs reuse the matching SET drafts; the superseded drafts are archived in `archive/wayborn-explorations.pen`, page 14. SET-03 (appearance) is folded into
SET-04; SET-07 (privacy) into SET-06. SET-10 to SET-14 stay as state references.

## Supported by the specifications
- Map: pixel and standard styles keep attribution (MAP-03); style and camera never change position or
  rewards (MAP-01). Territory filters mine, guild, others (TERRITORY).
- Notifications: preferences, quiet hours and grouping are required; the inbox stays the source of
  events and push never repeats game effects (NOTIFY).
- Privacy: activity private by default with explicit audience (FEED); blocking (FRIENDS); location used
  only through the start flow and denial allows browsing (LIFE, ACCESS); screen-lock recording is a
  separate later permission (BACKGROUND).
- Sign out: local work is partitioned by account and resumes only for the same account (ISOLATION).
- Deletion clears private data and the local queue; server references follow a deliberate policy (DELETE).
- Username is the unique, changeable, moderated in-game display name (confirmed decision 9); validation rules,
  moderation policy and change limits are to define (PROFILE).

## Proposals (marked in the designs)
Adding a password to a Google-only account (Google linking by verified email is implemented on dev, AUTH-07, and SET-02 says so since 7 Dec 2026), signed-in devices and remote sign out,
hiding owner names, distance units, per-category alert choices and quiet-hour schedule UI, request and
search controls, data export, the typed deletion confirmation and re-authentication, retention timing
(D12), and the version label.

## Not designed yet
Username edit, specialization picker, blocked players list, change password, deletion requested,
permission denied states, notification permission off at system level, offline.
