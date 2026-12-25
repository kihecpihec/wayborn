# What Feminine changes

**B, the redrawn brows and the Body page approved by Ismar on 25 December 2026, and built the same day** ([change 0066](../../../../docs/specifications/changes/0066-feminine-body.json), [evidence](../../../../docs/evidence/feminine-body/README.md)). Ismar noticed that choosing Feminine in Customize changes almost nothing. The first brows of B looked sad and were drawn again.

Before, it changed 3 of the 334 pixels of the character, the lips, and nothing on the Map. The lashes and the chin of the older drawing had been lost with the new face ([change 0062](../../../../docs/specifications/changes/0062-new-face-and-taller-body.json)), because `person.ts` drew every body on the masculine layers. The Body page also showed only the head.

| Version | Changes | Pixels |
| --- | --- | --- |
| A | Lashes, softer brows, a rounder chin | 17 |
| **B, chosen** | A, with narrower shoulders, slimmer arms and a waist | 59 |
| C | B, with slimmer boots and shoes | 75 |

[Versions](versions.png) · [The brows, before and now](brows.png) · [B up close, and on the Map](version-b.png) · [Clothes, hair and faces](everything-fits.png) · [The Body page](body-page.png)

- Masculine stays pixel for pixel as it is.
- Under a fringe that reaches the eyes, such as the Explorer crop, the lashes hardly show.
- Choosing Feminine while still wearing the starting hair (Explorer crop) also gives long hair. Hair the player chose stays. Approved by Ismar.
- The brows lie level above the eyes (row 9, columns 7 and 8) and the lash is one pixel beside the eye (row 11, column 6), softer beside a bare ear.
- A player can't have chosen the Explorer crop knowingly before this visit to Customize, as far as the app can tell: a saved masculine look with the crop counts as the starting hair. A crop picked in this visit stays, and going back to Masculine before saving gives the crop back.
- From behind, packs as wide as the shoulders lose a pixel on each side, so the arms still show.

The rules are in `fitted`, `soften` and `closed` in [polish.py](../polish.py) and `slim` in [wear.py](../wear.py).
