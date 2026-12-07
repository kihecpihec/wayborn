# Specification changes required on dev

Status: **partly applied on 7 December 2026** by the design integration PR (decision D17,
change record `docs/specifications/changes/0020-design-system-decisions.json`):

- Applied to the catalog: §1 (NAV, STARTUP, AUTH-08), §2 rules and AUTH-09/10, §3 (TERRITORY,
  PRIVACY), §4 and §6 (CAPTURE rules and CAPTURE-05), §5 and the §10 fog row (FOG rule, FOG-04/05,
  PROGRESS-03/04), §9 (PROFILE rule), the §10 NAV rows (NAV-06/07, banner, terminology rule).
- Applied in prose: `docs/m2-fog-layer.md`, `docs/09-product-experience.md` step 3, the M2 work plan.
- Not applied (implementation PRs): `supabase/config.toml` and client password length, resend UI,
  `_layout.tsx` native tabs and `package.json`, the map renderer, copy renames, STORE-01 wording,
  the SYNC-04 sample-cap notice, and the display-name migration.
- Everything listed under *To define* is still open.

Original status: proposed, not applied. Prepared on 7 December 2026 from the design reconciliation against
`origin/dev` at `4561766`, and updated the same day with the confirmed product decisions
(`DESIGN_GUIDELINES.md` §9). Nothing on `dev` was modified.

Each change must go through the normal reviewed specification PR:
- a contract change record in `docs/specifications/changes/`;
- an updated `features.json`, and a decision-register entry where noted;
- executable acceptance cases.

No existing assertion may be weakened.

Every section has two parts:
- **Confirmed:** decided. The rule can be written into the specification now.
- **To define:** an implementation detail that still needs a recorded rule or value. Do not invent it
  in code or UI copy.

## 1. Mandatory authentication

**Confirmed:**
- Authentication is required before the Map or any gameplay. There is no guest browsing.
- A returning player with a valid session skips login.
- A new player completes onboarding before reaching the Map.

| Where on dev | Current text | Required change |
| --- | --- | --- |
| `features.json` NAV rules | "Open into Map after bounded branded loading; browsing is available before account/permission prompts." and "Require authentication to record durable rewarded activities, not to browse." | Replace both: without a valid session the app opens to account entry; with one it opens the Map; a new player finishes onboarding first. No route renders the Map or a tab signed out. |
| `features.json` STARTUP rule 3 | "first-time account/location requests are contextual" | Only location is contextual. Account entry comes first. |
| `features.json` MAP rule | "Show labeled preview without a valid permitted fix." | Keep, scoped to signed-in players. |
| `docs/09-product-experience.md` step 3 | "First use asks for permissions and account access contextually." | Account access happens before the Map. Permissions remain contextual. |
| AUTH-04 | Account entry before gameplay and location | No change. |
| New scenario | — | Given a new account without a username or specialization, when sign-in completes, then onboarding resumes at the first missing step before the Map. Given a valid saved session, when the app starts, then the Map opens without account entry. |

**To define:** what happens to onboarding state started on one device and finished on another.

## 2. Passwords, verification codes and resend

**Confirmed:**
- Passwords have at least 8 characters.
- Sign-up verification and password reset use 6-digit email codes (already on dev). Recovery has two
  steps: email, then code plus new password.
- Codes can be resent, with a visible cooldown and server rate limiting.

| Where on dev | Required change |
| --- | --- |
| `supabase/config.toml` | `minimum_password_length` from 6 to 8, for both local and hosted projects. |
| `src/AccountGate.tsx`, `src/auth.ts` | Client validation and the "Choose a stronger password" path match 8 characters. A "Resend code" action in verify and reset modes calls `auth.resend` (signup) or repeats `resetPasswordForEmail`, disabled during the cooldown with a countdown. |
| `features.json` AUTH | Name the flow explicitly: 8-character minimum, 6-digit codes valid 1 hour, two-step recovery, and resend with cooldown. |
| New AUTH scenarios | A password shorter than 8 characters is rejected with a useful message. A resend during the cooldown is blocked. A resend after the cooldown sends a new code. The rate limit shows "Too many attempts…", and saved walks are kept. A wrong or expired code shows its message. |

**To define:**
- the exact cooldown length (the design shows 0:42 illustratively);
- the maximum resends per hour and per day;
- whether a new code invalidates the previous one;
- the hosted email-provider sending limits (Resend);
- any password complexity beyond length.

## 3. Territory visibility and owner identity (D15)

**Confirmed:**
- Undiscovered areas hide territories and their owners.
- Visible territories show their current owner's in-game display name, never a Google or real name or
  an email address.
- A valid closed loop reveals the enclosed territory.
- An overlapping capture transfers only the overlap.

