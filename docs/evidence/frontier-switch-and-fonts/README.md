# Switching boards over the tab bar, and the new fonts · 24 December 2026

[Approved switch, option A](../../../design/places/frontier/switch/README.md) · [Approved fonts, option 1](../../../design/places/fonts/README.md) · [Implementation record](../../places-implementation.md)

Chromium at 390 × 844 points. This is web evidence only. There is no device evidence yet.

| Screens | Picture |
| --- | --- |
| Frames A1 and A2 on the left of each pair, the app on the right | [switch.jpg](switch.jpg) |
| Not drawn: during an adventure, large text, offline without a league, the guild league | [switch-states.jpg](switch-states.jpg) |
| The fonts in every place and on the map | [fonts.jpg](fonts.jpg) |

Every picture of the seven place tests was looked at with the new fonts. Nothing is cut off, and no line moved.

Differences:

- The frames were drawn with the old fonts, and their tab bar is 5 points lower than the app's on the web.
- Without a league the switch shows a plain rosette instead of a badge.
- Signika has no weight above Bold. What was extra bold is now bold.
- The phone's own messages, pickers and permission questions keep the phone's font.
- The tab bar on a phone is the system's. Its labels are set in Signika at 11 points on iPhone. That needs a check on a phone.
- On a very small phone (375 × 667 points) your own row starts behind the switch and shows after a short scroll.

Reproduce from `prototype/map`, with `SUPABASE_WORKDIR` set to a disposable stack and `PLACES_SHOTS` to an output directory: `npx playwright test ui/places-frontier.spec.ts`. The switch, its swipe and what each side remembers are tested in "Scoreboard and Leagues switch over the tab bar".
