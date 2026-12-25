# Sound picks

**Picked and approved.** The rules are in the [AUDIO spec](../../docs/specifications/audio.md). Ismar listened and sent these picks on 24 and 25 December 2026, from the [sound board](https://claude.ai/artifact/3RX5ruxTB8xWyrBqXNNqL7) (private). Part of [Sound, motion and shopkeeper](README.md). The finished sounds of the giant and the tent are in this folder. What the app plays is in `prototype/map/assets/audio`.

## Music

| Place | Track | Author | Licence | Chosen |
| --- | --- | --- | --- | --- |
| Map | [SNES RPG Overworld](https://opengameart.org/content/snes-rpg-overworld) | Emma_MA | CC0 | Picked |
| Campfire | [Hush Hamlet](https://opengameart.org/content/10-more-chiptune-tracks-another-bag-of-chips), over a crackling fire | Zane Little Music | CC0 | Suggestion kept |
| Market stall | [Welcome to the Item Shop](https://opengameart.org/content/welcome-to-the-item-shop) | congusbongus | CC0 | Suggestion kept |
| Frontier, the stone giant | [Up and Right](https://opengameart.org/content/up-and-right) | ansimuz | CC0 | Picked again for the giant |
| Guild hall | [Home Town](https://opengameart.org/content/jrpg-pack-2-towns) | Juhani Junkala | CC0 | Picked |
| Tent | [Childhood Friends](https://opengameart.org/content/jrpg-pack-4-calm) | Juhani Junkala | CC0 | Picked |

Licences are as listed on each page on 24 December 2026.

**SNES RPG Overworld:** use only the current file, "loop II". The first version used instrument samples from Chrono Trigger. A moderator raised it on the page, and the author replaced them in January 2017. Nobody there raised the melody. Before a public release, someone who knows the game should listen once.

## Sounds

[make_sounds.py](make_sounds.py) makes every sound except the stone giant's and the unicorn coming back, which is "Load" from [Chimey UI Sounds](https://opengameart.org/content/chimey-ui-sounds) (MouseBYTE, CC0).

- **Closing a loop** gets a sound. This is the one addition to start, pause, resume and finish during an adventure.
- **The trader's voice** stays, very quiet: four soft syllables (`voice-trader-soft`), only when he greets you and after you buy. On the board it is 13.5 dB quieter than most other sounds.
- **Dropping a league** gets a soft step down (`league-down`), quieter than going up. It plays with "Moved down to …" on a round result.
- **Your character** has no voice. The unicorn has one.

- **Onboarding** has `road-night`, `road-morning` and `road-steps`, also from make_sounds.py.

## The stone giant

Ismar picked "Rough boulder". The finished files are in [giant](giant). [make_giant_sounds.py](make_giant_sounds.py) builds them from these recordings, placed at the times of his animation.

| File | Moment | Picked |
| --- | --- | --- |
| `giant-wakes` | He wakes up | Only stone |
| `giant-passes` | You pass somebody | Stone, then two happy hops |
| `giant-breaks` | You move up a league | Breaking stone into `league-up` |
| `giant-lifts`, `giant-first` | You gain a place on a board | Parts of the same stone |

| Recording | Author | Licence |
| --- | --- | --- |
| [Kettlebell concrete drag](https://freesound.org/s/545562/) | rsellick | CC0 |
| [Rock sliding](https://freesound.org/s/799521/) | Throndronis | CC0 |
| [Moving boulder](https://opengameart.org/content/moving-boulder) | themightyglider, from [IDLauncher](https://freesound.org/s/513236/) and [magnuswaker](https://freesound.org/s/522099/) | CC0, all three |
| [Breaking rock](https://opengameart.org/content/breaking-rock) | themightyglider, from [SoundCollectah](https://freesound.org/s/109360/) | CC0, both |
| [Various sound effects](https://opengameart.org/content/various-sound-effects-0): break_stone, dull_explosion | Spring Spring | CC0 |
| [Earthquake](https://opengameart.org/content/earthquake-and-open-sesame) | mieki256 | CC0 |
| [Cave in](https://opengameart.org/content/cave-in) | StarNinjas | CC0 |
| [75 breaking, falling and hit sounds](https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx) | rubberduck | CC0 |

Licences are as listed on each page on 25 December 2026. The two Freesound recordings are the site's MP3 previews.

## The tent (Customize)

Approved by Ismar on 25 December 2026, with real cloth. The finished files are in [tent](tent). [make_tent_sounds.py](make_tent_sounds.py) builds them from these recordings.

| File | Moment | What you hear |
| --- | --- | --- |
| `tent-opens` | Customize opens | A zipper, then the flap |
| `wear-hat`, `wear-outfit`, `wear-pack` | Clothes go on | Light cloth, heavier cloth, leather and a buckle |
| `new-body` | Another body | Cloth and four rising notes |
| `new-hair` | Another hairstyle or beard | Two snips |
| `new-color` | Another color or face detail | A dab of paint |
| `new-backdrop` | Another view | Canvas pulled across |
| `pet-joins` | The unicorn comes along | Three hoof steps and bells |

| Recording | Author | Licence |
| --- | --- | --- |
| [50 RPG sound effects](https://opengameart.org/content/50-rpg-sound-effects): cloth, leather, belt, book | Kenney | CC0 |
| [Canvas tent 4](https://freesound.org/s/66776/) | kevinkace | CC0 |
| [Zipper for a tent or large bag](https://freesound.org/s/438985/) | vintage2005 | CC0 |
| [scissors;snips](https://freesound.org/s/629513/) | Abir19 | CC0 |

Licences are as listed on each page on 25 December 2026. The three Freesound recordings are the site's MP3 previews.

## Behavior, suggestions kept

- No music while an adventure is paused.
- The player's own music or podcast keeps playing, and Wayborn's music waits.
- The phone's silent switch silences Wayborn too.
