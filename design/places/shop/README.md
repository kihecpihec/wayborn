# Shop · The market stall

**Approved by Ismar on 23 December 2026. Built on 24 December 2026.** [Record and differences](../../../docs/places-implementation.md#shop) · [Overview](overview.png) · [The trader, his stall and motion](review/M01.png) · [Frame index](screens.json)

Part of [Places](../README.md). The Shop is a market stall run by an old trader. The goods hang on his rail with a price tag, and a mirror shows you wearing what you tap. The 27 frames are 390 × 844 pt with 2× exports. Items, prices and descriptions are the ones on the server today. Balances and the new price in frame 13 are illustrative.

## Flow

| Step | Frames |
| --- | --- |
| **At the stall.** Look, try on, buy and wear, all on one screen. | [01 Welcome](review/01.png), [02 Trying on](review/02.png), [03 Bought](review/03.png), [04 Wearing it](review/04.png), [05 More coins needed](review/05.png), [06 Head](review/06.png), [07 Outfit](review/07.png), [08 Pack](review/08.png), [09 Already yours](review/09.png), [10 Everything bought](review/10.png) |
| **When something is in the way.** | [11 Buying](review/11.png), [12 No answer](review/12.png), [13 New price](review/13.png), [14 Can't be bought](review/14.png), [15 Look not saved](review/15.png), [16 Connection lost](review/16.png), [17 Opening](review/17.png), [18 Closed](review/18.png), [19 During an adventure](review/19.png), [20 Large text](review/20.png) |
| **Coins.** The trader's coin box, with every coin in and out. | [21 Coins](review/21.png), [22 No coins yet](review/22.png), [23 Can't load coins](review/23.png), [24 Loading coins](review/24.png) |
| **Gear you earn.** It isn't sold, so you try it on in your own tent. | [25 Before level 20](review/25.png), [26 Earned gear](review/26.png), [27 Signature gear](review/27.png) |

## How it works

- **Goods.** The whole hanging item is one tap target, at least 95 × 118 pt. The rail scrolls sideways, and a tag gets wider when a name needs it. What you have on in the mirror is off its hook.
- **Trying on.** One thing at a time, over your saved look. It changes nothing until you tap Wear it now. Take off returns to your saved look.
- **Buying** takes one tap, as today. It never changes what you wear. After a lost answer, trying again can't charge twice.
- **The small picture** beside the name is you on the map.
- **What the trader says.** While you try something on, he says that item's own description from the server, so new items need no extra text. Everything else he says is one fixed line for each state. The bubble can grow to three lines.
- **He never carries news alone.** Prices, balances and errors are always in the plain text below him. VoiceOver reads his line once, after that text.
- **Large text** makes the tags, words and buttons bigger. The stall keeps its size.
- **During an adventure** the banner takes the space under the button. If a message is there too, the page scrolls.
- **Motion** is on the [board](review/M01.png). Reduce Motion keeps everything still.

## Decided

1. **One screen instead of two.** Today every item opens its own page with Preview and Saved look. In the stall you try it on and buy it right there. A shop item opened from Collection also opens the stall, with that item already on you.
2. **"Wear it now"** replaces "Save appearance" here and on earned gear. It does the same. Customize kept "Save appearance" until 26 December 2026. It now has the [gold tick](../wardrobe/README.md), and things can be bought there, too.
3. **Three new links.** "Collection" and "Coin history" while you aren't buying, and "Earn coins with goals" when you need more coins.
4. **Earned gear** is tried on in the tent from [Profile](../profile/README.md), with its description. The Close button goes, because Back does the same.

## Unchanged

Prices, coins, what is for sale and how things are earned stay as they are. The Shop still opens from Collection and Customize, and the coins in the header still open Coins. Gems, gifts, wish lists and new goods are separate plans and are not shown. [Colors and entrance](../../journeys/review/51.png) and the message for an out-of-date collection only take the tent's colors. A Founder's Crown page looks like frame 26 with "Yours to keep. Not sold in the shop."

## Art and sources

[build_shop.py](build_shop.py) draws the trader, the stall, the shutter and the coin box into [art](art/). The goods, characters, coin and tent are existing art.

The accessibility check only flags the paper price tags as 42 pt tall. They are part of the larger tap target, so this is not a problem. Text over pictures was checked by eye. Device checks have not been done.
