# The stone giant · 25 December 2026

[Approved drawings](../../../design/places/frontier/giant/README.md) · [Implementation record and differences](../../places-implementation.md#frontier)

The approved board is on top, the app in Chromium at 390 × 844 points below it. Everything the server would send is fixture data, so names, places and points differ from the drawings. The browser draws no status bar and has its own tab bar. This is web evidence only. There is no device evidence yet.

| Comparison | Shows |
| --- | --- |
| [the-four-places.jpg](the-four-places.jpg) | Municipality, country, League, Guilds |
| [when-you-lead.jpg](when-you-lead.jpg) | First and second on the scoreboard, first in a league |
| [every-league.jpg](every-league.jpg) | Bronze, Gold, Platinum, Diamond, Master, Legend |
| [few-players.jpg](few-players.jpg) | Nobody, two, one, equal points, long names, not placed yet, a private player |
| [before-and-after.jpg](before-and-after.jpg) | Scheduled, updating, in review, result, cancelled, no connection, loading |
| [leagues.jpg](leagues.jpg) | All leagues, not placed yet, both results, no guild, no guild seat, results in review |
| [other.jpg](other.jpg) | During an adventure, choosing a municipality, large text, in another country |
| [info-sheet.jpg](info-sheet.jpg) | Scoreboard, League, Guilds |
| [moving-up.jpg](moving-up.jpg) | The silver shell breaks and gold is underneath |

Reproduce from `prototype/map`, with `SUPABASE_WORKDIR` set to a disposable stack and `PLACES_SHOTS` to an output directory: `npx playwright test ui/places-frontier.spec.ts`. Set `PLACES_SIZE=360x640` for a small phone. The season's own places are checked against a real server by SCOREBOARD-34.
