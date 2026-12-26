# This week, apart from today

**Approved by Ismar, 25 December 2026:** [the board](mockups/5-the-board.png), its [last states](mockups/8-more-states.png) and the [other goals](#other-goals). Part of [the village notice board](../README.md). It is [built](../../../../docs/places-implementation.md#goals).

Today the weekly goal is one more note among the daily ones. Only its small "2d 6h left" tells them apart.

| | |
| --- | --- |
| **[The board](mockups/5-the-board.png)** | F worked out: a normal day, one finished, the week finished, Monday, today done, large text |
| **[Collected](mockups/6-collected.png)** · [the tear, moving](mockups/tearing.gif) | One goal, all of today, the week |
| **[Other goals](mockups/7-other-goals.png)** | Three more weeks, with other daily goals beside them |
| **[More states](mockups/8-more-states.png)** · [a new tent, moving](mockups/new-tent.gif) | Left from yesterday, offline, waiting to sync, collecting failed, during an adventure |
| [Three ways](mockups/1-three-ways.png) | The board as it is now, and A, B and C |
| **[The trail, second round](mockups/3-the-trail.png)** | D, E and F, after Ismar liked the direction of B but not the picture |
| [D in other states](mockups/4-states-of-d.png) | Monday, today done, the week finished |
| [A in other states](mockups/2-states-of-a.png) | Monday, one finished, the week finished, today done, large text |

## The board

Ismar on F, 25 December 2026: "i like this, but i want it to be more polished". This is F drawn again. On the torn notes: "i approve".

- **Today** is three notes of the same size. Their edges line up with the frame beside them.
- **This week** is a framed view with a castle at the end of the trail. Every day out puts up a tent and lifts the fog up to the next sign. The marker shows the last camp.
- **Collecting never moves anything.** A finished note turns gold where it hangs, and a finished week gets its button under the view.
- **A collected note is torn in two**, straight through its picture. The top half stays on its pin until the new goals arrive and still says what it was and what it paid. The caption of a collected week is torn the same way.
- **The tear.** The button says "Collecting" until the server confirms. Then the paper rips from left to right and the half with the button falls. In the app "Goal collected" opens after that and shows the reward, so it is not also in the gap as the moving picture draws it. If collecting fails nothing tears. With Reduce Motion the lower half fades.
- **The pinned objective** is one row across the bottom. Without a pin the board is shorter.
- **Large text** uses one column and a wide view. Screen readers say "3 of 5 days, 2 days 6 hours left".

Different from the approved board: finished goals no longer move to the top, collected goals are torn notes in their own place instead of thin strips below, and the time to collect by is only on the opened note. 

**The last states**, drawn after the approval:

- **Left from yesterday.** A finished goal nobody collected is a gold strip on top until its time runs out. The board scrolls.
- **Offline** uses the same place in plain paper.
- **Waiting to sync** is dashed on the bar with "+3 to sync", as today. The week only shows confirmed days, because the phone can't know which days already count.
- **Collecting failed.** Nothing tears and the button says "Try again".
- **During an adventure** the banner takes the place of the player and the unicorn.
- **A new tent.** The first time you open the board after a new day counts, your marker walks to the next camp, the fog lifts and the tent goes up. With Reduce Motion the new picture fades in.

## The sound of collecting

It stays as it is: a stamp with two bells, then coins, when the server confirms. Ismar turned down three paper rips: "i dont like the sounds to be honest".

## Other goals

Ismar, 25 December 2026: "are the daily and weekly tasks repeating? we should add some different ones too", and on these: "i like the states, and goals". Until now they repeat: the same three goals every day and the same one every week. Only the progress starts again.

Every day still has one goal to move, one to explore and one to close loops. Each now has three versions.

| Slot | Reward, as now | Goals |
| --- | --- | --- |
| **Move** | 40 XP, 10 coins | Walk 3 km (today's goal) · Walk 1.5 km twice · 2.4 km in one go |
| **Explore** | 60 XP, 18 coins | Explore 20 places (today's goal) · Pass 60 places, new or old · 12 places in one go |
| **Loop** | 80 XP, 10 coins | Close a loop (today's goal) · Close 2 loops · Loop 15 places |
| **Week** | 180 XP, 40 coins | Explore on 5 days (this week's goal) · Walk 15 km · Explore 100 places · Close 5 loops |

- **Everyone gets the same goals** on the same day. No goal comes two days in a row, and the four weekly goals take turns.
- **Every week has its own land:** the castle in the meadow, the windmill in autumn, the lighthouse by the sea and the hut in the snow. A tent stands for every fifth of the goal.
- **Running and cycling** keep the same ratio as now, 3 to 4 to 10. 1.5 km walking is 2 km running or 5 km cycling, 2.4 km is 3.2 or 8, and 15 km is 20 or 50.
- **"In one go"** means one adventure. Pausing is fine.
- **"Explore"** and "12 places in one go" count five revisited places as one new, as now. "Pass" counts every place once per adventure.
- **"Loop 15 places"** counts places inside your loops, also ones you already own. That is about 700 m around.
- **The most you can earn does not change:** 38 coins and 180 XP a day, 40 coins and 180 XP a week. Mastery, Trials and Firefly keeper don't change either.

The turns start on the first Monday after [the migration](../../../../supabase/migrations/202701110001_goal_turns.sql). [The rules](../../../../docs/m5-economy.md#goals-that-take-turns) are GOALS-11 to 14. The numbers are first guesses and have not been tested with real walks.

## Second round: the week as a trail

Ismar on B, 25 December 2026: "i like the direction of this but still woudlnt do this". The trail stays, the small paper map goes. In all three a tent goes up for every day out and the fog lifts from that part of the trail.

| | This week is | For | Against |
| --- | --- | --- | --- |
| **D · The week is the meadow** | The ground in front of the board. You and the unicorn stand at the last camp. | Today is paper, the week is a place, so nobody mixes them up. The meadow and the player are already there. | The meadow needs about a third of the screen. |
| **E · One big view** | A framed picture across the board | Everything stays on the board. | The player is there twice. |
| **F · Side by side, drawn again** | A tall framed picture beside today's notes | Closest to B. | The narrow picture is crowded. |

- The pinned objective becomes one line, so the week has room. It still opens the objective.
- A weekly goal that doesn't count days could use the same trail, with a camp at every fifth of the way.
- [The climb](../../streaks/climb/README.md) also moves one step a day. It stays on its own page and counts days without a break. The trail starts again every Monday and allows two days off.
- Not drawn yet: large text, a finished daily goal, offline, waiting to sync and recording.

## First round: the three ways

| | This week is | For | Against |
| --- | --- | --- | --- |
| **A · The week's cloth** | A cloth on two rods, with a stamp for every day out | Clearest difference. Everything fits without scrolling. A weekly goal that doesn't count days can show a bar on the same cloth. | The daily notes get narrower. |
| **B · Side by side** | A tall trail map, with a camp for every day out | The most to look at. Both are at eye level. | Only fits a goal that counts days. Large text needs another layout. |
| **C · Flags for the week** | A string of flags, one for every day out | The daily notes hardly change. | Only fits a goal that counts days. The week comes before today. |

## The same in every version

- **"Today" and "This week" are written out**, each with its time left. The notes no longer repeat it.
- **Rewards** use the coin picture instead of the word. Screen readers still say "coins".
- **The day a stamp was earned is not shown**, because the server only sends how many days count.
- Goals, targets, rewards, deadlines and collecting do not change.

[build_mockups.py](build_mockups.py) draws the first round, [build_trail.py](build_trail.py) the second and [build_board.py](build_board.py) the board and [build_more.py](build_more.py) the other goals and the last states. Numbers are illustrative.
