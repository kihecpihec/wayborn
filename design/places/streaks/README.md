# Streaks · The cairn

**Replaced on 24 December 2026 by [the climb to the moon](climb/README.md), before anything was built.** The rules below still hold for the climb, where the wedge is called a freeze. Its pictures and the four hills are used there.

| Current mockups | |
| --- | --- |
| [Every day](mockups/1-every-day.png) | Goals, today’s stone, found, laid. [Laying a stone, animated](mockups/laying-a-stone.gif) |
| [Seven days and after](mockups/2-seven-days.png) | The clear valley, the next hill, all cairns, how it works |
| [First day, wedges and missed days](mockups/3-missed-days.png) | |
| [The rest](mockups/4-the-rest.png) | Part of the way, waiting to sync, offline, large text |
| [The four hills](mockups/5-four-hills.png) | Castle, bay, mill, snow |
| [The sign on Goals](mockups/6-the-sign.png) | Six states |

## Agreed rules

- **A wedge can save a missed day.** Every day that counts has a 10% chance of giving one. At most two, used automatically, never sold. The ones you hold lie in the grass beside the cairn.
- **Coins:** 5, 10, 15, 25, 30, 40, 50 and 100 for days 1, 3, 5, 7, 10, 14, 21 and 30 in a row, then again from the start. Starting over after a missed day does not pay the same early days again. The line under the count always names the next coins.
- **A day ends at midnight UTC**, shown in local time.
- **Four hills**, seven stones each, then they repeat.

## What changed since 23 December

- The app’s own fonts and icons, the red high-top, and today’s Goals page without the tab bar. The cairn pages stand above the tabs too.
- Coins, a found wedge and an offline state are new. All cairns shows every hill as a small picture of its own view.
- The bay has all seven mornings. The mill and the snow are new places. They follow the approved [backdrops](../../backdrops/README.md), but reaching a hill does not unlock a backdrop.

Still open: the special items for days 30, 60, 100, 180 and 365, which get their own design. If two days are missed and two wedges are left, both are used and the text names both days.

[build_hills.py](build_hills.py) draws the new hills, [build_mockups.py](build_mockups.py) and [render_mockups.mjs](render_mockups.mjs) make the pictures, and [build_animation.py](build_animation.py) the animation.

# The first proposal, 23 December 2026

Everything below is Hanan’s original proposal. Where it differs, the mockups and rules above are newer. [Overview](overview.png) · [Eight mornings, one stone and the sign](review/M01.png) · [Frame index](screens.json) · [OpenPencil](Streaks.fig)

Hikers leave a stone on the cairn. Here, every day you go out you bring one back, carve the day into it and lay it on a hilltop at dawn. Each stone lowers the mist, so the valley shows a little more of itself. The 16 frames are 390 × 844 pt with 2× exports. Names, dates and numbers are illustrative, but they belong to one example player, and the build script counts every total from that player’s dates.

## Flow

| Step | Frames |
| --- | --- |
| **The way in.** A wooden sign hangs from the eaves of the Goals board and says what is left to do today. | [01 Goals](review/01.png), [13 A long board](review/13.png), [16 Large text](review/16.png), and ten states on the [board](review/M01.png) |
| **Today.** Go out, find the stone, lay it. | [02 Today’s stone is waiting](review/02.png), [14 Part of the way](review/14.png), [03 Earned, not laid yet](review/03.png), [04 Laid](review/04.png) |
| **Seven stones.** The valley is clear, and the mist opens on tomorrow’s hill. | [05 Seven days](review/05.png) |
| **Day eight.** The first stone on another hill, by the sea. The count goes on. | [15 Another place](review/15.png) |
| **Look back.** One hill for every seven stones, and the last 30 days as a calendar of stones. | [06 All cairns](review/06.png) |
| **First day.** | [07 First day](review/07.png) |
| **After a missed day.** | [08 With a wedge](review/08.png), [09 A new pile](review/09.png) |
| **The rest.** | [10 Waiting to sync](review/10.png), [11 How cairns work](review/11.png), [12 Large text](review/12.png) |

## Design decisions

