# Music and sounds

Contract `audio-v1` for [AUDIO](FEATURES.md). **Rules and [Settings frames](../../design/sound-and-motion/README.md#sound-in-settings--approved) approved by Ismar on 25 December 2026. Being built, not released.** On the same day he approved the sounds inside the tent and asked for the build. The tracks and sounds are his [picks](../../design/sound-and-motion/PICKS.md) of 24 and 25 December 2026. The [decision entry](../decisions/next.md) has his answers.

Every place has its own music. The walk is quiet. Small sounds mark the moments that matter.

## Music

| Place | Screens | Track |
| --- | --- | --- |
| Map | Idle Map, Goals, the last onboarding screen | SNES RPG Overworld |
| Campfire | Activity, and an adventure's result | Hush Hamlet, over a crackling fire |
| Market stall | Shop, Coins | Welcome to the Item Shop |
| The stone giant | Frontier | Up and Right |
| Guild hall | Guild | Home Town |
| Tent | Profile, Customize, Collection, the unicorn's page | Childhood Friends |

Sheets, Settings, the inbox and any screen not listed keep the music of the place they were opened from.

- **During an adventure there is no music anywhere in the app.** It fades out over 1.6 seconds when the player taps Play and stays off while Wayborn looks for GPS, records, is paused or was interrupted. It comes back when the adventure is finished or discarded.
- **Repeating.** A track plays twice, rests for 15 seconds, then slowly comes back over 4 seconds and plays twice again. The campfire keeps crackling during the rest. *The 4 seconds are a trial value.*
- **In Frontier the music comes after the sound.** While the giant or a league result sounds, Up and Right is silent. When the sound has ended, it slowly comes in over 4 seconds. Opening Frontier works the same way: the giant wakes up first, then the music starts. While a board loads, the music waits for up to 3 seconds, so it doesn't start just to stop again. If nothing sounds, it starts as in any other place. If it was already playing, it fades out over 0.3 seconds and later continues where it stopped. *The seconds are trial values.*
- **Changing places.** The old track fades out and the new one fades in over 0.7 seconds, once the player has stayed for one second. Back within five minutes, a track continues where it stopped. *Trial values.*
- **Big moments.** The music drops to a quarter of its volume while a level-up sounds, or a league result opened outside Frontier.

### Onboarding: night turns into morning

Two quiet loops change places along the road. There is no music until the last screen.

| Screen | Night: crickets, a distant owl | Morning: birds |
| --- | --- | --- |
| Welcome and every sign-in screen | 100% | 0% |
| Your name | 85% | 5% |
| How you travel | 60% | 25% |
| Find yourself | 32% | 55% |
| Where you play | 12% | 85% |
| Morning | 0% | 100% |

- They cross over in 1.4 seconds, while the road moves. *Trial values.*
- **On the morning screen the Map track fades in** over 4 seconds and carries on into the Map without starting again. The birds fade out when the player enters the world.
- **The Music switch controls these loops**, and they follow the same rules for the phone as the music. While nobody is signed in, the switches as last used on this phone apply. On a new phone both are on.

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
| The tent opens | Customize opens, once per visit. It opens over Profile's own music, which carries on. | `tent-opens` |
| You change clothes in the tent | Another hat, shirt, pants, shoes or pack goes on. Your own hair instead of a hat counts as a hat; a shirt, pants and shoes count as outfit. | `wear-hat`, `wear-outfit`, `wear-pack` |
| You change your character | Another body. Another hairstyle or beard. Another skin, hair or eye color, another face or face detail. | `new-body`, `new-hair`, `new-color` |
| Another view | Another backdrop is shown behind your camp, also one you don't have yet | `new-backdrop` |
| The unicorn comes along | You choose it in the tent. "No pet" is silent. | `pet-joins` |
| A goal is done, you collect coins | The server confirmed the collected goal. Coins follow only if there are any. | `goal-stamped`, `coins-collected` |
| You level up | The reward screen shows a new level | `level-up` |
| The road moves on | In onboarding, the player walks to the next stop | `road-steps` |
| The giant wakes up | He lifts the first three on a scoreboard. Once for each board after the app opens, as his animation. | `giant-wakes` |
| You gain a place on a board | The arm that lifts you to second or third place comes up again, or you land on his head as first | `giant-lifts`, `giant-first` |
| You pass somebody in your league | His hands change height and you hop twice | `giant-passes` |
| You move up a league | The giant's old shell cracks and breaks. The league sound is part of it and ends as he opens his eyes. | `giant-breaks` |
| Your league goes up, without the breaking shell | The player first opens a round result that says "Promoted to …" somewhere else, or with Reduce Motion | `league-up` |
| You drop a league | The player first opens a round result that says "Moved down to …" | `league-down` |
| The unicorn speaks | Its bubble opens and no other sound is playing | `voice-unicorn` |

The player's own character has no voice. A round result that says "Stayed in …" or "weren't placed" is silent. Guild leagues use the same sounds. A promotion sounds once, with the breaking shell or without it, never both.

**The giant's sounds belong to his pictures.** They start with the animation, at the times in `scoreboard/giant.ts`. If the player leaves, they fade out with it over 0.3 seconds. If a sound isn't ready when the animation starts, it is skipped. With Reduce Motion he doesn't move and makes no sound, and onboarding has no footsteps.

**In the tent each tap answers at once.** These sounds follow the preview, so they play before anything is saved. A new choice cuts off the one before it. Tapping what is already chosen, the arrow that takes changes back, a season's secret, turning around and switching between the sections are silent. Trying on what isn't yours sounds like wearing it. Saving plays `wear-it`, buying `buy`, and a save or purchase that fails `not-now`.

**Only real doors open with a sound:** the stall's shutter and the tent. Every other screen opens silently.

**Silent on purpose.** Each discovered place, every estimate, tabs, switches and lists keep the vibration they have or stay as they are. So do rewards without a picked sound: mastery, achievements, new gear, the unicorn growing and a new season.

**One at a time.** Two sounds never play over each other. Apart from the tent's choices, if they arrive together, the first one in this order plays and the others are dropped: league, level-up, fog, goal and coins, the unicorn, the giant, everything else. The breaking shell counts as league. Goal and coins count as one. A voice waits for the sound before it and is dropped when its bubble has gone.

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
| The breaking shell | -17.5 dB for the stone, without the bass under 250 Hz |
| The giant's other sounds | -21 to -23 dB, measured the same way |
| The tent | Opening -21 dB, clothes and the unicorn -24, body and backdrop -23, colors -27, scissors -29. Measured without the bass under 250 Hz, loudest 60 ms. |
| Footsteps in onboarding | -27 dB |
| Night and morning, at 100% | -31 and -30 LUFS |
| The unicorn's voice | -20 dB |
| The trader's voice | -30 dB |

## Files

All audio ships inside the app, at most 10 MB together. The picks take 10.9 MB as they are on the board, so the music is stored at 96 instead of 128 kbit/s, about 8 MB in all. A manifest beside the files names each one's source page, author, licence, changes and checksum. A file without a complete row fails the checks. Only the team's own audio, CC0 or CC BY is allowed. "Map data and licences" in Settings credits the authors, also where CC0 does not ask for it.

Before a public release someone who knows Chrono Trigger listens to SNES RPG Overworld once. If they recognize a melody, Grasslands (Juhani Junkala, CC0) takes its place.

## Building it

Targets under `prototype/map/src`: a new `audio/` folder with one provider above the tabs, `ui/haptics.ts` and its callers, `WalkSession.tsx` for the adventure's phase, `scoreboard/GiantScene.tsx`, `entry/Road.tsx` and the sign-in screens, the Shop and Customize in `economy/`, and `settings/`. No server change, no migration and no new data about the player.

- **`expo-audio` is a new native module.** It needs a new build for TestFlight. An over-the-air update can't deliver it, and builds without it keep working because updates only reach the same native runtime.
- **Its defaults ask for too much.** Set `microphonePermission` and `recordAudioAndroid` to `false` and `enableBackgroundPlayback` to `false`. Wayborn must not ask for the microphone or play in the background.
- **It can't tell whether other audio is playing** (checked in 58.0.12). iOS and Android both can, so the rule above needs a small module of our own. If that is not wanted, the rule has to change, because Wayborn's music would play over the player's.
- **Its mode:** `playsInSilentMode: false` and `interruptionMode: "mixWithOthers"`. "Do not mix" would stop the player's music.
- **Recording comes first.** No audio work may run in the location task or delay a sample. The audio module is loaded after the Map can be used.

## Before it is released

The two recordings with audio and without it (AUDIO-12) and the other [phone checks](../testing/audio-device-test.md) pass, and Hanan reviews them. Merging to `dev` sends a build to the beta testers, so it waits for Ismar's yes. Only the approved Settings frames change, no other screen.
