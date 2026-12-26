# Places implementation record

[Approved designs](../design/places/README.md) · [Decision](decisions/next.md#23-december-2026--places-starting-with-goals) · [Map evidence](evidence/places-map/README.md) · [Goals evidence](evidence/places-goals/README.md) · [Activity evidence](evidence/places-activity/README.md) · [Profile evidence](evidence/places-profile/README.md) · [Guild evidence](evidence/places-guild/README.md) · [Frontier evidence](evidence/places-frontier/README.md) · [Shop evidence](evidence/places-shop/README.md) · [Onboarding evidence](evidence/places-onboarding/README.md) · [Wardrobe evidence](evidence/wardrobe/README.md)

| Place | Tab | Status |
| --- | --- | --- |
| Village notice board | Goals, from the Map | In the iOS beta since 23 December 2026 (PR #92, update group `a70891c6-16f7-4a23-b090-c12f8c28e6ad`), phone checks open |
| Campfire | Activity | In the iOS beta since 23 December 2026 (PR #93), phone checks open |
| Camp | Profile | In the iOS beta since 23 December 2026 (PR #94), phone checks open |
| Guild hall | Guild | In the iOS beta since 24 December 2026 (PR #98, update group `5efb983f-379b-48d4-bc5a-e7cee8c01fa8`), phone checks open |
| Summit | Frontier | In the iOS beta since 24 December 2026 (PR #99, update group `b3b0bb5c-8245-44ff-8e9a-95c8df5e8a16`), phone checks open |
| Market stall | Shop, from Profile | In the iOS beta since 24 December 2026 (PR #100, update group `e09af07f-5f1c-420a-9cd8-eb39f695b35b`), phone checks open. Earned gear (Shop frames 25 to 27) came with Profile. |
| Road into the world | Signing in and onboarding | In the iOS beta since 24 December 2026 with the season start and the Shop button on the Profile (PR #101, update group `e628e7f0-9fae-4b4c-9d4c-76dc21a815d3`), phone checks open |
| Just the symbols | Map, sending an adventure and the unicorn's trip | In the iOS beta since 24 December 2026 (PR #106, update group `c45cb81e-1c11-489a-9c8e-4ede78988f7e`), phone checks open |

## Shared by every place

- **`src/places/PlaceScreen.tsx`** is the shell of a place: the scene, the title and section switch fixed on top, scrolling content and the active-adventure banner. A scene has an anchor under the header, so it fits any status bar and scales with the phone's width. It stays still or scrolls with its content.
- **`src/places/Paper.tsx`** draws papers, pins, progress bars and sign arms. A paper is two drawn edges with its own color between them, so it grows with its text.
- **Fonts.** `src/ui/typography.ts` holds every size, `tools/buildFonts.py` makes the font files. The map page can't use the app's fonts, so it carries its own copy in `src/map/mapFont.ts`.
- **`src/ui/placeTheme.tsx`** gives shared rows, rules, notices and quiet text the colors of their place. Screens outside a place keep navy. Every `PlaceScreen` names the colors of its header (`headerPlace`), so none falls back to navy unnoticed.
- **`tools/buildPlaceArt.py`**, **`tools/buildActivityArt.py`**, **`tools/buildProfileArt.py`**, **`tools/buildGuildArt.py`**, **`tools/buildFrontierArt.py`**, **`tools/buildShopArt.py`**, **`tools/buildOnboardingArt.py`** and **`tools/buildMapArt.py`** cut the app's art from the approved drawing scripts. Nothing is redrawn.

## Goals

| Frames | Where |
| --- | --- |
| [The board](../design/places/goals/week/README.md) of 25 December 2026, in place of 01 to 11 | `economy/GoalsScreen.tsx`, `economy/GoalNotes.tsx`, `economy/WeekView.tsx`. `goalBoard` in `economy/model.ts` says what hangs where, `economy/weekLands.ts` where the trail and its camps are. |
| 12 to 14, 17 Note | `economy/GoalDetailScreen.tsx` |
| 15, 16 Collected | `economy/CollectedScreen.tsx` |
| 18, 19 Completed goals | `economy/GoalHistoryScreen.tsx` |
| 20 to 24 Mastery and Trials | `progression/MasteryScreens.tsx` |
| The tear, in place of M01 | `Falling` in `economy/GoalNotes.tsx`, `TornPaper` and `FallenPaper` in `places/Paper.tsx` |

- **Collecting** (`economy/useCollect.ts`) calls the existing `goal_claim`. The note stays while the server decides, and tears only when the reward is confirmed. Without an answer it says so and can be tried again, because a repeated claim returns the stored reward. The Claim reward screen and its `/claim` route are gone.
- **Receipts** wait until "Goal collected" is on screen, so a new level never opens over it.
- **Nothing moves** when a goal is finished or collected. Only a finished goal of the window before hangs above the others, as a gold strip.
- **The week** has a tent for every fifth of its goal and shows confirmed progress only. The phone keeps the last camp it showed (`wayborn.week-camp.v1.<account>`), so the marker walks to a new one once. A phone that remembers nothing shows the view as it is.
- **The art** comes from `design/places/goals/week/export_app.py`: four lands, each tall and wide, with every amount of fog, and one tear for each kind of daily goal (412 KB together).
- **Large text**, from 1.25 times the normal size, uses one column with the wide view.
- **Reduce Motion** fades the torn half and the new picture. Nothing walks or falls.
- **Buttons and switch** are the board's wood (`boardHeader`), also over the signpost, the path pages, a note and Completed goals. On Trials they are the cave's dark blue (`caveHeader`). Frames 01 to 24 still draw them navy: [decided later](decisions/next.md#25-december-2026--goals-controls-in-wood-and-the-last-pages-of-the-older-design), [evidence](evidence/theme-leftovers/README.md).
- **Goals that take turns** are the server's ([m5-economy](m5-economy.md#goals-that-take-turns), GOALS-11 to 14). An app older than this shows them with the server's title and the star icon, so the migration goes before the update.
- Rewards and deadlines did not change. `NAV-04` now looks for a daily goal instead of the old "Daily" heading.

### Differences from the frames

| Frame | Difference | Reason |
| --- | --- | --- |
| All | The title is 29 pt and pushed titles 23 pt instead of 28 and 21. The switch keeps its text size. | The header is the same on every tab |
| All | Icons are SF Symbols and Material Symbols. The web build has its own tab bar. | Native controls; the frames use stand-ins |
| Board | Task names are set slightly tighter | "Explore 20 places" has to fit on one line on a small phone |
| The tear | The reward is not shown in the gap | "Goal collected" opens right after it, shows the reward and carries levels and the fireflies |
| Collecting the week | While the paper tears the picture is 20 points shorter than afterwards | It keeps the size it had with the button, so nothing jumps during the tear |
| During an adventure | "This walk counts after you finish." hangs on top and moves the board down | Approved with the Map (map 11), not drawn on the new board |
| Collecting failed for good | The reason takes the place of the picture and the reward, and without a second try there is no button | Not drawn |
| 08 | No section switch when progression never loaded | Mastery and Trials have nothing to show then |
| 11 | In the browser the title and switch keep their size | A browser has no text size setting. On a phone they grow, the switch up to its usual limit. |
| 16 | Unlocked gear has a chevron | The row opens the item |
| 20 | While recording, the player is not at the crossroads and "Progress updates after confirmation." replaces the help button | Not drawn. The text comes from Journeys 58. |
| 22 | The previewed gear also plays its entrance. A tap plays it again. | Kept from Journeys 14 |
| 14, not collected | A line above the button says why, and the button says "Try again" | Not drawn. The words follow frame 10. |

Open: no phone has shown these screens yet. Check text size, Reduce Motion, haptics, the tear, the walk to a new tent, safe areas and scrolling on an iPhone and an Android phone before release.

## Activity

| Frames | Where |
| --- | --- |
| 01 to 05, 07 to 10 Journal | `activity/Journal.tsx`, `activity/AdventureSky.tsx` |
| 06 All adventures | `activity/AllAdventures.tsx`, route `/activity/all` |
| 11 to 14 Friends at the fire | `social/FriendsFeed.tsx` |
| 15 to 17 Requests and search, [players 04 and 05](../design/places/players/README.md) Friends | `social/FriendsScreens.tsx`, `social/Players.tsx` |
| [Players 01 and 03](../design/places/players/README.md) Friends tab without a story | `social/FriendsFeed.tsx`, `social/Players.tsx` |
| 19 to 22 Mailbox | `social/InboxScreens.tsx` |
| 23 to 26 Camps | `social/PlayerProfile.tsx` |
| M01 Motion | `RouteInStars` in `activity/PixelSky.tsx`, `activity/Campfire.tsx` |

- **The route in the stars** is made by `activity/constellation.ts` from the readings this phone stored. It is scaled to fill the sky, so it carries no place and no size. Nothing is sent or requested for it. A pause stays a gap, a waiting or refused route is dashed, and only confirmed ground is filled.
- **An adventure from another phone** shows its captured ground, or plain stars.
- **Friends** never get a route. Their sky and rows use the shared 32 × 12 shape that the feed already returned.
- **Players to add** come from `players_to_add` ([change 0068](specifications/changes/0068-players-to-add.json)). An older server leaves them out, and the search still works. Add becomes Requested in place. Both lists are read again after a visit to a profile.
- **Someone at the fire** opens their profile.
- **XP** in All adventures is gold, as in the Journal. Frame 06 drew it mint ([evidence](evidence/theme-leftovers/README.md)).
- **Campfire colors only:** the adventure result, Report player, Block and Remove friend.
- Sync, rewards, sharing, blocking, the server and the frozen scenarios did not change.

### Screens that are gone

| Gone | Now |
| --- | --- |
| Friend requests, frame 17 | Friends lists received and sent requests together. They were two screens for the same people. |
| "An adventure was interrupted" on the Journal, frame 08 | The banner over the tab bar says the same with the same button, on every tab |
| "Back to map" and "Back to search" under a profile | The back button |
| Find players, frame 16 | Its search is at the top of Friends |
| No friends yet, frame 18 | Friends opens with the search and players to add |
| The menu beside each friend, frame 15 | The same menu on their profile, one tap away |

### Differences from the frames

| Frame | Difference | Reason |
| --- | --- | --- |
| All | Title sizes, icons and the browser's tab bar | As in Goals |
| 08, 17 | See above | The same thing was shown twice |
| 01 to 05 | The sky is lower while the banner is shown and on short phones | Open adventure stays in view |
| 05 | Active time is "–" | The server's result has no active time |
| 05, 19, 21, 23 | Distances read "14.0 km", and ground is a number of cells | The app's usual number format, and [cells everywhere](#map) |
| 19 | "Your unicorn is back" | Alerts and news never show the unicorn's name |
| 21 | No shape when none of the lost ground is on the player's map, and a line says so | Fog is never uncovered |
| 26 | Opened from anywhere but the map: "This player can't be shown." without a button | The frame's text is about ground |
| 15 | A friend's chosen frame is not shown on Friends | Whole characters have no portrait. Requests and search results still show it. |
| Players 01 to 05 | None ([pictures](evidence/players-to-add/README.md)) | |
| M01 | The flame flickers in three frames | The frames draw one. The other two lean it, made by the same script. |

The shelf of honors and the unicorn's name (23 to 25) were added with Profile.

Open: no phone has shown these screens yet. Check text size, Reduce Motion, haptics, swiping between adventures, the route drawing with a long real walk, safe areas and scrolling on an iPhone and an Android phone before release.

## Profile

| Frames | Where |
| --- | --- |
| 01 to 08, 25, 28 Your camp | `profile/ProfileScreen.tsx`, `places/Camp.tsx` |
| 09, 10, 12 The trail | `progression/LevelScreens.tsx` |
| 11 Level reward, Shop 25 to 27 Earned gear | `economy/GearScreen.tsx`, `places/Tent.tsx` |
| 13 to 15 Notebook and cabinet | `economy/StatisticsScreen.tsx` |
| 16 to 20 Inside the tent | Now [the wardrobe](#wardrobe) |
| 34 Honors | `economy/CollectionScreen.tsx`, `progression/Honors.tsx`. The chest (21) is now only for a server without progression. |
| 29 to 33 Your shelf | `progression/ShelfScreen.tsx`, `progression/shelf.ts`, `places/ShelfArt.tsx`, route `/profile/shelf` |
| 23 The meadow | `pets/PetScreen.tsx`, `pets/Meadow.tsx` |
| 26, 27 Name | `pets/PetNameScreen.tsx`, route `/profile/pet-name` |
| 24 Settings | `settings/SettingsScreens.tsx` |
| M01 Motion | `useCampMotion` in `places/Camp.tsx`, `Walker` in `progression/LevelScreens.tsx`, `LivingPet` in `pets/PetArt.tsx` |

- **Shelf** ([change 0056](specifications/changes/0056-pick-your-shelf.json)). The player fills four spots with emblems, the crest, patches, achievements and past league badges. `shelf_set` replaces the whole shelf or nothing. `progression_view` gives the owner `shelfSpots` and `shelfEarned`, the list to pick from. `player_profile` gives everyone else `shelfSpots` only. On the hosted server since 24 December 2026 (`202701040001_pick_your_shelf.sql`). In the iOS beta since the same day (PR #102, update group `42e292af-61f4-4883-8075-1bee83eff1ed`), phone checks open. [Evidence](evidence/places-shelf/README.md). Until a player saves a shelf, it shows their emblems and crest in the order they were earned. With nothing on it, visitors see no shelf at all.
- **League badges** are read from reviewed results, never stored again: `league_badges` gives the highest league a player played in or was sent to by a result, for each finished official season. The first ones come when Season 1 ends and its last result is out.
- **Older apps** read `shelf`, which holds only the emblems and the crest among what is on the shelf. **An older server** has no `shelfEarned`: the shelf then can't be tapped, and the page says it is unavailable.
- **Open profiles** ([change 0052](specifications/changes/0052-open-profiles.json)). The level, title, frame, league and shared adventures are there for everyone. The title is public but has no place on screen yet: Ismar took it off the camp the same day, and it needs a new design. The frame stands only around the small portraits in lists.
- **The unicorn moves** at the camp, in the meadow, by the campfire, at the Goals board and on the map: it blinks, flicks an ear, looks down and swishes its tail. It hops only in the meadow. During an adventure and with Reduce Motion it is the still.
- **Name.** `pet_rename` checks the length, the characters and the words blocked in usernames. Visitors get the name, never the trip.
- **An older server** sends neither. The app then shows an empty shelf, calls the pet Unicorn and offers no pencil. The migration can go out before or after the app.
- **Camp colors only:** the pages under Settings, Past rewards, Titles, Frames, Colors and entrance, Sign out, Delete account and the level receipts. The new pet and "Your unicorn grew!" take the meadow's colors.
- **The last older pages** ([evidence](evidence/theme-leftovers/README.md)). More equipment is the chest again, with your first three pieces in it. Before level 5 the unicorn is an outline in its meadow. Activity sharing draws its example zone in the friends' sky (`SharedZone` in `social/SocialSettings.tsx`).
- Levels, rewards, prices and unlocks did not change. Server contract: [change 0051](specifications/changes/0051-camp-shelf-and-pet-name.json).

### Screens that are gone

| Gone | Now |
| --- | --- |
| Your territory, opened by tapping your own ground | The tap opens Profile, which shows the same things |
| Level reward, frame 11 | The reward opens the piece itself in the tent, with the level and how it arrived. They were two pages about one item. |
| "Map data and licences" under Map & display | The same row in Settings, which opened the same page |
| The Shop rows in Customize and Collection | Shop beside Customize on the Profile, one step back from both |
| Crests and emblems | Your shelf, which holds the same things and lets you pick |
| Mastery gear in Collection | Mastery in Goals, where each path already shows its gear |

### Differences from the frames

| Frame | Difference | Reason |
| --- | --- | --- |
| All | Title sizes, icons and the browser's tab bar | As in Goals |
| 01 to 07 | The bar is fuller than drawn for the same XP | The frames drew the share by hand |
| 08 | In the browser the text keeps its size | A browser has no text size setting |
| 09 | No "Past rewards" when nothing came from earlier play | It would open an empty page |
| 04, 14, 29 | The First steps trophy is the red high-top, not the brown boot | Asked for by Ismar on 24 December 2026, after the frames |
| 14, 15 | Achievements in progress keep the server's order. A list of the unlocked ones follows. | The cabinet has no room for names and dates |
| 16 | The skin tones are the app's own. Save and Reset wait until something changes. | Existing palette and rule |
| 17 | The rail shows up to two owned outfits, without the one being worn | It is a picture of the choice below |
| 23 | The meadow is empty while the unicorn is on a trip | Follows the camp's rule (frame 03) |
| 29 to 33 | Picking something that already stands in another spot swaps the two | Each thing is on the shelf once |
| 29 | Expedition patches can be picked, too | The page that listed them is gone |
| 29 | Someone who has earned nothing yet reads "Finish an adventure to earn something for your shelf" and gets no buttons | State without a frame |
| 26 | The line about visitors takes two lines | The app's Inter is wider |
| M01 | The flag's second frame moves its tip by one pixel. | Small, so the flag stays quiet |

Open: no phone has shown these screens yet. Check text size, Reduce Motion, haptics, the keyboard over the name field, safe areas and scrolling on an iPhone and an Android phone before release.

## Guild

| Frames | Where |
| --- | --- |
| 01 to 04, 06 Your hall | `guild/GuildHall.tsx`. Who stands where, the league card and the ground come from `guild/hall.ts`. |
| 05, 15 to 20 Street, fog, dark hall | `guild/GuildStreet.tsx`, `guild/GuildHome.tsx` |
| 07, 08 Members and their options | `guild/GuildMembers.tsx`, route `/guild/members` |
| 09 to 11 About and leaving | `guild/AboutSheet.tsx` |
| 12, 13 Guild territory | `guild/GuildTerritory.tsx`, route `/guild/territory`. The picture is drawn on the server by `guild/mapPicture.ts` (Edge function `guild-map`). |
| 14 Invite a friend | `guild/InviteScreen.tsx` |
| 21 to 25 At a guild's door | `guild/GuildDetail.tsx` |
| 26 to 28 Workshop | `guild/CreateGuild.tsx` |
| M01 Halls and motion | `guild/scenes.tsx` |

- **The league card** ([navigation, frame 2](../design/places/navigation/README.md)) reads the same league view as Frontier. It states a place only when the server did. Otherwise it says "Not placed yet", "Results in review", "No seat this round" or "View standings".
- **Motion.** Members breathe and blink, never two at once. A new member walks in, and the wall map redraws when the ground has changed. Both compare with the last visit since the app was opened, so no other player's name is stored. During an adventure and with Reduce Motion everything stands still.
- **Links to your own guild** open the hall, its members or its territory, never its door. Joining walks you straight into the hall.
- Roles, limits, joining, the wait, reports, blocking and the server did not change.
- **Adding friends.** On Members, a plus beside everyone who is not your friend yet sends a friend request ([change 0059](specifications/changes/0059-befriend-guild-members.json)). It then reads Requested. Someone who already asked you has Accept instead.

### Screens that are gone

| Gone | Now |
| --- | --- |
| The Members and Territory tabs under the guild's name | Their own pages, one tap from the hall |
| Go to Frontier in the hall, Frontier on the street | The league card and the Frontier tab |

### Differences from the frames

| Frame | Difference | Reason |
| --- | --- | --- |
| All | Title sizes, icons and the browser's tab bar | As in Goals |
| 02 | Ground is a number of cells | [Cells everywhere](#map) |
| 07 | A plus, Requested or Accept beside members who are not friends | Asked for by Ismar on 24 December 2026, after the frame. Built like the actions in Find players. |
| 07 | A tap on a member opens their profile | Asked for by Ismar on 24 December 2026 ([change 0061](specifications/changes/0061-default-municipality-and-play.json)). Not on your own row or across a block. |
| 08 to 10 | The guild's and member's name in the sheet is smaller | The shared sheet title |
| 11 | On phones the confirmation is the system's own | Native controls |
| 12 | The ground has no light in its middle | It is drawn from the real shape |
| 01, 12 | The ground of every member in their own color, with a line of names under the table's map | Asked for by Ismar on 26 December 2026 ([change 0071](specifications/changes/0071-certain-captures-and-colors.json)). Ground that is far apart is drawn closer together, and the page says so. |
| 17 | The guild you asked to join is not repeated in the list | As drawn. A search still finds it. |
| 24 | "Back" when it wasn't opened from a profile | It leads back to where you were |
| Loading, a hall that can't refresh, a full guild, the wait at a door | The dark hall or a line above the button | Not drawn |

Open: no phone has shown these screens yet. Check text size, Reduce Motion, haptics, the keyboard over the workshop's fields, safe areas and scrolling on an iPhone and an Android phone.

## Frontier

[The approved giant](../design/places/frontier/giant/README.md), with [change 0063](specifications/changes/0063-stone-giant.json). [Evidence](evidence/places-frontier-giant/README.md). It replaces the mountain, both switches, the weather and the pages with the rules and the season's history.

| What | Where |
| --- | --- |
| The tab and its four stones | `competition/FrontierTab.tsx`, `Stones` in `scoreboard/GiantPieces.tsx` |
| Your municipality and your country | `scoreboard/StandingsPanel.tsx`, `scoreboard/StandingsPieces.tsx` |
| League and Guilds | `scoreboard/LeaguePanel.tsx` |
| All leagues, as a tower | `scoreboard/LeagueLadder.tsx`, route `/frontier/leagues` |
| The info sheet: your season, the rules, the coins | `scoreboard/SeasonSheet.tsx`, `scoreboard/season.ts` |
| The giant, and when he moves | `scoreboard/GiantScene.tsx`. Every moment is computed in `scoreboard/giant.ts`, which has no React in it and is tested. |
| His pictures | `assets/places/giant`, made by `tools/buildGiantArt.py` from the design's own scripts |
| The country, a season, its start, its reset, contributions and results | The mountain, as before: `competition/Frontier.tsx`, `scoreboard/SeasonStartScreen.tsx`, `scoreboard/StandingPeek.tsx` |

- **Your season** needs one new read, `frontier_season_places` in `202701070001_season_places.sql`. It returns only the asking player's own places in finished rounds. If it fails, finished rounds show a check.
- **He is never quite still.** `scoreboard/Idle.tsx` holds a part of him with everything on it, also the engraved words, which lie in another layer. All parts read one native clock of 12 seconds, so nothing drifts apart and React doesn't draw again. It stops with Reduce Motion, during an adventure and off screen.
- **He wakes up** once per place each time the app starts. While he waits for the answer he is already there, without hands.
- **Passing somebody and moving up a league** play once. The phone keeps the round, the league and the place it showed last for each account (`scoreboard/shownLeague.ts`), so the first visit after this update plays neither.
- **Coins, scoring, places, leagues, seasons and who may see whom** did not change. The coins still go to the first three in walk, run and cycle and the first three guilds.
- The server read of finished rounds (`competition_history`) stays for apps that haven't updated. This app no longer calls it.

### Differences from the drawings

| Board | Difference | Reason |
| --- | --- | --- |
| Slovenia | Far down the list you come first and the list follows from 4th | The server sends places from the top, not the ones around you |
| Maribor, Slovenia | In 2nd or 3rd place you also have your row under the giant | It holds what you need for the next place |
| Loading | He stands there without hands instead of sleeping | He would wake up at every visit |
| League, Guilds | The note that places can still change and your contribution to the guild stay | They were there and nobody asked to remove them |
| A country without a scoreboard | The older guild race with the sleeping giant. Its (i) opens the older rules. | Not drawn |
| Small phones | The bronze hand or the first rows start behind the stones and scroll up | The stones and the tab bar |
| All | In a browser the tab bar is navy under the stones | The browser's own bar. On phones it is the system's. |

Open: no phone has shown these screens yet. Check the breaking shell and the swipe between places on an older phone, the stones above the iPhone's tab bar, Reduce Motion, VoiceOver and TalkBack, and large text.

## Shop

| Frames | Where |
| --- | --- |
| 01 to 16, 19, 20 At the stall | `economy/ShopScreen.tsx`. What the trader says, the words under him and what can be pressed come from `economy/stall.ts`. |
| 17, 18 Opening and closed | `economy/ShopScreen.tsx`, `Shutter` in `economy/StallScene.tsx` |
| 21 to 24 Coins | `economy/WalletScreen.tsx` |
| 25 to 27 Gear you earn | `economy/GearScreen.tsx`, with [Profile](#profile) |
| M01 The trader, his stall and motion | `economy/StallScene.tsx` |

- **One screen.** Look, try on, buy and wear all happen at the stall. A shop item opened from Customize, or from an old link, opens the stall with that item on you.
- **Too few coins.** He first describes the item. Tapping "75 more coins needed", or the server counting fewer coins than the phone, gets "No rush, friend. Come back soon."
- **Going back.** Collection, Shop and Coins link to each other. A link to a screen that is already open goes back to it instead of opening a second copy (`navigation/useStackLink.ts`).
- **Motion.** The shutter rolls up when the goods arrive. A tapped item flies from its hook to the mirror, and back with Take off. Coins hop into the box after buying, and you hop in the mirror when you wear something. During an adventure and with Reduce Motion everything stands still.
- Prices, coins, what is for sale and the server did not change.

### Screens that are gone

| Gone | Now |
| --- | --- |
| A page for every shop item, with Preview and Saved look | The mirror and Take off, at the stall |
| The page for achievement and starter items | The tent of earned gear |

### Differences from the frames

| Frame | Difference | Reason |
| --- | --- | --- |
| All | The tab bar has Frontier instead of Goals | [Navigation](../design/places/navigation/README.md), decided later |
| All | Title sizes and position, icons and the browser's tab bar | As in Goals |
| 12 to 15 | The red of the message is slightly pinker | The app's shared color for errors |
| 16 | With an item you own: "Connect to the internet to wear it." | Not drawn. It follows the line for buying. |
| 19 | Below iOS 26 and in the browser, the banner covers the last few points of the button until you scroll | The shared adventure banner |
| 02, 19 | On a very short phone (375 × 667) the page scrolls to the button | The stall keeps its size |
| 23 | When only "Show older" fails, the list stays and says "Couldn’t reach Wayborn." | Not drawn |
| Collection out of date | The tent's colors only | As decided in the design |

Open: no phone has shown these screens yet. Check text size, Reduce Motion, VoiceOver and TalkBack, haptics, the rail beside the back swipe, safe areas and scrolling on an iPhone and an Android phone.

## Onboarding

| Frames | Where |
| --- | --- |
| 01, 07 to 14 The gate | `entry/EntryScreens.tsx` on `GateScreen` in `entry/EntryScaffold.tsx` |
| 02 to 05, 15 to 22 The stops | `entry/Onboarding.tsx` on `RoadStep`, `entry/TravelTiles.tsx` |
| 06 Morning | `IntroRoute` in `entry/Onboarding.tsx` |
| The road, the walk, the fog and the signs | `entry/Road.tsx`, `entry/roadLayout.ts` |
| 18 Choosing a municipality | A page of `AreaRoute`. Back and Android's back button return to the stop. |

- **One road.** The road stays while the steps change. Moving on takes 1.2 seconds: the ground slides by, the page's color changes and the fog ahead thins out. With Reduce Motion the next stop is simply there. Someone who comes back stands where they stopped.
- **Less room.** On a short phone, at large text and with the keyboard up, the scene gets shorter first. After that the page scrolls.
- **Fixed:** when saving the municipality failed, the buttons stayed busy until the app was restarted.
- Accounts, codes, passwords, permissions and what is saved did not change. The travel step has one button: [change 0055](specifications/changes/0055-one-way-past-travel.json).

### Screens that are gone

| Gone | Now |
| --- | --- |
| Lift the fog and Make your mark, two pages | The morning, one page. `/onboarding/world` no longer exists. |
| "Use Walker for now" and "Skip" | "Continue as Walker" and "Enter the world" |

### Differences from the frames

| Frame | Difference | Reason |
| --- | --- | --- |
| All | Buttons and fields are 54 pt high instead of 50. Icons are the platform's. | As in Goals |
| 01, 07, 08, 14 | On Android and in the browser there is no Apple button, so the gate stands up to 60 pt lower | Apple sign-in exists only on iPhone |
| 01, 07, 08, 14 | The Google button keeps Google's own lettering | Google's rules for its button |
| 01, 07, 08, 14 | Apple, Google and email are 44 pt high instead of 50, and the first two labels are 19 pt instead of 16 | Apple draws its own label at 43% of the height. This is the only way both look the same size. |
| 08, 12 | The line under a good password turns green | Existing pattern |
| 21 | In the browser the text keeps its size, so only the layout is compared | A browser has no text size setting |
| Typing on a sign-in screen | Only the road shows behind the title, so the title never crosses the player | Not drawn |
| While the app starts | The gate, WAYBORN and a spinner | Not drawn. It is the screen before Welcome, so it uses the same picture. |

Open: no phone has shown these screens yet. Check the walk's smoothness, the keyboard over the name and the code, Reduce Motion, VoiceOver and TalkBack, text size, the change from the launch screen to the gate, and Apple and Google sign-in on an iPhone and an Android phone.

## Tabs

[Navigation](../design/places/navigation/README.md), frames 1 to 3, with [change 0053](specifications/changes/0053-frontier-tab.json).

- **Frontier** is the middle tab (`(tabs)/frontier.tsx`). Rules, history, results and the other pages stand above the tabs at `/frontier/[page]`. A card or a notice can open it on one board. A browsed municipality lasts until another tab is opened.
- **Goals** and its pages moved above the tabs (`(app)/goals`) with a back button. The Map's button counts the same rewards as the board. It stays during an adventure and hides while a mode is chosen or the unicorn speaks.
- **One set of tabs.** A screen above the tabs returns to them with `useOpenTab`. Before, "Show on map", "Go to Map" and similar buttons opened a second copy of every tab, the Map included.
- **Fixed:** on iOS 26 and later, the places drew the active-adventure banner in the page and again in the tab bar. Only the tab bar shows it now.

## Map

[Approved frames](../design/places/map/README.md) 01 to 43, with [change 0058](specifications/changes/0058-cells-and-times.json), for 32 to 35 [change 0069](specifications/changes/0069-continue-interrupted-adventure.json) ([evidence](evidence/continue-adventure/README.md)) and for 36 to 43 [change 0071](specifications/changes/0071-certain-captures-and-colors.json) ([evidence](evidence/certain-captures/README.md)).

| Frames | Where |
| --- | --- |
| 01 to 18 | `map/MapHome.tsx` picks one `moment`: who speaks, what they say and which symbols follow. `ui/WorldMap.tsx` draws the boxes and bubbles, `ui/MapArt.tsx` the symbols. |
| 09 Evening and tent | `map/mapDocument.ts` |
| 19 to 26 | `adventure/AdventureResult.tsx`, `adventure/ResultFire.tsx` |
| The line from start to flag | `adventure/Timeline.tsx`, `adventure/timing.ts` |
| 27, 28 | `activity/Journal.tsx` |
| 29 to 31 | `pets/PetTripSheet.tsx` |
| 32 to 35 | `continueDraft` and `discard` in `WalkSession.tsx`, the rules and words in `adventure/interrupted.ts`, the symbols in `map/MapHome.tsx` |
| 36 to 40 | What a loop gained in `territory/preview.ts`, the words in `territory/captureSummary.ts` and `map/mapScreen.ts`, the filling ground and the planted flag in `map/mapDocument.ts` |
| 41 to 43 | `economy/FlagSection.tsx`, the colors in `territory/flags.ts` and `ui/tokens.ts`, each owner's color in `territory/overlay.ts` |

**Cells.** `progressDisplay.ts` turns the server's areas into cells: always 2,150 m² each, so the count is exact. The server and its answers did not change.

| Frame | Difference | Reason |
| --- | --- | --- |
| All | The map providers' names have a faint plate behind them | They could not be read over streets and trees |
| 05 | The boxes grow with the text only a little | Larger text would push the figures off the screen |
| 07 | "Your average pace" and "Your average speed", as soon as 10 seconds are recorded | The app knows the average, not the pace of the moment |
| 09, 32 to 34 | No GPS bars while paused or interrupted | Nothing is measured then |
| 09 | The bubble no longer says that movement doesn't count | One line fits. The evening and the tent say it. |
| 17 | The map style and the compass stay | They are still useful there |
| 15, 17 | Play stands in the middle on its own, Try again to its right and the pencil to its left | They arrive later. Play used to move under the finger ([change 0061](specifications/changes/0061-default-municipality-and-play.json)). |
| 19 to 26 | No X in the corner | The tick already closes the screen |
| 21 | Who can see the adventure is hidden while the split is open | As drawn. It returns when the split is folded. |
| 28 | "Total time" for an adventure from another phone | Its pauses are not known here |
| 29 to 31 | The tab bar stays | The unicorn's question is no longer a sheet over the app |
| Large text | The Journal lists start, end and times as rows | A line with three times does not fit |

Open: no phone has shown these screens yet. Check the symbols in sunlight and with gloves, the paused evening, VoiceOver and TalkBack over the bubbles, larger text, Reduce Motion, and an adventure with a real pause.

## Clothes

[Hanan's set](../design/places/avatar-options/README.md) and [the animated pieces](../design/places/clothes/README.md), with [change 0060](specifications/changes/0060-clothes-and-fireflies.json). [Evidence](evidence/clothes/README.md).

| What | Where |
| --- | --- |
| The art | `tools/buildClothesArt.py` turns the approved design scripts into `avatar/clothes.generated.ts` and the moving sheets in `assets/clothes`. Tests compare the app with the scripts pixel for pixel. |
| A character that moves | `avatar/Character.tsx`, `avatar/Sheet.tsx`. Every screen that shows the character large uses it. |
| On the map | `mapSheet` in `avatar/spriteUris.ts`, `map/mapDocument.ts` |
| Wardrobe and hair | [The wardrobe](#wardrobe) |
| The stall | `economy/ShopScreen.tsx`, `economy/StallScene.tsx` |
| Fireflies | `economy/Fireflies.tsx`, on Goal collected, in Statistics and on the reward page |

- **Server.** `202701060001_clothes.sql` is on the hosted server since 24 December 2026, before the app (PR #109, update group `c2dd9a47-ec9a-47f6-9daf-c13ea7d3f42b`). The app asks `wardrobe_view`, which does not exist without it.
- **Older apps** keep `economy_state` and `progression_view`. There the clothes are left out, and a worn one reads as something they can draw. Saving that back keeps the real choice.
- **Motion.** Clothes stand still with Reduce Motion, on a screen that is not open, and on the map during an adventure. Other players' characters on the map do not move.

| Drawn | Difference | Reason |
| --- | --- | --- |
| Customize, the straw hat | Third is a different hat: the headscarf | It is free, so everyone has it |
| The Shop row in Customize | Gone | Shop stands beside Customize on the Profile since the same day |
| Shop, the rail | Clothes hang at 4 points a pixel where they fit, and smaller where they do not | So the wide ones clear their hooks and price |
| Statistics | Achievements without clothes show their goal icon | So every line starts at the same place |
| Map | The canvas is two pixels wider | The left wing was cut |

Open: no phone has shown any of this. Check the smoothness of the cape, wings and rain, the battery with the map open, Reduce Motion, VoiceOver and TalkBack on the lantern and the wardrobe, and an update from an app that wears an older look.

## Wardrobe

[Approved mockups](../design/places/wardrobe/README.md), with [change 0072](specifications/changes/0072-wardrobe-in-rows.json) and the [decision](decisions/next.md#26-december-2026--the-wardrobe-in-rows). [Evidence](evidence/wardrobe/README.md). App only: no migration and no new read, so older servers and older apps are unaffected.

| What | Where |
| --- | --- |
| Customize | `economy/CustomizeScreen.tsx`, its tiles and buttons in `economy/WardrobeTiles.tsx` |
| Where a thing comes from, the order of the rows, the words of the note and what hangs on the rack | `economy/wardrobe.ts`, without React, tested in `src/wardrobe.test.ts` |
| The paper note | `places/PaperNote.tsx` |
| The whole tent and the rack | `places/Tent.tsx` |
| The Profile's panel, boxes and numbers | `profile/ProfilePanel.tsx`, `profile/ProfileScreen.tsx` |
| Collection | `economy/CollectionScreen.tsx`. It shares the cabinet with Statistics (`economy/Cabinet.tsx`), which looks and works as before. |
| Stepped boxes and the coin and stall buttons | `PixelBox` and `PixelButton` in `ui/MapArt.tsx`, colors in `places.boxes` and `places.wardrobe` of `ui/tokens.ts` |
| The art | `tools/buildWardrobeArt.py` cuts it from the approved drawing scripts, with where each piece hangs in `avatar/hanging.generated.ts` |

- **Buying** calls the same `purchase_item` as the Shop, with the price that was shown and one key for each attempt, so a second try never charges twice. The whole outfit is then a preview until it is saved.
- **Links.** The Shop opens with the thing on you (`item`) or on the same kind of things (`slot`). Collection opens on one achievement (`achievement`). "View collection" after a new piece opens Customize with it.
- **Secrets** have no name in the page, in labels or in test IDs. The Founder's Crown isn't in the catalog the server sends to others, and Customize leaves it out as well.
- **A server without progression** keeps the released Collection with its whole list, and Customize then has no backdrops, faces, levels or paths.

### Differences from the mockups

| Where | Difference | Reason |
| --- | --- | --- |
| All | The browser's tab bar, and an arrow instead of a chevron for Back | As in every place |
| Customize, in Camp and on short phones | Back stands on a round plum ground | White could not be seen on Beacon Bay’s moon, and hardly on the rack |
| Customize, the note | A purchase without an answer, a changed price, offline and a failed save have their own words. A failed save has the retry symbol. | States without a frame |
| Customize | The tile you try on moves above the note | The note would cover it |
| Customize, short phones | Up to 44 points less of the tent | So a row of clothes still fits |
| Customize, Flag | The map strip keeps the YOU tag. That everyone sees the color is only read aloud. | The strip looks like the Map |
| Profile | "Explored" is a number without "cells" | As drawn. Screen readers hear "58 cells". |
| Profile | Boot and turn symbols are a few points narrower | The mockup had stretched their pixels unevenly |
| Profile, large text | The facts and the four boxes stand under each other | As before |
| Other players' camps | They have the stepped boxes as well | They share the parts with your own |
| Collection | Lists units: "32 / 50 adventures" | As in Statistics |

Open: no phone has shown these screens. Check scrolling with all 12 to 21 tiles, the tile that moves above the note, buying with a bad connection, VoiceOver and TalkBack on the groups, the tick and the question mark, large text and an iPhone SE.

## Characters

[The approved drawings](../design/places/characters/README.md), with [change 0062](specifications/changes/0062-new-face-and-taller-body.json). [Evidence](evidence/new-characters/README.md).

| What | Where |
| --- | --- |
| The new face and the taller body | `avatar/person.ts` puts the layers of `avatar/character.ts` on a body of 21 × 30 pixels. `avatar/spriteUris.ts` makes every picture from it. |
| The rules, and the drawings the tests compare | `design/places/characters/polish.py`, through `tools/buildClothesArt.py` and `tools/buildAvatarSprites.py` |
| Clothes that move | The sheets in `assets/clothes/motion` are 4 rows taller. Wings hang from the shoulders, flames burn at the feet. |
| The Map's marker | `mapGrid` in `avatar/character.ts`. It shows the chosen pants and shoes in its own size. |

### Separate pieces and faces

[The approved drawings](../design/places/characters/README.md#separate-pieces), with [change 0064](specifications/changes/0064-separate-pieces-and-faces.json). [Evidence](evidence/separate-pieces/README.md).

| What | Where |
| --- | --- |
| Shirts, pants, shoes, and everything from behind | `design/places/characters/wear.py` is the source. `tools/buildClothesArt.py` puts it into `avatar/clothes.generated.ts`, and `avatar/person.ts` draws it. |
| What a tap puts on | `putOn` in `avatar/appearance.ts`. An outfit brings its own pants and shoes, and pants put a shirt back on in place of a dress. In Customize a shirt changes only the shirt. |
| The tent and the mirror up close | `places/Tent.tsx`, with pictures from `tools/buildCustomizeArt.py` |
| The twelve faces | `FACES` in `avatar/character.ts`, drawn by `avatar/person.ts` |

### The feminine body

[The approved drawings](../design/places/characters/feminine/README.md), with [change 0066](specifications/changes/0066-feminine-body.json). [Evidence](evidence/feminine-body/README.md).

| What | Where |
| --- | --- |
| Brows, lashes, chin, shoulders, arms and waist | `soften`, `fitted`, `closed` and `slim` in `avatar/person.ts`, from `design/places/characters/polish.py` and `wear.py` |
| The Map's marker | `feminineMini` in `avatar/character.ts` |
| Long hair with Feminine | `withChanges` in `avatar/appearance.ts` |
| The Body page | `Body` in `economy/CustomizeScreen.tsx`, with the character from `places/Tent.tsx` |
| The server | `202701080001_pieces.sql`: 12 items, pants, shoes and face in the saved look, a trigger that gives every outfit's pieces, and `pieces_view` |

- **Release order.** The migration has to be on the hosted server before the app update, because the app asks `pieces_view`.
- **Older apps** keep `economy_state`, `progression_view` and `wardrobe_view` and never hear of pieces or faces. Another outfit saved there brings its own pants and shoes. Any other save keeps the pants, shoes and face.
- **A server without `pieces_view` items** shows no Pants or Shoes tab.

Feet stand where they stood. In scenes, one drawn pixel keeps its size, so people are 4 pixels taller. On stages with little room (Customize previews, sign-out, Settings) they keep their height, so their pixels are a little smaller.

Open: no phone has shown the new characters or the new Customize screens yet. Check scrolling and drawing speed of the tiles, large text on six tabs, VoiceOver and TalkBack on the tiles, and an update from an app that wears an older look.