| Where on dev | Current text | Required change |
| --- | --- | --- |
| `features.json` TERRITORY rules | "Use anonymous ownership by default and explicit identity visibility." | Territory and owner are visible only inside the viewer's revealed map (discovered plus capture-revealed cells), with the owner's display name. |
| TERRITORY-01 | "show anonymous territory" in an unexplored viewport | Show no territory, owner or outline there. For a partly revealed zone, show only the revealed part and its owner, never its full size or shape. |
| PRIVACY rule 2 and PRIVACY-01 | Anonymous projection outside fog | Revealed-area projection with display names. Add a two-user test proving that territory outside the viewer's revealed area is never returned. |
| CAPTURE interior rule | Older wording | A valid closed loop captures and permanently reveals the enclosed area to the capturer (D15 rules 2 and 8). |
| New NOTIFY scenario | — | A territory-loss event names the new owner's display name and shows only the changed zone inside the loser's revealed map. |

**To define:** the public update cadence and viewport limits for the territory projection (D04 / D15
open point).

## 4. Capture XP and recapture

**Confirmed:**
- Discovery XP and capture XP are separate ledger reasons.
- Recapturing territory the player already owns awards no additional capture XP.
- A capture reveals ground but never awards discovery XP. Walking that ground later can still award its
  one-time discovery XP.

| Where on dev | Required change |
| --- | --- |
| XP / CAPTURE rules (M4) | Capture XP only for area newly transferred to the player. |
| New XP scenarios | Closing a loop around your own zone changes nothing and adds no capture ledger row. A loop around your own zone plus new ground pays capture XP for the new ground only. |

**To define:** capture XP per area, caps and stealing rules such as cooldowns and protection (D14, D15).

## 5. Discovery measurement and rendering

**Confirmed:**
- Discovery is shown as both area and places (H3 cells), whichever is more meaningful in context.
- Discovery clears the fog to reveal the actual pixel-art terrain. H3 resolution 11 remains the
  geography.
- Capture-revealed terrain looks the same as terrain revealed by movement. The mechanics stay separate.

| Where on dev | Required change |
| --- | --- |
| `docs/m2-fog-layer.md` and the map renderer | Replace "confirmed cells have a solid gold treatment; provisional cells have a dashed navy outline and a lighter fill" with: revealed cells remove the fog and show the basemap unchanged. Provisional (pending) reveal may be marked subtly, for example with a dashed edge or slight fog residue, but must never cover the terrain. Capture-revealed cells use the same treatment. |
| FOG rules | Revealed = discovered ∪ capture-revealed; one visual. "Discovered" means physically walked. |
| PROGRESS / PROFILE | Expose both discovered area and discovered place count so UI can choose. Use the server's cell count; area derives from H3 cell areas. |
| XP (`xp-rules-v1`, D07) | No rule change. Add a UI case: the level bar fills by (total − level start) ÷ (next level start − level start) and never includes pending XP. |

**Decided 7 Dec 2026 (DESIGN_GUIDELINES §9, decisions 14 and 15):**
- Provisional (pending) reveal: the terrain is shown unchanged with a thin dashed ink outline around the pending
  ground (2 px, dash 4 on 4 off). Confirmed ground has no outline. Rejected pending ground returns to fog.
- Area display: round to the nearest 100 m². Below 10,000 m² show square metres ("8,600 m²"); otherwise
  hectares with one decimal ("1.3 ha"). Zero new places shows "No new ground this time". Add these as UI cases
  (for example 2,150 m² → "2,200 m²", 9,960 m² → "1.0 ha", 12,900 m² → "1.3 ha").

**To define:** which surfaces use area and which use places, beyond the examples in the guidelines.

## 6. First-capture explanation

**Confirmed:** the first capture shows a short visual explanation of territory ownership, permanent
discovery and competitive ownership changes. The design is MAP-24 (`cXicS`).

| Where on dev | Required change |
| --- | --- |
| CAPTURE / TERRITORY (M4) | Add a one-time, per-account explanation at the first valid capture, persisted server-side so it is not repeated on another device. |
| New scenario | Given an account that has never captured, when its first valid loop closes, then the explanation is shown once and dismissing it changes no capture state. |

**To define:**
- trigger timing: at loop closure, before or after server confirmation. D15 rule 10 says before the
  first capture.
- final copy and localisation.

## 7. Navigation

**Confirmed:** platform-native tabs, with fallbacks for unsupported platform versions.

| Where on dev | Required change |
| --- | --- |
| `src/app/_layout.tsx` | Replace the JavaScript `Tabs` (light bar, hidden icons) with `NativeTabs` from `expo-router/native-tabs`. Use SF Symbols on iOS and Material Symbols on Android, tinted navy and gold. |
| `package.json` (dependency owner, one owner per milestone) | Add `expo-symbols`, plus `expo-glass-effect` if glass chrome is adopted. Requires a development build. |
| NAV rules | Five native tabs, visible and usable while an adventure is recording or paused (§10). |

