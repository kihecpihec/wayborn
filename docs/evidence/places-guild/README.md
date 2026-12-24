# Guild hall and the new tabs · 24 December 2026

[Approved guild frames](../../../design/places/guild/README.md) · [Approved navigation](../../../design/places/navigation/README.md) · [Implementation record and differences](../../places-implementation.md#guild)

Each pair puts the approved frame on the left and Chromium on the right, at 390 × 844 points. Everything the server would send is fixture data. The browser draws no status bar and has its own tab bar. This is web evidence only. There is no device evidence yet.

| Frames | Comparison | Notes |
| --- | --- | --- |
| 01 to 03 | [hall.jpg](hall.jpg) | The league card replaces Go to Frontier. Members wear other clothes and the ground has another shape than drawn. |
| 04 to 06 | [hall-states.jpg](hall-states.jpg) | 06: a browser has no text size setting, so only the layout is compared |
| 07, 08, 14 | [members.jpg](members.jpg) | |
| 09 to 11 | [about.jpg](about.jpg) | 11: the browser's own confirmation. Phones show the system's. |
| 12, 13 | [territory.jpg](territory.jpg) | |
| 15 to 17 | [street.jpg](street.jpg) | No Frontier button |
| 18 to 20 | [street-states.jpg](street-states.jpg) | |
| 21 to 25 | [door.jpg](door.jpg) | |
| 26 to 28 | [workshop.jpg](workshop.jpg) | |
| Goals button on the Map, Goals, Frontier as a tab | [tabs.jpg](tabs.jpg) | Built only. The Map has no tiles and no fixture level here. |

Reproduce from `prototype/map`, with `SUPABASE_WORKDIR` set to a disposable stack and `PLACES_SHOTS` to an output directory: `npx playwright test ui/places-guild.spec.ts ui/places-goals.spec.ts`. Set `PLACES_SIZE=375x667` for another phone.
