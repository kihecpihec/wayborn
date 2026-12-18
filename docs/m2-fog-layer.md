# M2 discovery layer

The map uses the walking evaluator for live and saved provisional discoveries.
Confirmed discovery comes from the signed-in account's discovery cache. Until
the cache is connected, the confirmed set is empty. The two sets are passed to
the renderer as `DiscoveryView`. Confirmed status takes precedence on overlap.

**Implemented (8 December 2026, [World Map and adventure](m2-world-map-adventure.md)):** `src/map/fogLayer.ts` draws the stepped fog on a 12 pt world grid; revealed cells show the unchanged basemap, pending ground has only the dashed edge, and the same treatment applies to the standard basemap. FOG-04 and FOG-05 have acceptance cases; FOG stays planned until FOG-01..03 run against the backend.

**Superseded rendering (D17, 7 December 2026).** The current renderer softens the
basemap and draws confirmed cells in solid gold and provisional cells with a dashed
navy outline and lighter fill. That treatment no longer matches the product decision
and is replaced in the first World Map implementation task:

- Undiscovered ground stays under the stepped fog shown in the canonical designs
  (`design/` page 04b, frames M2-01, M2-03 and M2-07).
- Revealed cells clear the fog and show the basemap terrain unchanged. No gold or
  coloured fill and no legend for gold cells.
- Pending ground keeps the same terrain with only a thin dashed ink outline
  (2 px, 4 on 4 off). Confirmed ground has no outline.
- A rejected expedition's pending-only ground returns to fog; confirmed discovery is
  never touched.
- Both pixel and standard basemaps keep provider attribution. The outline style for
  the standard basemap is still to define.

See FOG-04 and FOG-05 in the feature catalog.

- Given a walking trace with a pause, poor fix or long gap, when Map previews
  discovery, then the separate observed endpoints can appear without revealing
  intervening cells (local portion of FOG-02).
- Given repeat visits or overlap between pending and confirmed sets, when Map
  renders them, then a cell is drawn once with confirmed status on overlap
  (visual portion of FOG-03).
- Given a saved draft or pending walk, when the same account restores its
  walk list, then the saved samples can restore provisional discovery.
  Switching accounts loads only that account's samples.

This slice owns discovery derivation and overlay rendering. Sync, the confirmed
SQLite cache, expedition rejection and XP reconciliation are separate M2 work.
FOG's integration scenarios stay pending until the server and device evidence
is available.
