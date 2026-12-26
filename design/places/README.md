# Places

Every tab is a place in the Wayborn world, with its own colors and its own personality. Ismar chose this direction on 23 December 2026. Since 24 December, [Frontier is in the tab bar](navigation/README.md), Goals opens from the Map, and the Map has its own [symbols and speech bubbles](map/README.md).

| Place | Tab | Status |
| --- | --- | --- |
| [The village notice board](goals/README.md) | Goals, from the Map | Approved 23 December 2026, [built](../../docs/places-implementation.md) |
| [Your camp](profile/README.md) | Profile | Approved 23 December 2026, [built](../../docs/places-implementation.md#profile) |
| [The campfire](activity/README.md) | Activity | Approved 23 December 2026, [built](../../docs/places-implementation.md#activity) |
| [Friends as characters](players/README.md) | Activity, Friends | Approved 25 December 2026, [built](../../docs/places-implementation.md#activity) |
| [The guild hall](guild/README.md) | Guild | Approved 23 December 2026, [built](../../docs/places-implementation.md#guild) |
| [The stone giant](frontier/giant/README.md) | Frontier | Approved 25 December 2026, [built](../../docs/places-implementation.md#frontier). Before that it was [the summit](frontier/README.md). |
| [The market stall](shop/README.md) | Shop | Approved 23 December 2026, [built](../../docs/places-implementation.md#shop) |
| [The wardrobe](wardrobe/README.md) | Customize, Collection and the Profile's boxes | Approved 26 December 2026, [built](../../docs/places-implementation.md#wardrobe) |
| [The road into the world](onboarding/README.md) | Onboarding | Approved 24 December 2026, [built](../../docs/places-implementation.md#onboarding) |
| [Just the symbols](map/README.md) | Map, sending an adventure and the unicorn's trip | Approved 24 December 2026, [built](../../docs/places-implementation.md#map) |

## Shared by every place

- **No generic buttons.** Ismar, 26 December 2026: "I don't want generic buttons, they should have a personality." An action is a simple, chunky pixel symbol in its own colors or a thing from the world, as on the [Map](map/README.md). Where its meaning isn't obvious, its word stands with it. A plain rounded button or a plain row is not a design for a new screen, and neither is a small detailed scene. Screen readers always get the words. Leave out a button that isn't needed. Screens built before this keep their buttons until they are redrawn.
- The tab bar, text and character look the same everywhere. Only the place changes.
- The scene is scenery. Anything tappable is a labelled control with a tap area of at least 44 pt.
- Each place has its own colors for paper, wood or cloth. Names and numbers always repeat what a color says.
- Pages that are only lists or forms take the place's colors and no scene.

## Making the art

The frames can be edited from [source](source/README.md). [pixel.py](pixel.py) holds the drawing helpers. Each place has a build script beside its art. [overview.py](overview.py) joins a place's exports, for example `python3 design/places/overview.py goals`.
