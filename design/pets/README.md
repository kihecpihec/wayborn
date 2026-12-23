# Pets · Unicorn

**Approved by Ismar on 22 December 2026.** Frames 01 to 05, 16 to 19 and the [trips](#trips) T01 to T13 are [built](../../docs/unicorn-capture.md). The trips replace 04 and 06 to 11. Frames 12 to 15 wait for Gems. The rules are PETS, PET_CAPTURE, PET_GROWTH and PET_USES in the [feature catalog](../../docs/specifications/FEATURES.md). [Editable OpenPencil file](Pets.fig) · [Overview](overview.png) · [Frame index](screens.json)

Ismar chose the direction on 22 December 2026: the first pet is a unicorn, unlocked at level 5. It captures the ground within 20 m of the player. Each player gets three captures, and more cost Gems. The 19 frames are 390 × 844 pt with 2× exports. Names, balances and Gem prices are illustrative.

## Flow

| Step | Frames |
| --- | --- |
| **Meet the unicorn.** The level 5 reward offers it and nothing is equipped automatically. Later it sits beside the other gear under Customize → Equipment → Pet. | [01 Reward](review/01.png), [02 Choose a pet](review/02.png), [03 Profile](review/03.png), [04 Unicorn](review/04.png), [05 Before level 5](review/05.png) |
| **Capture where you stand.** Tap the unicorn button, see exactly which places you would get, confirm. It works on the idle map and during an adventure, which keeps recording. | [06 Map](review/06.png), [07 Capture here?](review/07.png), [08 Captured](review/08.png), [09 During a walk](review/09.png), [10 Taking a rival's place](review/10.png) |
| **Extra captures.** After the free ones, a Gem capture always needs a second, separate confirmation that shows the balance and the next price. | [11 None left](review/11.png), [12 Confirm](review/12.png), [13 Captured](review/13.png), [14 Not enough Gems](review/14.png), [15 Daily limit](review/15.png) |
| **When it can't capture.** None of these uses a capture or Gems. | [16 Finding your spot](review/16.png), [17 Already yours](review/17.png), [18 Offline](review/18.png), [19 Checking](review/19.png) |

## Behavior the frames show

- The unicorn button shows only while the unicorn is equipped. Its badge counts today's free captures.
- The circle follows the accepted GPS position. Panning the map never moves it.
- The preview names every place and any rival who would lose one. The server decides the final result.
- The unicorn stays still while an adventure records. Reduce Motion always shows the still.
- After a lost response, the app asks for the existing result before it allows another try.

## Trips

**Approved by Ismar on 22 December 2026.** Frames T01 to T13 change a capture from instant to a 30-minute trip and let the unicorn's reach grow. They replace 04 and 06 to 11, except for the Gem parts. They sit on the second page of [Pets.fig](Pets.fig). [Overview](overview-trips.png) · [Frame index](trips.json) · [Film, 30 minutes in ten seconds](trip-motion.mp4)

| Step | Frames |
| --- | --- |
| **Send it, walk on, check on it.** Confirm where you stand. The unicorn stays there while you leave. Its button counts down, and tapping it shows the ground again. | [T01 Send](review/T01.png), [T02 On its way](review/T02.png), [T03 Map while it's away](review/T03.png), [T04 Check on it](review/T04.png), [T05 During a walk](review/T05.png) |
| **When it's back.** One notification without a location. Walkers win any place they loop first. A trip that finds nothing is given back. | [T06 Notification](review/T06.png), [T07 Back](review/T07.png), [T08 Someone was faster](review/T08.png), [T09 Nothing left](review/T09.png), [T10 No trips left](review/T10.png), [T13 Inbox](review/T13.png) |
| **Growing together.** Adventures with the unicorn widen its reach one metre at a time. | [T11 Unicorn page](review/T11.png), [T12 It grew](review/T12.png) |

**The trail is the timer** ([motion board](review/M01.png)). White dashes show the way round the ground. The rainbow covers the share of the trip that has passed, so at 15 minutes it is halfway round. It is worked out from the start time, so it is right whenever the app opens. The button's ring uses one colour per quarter, and the sheet's bar shows the same share. When the loop closes, the rainbow flashes and the ground turns yours. In real time the unicorn moves about 1 pt every two seconds, so it trots on the spot. Reduce Motion shows the still unicorn and the same trail, updated once a minute.

Finding your spot, Already yours, Offline and Checking keep frames 16 to 19, with "trip" in place of "capture".

### Approved rules

- A trip takes 30 minutes. One pet is out at a time. The day's trip counts when it is sent.
- Places become the player's when the trip ends, and they count in the round that is running then.
- Nobody else sees a pet at work, because it would show where its player stood.
- A trip that ends without any place is given back.
- Reach grows from 20 m to 30 m, one metre per step, after 5, 10, 20, 30, 40, 50, 65, 80, 95 and 105 km: 500 km in total, about six months at 20 km a week. Cycling counts for a third. Trips earn no growth.
- At 30 m a trip takes about 4.7 places instead of 3.2.

## At rest

Ismar asked on 23 December 2026 that the unicorn doesn't just stand still. These poses wait for his look. [Poses](rest-poses.png) · [One round](rest.gif)

- It blinks, flicks an ear, looks down and swishes its tail. In its meadow it also hops. One round takes about 14 seconds, and for most of it the unicorn just stands.
- The small unicorn on the map, by the campfire and at the Goals board blinks and swishes its tail.
- Every pose moves pixels of the approved stills and adds no color ([script](../../prototype/map/tools/buildPetIdleArt.py)).
- It stays still while an adventure records, on hidden screens and with Reduce Motion.

## Reach

A map place (H3 resolution 11) covers about 2,180 m² here, more than the 1,257 m² inside a 20 m circle. In 20,000 random positions around Maribor:

| Rule | Places per capture |
| --- | --- |
| Every place the circle touches (**shown**) | 1 to 4, average 3.2 |
| Only places whose centre is inside | 0 or 1. 42% of captures would get nothing |

The shown rule reaches ground beyond 20 m, because a touched place is captured whole.

## Decisions

Recorded in the [decision register](../../docs/decisions/next.md#22-december-2026--the-unicorn): three free captures per UTC day, extra ones at 5, 10 and 20 Gems up to six in total, every place the circle touches, and no XP or Coins. Free captures count towards rank, bought ones do not. The free captures ship first, and frame 11 leaves out its Gem button until Gems exist.

Still open before activation: GPS accuracy, fix age and a speed limit from tests on real phones, a review of position spoofing, and animation art.

## Art and sources

The unicorn and Gem are new draft pixel art in [art](art/), drawn on the character's pixel grid. The stills are approved. On a trip it trots along the rainbow trail, using two running poses drawn from the approved small unicorn. An idle animation remains to be drawn.

Other layers come from [Journeys](../journeys/README.md) 01, 05, 10, 25, 28 and 30, and the map credit follows the [Frontier review](../frontier-review/README.md). The close map is the app's own renderer at zoom 18, with real H3 places in central Ljubljana. Pixelify Sans draws 5 much like S, so titles avoid that digit.
