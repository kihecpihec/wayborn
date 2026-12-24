# Beta unicorn, Scoreboard, invites and sign-in buttons · 24 December 2026

[Change 0057](../../specifications/changes/0057-beta-unicorn-invites-scoreboard.json) · [Implementation record](../../places-implementation.md)

Chromium at 390 × 844 points. This is web evidence only. There is no device evidence yet.

| Screens | Picture |
| --- | --- |
| Welcome as approved, then as built; sign in; the Frontier wording; a wrong password; nobody left to invite | [screens.jpg](screens.jpg) |
| The unicorn as a gift, and its page | [gift.jpg](gift.jpg) |

Differences from the approved frames:

- The Apple and Google buttons are 44 points high instead of 50, with a larger label. Apple's own button sizes its label from its height, so a taller button made that label bigger than Google's. The web has no Apple button, so the match needs a check on an iPhone.
- Frontier says Scoreboard where the frames say Standings.
- "No one to invite", "A gift for beta players" and the "Beta gift" row were not drawn. They use the existing empty state, receipt and list row.

The rules on a real local server are PETS-09 in `acceptance/pets.suite.ts` and TEAM-18 in `acceptance/guild.suite.ts`.
