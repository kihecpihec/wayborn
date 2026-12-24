# Music and sounds

Contract `audio-v1` for [AUDIO](FEATURES.md). **Rules approved by Ismar on 25 December 2026. Nothing is built.** The [Settings frames](../../design/sound-and-motion/README.md#sound-in-settings--for-approval) are drawn and still need approval. The tracks and sounds are Ismar's [picks](../../design/sound-and-motion/PICKS.md) of 24 and 25 December 2026. The [decision entry](../decisions/next.md) has his answers.

Every place has its own music. The walk is quiet. Small sounds mark the moments that matter.

## Music

| Place | Screens | Track |
| --- | --- | --- |
| Map | Idle Map, Goals, onboarding after sign-in | SNES RPG Overworld |
| Campfire | Activity, and an adventure's result | Hush Hamlet, over a crackling fire |
| Market stall | Shop, Coins | Welcome to the Item Shop |
| Peak | Frontier | Up and Right |
| Guild hall | Guild | Home Town |
| Tent | Profile, Customize, Collection, the unicorn's page | Childhood Friends |

Sign-in is silent. Sheets, Settings, the inbox and any screen not listed keep the music of the place they were opened from.

- **During an adventure there is no music anywhere in the app.** It fades out over 1.6 seconds when the player taps Play and stays off while Wayborn looks for GPS, records, is paused or was interrupted. It comes back when the adventure is finished or discarded.
- **Repeating.** A track plays twice, rests for 15 seconds, then slowly comes back over 4 seconds and plays twice again. The campfire keeps crackling during the rest. *The 4 seconds are a trial value.*
- **Changing places.** The old track fades out and the new one fades in over 0.7 seconds, once the player has stayed for one second. Back within five minutes, a track continues where it stopped. *Trial values.*
- **Big moments.** The music drops to a quarter of its volume while a level-up or a league result sounds.

## Sounds

Each sound plays when the event really happens, never on a tap that is still waiting for an answer.

| Moment | Plays when | Sound |
| --- | --- | --- |
| You start | An adventure begins to look for GPS | `start` |
| GPS found you | Its first accepted fix. Not when a lost signal returns. | `gps-found` |
| You pause, you carry on | The player pauses or continues. Not when the app was interrupted. | `pause`, `resume` |
| You close a loop | The phone finds a new loop, together with today's vibration | `loop-closed` |
| You finish | The finished adventure is saved on the phone | `finish` |
| The fog lifts | The player first sees a confirmed adventure with at least one new place | `fog-lifts` |
| The unicorn sets off | The server accepted the trip | `unicorn-goes` |
| The unicorn comes back | The player first sees a trip that captured something | MouseBYTE, "Load" |
| The stall opens | The shutter goes up, once per visit | `shutter-up` |
| The trader speaks | His greeting, after the shutter, and his thanks after a purchase. Nothing else he says. | `voice-trader-soft` |
| You try something on | Another item goes on in the mirror | `try-on` |
| You buy it, you wear it | The server confirmed it | `buy`, `wear-it` |
| That didn't work | A purchase, saved look, collected goal or trip failed | `not-now` |
| You take a note off the board | A goal opens from the notice board | `note-unpinned` |
| A goal is done, you collect coins | The server confirmed the collected goal. Coins follow only if there are any. | `goal-stamped`, `coins-collected` |
| You level up | The reward screen shows a new level | `level-up` |
| Your league goes up | The player first opens a round result that says "Promoted to …" | `league-up` |
| You drop a league | The player first opens a round result that says "Moved down to …" | `league-down` |
| The unicorn speaks | Its bubble opens and no other sound is playing | `voice-unicorn` |

The player's own character has no voice. A round result that says "Stayed in …" or "weren't placed" is silent. Guild league results use the same two sounds.

**Silent on purpose.** Each discovered place, every estimate, tabs, switches and lists keep the vibration they have or stay as they are. So do rewards without a picked sound: mastery, achievements, new gear, the unicorn growing and a new season.

**One at a time.** Two sounds never play over each other. If they arrive together, the first one in this order plays and the others are dropped: league, level-up, fog, goal and coins, the unicorn, everything else. Goal and coins count as one. A voice waits for the sound before it and is dropped when its bubble has gone.

**Once.** A reward sound plays the first time its result is shown on this phone. Opening the result again, restarting, a second answer or a retry stays silent.

## Rules for the phone

- **Two switches in Settings:** Music and Sounds. Both start on. They take effect at once, are kept on the phone for each account, and are not sent to the server. The vibrations do not depend on them.
- **The player's own audio comes first.** If music or a podcast is already playing, it keeps playing at its volume and Wayborn's music waits. Short sounds still play. Wayborn's music may start at the next change of place after the other audio has stopped.
- **The silent switch silences everything.** On Android that is the ringer's silent and vibrate modes. Many Android players keep their phone on vibrate and will hear nothing.
- **Only on screen.** Everything stops within a second when the phone locks or the app leaves the screen. A sound missed then is not played later. This includes closing a loop with the phone locked in a pocket.
- **Interruptions.** A call, an alarm or Siri pauses the music. When headphones are unplugged the music stops until the next change of place, so it never starts from the speaker.
- **Screen readers.** With VoiceOver or TalkBack on, the trader and the unicorn have no voice. No sound carries information that isn't also written on the screen.
- **Failure is silent.** A missing file, a blocked audio system or a full phone never delays, blocks or changes an action.
- **Web.** Browsers allow sound only after the first tap, so it starts there.

## Loudness

Start values, measured from the board at its default sliders. Check them on a phone speaker and on headphones.

| | Level |
| --- | --- |
| Music | -23 LUFS, campfire -25 |
| Sounds | -16.5 dB, loudest 120 ms |
| Dropping a league | -19.5 dB |
| The unicorn's voice | -20 dB |
| The trader's voice | -30 dB |

## Files

All audio ships inside the app, at most 10 MB together. A manifest beside the files names each one's source page, author, licence, changes and checksum. A file without a complete row fails the checks. Only the team's own audio, CC0 or CC BY is allowed. "Map data and licences" in Settings credits the authors, also where CC0 does not ask for it.

Before a public release someone who knows Chrono Trigger listens to SNES RPG Overworld once. If they recognize a melody, Grasslands (Juhani Junkala, CC0) takes its place.

## Building it

Targets under `prototype/map/src`: a new `audio/` folder with one provider above the tabs, `ui/haptics.ts` and its callers, `WalkSession.tsx` for the adventure's phase, and `settings/`. No server change, no migration and no new data about the player.

- **`expo-audio` is a new native module.** It needs a new build for TestFlight. An over-the-air update can't deliver it, and builds without it keep working because updates only reach the same native runtime.
- **Its defaults ask for too much.** Set `microphonePermission` and `recordAudioAndroid` to `false` and `enableBackgroundPlayback` to `false`. Wayborn must not ask for the microphone or play in the background.
- **It can't tell whether other audio is playing** (checked in 58.0.12). iOS and Android both can, so the rule above needs a small module of our own. If that is not wanted, the rule has to change, because Wayborn's music would play over the player's.
- **Its mode:** `playsInSilentMode: false` and `interruptionMode: "mixWithOthers"`. "Do not mix" would stop the player's music.
- **Recording comes first.** No audio work may run in the location task or delay a sample. The audio module is loaded after the Map can be used.

## Before anyone builds

1. Ismar approves the drawn Settings frames. No other screen changes.
2. Hanan reviews the recording and battery test (AUDIO-12).
