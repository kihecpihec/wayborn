# Wayborn development instructions

## Start from a feature ID

For “implement SCOREBOARD” or any named feature, resolve the exact ID in
[features.json](docs/specifications/features.json). Read its linked detail, dependencies,
[current roadmap and evidence](docs/08-development-roadmap.md), [owner approvals](docs/decisions/next.md)
and [ready gate, test commands and done criteria](docs/specifications/delivery.md).
Report unresolved blockers for that ID only. No code on an unapproved, deferred or
contradictory contract. Planned cases are review fixtures until ratified.
Preserve **Native experience. Pixelated world. Effortless interaction.** Read the
[simplification handoff](design/simplicity/HANDOFF.md) and require approved OpenPencil
frames for new surfaces before implementation. Never restore retired chrome or copy.
Use a dedicated dev-based worktree and isolated disposable test stack per agent with
unique database, ports and volumes. Verify local targets before writes. Run focused
checks during iteration and required integration checks through existing CI. Planning
alone uses documentation and contract checks, without the app regression suite.

## Read before implementation

Read `README.md`, `docs/01-project.md`, `02-scenarios.md`,
`03-architecture.md`, and `08-development-roadmap.md` in `docs/`.
Read any narrower AGENTS.md before editing its directory; the Expo-specific
instructions are in `prototype/map/AGENTS.md`.
Use the current code and task acceptance criteria to establish what exists.
Mockups and architecture diagrams describe intent, not completed functionality.

## Working routine

1. Inspect git status, the relevant implementation, tests, and current roadmap dependencies.
2. Pick one roadmap task. State scope, acceptance criteria, owned files, dependencies,
   and the interface needed by the other developer in the issue/PR.
3. Preserve unrelated changes. Use a separate branch/worktree per developer.
4. Implement the smallest complete behavior, including loading, empty, error,
   offline, and recovery states where applicable. Keep demo data out of production flows.
5. Add meaningful regression tests for gameplay, persistence, authorization, and sync.
6. Run applicable checks below; report actual results and untested device behavior.
7. Update affected docs and provide a handoff with changed contracts, migrations,
   test evidence, remaining risks, and next task. Never mark a milestone complete
   based solely on a mocked screen or a successful web build.

## Invariants

- The first alpha is foreground walking; full v1 includes walking/running/cycling with validated native screen-lock support. Follow M0–M9 and the decision register.
- H3 IDs are strings. The demo's approximate grid is not H3 and cannot be reused as H3 data.
- GPS permission is not a valid fix. Pause, backgrounding, bad signal, and jumps
  break segments; never bridge gaps into distance, discoveries, or capture polygons. Standing still
  and isolated bad readings are not gaps. Capture alone may join a short signal loss, or a pause,
  resumed in the same place (see the D05/D18/D22 continuity amendment).
- Panning/centering the map and developer coordinate controls must not grant progress.
- Discovery is personal and permanent; ownership is mutable and separate.
- The server derives identity from authentication and recomputes accepted cells and XP.
  Client previews are provisional. Never trust submitted owners, XP, or user IDs.
- Expedition retries must be idempotent, including after a lost response or concurrent requests.
  Discovery, ownership, rewards, and final status commit atomically.
- Raw tracks and exact live locations are private. Territory is visible only inside the viewer's revealed map and shows the owner's in-game display name and current appearance (D15, amended by D24); activity cards and images require audience authorization. Never expose credentials or coordinates in routine logs.
- Persist pending work before acknowledging completion. Partition local data by account;
  logout or switching users must never send another user's queue.
- Preserve map provider attribution and handle unavailable tiles. Offline recording does
  not imply offline basemaps. Do not silently promise background tracking or offline maps.
- Rules and thresholds need versioning and recorded decisions. Proposed values in the
  project design are not approved production constants.

## Design system and UI work (required for any UI change)

The canonical design is in [`design/`](design/README.md): "Native experience. Pixelated
world." Native navigation, sheets, controls and type around a pixel-art world (map,
fog, avatar, cosmetics, branding). Mockups describe intent, not delivered behavior;
specifications and decisions win when they conflict. Report any conflict, do not resolve it silently.

Before UI work:

1. Read `design/README.md`, `design/DESIGN_GUIDELINES.md` (§9 lists the confirmed
   product decisions, recorded as D17) and the area document for the screen.
2. Find the screen in `design/screen-manifest.json` (or `design/screen-inventory.md`):
   its canonical node, page, 2× export (`design/exports/<area>/<node>.png`) and the
   features it traces to. `canonical: false` means no native design exists yet: do
   not build from the archived draft without asking.
3. Use only the screens for the current milestone. **M2 builds page 04b frames M2-01 and
   M2-03 to M2-15** (`design/M2-DESIGN-PACKAGE.md`). M2-02 is M3. Page 04 (MAP-xx) is
   the M4 capture reference. Pages 07 to 10 are M5 and later. Never build territory,
   owner tags, loop or capture previews, coins, guilds, goals or notifications early.
   Use placeholders for tabs whose milestone has not arrived (M2-15).
4. Never use `design/archive/`, `design/exports/app/`, `prototype.html` or rejected
   profile passes as implementation references.

When implementing:

- Use the shared components on page 03 (native components, auth components, pixel
  world components, M2 discovery components) and build each as one reusable app
  component with variants. Do not redraw chrome per screen.
- Colors, type and spacing come from `design/tokens.json` (exported from the Pencil
  variables). Use semantic roles in code; do not create a second palette. The fonts
  are newer than the export ([decided 24 December 2026](design/places/fonts/README.md)):
  Jersey 20 for display numbers and names, Signika for functional text. Write "≈" only in
  Signika.
