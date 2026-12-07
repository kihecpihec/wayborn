# Specification reconciliation (7 December 2026)

Status: **complete, awaiting human review.** This pass compared the canonical designs, the audit
(`FINAL_DESIGN_AUDIT.md`) and the review corrections (`REVIEW-CORRECTIONS.md`) with `origin/dev` at
`4561766` (unchanged since the audit). It applied targeted corrections to existing canonical mockups in
`wayborn.pen`. Required spec changes on dev are listed separately in `DEV-SPEC-CHANGES.md`. No new M2
screens were created and no application code was touched.

## Confirmed decisions applied

- Authentication is mandatory, with no guest browsing. A returning player with a valid session skips
  login; new players complete onboarding.
- Undiscovered areas hide territories and their owners. Visible territories show their current
  owner's in-game display name.
- A valid closed loop reveals the enclosed territory, and discovery is permanent.
- Discovery XP and capture XP are separate. Levels follow `xp-rules-v1` (D07): 10 XP per newly
  discovered cell, and level n starts at 50 × n × (n − 1).

## Mockup corrections (canonical screens, node IDs unchanged)

### Authentication (`wayborn.pen` page 05)

| Screen | Change |
| --- | --- |
| ENT-01 Welcome (`Be2Ru`) | Removed "Explore the map first". The board note now states mandatory authentication and the returning-player skip. |
| ENT-02 Sign in (`uQLzt`) | Removed "Explore the map first". The note now reflects the implemented Supabase email/password and Google PKCE with automatic linking. |
| ENT-06 Location (`Y83ppM`) | "Not now · browse the map first" is now "Not now". The note says the player is signed in, the map opens without location, and location is asked again at Start adventure. |
| ENT-16 Verify email (`zxa3n`) | The link flow is replaced by the dev code flow: "Enter the 6-digit code we sent to", a code field (`UOTAs`, the `Native / Text field` component), primary "Verify email", the link row "Resend code in 0:42 · Use a different email", and the spam note now says the code expires in 1 hour. "Open email app" and the separate Resend capsule were removed to make room. |
| ENT-17 Password recovery (`PHK0P`) | "Send reset link" is now "Send reset code"; the subtitle now refers to a 6-digit code. The note describes step 1 of 2. |

### Territory visibility and ownership

| Screen | Change |
| --- | --- |
| MAP-04 Rival territory (`uUbkm`, page 04) | The selection outline was moved beneath the fog layers. It no longer draws the zone's shape over undiscovered ground; the artwork is untouched. "Zone total 4.1 ha" and "You see 78%", which leaked the hidden part's size, are hidden. The single remaining metric reads "3.2 ha · Visible to you". The note now reads "You see only the part inside your revealed map. Close a valid loop to capture everything it encloses." |
| MAP-09 Own territory (`M9404I`) | The note now reads "Revealed to you permanently. Ownership can change hands; what you revealed stays yours." It covers capture reveal as well as walking (D15 rule 9). |
| SOC-02 Territory loss (`DxlrG`, page 10) | "Another explorer · Name shown only if they make it public" is now "Luka M. · Current owner of the taken part", with Luka M.'s existing portrait in place of the anonymous icon. The primary action "Plan an adventure here" (no spec support) is now "Show on map", and the link is now "View Luka M.'s profile" (REVIEW-CORRECTIONS §1–2). |
| SOC-13 Inbox (`YKlyx`) | "Part of River Bend was taken" is now "Luka M. took part of River Bend". |

### XP and level values (illustrative, now consistent with D07)

There is one consistent sample player: **Level 12, 7,480 XP confirmed**. Level 12 spans 6,600 to 7,800 XP,
so the player is 320 XP from level 13, and the level bar shows progress within the level (73%).

| Screen | Before | After |
| --- | --- | --- |
| MAP-03 (`ruNT7`) | +18 XP discovery | +40 XP discovery (4 cells so far) |
| MAP-10 (`eozek`) | ≈ +85 XP discovery | ≈ +60 XP discovery |
| MAP-05 (`TPImf`) | +85 discovery · +205 total · 2,545 / 3,000 | +60 (1.3 ha ≈ 6 res-11 cells) · +180 total · 7,480 / 7,800 confirmed; bar 257/350 confirmed and +53 estimate |
| PRF-01 (`S97fui`) | 2,545 / 3,000 · 455 to level 13 | 7,480 / 7,800 · 320 to level 13; bar 257/350 |
| GOL-01 / GOL-03 (`vEIfo`, `IyBKE`) | 2,545 / 3,000 confirmed | 7,480 / 7,800 confirmed; bar 169/230 |
| GOL-04 (`NmtsA`) | 2,545 → 2,585 / 3,000 · 415 to level 13 | 7,480 → 7,520 / 7,800 · 280 to level 13; bar 233 + 15 |
| ACT-11 (`aKhab`) | +76 discovery (38 places) · +212 total · 2,545 / 3,000 | +100 discovery (10 places ≈ the 2.1 ha new ground on ACT-04) · +236 total · 7,240 / 7,800 after that adventure, 560 to level 13; bar 104 + 61 |
| ACT-04 (`W1DSa`), ACT-01 (`Fy8DV`) | Castle Hill +212 XP | +236 XP (matches ACT-11) |
| ACT-01 Ljubljanica card | +94 XP | +40 XP (open route: discovery only, 0.9 ha ≈ 4 cells) |

