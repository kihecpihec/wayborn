# Continuing an interrupted adventure

[Change 0069](../../specifications/changes/0069-continue-interrupted-adventure.json) · [Approved frames 32 to 35](../../../design/places/map/review/4h-continue.png) · Browser pictures at 390 × 844 with test data. No phone has shown this yet.

| 32 Interrupted | 33 After three hours | 34 Trash can |
| --- | --- | --- |
| ![Play, tick and trash can](32-interrupted.png) | ![Tick and trash can](33-too-late.png) | ![Really throw it away?](34-throw-away.png) |

| 35 Finding GPS | Walking again | Other tabs |
| --- | --- | --- |
| ![Finding GPS](35-finding-gps.png) | ![The same walk goes on](walking-again.png) | ![Interrupted banner](banner.png) |

## Differences from the frames

- **No GPS bars** in 32 to 34. Nothing is measured then, as in frames 09 and 12.
- **The banner** keeps the colors and icon it already had. Only its second line is new.

## Tested

`ui/interrupted.spec.ts` closes the app by reloading it over a real SQLite file: go on, cancel the GPS search, save, throw away, and the three hours. STORE-05 and STORE-06 test the same rules on the recorder and the store.

## Check on a phone

1. Start a walk, force-quit Wayborn, open it again and press Play. The distance goes on from where it was, and the way you covered in between is not counted.
2. Do the same, then press the trash can. The cross keeps the walk, the can deletes it.
3. Turn location off in Settings during a walk, then come back.
4. Leave an interrupted walk for more than three hours. Play is gone.
5. VoiceOver reads Continue, Finish and save, and Discard adventure.
