# Frontier · The summit

**Approved by Ismar on 23 December 2026, [built](../../../docs/places-implementation.md#frontier) on 24 December.** [Overview](overview.png) · [Weather, camps and motion](review/M01.png) · [Frame index](screens.json)

**Since 25 December 2026 the scoreboards, the leagues, the rules and the season's history are [the stone giant](giant/README.md).** The mountain stays for choosing a country, the season, its start and reset, contributions and results. Frames 01 to 32, 39 and 40 are history.

Part of [Places](../README.md). Frontier is a mountain. The top three stand on a podium at the summit, everyone else climbs behind them, and the leagues are ledges on the way up. The 40 frames are 390 × 844 pt with 2× exports. Names, numbers and the season's name are illustrative.

## Flow

| Step | Frames |
| --- | --- |
| **Standings.** Your town at sunset, your country at night. | [01 Maribor](review/01.png), [02 Slovenia](review/02.png), [03 On the podium](review/03.png), [04 You lead](review/04.png), [05 Equal points](review/05.png), [06 Choosing an activity](review/06.png), [07 Not placed yet](review/07.png), [08 Hidden from this board](review/08.png), [09 During an adventure](review/09.png), [10 Large text](review/10.png) |
| **The round.** The weather on the mountain follows it. | [11 Before the round](review/11.png), [12 Waiting for more players](review/12.png), [13 Results in review](review/13.png), [14 Points being counted](review/14.png), [15 Your result](review/15.png), [16 Round cancelled](review/16.png), [17 Can't refresh](review/17.png), [18 Loading](review/18.png), [19 In another country](review/19.png), [20 No municipality yet](review/20.png) |
| **The leagues.** Your ledge, the one above and the one below. | [21 Silver league](review/21.png), [22 Moving down](review/22.png), [23 Not placed yet in a league](review/23.png), [24 All player leagues](review/24.png), [25 Gold guild league](review/25.png), [26 All guild leagues](review/26.png), [27 Your contribution](review/27.png), [28 No guild](review/28.png), [29 No guild seat this round](review/29.png), [30 League results in review](review/30.png), [31 Your league result](review/31.png), [32 Your guild's season result](review/32.png) |
| **Seasons, areas and rules.** | [33 The first season starts](review/33.png), [34 A later season starts](review/34.png), [35 Your standing, from the Map](review/35.png), [36 Choosing a municipality](review/36.png), [37 The season](review/37.png), [38 After the reset](review/38.png), [39 Season history](review/39.png), [40 League rules](review/40.png) |

## How it works

- **The podium** shows the top three as full characters, only when places are published. Otherwise the steps stay empty. Since 24 December 2026 there is no minimum number of players, so frame 12 is built as "Nobody on the board yet".
- **Your place** is the bright card under the podium. It is mint while the round runs and ice blue while a place is hidden for now or in review. Its words always say why.
- **The weather** repeats the gold words under the area's name: sunrise when scheduled, mist when updating, clouds when offline, snow when cancelled. It never carries the message alone.
- **A final result** shows only you on the peak, never other players' places.
- **A league ledge** holds up to four: you and the players nearest to you by place, the highest beside the ladder. Everyone is in the list. A private player is listed but not drawn, because their look is withheld. Guilds plant their standards instead.
- **At the ends.** Bronze has no ledge below and Legend has none above.
- **All leagues** opens from the league's name. Your character or your guild's standard stands on your ledge. If your league is unknown, nobody stands anywhere.
- **Long lists** scroll over the mountain. Rules and rewards and Season history come after the last row. Show more stays as it is.
- **Large text** makes the rows taller. The podium keeps its size.
- **Motion** is on the [board](review/M01.png). Reduce Motion keeps everything still.

## Decided

1. **The title** is plain, like in the other places. The mockup had the slanted FRONTIER lettering.
2. **Two tabs with a switch**, as approved on 21 December. The mockup still had four tabs.
3. **Tab bar.** Replaced on 24 December 2026: Frontier is a tab, with the tab bar and without a back button ([navigation](../navigation/README.md)). The frames still show the old header.
4. **Gold buttons** replace the mint ones, and ice blue replaces lavender, to match the other places.

## A season starts in the morning

Ismar asked on 24 December 2026 that the season start matches the other screens. [41 The first season starts](review/41.png) and [42 A later season starts](review/42.png) replace 33 and 34. He approved them the same day.

- **The road goes on.** Onboarding ends in the morning on the road. The season starts at the next stop, with the whole mountain ahead and flags out for opening day.
- **Three small pictures** replace the grey icon tiles: your loop with a flag, the podium and the mountain trail. They are not buttons.
- **The page is green**, like the last stop of the road, instead of dark blue.
- **Unchanged.** Every word, when the screen appears, Start and Best, and both buttons. The season, round and time left moved from the sky to one line above the title, where they are easier to read.

[build_season.py](build_season.py) draws the scene and the pictures. Large text and small phones keep today's rules: the scene gets shorter, the three points stack and the page scrolls.

## Switching boards

Scoreboard and Leagues switch right above the tab bar ([approved option A](switch/README.md)). The frames here still have them at the top. Since 24 December 2026 the app says Scoreboard where these frames say Standings.

## Unchanged

Scoring, places, leagues, seasons, visibility and all private data rules stay as they are. These only take the mountain's colors: Standings rules, Guild league rules and competition rules (like frame 40), round results, contributions, rewards and seasonal gear, and the [visibility settings](../../journeys/review/S15.png). The old [sharing prompt](../../journeys/review/S13.png) and [Join the standings](../../journeys/review/S36.png) are not redrawn, because standings are now visible by default. Their code is still in the app.

## Art and sources

[build_frontier.py](build_frontier.py) draws the podium, peak, camps, league mountain, trail and guild standards into [art](art/). Characters, league badges and emblems are existing art. The Map behind frame 35 is an [approved frame](../../frontier-review/review/08.png).

When building, turn off the joined "fi" in Pixelify Sans, or "finished" reads as "Anished". The text check found no contrast or size problems, but it can't judge text over pictures, so that was checked by eye. Device checks are open.
