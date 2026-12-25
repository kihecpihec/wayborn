# Music and sounds on a phone

Evidence for the parts of [AUDIO](../specifications/audio.md) that only a real phone can show. Use one iPhone and one Android phone with a build that contains the audio modules. An over-the-air update can't deliver them. A row stays "Not yet reported" until a person has run it, and Hanan reviews the results before the release.

Before you start: sign in, turn on Music and Sounds in Settings → Sound, turn the ringer on and set the volume to about half.

| # | Steps | Expected |
| --- | --- | --- |
| 1 | Install fresh and sign up. Walk through onboarding into the Map. | Crickets at first, more birds at every stop, footsteps between the stops. The Map track comes in on the last screen and carries on into the Map. |
| 2 | Visit Activity, Shop, Frontier, Guild and Profile. Stay a few seconds in each, once on the phone's speaker and once on headphones. | Each has its own music. Nothing crackles, jumps in volume or hides the sounds. In Frontier the music comes after the giant. |
| 3 (AUDIO-04) | Play a podcast in another app. Open Wayborn, visit every place and buy something. | The podcast never stops or gets quieter. No Wayborn music. The purchase sounds. |
| 4 | Stop the podcast and go to another place. | Wayborn's music comes back. |
| 5 (AUDIO-05) | iPhone: silent mode. Android: vibrate, then silent. Visit three places and pause an adventure. | No sound at all. The vibrations still work, except where Android's silent mode turns them off. With the ringer on again, the music returns at the next change of place. |
| 6 | Lock the phone while music plays. Then do the same with the home gesture. | Silence within a second, both times. |
| 7 (AUDIO-06) | Start an adventure, lock the phone and walk a closed loop. Unlock it a minute later. | No sound at the loop or after unlocking. The loop is on the Map. |
| 8 | Close another loop with the Map open. | The loop sounds once, together with the vibration. |
| 9 (AUDIO-15) | With headphones on and music playing, take a call and end it. Then unplug the headphones, or switch them off. | The music stops for the call and may come back after it. After unplugging nothing plays from the speaker until you change places. |
| 10 (AUDIO-16) | Turn on VoiceOver or TalkBack. Open the Shop, then the page of a unicorn that has come back. | No voice sounds. The same words are read aloud. |
| 11 | Turn off Music, then Sounds, in Settings → Sound. Close the app completely and open it again. | Each stops at once and stays off. |
| 12 | In the phone's own settings, look at Wayborn's permissions. | No microphone. |

On 25 December 2026 an Android emulator was tried without listening, by reading the system's list of active players. Onboarding, the music of all six places, a short walk from start to result, leaving the app, locking, vibrate and silent, the Music switch, and other audio (a test tone) behaved as in this table. Not tried there: a purchase, the giant, vibrations, a closed loop, calls, headphones, screen readers and the Sounds switch. None of it is evidence for a phone.

## The recording comparison (AUDIO-12)

Two identical phones on the same walk, one with this build and Music and Sounds on, one with the last build without audio. Charge both fully and give them the same brightness. Record for an hour with screen use, at least three pauses and one stretch without a signal.

Compare accepted samples, distance, gaps and battery at the start and end. No accepted sample may be missing or late because of audio, and the battery budget in [D10](../decisions/README.md) must hold.

## Evidence

| Row | Build | iPhone | Android phone | Tester | Date |
| --- | --- | --- | --- | --- | --- |
| 1 to 12 | Not yet reported | Not yet reported | Not yet reported | Not yet reported | Not yet reported |
| Recording comparison | Not yet reported | Not yet reported | Not yet reported | Not yet reported | Not yet reported |

Reviewed by Hanan: not yet.
