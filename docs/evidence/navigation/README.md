# Navigation evidence

## Tab bar on Liquid Glass (PR #80)

Before (`dev`) and after the fix, on an iOS 27.2 simulator (iPhone 17) in Expo Go, signed in against a disposable local Supabase stack. Simulator shots, not device evidence.

- [tab-bar-tabbars](tab-bar-tabbars.jpg): the tab bar zoomed, Map and Activity selected.
- [tab-bar-map](tab-bar-map.jpg): Map tab over the fog.
- [tab-bar-activity](tab-bar-activity.jpg): Activity tab over its dark screen.

The glass stays light on every screen, including with system Dark Mode on, because the app sets `userInterfaceStyle: "light"`.
