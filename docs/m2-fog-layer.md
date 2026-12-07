# M2 discovery layer

The map uses the walking evaluator for live and saved provisional discoveries.
Confirmed discovery comes from the signed-in account's discovery cache. Until
the cache is connected, the confirmed set is empty. The two sets are passed to
the renderer as `DiscoveryView`. Confirmed status takes precedence on overlap.

The production map softens the basemap and draws revealed cells above it.
Confirmed cells have a solid gold treatment. Provisional cells have a dashed
navy outline and a lighter fill. The legend names both states. The treatments
work with pixel and standard basemaps and preserve map attribution.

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
