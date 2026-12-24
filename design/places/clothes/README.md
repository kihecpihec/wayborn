# Clothes · Hanan's set, and eight pieces that move

**Hanan's set and the answers below are approved by Ismar (24 December 2026). The eight animated pieces are a proposal for review. Nothing is built.** [All eight](review/clothes.gif) · [In the shop](review/shop.gif) · [Goals, the reward and the camp](review/goals.gif)

## Approved answers

| Question | Answer |
| --- | --- |
| What is free for everyone? | All hair, "No hat", the headscarf and the Trail skirt |
| Prices of [Hanan's set](../avatar-options/README.md), in coins | Flower crown 100, Breeze set 160, Overalls 180, Climber 200, Meadow dress 240, Puffer jacket 260, Duster coat 320, Starlight gown 400 |
| May the top bun and curls look different under hats? | Yes |
| Which goals give clothes? | Closing the first loop, finishing 50 adventures, discovering 5,000 places and collecting 30 daily goals. The last one is a new achievement. |
| What style do the animated clothes have? | Magical explorer gear |

## The eight pieces

| Piece | Slot | How to get it | What moves |
| --- | --- | --- | --- |
| Spark runner | Outfit | Close your first loop | The soles light up and throw sparks |
| Wind cape | Outfit | Finish 50 adventures | The cape flies in the wind |
| Map poncho | Outfit | Discover 5,000 places | A red route draws itself across the map |
| Firefly lantern | Pack | Collect 30 daily goals | The light flickers and fireflies follow |
| Galaxy coat | Outfit | Shop, 500 coins | A nebula drifts and the stars twinkle |
| Glider wings | Pack | Shop, 600 coins | The wings beat |
| Rain cloud | Head | Shop, 450 coins | It rains a little and flashes once |
| Ember crown | Head | Shop, 550 coins | The flames burn |

## Still to approve

- The eight pieces, their names and the four prices above.
- **The new achievement:** "Goal getter", collect 30 daily goals, with 50 coins.
- **Pictures of the prize** beside an achievement that gives something to wear, so the player sees what they are working for.
- **"You closed your first loop"** on the reward screen, instead of "Outfit unlocked".

## How they move

- One loop is 8 frames of 200 ms, like the mastery gear in [M10.1](../../m10-1/README.md).
- They move wherever the character stands large, and on the map. Reduce Motion shows one still frame.
- The canvas is 41 × 36 with the character at 10, 9. The map canvas is 25 × 23 with the sprite at 5, 7. The app's 21 × 26 and 13 × 15 pictures have no room for a cape or wings, so building this needs the larger ones.
- An outfit from this set covers the pack's straps, as the Rust poncho does today.
- They only change how a player looks.

## Limits

- The screens are browser screenshots of the app with the clothes placed in them. Names, coins and progress are examples.
- The wings pass behind the speech bubble and the counter in the shop.
- Nothing has been tried on a phone, and the effect of moving map characters on the battery isn't measured.

## Sources

[build_clothes.py](build_clothes.py) draws the pieces into [art](art/), on Hanan's character. [build_screens.py](build_screens.py) puts them into the screens in [source](source/) and draws the boards. Both need Pillow and NumPy.