Capture XP (+96, ≈ +120), goal XP and coins are unchanged: their rules are still open (D14, D15, D07
economy), and the screens already label them illustrative or estimated.

### Verification

All 19 modified screens were exported at scale 1 before and after the edits and compared visually. The
territory and XP screens render correctly. The two copy lines that wrapped have since been fixed (see below). All edits are in the saved `wayborn.pen`, confirmed by a read-only check of the file
after Pen.dev exited.

## Completed after Pen.dev was restarted

Pen.dev exited during the first part of this pass after autosaving. Once it was reopened and Pencil MCP
reconnected, these steps were completed:

1. Fixed copy fit. The ENT-16 spam note now reads "Can't find it? Check spam. Codes expire in 1 hour."
   The ENT-17 subtitle now reads "We'll email you a 6-digit reset code."
2. Created **ENT-18 · Choose a new password** (`agfs5`, board `oziC5`, page 05). It is a copy of the
   ENT-17 board with the same components: a code field, a `Native / Text field` new-password field, the
   primary "Reset password" button, "Back to sign in" and the safe-work card. The on-screen title reads
   "New password", because the full name wrapped over the subtitle. No password-length rule is shown,
   since that is an open decision.
3. SET-02 Account (`yxxCj`), and the same underlay on SET-08 and SET-09: the sign-in methods note now
   reads "Google links automatically by verified email. A password for Google-only accounts is a
   proposal."
4. Updated the canonical inventory board (page 01, `YWyy5`): ENT-18 row added, 52 screens, and the
   applied corrections are noted per area.
5. Regenerated the 2× exports (780×1688) of all 23 affected screens:
   - auth-onboarding: `Be2Ru`, `uQLzt`, `Y83ppM`, `zxa3n`, `PHK0P`, and the new `agfs5`;
   - world-map-adventure: `uUbkm`, `M9404I`, `ruNT7`, `eozek`, `TPImf`;
   - social-notifications: `DxlrG`, `YKlyx`;
   - settings-account: `yxxCj`, `bcfBn`, `fOKqN`;
   - profile-cosmetics: `S97fui`;
   - goals-rewards: `vEIfo`, `IyBKE`, `NmtsA`;
   - activity-history: `aKhab`, `W1DSa`, `Fy8DV`.

   All were inspected visually.
6. Saved, then verified: 382 component instances with none broken, 79 image references with none
   missing, and no clipped text on ENT-18.

## Audit findings: status after this pass

