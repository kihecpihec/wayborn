# Onboarding · The road into the world

**For approval, 24 December 2026. Nothing here is built.** [Overview](overview.png) · [The walk (video)](walk.mp4) · [Frame index](screens.json)

Part of [Places](../README.md). A new player starts at night, at a gate in front of the fog. Every step is a stop further along one road. The fog lifts, the light changes, and at the last stop it is morning and the world lies open. The 7 frames are 390 × 844 pt with 2× exports. The name, the town and the email address are illustrative.

| Frame | Stop | Replaces |
| --- | --- | --- |
| [01 Welcome](review/01.png) | The gate, at night | Welcome |
| [02 Your name](review/02.png) | A board that shows your name while you type it | Choose a name |
| [03 How you travel](review/03.png) | Boots and a bicycle at the fence, at first light | How do you travel? |
| [04 Find yourself](review/04.png) | The trail map: you are here | Find yourself on the map |
| [05 Where you play](review/05.png) | Your town, with its name on the sign | Where do you play? |
| [06 Morning](review/06.png) | The valley, with your first loop and flag | Lift the fog and Make your mark |
| [07 Sign in](review/07.png) | The gate again, smaller | Sign in |

## How it works

- **Moving on.** The road slides by, you walk to the next stop, and the fog ahead thins out. It takes about a second. With Reduce Motion the next stop is simply there.
- **The scene is scenery.** Everything you can press is a labelled control under it. The signs repeat what the fields say.
- **The page color** follows the light, from night green to morning green.
- **Allowing location, saving your name and all other rules** stay as they are.

## To decide

1. **One closing screen instead of two.** "Lift the fog" and "Make your mark" share the morning screen, with the same words. "Skip" goes, because there is nothing left to skip.
2. **"Use Walker for now" goes.** Walker is already chosen, so "Continue as Walker" does the same.
3. **Travel choices side by side** instead of three rows.

One line is shorter: "Players who reveal your territory can see it" instead of "can see your name". "Suggested from your location" moved into the municipality row.

## Not drawn yet

Creating an account, the email code, a forgotten and a new password, choosing a country and municipality, no standings in your country, no connection, errors, large text and small phones. They follow once the direction is approved.

## Art and sources

[build_onboarding.py](build_onboarding.py) draws the whole road as one picture and cuts the stops from it. The player and the travel icons are existing art. The editable frames are in [source](../source/onboarding-a.jsx). Text over pictures was checked by eye.
