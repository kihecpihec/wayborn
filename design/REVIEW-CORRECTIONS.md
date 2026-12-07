# Corrections recorded for the final review

Approved designs are preserved as they are. Apply these corrections during the final review pass.

**Status (7 Dec 2026 reconciliation, see `SPEC-RECONCILIATION.md`):** the mockup parts of §1, §2 and §3 are
applied in `wayborn.pen`. The design-document parts are applied. The repository specification parts are
listed in `DEV-SPEC-CHANGES.md` and are not applied on dev. The 2× exports were regenerated on 7 Dec 2026.

## 1. Visible territory ownership uses the in-game display name
Confirmed gameplay rule (README, "Gameplay authority"): undiscovered areas hide territories and owners;
**visible territories identify their current owner** by in-game display name.
- SOC-02 Territory loss details (`wayborn.pen` page 10 Social & Notifications, node DxlrG): replace "Another explorer · Name shown only if
  they make it public" with the owner's in-game display name and their public profile link.
- SOC-13 inbox copy and `SOCIAL-NOTIFICATIONS.md` should say the same; remove the "identity visibility"
  proposal wording for territory ownership.
- Owners of territory still hidden by fog stay hidden. Routes and live positions are still never shown.
- Note: repository PRIVACY/TERRITORY specifications and docs/09 still describe anonymous public cells by
  default. Reconcile those contracts before implementing owner visibility.

## 2. Adventure planning actions are proposals
No specification supports planning or targeting an adventure.
- SOC-02 "Plan an adventure here" (page 10) must be labelled a proposal, or replaced with "Show on map"
  as the primary action.
- Any similar call to action elsewhere ("Start adventure" from goal details is a plain start and is fine)
  must not imply route planning.

## 3. Authentication is mandatory; guest browsing is superseded
Confirmed product decision, 7 December 2026: authentication is mandatory. Unauthenticated users cannot
access the World Map or any gameplay, and guest browsing is no longer supported. Returning users with a
valid authenticated session bypass sign-in; new users complete onboarding before reaching the map. The
rule is recorded in `DESIGN_GUIDELINES.md` §7 and in `FINAL_DESIGN_AUDIT.md` (A-35, A-42).

The approved artwork stays as it is. Correct the following in a later pass; do not implement the
superseded behaviour in the meantime.

Mockups (`wayborn.pen`, page 05 Authentication & Onboarding unless noted):
- ENT-01 Welcome (Be2Ru): remove "Explore the map first".
- ENT-02 Sign in (uQLzt): remove "Explore the map first".
- ENT-06 Location permissions (Y83ppM): "Not now · browse the map first" must not lead to the map
  without an account. The secondary action becomes plain "Not now". The player is already
  authenticated, so the map opens without location, and location is requested at Start adventure.
- ENT-11 Intro 3 (fRaRs) and the onboarding flow: the Map is reached only after authentication and
  onboarding. Superseded drafts ENT-07 to ENT-11 and MAP-18 "Browse preview" (archived in `archive/wayborn-explorations.pen`, pages 07 and 08) are
  historical only.

Design documents:
- `AUTH-ONBOARDING.md`: "Browsing never requires an account or a permission prompt; sign in is
  contextual" and the flow line "Welcome (…, Explore the map first)" are superseded.
- `screen-manifest.json` / `flows.json`: the Onboarding flow must start at authentication. Any route or
  flow that reaches MAP-01 signed out is superseded.

Repository specifications (on `dev`; correct them through a reviewed specification PR, not here):
- AUTH-04 already matches the decision: account entry before any gameplay or location request.
- NAV rules "browsing is available before account/permission prompts" and "Require authentication to
  record durable rewarded activities, not to browse" conflict and are superseded.
- STARTUP "first-time account/location requests are contextual" must be read as: the account comes
  first, and only location is contextual.
- `docs/09-product-experience.md` step 3 "First use asks for permissions and account access
  contextually" conflicts for the account part.
- The MAP rule "Show labeled preview without a valid permitted fix" stays valid only for signed-in
  players.
