# Onboarding · The road into the world

**Approved by Ismar on 24 December 2026. [Built](../../../docs/places-implementation.md#onboarding), with the differences listed there.** [Overview](overview.png) · [The walk (video)](walk.mp4) · [Frame index](screens.json)

Part of [Places](../README.md). A new player starts at night, at a gate in front of the fog. Every step is a stop further along one road. The fog lifts, the light changes, and at the last stop it is morning and the world lies open. The 22 frames are 390 × 844 pt with 2× exports. Frame 22 is 375 × 667. The name, the town and the email address are illustrative.

| Frame | Stop | Replaces |
| --- | --- | --- |
| [01 Welcome](review/01.png) | The gate, at night | Welcome |
| [02 Your name](review/02.png) | A board that shows your name while you type it | Choose a name |
| [03 How you travel](review/03.png) | Boots and a bicycle at the fence, at first light | How do you travel? |
| [04 Find yourself](review/04.png) | The trail map: you are here | Find yourself on the map |
| [05 Where you play](review/05.png) | Your town, with its name on the sign | Where do you play? |
| [06 Morning](review/06.png) | The valley, with your first loop and flag | Lift the fog and Make your mark |

## How it works

- **Moving on.** The road slides by, you walk to the next stop, and the fog ahead thins out. It takes about a second. With Reduce Motion the next stop is simply there.
- **The scene is scenery.** Everything you can press is a labelled control under it. The signs repeat what the fields say.
- **The page color** follows the light, from night green to morning green.
- **Allowing location, saving your name and all other rules** stay as they are.

## Signing in, and other states

| Frames | What they show |
| --- | --- |
| [07 Sign in](review/07.png), [08 Create account](review/08.png), [14 Wrong password](review/14.png) | The gate, smaller. Apple stands above Google, as in the app on an iPhone. |
| [09 Verify email](review/09.png), [10 Code didn’t work](review/10.png), [11 Forgot password](review/11.png), [12 New password](review/12.png) | A letterbox stands by the gate on every screen that waits for an email |
| [13 Opening Wayborn](review/13.png) | While Google finishes |
| [15 Typing your name](review/15.png), [16 Name taken](review/16.png) | With the keyboard up, the board stays in view and the title makes room |
| [17 Without location](review/17.png), [18 Choosing a municipality](review/18.png) | An empty town sign. The list is a plain page in the same green. |
| [19 No standings in your country](review/19.png), [20 No connection](review/20.png) | The sign shows the country, or stays empty |
| [21 Large text](review/21.png), [22 A small phone](review/22.png) | The scene gets shorter first. At large text the three choices stack and the page scrolls. |

Other messages use the notice of frame 14. A player from before the four steps sees no step count.

## Decided

1. **One closing screen instead of two.** "Lift the fog" and "Make your mark" share the morning screen, with the same words. "Skip" goes, because there is nothing left to skip.
2. **"Use Walker for now" goes.** Walker is already chosen, so "Continue as Walker" does the same.
3. **Travel choices side by side** instead of three rows.
4. **"Choose municipality" instead of "Continue"** while no municipality is chosen (17). Before, "Continue" and "Choose later" did the same there. For the same reason 19 has only "Continue".
5. **No connection gets its own screen** (20) with "Try again". Before, the app said "Standings aren’t available in your country yet", which was wrong when only the connection is missing.

One line is shorter: "Players who reveal your territory can see it" instead of "can see your name". "Suggested from your location" moved into the municipality row.

## Art and sources

[build_onboarding.py](build_onboarding.py) draws the whole road as one picture and cuts the stops from it. The letterbox is new. The player and the travel icons are existing art. The editable frames are in [source](../source/README.md), `onboarding-a` to `onboarding-c`. Text over pictures was checked by eye.