- Reuse existing artwork in `design/assets/` and the app's `assets/` (basemap, fog,
  `Avatar / World presence`, icons). Keep nearest-neighbour edges. Do not generate or
  substitute new art without approval. Synthetic names, numbers and coin amounts in
  mockups are illustrative, never seed data or production rules.
- Native platform controls: tabs, sheets with detents, action sheets, SF Symbols or
  Material Symbols. Lucide in the mockups is only a stand-in. Follow the stated haptics
  and Reduce Motion behavior.
- Use the Pencil MCP server (`wayborn.pen`) when available to read exact node values,
  instances and variables. Edit `wayborn.pen` only in a design task, never as part of
  an implementation PR. If Pencil is unavailable, use the manifest, docs and exports.

World Map rules (M2):

- Fog matches the canonical frames. Discovery reveals the actual pixel terrain; never
  draw solid gold or coloured discovery cells. Pending discovery has only a thin dashed
  outline (2 px, 4 on 4 off). Confirmed discovery has no outline and is permanent; a
  rejection returns only pending-only ground to fog.
- The player marker is the pixel avatar (`Avatar / World presence`), not a generic pin.
- Tabs stay accessible while an adventure waits for a fix, records, is paused or awaits
  recovery. Recording state lives in the session provider above the tab routes, so
  switching tabs never pauses, finishes, discards or loses samples. Non-Map tabs show
  the active-adventure banner.
- No territory capture, owner tags or capture XP in M2.

Verification and handoff for UI PRs:

- Compare every implemented screen with its 2× export at the same device size
  (390×844 points) and attach side-by-side screenshots for each state built.
- List every visual deviation (layout, color, type, copy, missing state, platform
  difference) with the reason and whether it needs a design or product decision. A
  web build or simulator screenshot is not device evidence.
- If an implementation need is not designed (for example the launch screen, coin-free
  M2 profile, sign-out with pending work), use the closest canonical pattern, report it,
  and do not invent new product behavior.

## Checks

Documentation: `python3 scripts/check_docs.py` from repository root.
App changes: in `prototype/map`, use `npm ci` when dependencies need installing,
then `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build:web`.
Add backend/migration checks when that implementation lands; these app checks do
not validate RLS, transactions, or a deployed backend.
GPS/lifecycle changes require physical-device evidence, including permission denial,
poor signal, pause/resume, background/foreground, and recovery after restart.
Before modifying Expo/React Native APIs, follow the versioned-documentation rule in
the nested AGENTS.md. Do not change dependencies or rewrite the renderer incidentally.

## Parallel development

Follow the two tracks and merge gates in the roadmap. One owner edits shared
contracts, package manifests/lockfiles, root navigation, and migrations per milestone.
Agree interface changes before coding; notify the other developer when they change.
Review each other's PRs and test the integrated commit before starting dependent work.

## Specification-first acceptance (required)

Read `docs/specifications/README.md` and the applicable entries in
`docs/specifications/features.json` before implementation. Define goal, rules,
expected result, and Given/When/Then scenarios first. Add executable acceptance
cases that fail for missing/incorrect behavior, then implement. Do not derive
expected values from production helpers or weaken assertions to make code pass.
Run `python3 scripts/specifications.py` plus the standard baseline checks.
`npm test` includes acceptance tests; TODO means planned, never implemented.
Every implemented scenario needs an explicit real-behavior adapter. Deliberately update the frozen baseline manifest with an exact contract change record; PR review must examine removals, changed expectations and status downgrades. Retain existing cases
on future changes. Record backend/device evidence where the specification requires it.
Use English for new paths, identifiers, docs, UI copy, issues and workflow names;
preserve proper names, external URLs, and historical authorship.


## Full-product delivery rules

Read `docs/09-product-experience.md`, `docs/decisions/README.md` and
`docs/testing/README.md`. The user-requested flow takes precedence over historical
exploration mockups. Integrate discovery rewards/sync before capture, test storage
and backend with their first implementation, and test devices from M0/M1 onward.
Run `python3 scripts/check_baseline.py` and `python3 scripts/test_baseline.py`.
CI compares contract snapshots against the PR base; normal tests must never rewrite
expected results or baseline manifests. Human review is still required; a registered
handler alone is not proof that its assertions are meaningful.

- Keep changeable Walker/Runner/Cyclist specialization separate from guild permissions and immutable expedition mode. V1 mode switching starts a new activity. Never recalculate historical rewards from the current preference; follow D13/D14.

## Git authorship (permanent)

- AI agents must not add themselves as `Co-authored-by` / `Co-Authored-By`
  contributors in Git commits or merge commits.
- Normal commit messages, PR descriptions, documentation, "generated with" notices and
  detailed technical summaries are allowed.
- Commits keep the human author's identity.
- Do not rewrite existing Git history.

## Branches and merges (permanent)

- `dev` is the development integration branch. `main` is release-only and stays untouched until the
  owner (Ismar) explicitly authorizes a release.
- All development and hotfix branches originate from `dev`.
- Every development PR explicitly targets `dev` (`gh pr create --base dev`). Never rely on the
  repository default branch, which is `main`.
- Before merging any PR, verify its base branch is `dev` and review its changed-file list
  (`gh pr view <n> --json baseRefName,changedFiles,files`). A docs-only change must list only docs.
- Never merge into, push to or force-push `main` without the owner's explicit authorization.
