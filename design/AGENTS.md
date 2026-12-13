# Instructions for the design directory

- `wayborn.pen` is the editable source of truth and contains only canonical material.
  Edit it through the Pencil MCP server in a dedicated design task, never inside an
  application implementation PR. Pencil variables own the tokens; re-export
  `tokens.json` after changing them instead of editing it by hand.
- After changing a canonical frame, re-export its 2× PNG to the path listed in
  `screen-manifest.json`, update the manifest and the area document, and inspect the
  export visually.
- Keep `archive/wayborn-explorations.pen` and `exports/app/` as history only.
- New screens instantiate the page 03 components and follow `DESIGN_GUIDELINES.md`,
  including the §8 checklist and the §9 product decisions (D17 in
  `docs/decisions/README.md`).
- Do not invent product rules in copy: values listed as "to define" in
  `DEV-SPEC-CHANGES.md` and D17 stay open until decided.
