# The giant

**Approved by Ismar on 25 December 2026**: "This is great, yes the new characters can go in together with it". [Built](../../../../docs/places-implementation.md#frontier), waiting for a yes to release. It replaces the mountain on the scoreboards and in the leagues.

![Maribor, Slovenia, League and Guilds](mockups/1-the-four-places.png)

## The look

- **The scoreboard's giant holds the first three on metal**, as Ismar asked: the top of the head is gold, the left hand silver, the right hand bronze. Names and points are cut into the metal.
- **Every place has its own giant.** Maribor's is mossy with a tree, Slovenia's is snowy in front of the Alps, a league's is made of the league's metal.
- **Four stones above the tab bar** switch between your municipality, your country, League and Guilds. They replace both switches there are today.
- **The title says where you are.** Tapping "Maribor" changes the municipality, tapping "Silver league" shows all leagues.
- **In a league** he holds you and the player just ahead, or the one just behind if you are first. Guild leagues use emblems.

## The other screens

| Board | What it shows |
| --- | --- |
| [When you lead](mockups/2-when-you-lead.png) | You on his head, or your lead in points |
| [Every league](mockups/3-every-league.png) | Bronze, Platinum, Diamond, Master and Legend |
| [Few players](mockups/4-few-players.png) | Empty hands keep their number. Equal points and long names |
| [Before and after a round](mockups/5-before-and-after.png) | Scheduled, in review, your result, no connection, loading |
| [Leagues](mockups/6-leagues.png) | All leagues as a tower, not placed yet, your result, no guild, no guild seat |
| [Other](mockups/7-other.png) | During an adventure, no municipality yet, large text, a small phone |
| [The info sheet](mockups/8-the-info-sheet.png) | Your season, the rules and the rewards |

- **He sleeps when there is nothing to show.** "Updating", "Round cancelled", "No round yet" and "You're in another country" use the same picture with today's words. This replaces the weather on the mountain.
- **Your result** shows only you on his head, as today. The top is gold, silver or bronze for the first three places and plain stone for everyone else.
- **All leagues** is a tower of seven heads. Only yours is awake and holds you. If your league is unknown, all of them sleep.
- **Alone in a league**, the other hand stays empty and the forehead says "1st".
- **A private player** in a league keeps their row, but the hand stays empty, because their look is withheld.
- **Long names** shrink first and then end in "…". The list and the profile show the full name.

## Movement

| Opening the scoreboard | You pass somebody | You move up a league |
| --- | --- | --- |
| ![He wakes up and lifts the first three](mockups/wake.gif) | ![He lifts you above the other player](mockups/pass.gif) | ![The silver shell cracks and falls off, gold is underneath](mockups/promoted.gif) |

![His hands rise and sink and his head goes from side to side](mockups/always-moving.gif)

He is never quite still. Ismar, 25 December 2026: "Make it so the giants hands are always moving slightly up and down and his head too maybe side to side". Everything moves at most 4.5 pt to each side: the left hand every 3 seconds, the right hand every 4 and the head every 6. The people he holds, the crown and the names cut into him move with him. This recording is from the app.

He wakes up fully once per visit. After that he also blinks. Passing and moving up play once per change. Moving down has no animation, he simply is in the other metal. With Reduce Motion every picture is there at once and he stands still.

## The info sheet

![Your season, the rules and the coins in one sheet](mockups/8-the-info-sheet.png)

Ismar asked to remove Season history, "or maybe display it in a different way", and the same for Rules and rewards. The (i) already opens the rules today, so both rows under the lists go.

- **Eight stones are the season.** A finished round shows your place, the current one has the flag, the coming ones are blank. It never looks empty, even in the first round. This replaces the Season history page.
- **Three short rules** instead of a page of text.
- **The coins and season gear the server really pays** (D27), which no Frontier page shows today. The current page is called "Rules and rewards" but says "There are no league rewards yet".
- **Your result** shows the coins you got.

What the server really pays:

- The walk, run and cycle coins go to the first three of each activity in the whole competition, not to the podium in Maribor or Slovenia.
- Guild coins replace the 15 and need at least two guilds with points. The laurel, the pennant and the cap are for players with 10 cells in at least two rounds. The laurel and pennant also need two guilds with points in the season.
- Ismar will decide separately whether the podium in a municipality or a country gets coins.
- Results opened from the inbox and the season page from the Map stay.

## Unchanged

Scoring, rounds, leagues, rewards, who may see whom and the screen for contributions.

## Characters

The characters are the new ones with a face and a taller body, approved on 25 December 2026. They come into the app together with the giant. [What changed](../../characters/README.md)

Names and numbers are examples.

```sh
python3 design/places/frontier/giant/build_scenes.py
python3 design/places/frontier/giant/build_mockups.py
python3 design/places/frontier/giant/build_states.py
python3 design/places/frontier/giant/build_motion.py
node design/places/streaks/render_mockups.mjs ../frontier/giant/mockups
```
