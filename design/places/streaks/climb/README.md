# The climb to the moon

**Approved by Ismar on 24 December 2026. It replaces the [cairn](../README.md). Nothing is built yet.**

| | |
| --- | --- |
| [How you jump](mockups/jumps.gif) | Six jumps, one for every height |
| [What a missed day does](mockups/missed-days.gif) | Five rescues by a freeze, and the fall without one |
| [The whole ride](mockups/ride.gif) | 30 days in a few seconds |
| [The climb](mockups/1-the-climb.png) | Nothing done, ready to jump, a freeze found, part of the way, the northern lights |
| [The moon](mockups/2-the-moon.png) | Day 28, day 30, both rewards |
| [Missed days](mockups/3-missed-days.png) | With and without a freeze |
| [The rewards](mockups/4-the-rewards.png) | The space suit and the moon backdrop |
| [The rest](mockups/5-the-rest.png) | The sign on Goals, the way up, day 31 |

## Decided

- **One day is one step up.** Five minutes of movement make the next stone solid, and a tap on Jump takes you there. The day counts without the tap.
- **Day 30 is the moon.** It gives the space suit, the moon backdrop and 100 coins.
- **A freeze holds a missed day.** The stone breaks, you freeze in the air and something that lives at that height brings you back. The stone keeps its ice.
- **Without a freeze you fall back to the last coins you reached**, by parachute. From day 17 that is day 14. Coins that were paid are not paid again.
- **Several missed days in a row** drop you one coin stop each: from day 17 to 14, then 10, then 7. Freezes are used first. Day 1 is the lowest you can fall.
- **Coins, the 10% chance of a freeze, at most two, and the end of the day** stay as [agreed](../../../../docs/decisions/next.md). The freeze was called a wedge in the cairn.
- **After day 30** the count goes on and a new climb starts from the next hill.

| Height | Days | Jump | Freeze |
| --- | --- | --- | --- |
| The valley | 1 to 7 | A hop | Three birds carry you up |
| Above the clouds | 8 to 12 | A somersault | A cloud throws you back like a trampoline |
| Floating islands | 13 to 18 | A glider | The hot-air balloon lifts you on ropes |
| The northern lights | 19 to 23 | A spin with a trail of light | The whale takes you on its back |
| Space | 24 to 29 | A slow float, head over heels | A visitor pulls you up with a beam |
| The moon | 30 | A long leap, dust, fireworks, the suit | |

## Notes for the build

- The screen says "Day 15", not "15 days in a row", because after a fall the days are no longer in a row. This one number is the step you stand on.
- All movements come from the one standing picture of the player, so they work with every piece of clothing.
- With Reduce Motion you stand on the new stone at once, and the coins appear without flying.
- The glass helmet from day 22 is only worn on this page. The suit is a piece of clothing.

## Open

- What the second and later moons give besides coins.

[build_climb.py](build_climb.py) draws the picture, the suit and the views, [build_moves.py](build_moves.py) the jumps and the missed days, [build_mockups.py](build_mockups.py) the screens and [build_ride.py](build_ride.py) the ride.
