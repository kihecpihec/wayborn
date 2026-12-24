# Sound picks

**Picked, not approved for implementation.** The rules are in the [AUDIO spec](../../docs/specifications/audio.md). Ismar listened and sent these picks on 24 and 25 December 2026, from the [sound board](https://claude.ai/artifact/3RX5ruxTB8xWyrBqXNNqL7) (private). Part of [Sound, motion and shopkeeper](README.md). Audio files are not in the repository yet.

## Music

| Place | Track | Author | Licence | Chosen |
| --- | --- | --- | --- | --- |
| Map | [SNES RPG Overworld](https://opengameart.org/content/snes-rpg-overworld) | Emma_MA | CC0 | Picked |
| Campfire | [Hush Hamlet](https://opengameart.org/content/10-more-chiptune-tracks-another-bag-of-chips), over a crackling fire | Zane Little Music | CC0 | Suggestion kept |
| Market stall | [Welcome to the Item Shop](https://opengameart.org/content/welcome-to-the-item-shop) | congusbongus | CC0 | Suggestion kept |
| Peak | [Up and Right](https://opengameart.org/content/up-and-right) | ansimuz | CC0 | Suggestion kept |
| Guild hall | [Home Town](https://opengameart.org/content/jrpg-pack-2-towns) | Juhani Junkala | CC0 | Picked |
| Tent | [Childhood Friends](https://opengameart.org/content/jrpg-pack-4-calm) | Juhani Junkala | CC0 | Picked |

Licences are as listed on each page on 24 December 2026.

**SNES RPG Overworld:** use only the current file, "loop II". The first version used instrument samples from Chrono Trigger. A moderator raised it on the page, and the author replaced them in January 2017. Nobody there raised the melody. Before a public release, someone who knows the game should listen once.

## Sounds

[make_sounds.py](make_sounds.py) makes every sound except the unicorn coming back, which is "Load" from [Chimey UI Sounds](https://opengameart.org/content/chimey-ui-sounds) (MouseBYTE, CC0).

- **Closing a loop** gets a sound. This is the one addition to start, pause, resume and finish during an adventure.
- **The trader's voice** stays, very quiet: four soft syllables (`voice-trader-soft`), only when he greets you and after you buy. On the board it is 13.5 dB quieter than most other sounds.
- **Dropping a league** gets a soft step down (`league-down`), quieter than going up. It plays with "Moved down to …" on a round result.
- **Your character** has no voice. The unicorn has one.

## Behavior, suggestions kept

- No music while an adventure is paused.
- The player's own music or podcast keeps playing, and Wayborn's music waits.
- The phone's silent switch silences Wayborn too.