- **The reason to come back is the view.** On day 4 a cross stands in the mist. On day 5 it is a chapel, on day 6 the chapel stands in a lake. There is no countdown, no warning color and no sad character.
- **The sign is always in sight.** It hangs in the strip of roof above the first note, so no note moved and none is covered. The action comes first and the count second. On a long board the title, section switch, roof and sign stay in place, and the notes scroll under them.
- **The stone shows how far you are.** It fills from the left with confirmed minutes. The time left is rounded up to whole minutes, so “2 more minutes” is never too low.
- **Earned and laid are two numbers.** Frame 03 already says “5 days in a row”, because the server has confirmed the day. Under it stands “4 stones laid, 1 to lay”. Laying the stone changes the second line and turns the count gold, but adds nothing to it.
- **Day eight is somewhere else.** Frame 05 shows the next hill with its empty place. Frame 15 is that hill: a lighthouse, a sail and the finished cairn in the distance. The count reads 8 and only the cairn starts again.
- **The cairn is the calendar.** Weekdays are cut into the stones, so the page needs no row of seven circles.
- **The count starts over, the place doesn’t.** After a missed day the stones and the view stay, and the next stone starts a second pile on the same hill. A robin has moved into the old one.
- **A freeze is a wedge**, the small stone that keeps a cairn level. It holds the place of a missed day without adding a stone, just as a freeze keeps the count without raising it.
- **The tap is only the ritual.** The day counts when the server confirms it. A stone nobody lays settles by itself.
- **Same signs as the other places.** Gold is ready, a dashed edge is waiting to sync, and scenery is tappable only through a label. The whole sign is one tap target, 318 × 60 pt. The small cairn on the grass in frame 01 is only scenery.
- **Dawn is new.** The other places are day, dusk, night or indoors. Here the words sit in pale mist, with dark text.
- **Numbers are set in Inter.** In Pixelify Sans the 5 reads as an S and 12 as 18. Pixelify stays for lines without a number.
- **The app never says “streak”.** It says “5 days in a row”.

## Rules shown here are proposals

[STREAK](../../../docs/specifications/FEATURES.md) is planned for M13 and its [D31 changes](../../../docs/decisions/next.md) are not reconciled yet.

| Shown | Where it stands |
| --- | --- |
| 5 minutes a day, UTC days, 48 hours to sync | In STREAK and D31, awaiting approval |
| Partial minutes | **New.** STREAK defines the 300 seconds but no progress towards them. The server has to return the confirmed seconds for today. |
| Wedges: found by chance, at most two, used automatically | D31 approves a trial, but the frozen STREAK rule still forbids freezes. Without them, frame 08 and one row of frame 11 go. |
| 30-day calendar | STREAK puts it on Goals. Here it is two taps away, under All cairns. |
| Seven stones to a hill, and piles after a gap | **New.** Only presentation, but it needs each player’s total of confirmed days, not just the last 30. A late sync can move later stones along by one. |

## Open questions

1. **What comes after the second hill?** Two places are drawn. The other approved [backdrops](../../backdrops/README.md) could supply more, or the places can repeat.
2. **Is a hill the same thing as a backdrop?** The lighthouse comes from the Beacon Bay backdrop. Reaching the hill does not unlock that backdrop, and the page doesn’t name it.
3. **Can the top of Goals stay in place?** The sign takes about 70 pt that would otherwise scroll away on long boards.
4. **Where do coins and cosmetics go?** D31 lists coins from day 1 to 30 and cosmetics from day 30. They are left out, because the amounts aren’t final and the page works without them.

The Goals notes sit exactly where the approved frames have them, but some values differ. Nothing has been walked yet in frames 01 and 16, and frame 13 shows three daily goals finished yesterday. At 9:41 on a Wednesday the day has 15h 19m left and the week 4d 15h, and the weekly goal can’t be past 2 of 5. The approved frames say 6h 12m, 4d 6h and 3 of 5. They are untouched.

Not drawn: an outdated calendar offline (STREAK-06), more than one missed day, and any reminder. The cairn is private, so it never appears in a camp, a guild or a friend’s activity.

## Art and sources

[build_streaks.py](build_streaks.py) draws the mornings, stones and small cairns into [art](art/) and needs NumPy and Pillow. [build_screens.py](build_screens.py) writes the editable frames into [source](source/). [render.ts](render.ts) turns those into Streaks.fig, the exports and the overview. The Goals board, tab bar, character, unicorn, icons, burst and lighthouse are existing work.

Text on mist and on the stone faces has a contrast of at least 4.5 to 1, as does the text on the sign. The large count over the sky has at least 3 to 1. Device checks have not been done, because nothing is built.
