# Clothes · Hanan's set, and eight pieces that move

**Approved by Ismar on 24 December 2026: Hanan's set, the answers below, the animated pieces and all prices. The Wind cape was redrawn and the achievement became "Firefly keeper". All of it is [built](../../../docs/places-implementation.md#clothes) and in the iOS beta since the same day.** [All eight](review/clothes.gif) · [In the shop](review/shop.gif) · [Goals, the reward and the camp](review/goals.gif)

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

## Decided after the first review

- **Wind cape:** B, Gust, of [three new ways](review/cape.gif). It hangs from both shoulders until a gust fills it, lifts both sides and lets go. The first drawing, still in the boards above, is rejected.
- **"Firefly keeper"**, the achievement for 30 daily goals, with 50 coins. Every daily goal you collect catches one firefly. It flies into a lantern on the screen that already says "Goal collected", the lantern gets brighter in Statistics, and the thirtieth lets them all out on the reward screen. Daily goals collected before the update count.
- **The lantern buddy** is that lantern, the first of [three](review/lanterns.gif). Ismar asked for a cuter one on the staff, so it got [shiny eyes, cheeks and dangling feet](review/buddy.gif). It sleeps below 8 fireflies, is awake from 8, and cheers for each new one and at 30.

## How they move

- One loop is 8 frames of 200 ms (the new capes have 24 frames of 100 ms), like the mastery gear in [M10.1](../../m10-1/README.md).
- They move wherever the character stands large, and on the map. Reduce Motion shows one still frame.
- The canvas is 41 × 36 with the character at 10, 9. The map canvas is 27 × 23 with the sprite at 6, 7. It was drawn at 25 × 23, which cut the left wing.
- An outfit from this set covers the pack's straps, as the Rust poncho does today.
- They only change how a player looks.

## Limits

- The screens are browser screenshots of the app with the clothes placed in them. Names, coins and progress are examples.
- The wings pass behind the speech bubble and the counter in the shop.
- Nothing has been tried on a phone. The battery isn't measured either, so the map character moves only while nothing is recorded.

## Sources

[build_clothes.py](build_clothes.py) draws the pieces into [art](art/), on Hanan's character. [build_boards.py](build_boards.py) puts them into the screens in [source](source/) and draws the boards. [build_capes.py](build_capes.py) and [build_fireflies.py](build_fireflies.py) draw the cape and the achievement, [build_lanterns.py](build_lanterns.py) the lanterns. Both need Pillow and NumPy.