**To define:**
- the minimum supported iOS and Android versions;
- the fallback styling below iOS 26;
- the Android predictive-back setting;
- confirmation of the symbol names.

## 8. Specialization label

**Confirmed:** Walker, Runner and Cyclist, used consistently. Dev's SPECIALIZATION and D13 already say
Cyclist; the design ENT-05 now matches.

**Required change:** none on dev, apart from a check that UI strings use "Cyclist". Activity modes stay
Walk, Run, Cycle.

## 9. Usernames (in-game display names)

**Confirmed:** usernames are unique, changeable and moderated in-game display names. They are the name
shown on territory.

| Where on dev | Required change |
| --- | --- |
| Migration (`profiles`) | Add `display_name` with a case-insensitive unique index. The column is writable only through a validated server path. |
| PROFILE-02 and a new PROFILE / ONBOARDING scenario | Creating and changing a display name is validated server-side. Uniqueness conflicts and moderation rejections have distinct messages. A change updates every visible territory label without changing ownership. |
| Moderation | A server-side check before a name becomes visible, plus a path to replace a name later found inappropriate. |

**To define:**
- allowed characters and length (the old design text "3 to 20 characters, letters, numbers and
  underscores" was a proposal and has been removed);
- case and Unicode normalisation;
- reserved and blocked words;
- the moderation provider or policy and appeal process;
- change frequency or cooldown, and whether previous names are shown or reserved;
- how names are handled on account deletion.

## 10. M2 design package (added 7 December 2026)

The M2 frames on page 04b (`M2-DESIGN-PACKAGE.md`) assume the following. Nothing on dev was changed.

**Confirmed by existing specifications:** discovery-only M2 with no capture, coins or social features; walking
only; persistence before acknowledgement; terminal rejections keep samples until discarded; retryable
`clock_ahead`; confirmed results replace estimates.

| Where on dev | Required change |
| --- | --- |
| `docs/m2-fog-layer.md`, map renderer | As §5: revealed cells clear the fog and show the basemap unchanged. Pending cells add only a thin dashed edge. Rejected pending cells return to fog. No gold cell fill and no legend for gold cells. |
| NAV rules (confirmed 7 Dec 2026) | Native tabs stay visible and usable while an adventure is recording or paused. Switching tabs never pauses, finishes or discards it. Recording state (location subscription, active-time clock, sample writer, provisional discovery) lives in the session provider, not the Map route. Features in other tabs follow their own milestones. |
| NAV banner (docs/09) | On every non-Map tab, show a persistent banner above the tab bar while an adventure is recording or paused, with status, live active time, distance and a control returning to the Map tab in the same state. Use the `NativeTabs` bottom accessory where available, otherwise a pinned view. |
| New NAV scenarios | Given a recording adventure, when the player switches to Activity, Guild, Goals and Profile and back, then recording never paused, accepted samples kept counting, the banner showed live time and distance, and the Map shows the same adventure. Given a paused adventure, when the player switches tabs, then it stays paused with unchanged totals until Resume. Given any adventure, when the player switches tabs, no finish or discard happens without the explicit confirmation. |
| NAV-03 (existing) | Unchanged; extend it to the recording state with the scenario above. |
| STORE-01 / Activity (decided 7 Dec 2026) | Recovery is also offered on the Map after launch (M2-14) with two actions only: **Finish and save** (primary: stores the adventure as finished and queues it for sync, then shows M2-06) and **Discard** (destructive confirmation). No Continue in M2. Dev's Activity "Keep this walk" maps to Finish and save. Scenario: given an interrupted draft after relaunch, when the player chooses Finish and save, then the adventure is finished with totals up to the last accepted sample and queued once; the time away adds nothing. |
| LIFE-01 / mode (decided 7 Dec 2026) | M2 has no mode sheet: Start adventure begins a Walk directly, requests location if needed and shows the GPS search (M2-11). Mode selection (M2-02) is built in M3 with running and cycling rules (D13). |
| SYNC-04 | Player-facing notice when an adventure is split at the sample cap (`M2 / Map notice · sample-cap`). |
| UI copy (decided 7 Dec 2026, audit A-18) | Player-facing activity term is **Adventure**; **Walk** is the activity type. Rename dev copy: "Start walk" → "Start adventure", "Finish walk" → "Finish adventure", "Keep this walk" → "Finish and save", "Discard this walk" → "Discard adventure…", "Walk interrupted…" → "Adventure interrupted…", and syncCopy's "walk" → "adventure". Type labels stay "Walk" ("Walk · Today, 18:20", "Recording · Walk"). Contracts keep *expedition*. |

**To define:** the banner fallback below iOS 26 and on Android if the bottom accessory is unavailable; the
pending-outline styling for the standard (non-pixel) basemap.
