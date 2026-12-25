# Sound, motion and shopkeeper · Exploration

**Exploration only, except music and sounds.** The storyboards are not approved for implementation. The direction comes from Ismar's [21 December 2026 decision](../../docs/decisions/next.md#21-december-2026--sound-motion-and-shopkeeper-exploration). Music and sounds are picked ([PICKS.md](PICKS.md)) and written up as [AUDIO](../../docs/specifications/audio.md). Its rules are approved, so are its [Settings frames](#sound-in-settings--approved). It is being built. That spec replaces section 3 and its open questions. The shopkeeper has since been [built](../places/shop/README.md). Frames go in an editable OpenPencil file in this folder. Exports go in `review/`.

Keep **Native experience. Pixelated world. Effortless interaction.** Native chrome stays native. The pixel world gets the motion and the character. Tokens come from [tokens.json](../tokens.json). Names, prices and lines in these frames are illustrative.

## Sound in Settings · approved

Approved by Ismar on 25 December 2026. Editable in [Sound.fig](Sound.fig). Drawn in the app's current look, with the switch and row the other Settings pages use.

![Settings with a Sound row, and the Sound page in four states](review/overview.png)

| Frame | State |
| --- | --- |
| [A1](review/A1.png) | Settings has a tenth row, Sound, after Map & display. The last row now needs a short scroll. |
| [A2](review/A2.png) | The Sound page with both switches on, as it starts |
| [A3](review/A3.png) | Music off |
| [A4](review/A4.png) | Both off |
| [A5](review/A5.png) | Large text |

The Sound row says "On", "Sounds only", "Music only" or "Off". The page needs no loading, error or offline state, because the switches live on the phone.

Built on `t3/audio`. Each frame beside the app in an Android emulator, with Android's own switches, arrow and tab bar:

![A1, A2, A3 and A5, each next to the built page](review/built-android.png)

## 1 · Shopkeeper (SK)

A pixel character who runs the existing Shop (`/profile/customize` → shop). The keeper is part of the shop, not a banner. The shop keeps one obvious action per item, fixed prices and the existing try-on, purchase confirmation and Owned states. No spins, wheels, mystery items or timers.

| Frame | State | Question to answer |
| --- | --- | --- |
| SK01 | Shop opens: the keeper behind a stall above the item grid, with a greeting | Does the keeper fit above the grid without pushing items below the fold? |
| SK02 | Browsing: swiping along the stall shelf instead of the grid | Is a shelf faster than the grid? Keep the grid as the accessible list. |
| SK03 | Try-on: the player's avatar wears the item, and the keeper reacts | Does a reaction help, or does it distract from the avatar? |
| SK04 | Purchase confirmed: one speech bubble ("Ooh, I like this one!") | Line length, how long the bubble stays and how it is dismissed |
| SK05 | Not enough coins: a kind line, with the coins still needed | Helpful, never pushy. No suggestion to buy coins. |
| SK06 | Already owned or equipped | Does the keeper say anything at all? |

Draft lines, to be replaced by approved copy: "Ooh, I like this one!", "That suits you.", "Fresh from the trail.", "Bold choice. I respect it.", "Come back once you've walked a little more." A line is chosen from a small pool. It never shows a price, a timer or pressure to buy, and it is cosmetic only.

Variants to compare: **A** the keeper above the grid, **B** the keeper beside the try-on avatar, **C** the keeper only appears on purchase.

Accessibility: lines are real text that screen readers announce once. The bubble never blocks a button. Reduce Motion shows the keeper still.

## 2 · Animation storyboards (AN)

Each storyboard shows key frames side by side, with the frame time in ms, the trigger and the Reduce Motion end state. Playback follows the existing pixel sprite-strip pattern in [motion.json](../m10-1/motion.json): fixed frame steps and nearest-neighbour edges, without easing on pixel art. Reward motion plays only after the server confirms.

| ID | Moment | Trigger |
| --- | --- | --- |
| AN01 | Fog lifting off a confirmed discovery, showing the terrain underneath | Confirmed discovery after sync |
| AN02 | Avatar walk cycle on the map | Adventure recording. Check battery. |
| AN03 | Capture loop closing, then the land filling in | Confirmed capture |
| AN04 | Level-up | Confirmed level |
| AN05 | Coins counting up on a receipt | Confirmed reward |
| AN06 | Purchase in the shop, with the keeper's reaction (with SK04) | Confirmed purchase |
| AN07 | League promotion badge reveal | Released round result |

Animated territory styles stay out of scope (T1).

## 3 · Sound and music map (AU)

One board listing every sound and music zone. Music plays by default and **stops when an adventure starts**.

| Zone | Music | Sounds |
| --- | --- | --- |
| Map, idle | Calm exploration loop | Button and sheet sounds only where native controls have none |
| Adventure (waiting for a fix, recording, paused) | Silent | Start, pause, resume and finish only. Proposal: no sound for each discovery while walking. |
| Shop and Customize | Shopkeeper theme | Try-on, purchase, equip |
| Frontier | Competition theme | Promotion and season start stingers |
| Rewards, level-up, receipts | Short stinger over the current music | Coins, level-up |

Open questions for Ismar: does music return while an adventure is paused? Does game music wait when the player's own music or podcast is playing? Does it follow the iPhone silent switch? The proposal is to wait for other audio and follow the silent switch.

Sources: made by the team or open-licensed (CC0 or CC BY). Each file gets a row in an asset licence list: file, source URL, author, licence and attribution text. Short chiptune loops suit the pixel world. Playing audio in the app later needs `expo-audio`. That is a new native module, so it needs a new build and an over-the-air update can't add it.
