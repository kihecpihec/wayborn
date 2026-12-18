# Slovenian boundary candidate

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The municipal database in [municipalities.json.gz](municipalities.json.gz) and its simplified [device extract](../../prototype/map/src/scoreboard/areas.json) are offered under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Keep attribution and make these derivative databases available under that licence when distributing them. These files contain boundary data only. Player data never belongs in the open boundary database.

## Provenance

- [Geofabrik Slovenia](https://download.geofabrik.de/europe/slovenia.html), OSM replication timestamp 2026-12-17T21:20:51Z. Source PBF SHA-256 05fe66be2f8cb51eaa7f58e7cff4384521711ce2ad6e5a735d9c435b4f68d487. The rolling latest URL changes. The complete normalized extract is included for reproducibility.
- Version osm-si-20261217, uncompressed SHA-256 eec1c8af138b448727c02f0321da101eba12405ffab0470655b01f6ed92604a8. OSM administrative level 2 mask and 212 level 8 municipal multipolygons with distinct SI-xxx identifiers. Codes match numeric refs wherever present. WGS84 longitude then latitude. No repairs, reprojection or simplification for scoring. All polygons valid, union equal to the OSM mask and summed area within 1e-10 square degrees. This checks internal consistency. Independent comparison to official borders, coast and disputed boundaries remains open.
- [Natural Earth 1:10m country outlines](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_admin_0_countries.geojson), [public domain](https://www.naturalearthdata.com/about/terms-of-use/). Only the Austrian, Italian, Croatian and Hungarian portions in the pilot window are used for country notices. No foreign scoring.
- Device file SHA-256 2c1dd8c23ec9c07aed3373dde965be3a161dda81bafb707761b217601ac97b95. The device uses simplified rings, including holes, for suggestions. Its confidence filters are conservative UI heuristics pending device evidence. Manual selection stays available.

## Rehearsal

Use a disposable Python environment with osmium 4.4.0, shapely 2.2.0 and h3 4.5.1. From repository root, the following commands reproduce the archive from matching upstream snapshots and generate SQL from the included archive respectively.

```sh
python3 scripts/frontier_boundaries.py --build slovenia.osm.pbf ne_10m_admin_0_countries.geojson
python3 scripts/frontier_boundaries.py --cells local-h3-ids.txt > /tmp/wayborn-local-boundaries.sql
```

The second command accepts one canonical resolution-11 string per line. Use only a verified disposable local stack with test controls enabled. The script emits a fixture release, all municipality names and insert-only assignments for those cells. It neither contacts Supabase nor schedules a round. A missing assignment keeps standings unavailable until materialized. Keep private input files and generated SQL out of source control and logs.
