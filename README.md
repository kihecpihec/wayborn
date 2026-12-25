# Wayborn — Your World, Your Adventure

Next development stage: [roadmap and audit](docs/08-development-roadmap.md) · [approval register](docs/decisions/next.md) · [implement by feature ID](docs/specifications/delivery.md).

A mobile exploration RPG that turns real-world walking into a pixel-art map,
personal discoveries, territory capture, and character progression.

Team: Ismar Mujezinović (@ismarM) owns app/data integration; Hanan Mešič
(@kihecpihec) owns GPS/maps/geographic rules. They review each other's changes.

## Start here

- [Project and scope](docs/01-project.md)
- [Scenarios](docs/02-scenarios.md) and [interactive mockup](docs/mockups/index.html)
- [Architecture](docs/03-architecture.md)
- [Full two-developer milestone plan](docs/08-development-roadmap.md)
- [M2 work plan](docs/m2-work-plan.md) and [M2 submission contract](docs/m2-submission-contract.md)
- [Product flow and landing-page alignment](docs/09-product-experience.md)
- [Decision register](docs/decisions/README.md) and [delivery workflow](docs/testing/README.md)
- [Feature specifications and acceptance testing](docs/specifications/README.md)
- [Agent instructions](AGENTS.md)
- [Task assignments](docs/06-tasks.md), [submission checklist](docs/05-submission.md), and [validation record](docs/07-validation.md)

## Run

Node 22.13+ and npm:

```sh
cd prototype/map
npm ci
npm run web
```

For a phone use `npm start` and a compatible Expo Go or development build.
See the [Expo app README](prototype/map/README.md). Map tiles require internet;
browser GPS requires localhost or HTTPS.

## Baseline checks

Before `npm test`, [start the local backend and submission function](prototype/map/README.md#local-m2-submission-and-sync).

```sh
python3 scripts/check_docs.py
python3 scripts/specifications.py
python3 scripts/check_baseline.py
python3 scripts/test_baseline.py
python3 scripts/check_contract.py
python3 scripts/check_runtime_compat.py
cd prototype/map
npm ci
npm run typecheck
npm run lint
npm test
npm run build:web
```

`npm test` includes specification acceptance tests. Planned scenarios are reported
as TODO, never as working functionality. CI fails for missing coverage of a feature
marked implemented. CI runs the same checks for every pull request and every push to `dev`, with the acceptance scenarios
split over jobs that run at the same time (`ACCEPTANCE_PART`, see `prototype/map/acceptance/parts.ts`). Existing renderer/unit tests remain useful secondary checks.

After sign-in, start a walking, running or cycling adventure on the Map.
Native SQLite keeps drafts and pending work per account. The submission service
validates tracks and confirms H3 discoveries, captures and rewards. Browser
recordings last for the current session only. Exact routes stay private.
New accounts default to sharing summaries with friends after confirmation
when a display name is set. Change this in Activity sharing.

See the [validation record](docs/07-validation.md) and [testing guide](docs/testing/README.md)
for backend and physical-device evidence.
