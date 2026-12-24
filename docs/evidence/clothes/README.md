# Clothes, hair and fireflies · 24 December 2026

[Hanan's set](../../../design/places/avatar-options/README.md) · [Animated pieces](../../../design/places/clothes/README.md) · [Implementation record and differences](../../places-implementation.md#clothes)

Each picture has the approved drawing on top and Chromium below, at 390 × 844 points. Clothes, coins and progress are fixture data. The browser draws no status bar and has its own tab bar and icons. Pictures can't show the motion. This is web evidence only. There is no device evidence yet.

| Comparison | Notes |
| --- | --- |
| [wardrobe.jpg](wardrobe.jpg) | Wearing a hat, no hat, changing back from the straw hat, and hair. Another skin, hair and set of owned hats than drawn. |
| [shop.jpg](shop.jpg) | Outfit, head and pack |
| [fireflies.jpg](fireflies.jpg) | The lantern in Statistics, a firefly on its way, the cheer, and the thirtieth. |
| [goals-camp-map.jpg](goals-camp-map.jpg) | The first loop's reward, the camp with three pieces at once, the map, and an adventure where the clothes hold still. The board is older: "Goal getter" became Firefly keeper, and the lantern got its face. |

The states are walked through in `ui/clothes.spec.ts`, run from `prototype/map` with `SUPABASE_WORKDIR` set to a disposable stack and `PLACES_SHOTS` to an output directory. The server's rules are in the clothes cases of `acceptance/progression.suite.ts`.
