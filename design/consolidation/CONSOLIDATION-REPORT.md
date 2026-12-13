# Pen.dev consolidation report (7 December 2026)

This report records how `wayborn.pen` was reduced to canonical material and how the superseded
material was moved into `archive/wayborn-explorations.pen`, with the evidence behind it. The full
old-to-new node ID mapping is in `node-id-map.json` next to this file.

## Result

- **`wayborn.pen`** has 11 pages:
  - 01 Screen Inventory & Flows
  - 02 Visual Foundation
  - 03 Native Design System & Shared Components
  - 04 World Map & Adventure
  - 05 Authentication & Onboarding
  - 06 Activity & Adventure History
  - 07 Profile & Cosmetics
  - 08 Guilds & Competition
  - 09 Goals & Rewards
  - 10 Social & Notifications
  - 11 Settings & Account

  It contains all 51 canonical screens with unchanged node IDs. The file shrank from 4.7 MB to 1.6 MB.
- **`archive/wayborn-explorations.pen`** keeps its earlier pages 01–04 and gains pages 05–20 (171
  top-level frames). These pages hold the former main pages:
  - 00 atlas
  - 02, and 04 to 14
  - Archive / REJECTED Profile Pass 1
  - Native Experience Exploration
  - the superseded pixel-HUD chrome from 03

  The page map is in `DESIGN_GUIDELINES.md` §5 and in `screen-manifest.json` (`consolidation.pageMap`).
- **Components kept in `wayborn.pen`** moved to page 03 without changing their IDs:
  - Owner Tag (`mdmBw`)
  - Avatar / Equipped identity (`uRuve`)
  - Avatar / World presence (`nX5nw`)
  - the Native components board (`O9Wg1L`)
  - the Auth & onboarding components board (`o8PGo`)

  Instances in the canonical screens stayed linked.
- **Screen IDs are unchanged.** In `screen-manifest.json`, all 125 entries remain; 51 are canonical and
  74 are `canonical: false` draft references in the archive.

## Method

1. Mapped component dependencies first. Canonical screens used only the native and auth components,
   Owner Tag and Avatar / World presence; those were moved onto page 03 before anything else.
2. Exported a baseline PNG (scale 1) of every top-level frame in `wayborn.pen`: 235 frames.
3. Read each superseded page through Pencil MCP, then wrote it into the archive document:
   - full path geometry included;
   - instances flattened into plain layers;
   - image URLs rewritten from `assets/...` to `../assets/...`.

   The 13 newer semantic tokens the archive lacked were added with identical values.
4. Exported the archived frames and the retained main frames again and compared every pixel channel
   with the baseline. Only then were the superseded pages removed from `wayborn.pen`.

The first transfer attempt omitted path geometry: Pencil elides `geometry` unless
`includePathGeometry` is set, which left the fog and territory overlays blank. That attempt was
deleted and the transfer redone with geometry. The first comparison script also checked only the
alpha channel, so the numbers below come from a comparison of all four channels.

## Verification (all-channel pixel comparison against the baseline)

| Set | Frames | Pixel-identical | Expected differences |
| --- | --- | --- | --- |
| Frames moved to the archive | 171 | 170 | Refined Components (`h5d6u`): Owner Tag moved out to `wayborn.pen` page 03 |
| Frames retained in `wayborn.pen` | 64 | 61 | Two "Direction status · approved" banners (`Jn6uN`, `H4viNM`) and the auth board label (`o8PGo`): their text named old page numbers and was updated |

The retained set covers all 51 canonical screen boards, the foundation board, the Native components board
and the two avatar components; all of them are pixel-identical. Owner Tag was moved unchanged.

Reference checks after the change:

| Check | `wayborn.pen` | `archive/wayborn-explorations.pen` |
| --- | --- | --- |
| Component instances / broken | 376 / 0 | 112 / 0 |
| Image references / missing | 79 / 0 | 37 / 0 |
| Pages / top-level frames | 11 pages | 20 pages |

All 125 manifest entries resolve to an existing node on the stated page of the stated document, and
every manifest export path exists.

New canvas content:
- the canonical inventory board (`YWyy5`, page 01);
- the design-system status banner (`b1h3nM`);
- the foundation "partly superseded" banner (`UxuUR`);
- the Pixel world components board (`nsPQn`).

These are annotations and component boards, not screen designs.

## Limits

- Archived frames no longer update from components, because their instances were flattened.
- Their old exports (for example `exports/app/`) remain the historical PNGs.
- The temporary transfer files and comparison PNGs were not kept; this report and
  `node-id-map.json` replace them.
- Approval metadata (`FINAL_DESIGN_AUDIT.md` A-58) and the other audit findings are unchanged.
