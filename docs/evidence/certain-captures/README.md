# Certain captures and your own color

[Change 0071](../../specifications/changes/0071-certain-captures-and-colors.json) · Approved frames [36 to 40](../../../design/places/map/review/4i-capture.png) and [41 to 43](../../../design/places/map/review/4j-colour.png) · Browser pictures at 390 × 844 with test data. No phone has shown this yet.

| 36 The loop closes | 37 Walking on | 38 Another loop |
| --- | --- | --- |
| ![Captured, with the ground in purple](36-captured.png) | ![The ground stays](37-walking-on.png) | ![More cells](38-another-loop.png) |

| 39 Finishing | 40 Finishing too early | 41 Your flag |
| --- | --- | --- |
| ![You captured](39-finishing.png) | ![Your loop is still open](40-loop-open.png) | ![Six colors in the tent](41-flag.png) |

| The hall's wall | Guild territory | 42 On the map |
| --- | --- | --- |
| ![Everyone's ground on the wall](guild-hall.png) | ![Everyone's ground, with names](guild-territory.png) | ![Only explored ground, in its owner's color](42-map.png) |

## Differences from the frames

| Frame | Difference | Reason |
| --- | --- | --- |
| 36 to 40 | The count leaves out ground you already hold and a guildmate's ground | Capturing it changes nothing, so a promise would be wrong |
| 36 to 40 | On a narrow phone or with long numbers the figures in the box are smaller | Seven digits and an hour on the clock would not fit |
| 41 | Seven tabs, not five | Outfit became Shirt, Pants and Shoes on 25 December 2026 |
| 42, 43 | Owned ground has no lines between its cells | As the Map draws territory today |
| 42, 43 | The owner's portrait stays in the name tag, without a small flag | As the Map draws names today. The tag has the owner's color. |
| 42, 43 | A guildmate's ground has the guild's blue edge | The layer in Map & display stays |

The guild's map was asked for in words and has no frame. It uses frames 01 and 12 of the [guild](../../../design/places/guild/README.md). White is the hardest color to see on pale streets.

## Tested

- `ui/capture-certainty.spec.ts` walks two loops and compares the number on the Map, in the box, in the question and on the result.
- `ui/guild-map.spec.ts` (TEAM-23) checks the hall, the page and the Map with four members, one of them 60 km away, and that the server's answer holds no place.
- CAPTURE-22 sends a walk through its own loop to the server and gets exactly the ground the phone showed. 8,157 simulated walks gave no difference between phone and server.

## Check on a phone

1. Walk around a block. When the loop closes, the phone buzzes three times and rings, the ground fills and the flag counts. Do it once with the phone in your hand and once with the screen off, then open the app.
2. Walk on through the middle of the block. The ground stays.
3. Press finish with a loop still open.
4. Choose a flag in Customize. A second player sees your ground in that color.
5. Open the guild's hall and Guild territory with a second member who captured somewhere else.
6. White on pale streets in the sun, and large text in the box.