| Finding | Status | Notes |
| --- | --- | --- |
| A-30 XP and level values | **Resolved** in canonical screens | Archive drafts keep historical values by design. |
| A-31 MAP-04 fog leak | **Resolved** | Outline clipped by fog; leaking metrics hidden. |
| A-32 SOC-02 anonymous owner and planning action | **Resolved** | SOC-13 copy updated too. |
| A-35 / A-42 guest browsing | **Resolved in mockups and design docs** | Dev specs still need the changes in `DEV-SPEC-CHANGES.md` §1. |
| A-57 code-based verification and recovery | **Resolved** | ENT-16 and ENT-17 corrected; ENT-18 created. Resend and password length are decisions. |
| A-36 capture reveal versus discovery | **Partly resolved** | MAP-09 copy fixed. Whether to draw them differently is a decision. |
| A-45 partial-zone owner | **Resolved by decision** | Visible part shows the owner's display name; hidden part shows nothing. |
| A-59 outdated statements | **Mostly resolved** | Auth notes, AUTH-ONBOARDING, SET-02 and SETTINGS-ACCOUNT updated. Remaining items (NATIVE_EXPERIENCE §1, interaction-contracts dimensions) are unchanged. |
| A-33 D15 spec text on dev | **Open, dev change** | `DEV-SPEC-CHANGES.md` §3. |
| A-58 approval metadata | **Partly resolved** | Canonical references are unambiguous since the consolidation; approval fields are unchanged. |
| A-01 to A-05 M2 states and banner | **Designed, awaiting review** | Page 04b, M2-01 to M2-15 (`M2-DESIGN-PACKAGE.md`). Tabs stay visible during adventures (decision 10). Decisions 11 to 15 (direct Walk start, Finish or Discard recovery, Adventure wording, dashed pending outline, area format) applied. |
| A-06 auth error and loading states | **Open** | New states. Messages exist on dev (`authErrors.ts`). |
| A-07 first-capture visibility notice | **Open** | Needs a decision on the notice wording (D15). |
| A-17 / A-46 native tab bar versus dev `Tabs` | **Open, decision** | — |
| A-18 activity terminology | **Decided 7 Dec 2026** | Adventure in UI, Walk as the activity type (decision 13); applied to the M2 frames. |
| A-19 discovery unit | **Decided for display** | 1 place = 1 res-11 cell (about 0.215 ha). Area format: nearest 100 m², m² below 10,000 m², otherwise ha with one decimal (decision 15). |
| A-20 Cycler versus Cyclist | **Open, decision** | Not changed. |
| A-26 handle-style sample names | **Open, P1** | "Luka M." is kept as a display name; the decision says display names are chosen in-game. |
| A-34 discovery render (dev gold cells versus design fog) | **Open, decision** | — |
| A-37 Journal card area label | **Open** | Ljubljanica treated as discovery-only; labels unchanged. |
| A-40 coins in M2-era screens | **Open** | Coin economy is undecided (D07). |
| All other findings | **Unchanged** | See `FINAL_DESIGN_AUDIT.md`. |

## Product decisions: approved 7 December 2026

All nine decisions listed in the previous version of this report were approved and are recorded in
`DESIGN_GUIDELINES.md` §9. Required dev changes, with confirmed rules separated from details still to
define, are in `DEV-SPEC-CHANGES.md`.

| # | Decision | Applied in the designs |
| --- | --- | --- |
| 1 | Walker, Runner and Cyclist | ENT-05 (`Ac1v2`) "Cycler" changed to "Cyclist"; its board note updated. GLD-07 and SOC-03 already said Cyclist. |
| 2 | Minimum password 8 characters | ENT-03 already showed it; ENT-18 (`agfs5`) now shows "Use 8 or more characters". |
| 3 | Resend codes with cooldown and rate limiting | ENT-16 already showed "Resend code in 0:42"; ENT-18 adds "Resend code · Back to sign in". Notes updated. |
| 4 | Discovery as area and places | MAP-05 (`TPImf`) detail line now reads "6 places · permanent · estimate" under "1.3 ha newly discovered". ACT-11, ACT-04, PRF-01 and the goals already used one or the other appropriately. |
| 5 | Fog clears to pixel-art terrain; no gold cells | The canonical maps already render this way. Guidelines and contracts updated; dev renderer change listed. |
| 6 | Capture-revealed ground looks like walked ground | The designs already use one visual. Documented. |
| 7 | First-capture visual explanation | New **MAP-24 · First capture explanation** (`cXicS`, board `Z37LdM`, page 04): a large-detent sheet over the capture moment with three points and "Got it". The title "Your new territory" avoids Pixelify Sans's "fi" ligature, which read as "Arst". |
| 8 | Platform-native tabs with fallbacks | The canonical screens already draw native tabs. Guidelines §2 and `NATIVE_EXPERIENCE.md` record the fallback rule. |
| 9 | Unique, changeable, moderated usernames | ENT-04 (`r8fUk`): the invented "3 to 20 characters…" rule is replaced by "Unique, moderated and changeable later in Settings." SET-02 (`yxxCj`) and its SET-08/09 underlay: "Your username is your unique in-game display name. You can change it; changes are moderated." |

Audit findings closed by these decisions:
- A-17 / A-46: tab bar.
- A-19: discovery unit.
- A-20: Cyclist.
- A-21: username equals display name.
- A-34: discovery rendering, in the design; the dev renderer change is open.
- A-36: capture-revealed versus walked ground.
- A-07 / A-45: first-capture notice and partly visible zones, designed; trigger timing to define.
- A-44: display-name rules, confirmed in principle; details to define.

Exports regenerated (2×, verified): `Ac1v2`, `r8fUk`, `agfs5`, `TPImf`, `cXicS`, `yxxCj`, `bcfBn`,
`fOKqN`. After saving, `wayborn.pen` has 406 component instances with none broken and 79 image
references with none missing.
