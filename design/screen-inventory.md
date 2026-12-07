# Screen inventory

**Design direction: Native experience. Pixelated world.** (approved 2026-12-06, see `DESIGN_GUIDELINES.md`). Consolidated 2026-12-07.

- `wayborn.pen` contains only canonical material: 01 Screen Inventory & Flows, 02 Visual Foundation, 03 Native Design System & Shared Components, the M2 package page 04b, and the eight canonical feature pages 04 to 11.
- **Milestones:** build page 04b (M2-01 to M2-14) in M2. Page 04 (MAP-01 to MAP-10, MAP-24) shows capture and is reserved for M4. See `M2-DESIGN-PACKAGE.md`.
- `archive/wayborn-explorations.pen` holds superseded drafts, rejected concepts, explorations and unfinished state references (pages 05 to 20). Archived frames are never implementation references.
- Screen IDs are stable. `screen-manifest.json` is the machine-readable source; this file is its readable index. Route proposals still need navigation-owner agreement.
- Confirmed product decisions of 2026-12-07 (mandatory authentication, Cyclist, 8-character passwords, resendable codes, area and places, fog reveals terrain, native tabs, moderated unique usernames, first-capture explanation) are recorded in `DESIGN_GUIDELINES.md` §9 and applied to the canonical screens.

## M2 movement and discovery package (16 frames: 15 to build in M2, M2-02 reserved for M3)

Native tabs stay visible while an adventure is recording or paused; other tabs show the active-adventure banner (decision 10). Start adventure begins a Walk directly; recovery offers Finish and save or Discard; areas use m² below 10,000 m², otherwise ha with one decimal (decisions 11 to 15).

Page `04b M2 Movement & Discovery (build in M2)`. Discovery only: no territory, capture, coins, guilds, goals or notifications. Components: page 03 board `CHaN0` (`M2 / Sync status`, `M2 / GPS status`, `M2 / Active adventure banner`, `M2 / Map notice`, `M2 / Adventure card`). Details: `M2-DESIGN-PACKAGE.md`.

| ID | Screen | Node | Export | Relation |
| --- | --- | --- | --- | --- |
| M2-01 | Idle world map | `uPalE` | `exports/m2-discovery/uPalE.png` | M2 variant of MAP-01 |
| M2-02 | Adventure mode selection · **reserved for M3, not built in M2** | `VsUab` | `exports/m2-discovery/VsUab.png` | M3 variant of MAP-02 |
| M2-03 | Active discovery adventure | `bdwjH` | `exports/m2-discovery/bdwjH.png` | M2 variant of MAP-03 |
| M2-04 | Paused adventure | `mzA16` | `exports/m2-discovery/mzA16.png` | M2 variant of MAP-06 |
| M2-05 | Finish confirmation | `UkCNJ` | `exports/m2-discovery/UkCNJ.png` | Native version of draft MAP-11 |
| M2-06 | Adventure complete, pending sync | `hCP0s` | `exports/m2-discovery/hCP0s.png` | M2 variant of MAP-05; replaces draft MAP-13 |
| M2-07 | Confirmed result (server adjusted) | `lnrdU` | `exports/m2-discovery/lnrdU.png` | Replaces draft MAP-14 |
| M2-08 | Rejected adventure | `XnEFS` | `exports/m2-discovery/XnEFS.png` | New |
| M2-09 | Activity: adventures, sync states, banner | `OPh6w` | `exports/m2-discovery/OPh6w.png` | M2 variant of ACT-01 |
| M2-10 | Clock check (held clock_ahead) | `AMN0z` | `exports/m2-discovery/AMN0z.png` | New |
| M2-11 | Waiting for a valid GPS fix | `H4DJnE` | `exports/m2-discovery/H4DJnE.png` | New |
| M2-11b | GPS unavailable or location off | `SjCh9` | `exports/m2-discovery/SjCh9.png` | Replaces draft MAP-22 |
| M2-12 | Weak GPS while recording | `kLdZr` | `exports/m2-discovery/kLdZr.png` | Replaces draft MAP-07 |
| M2-13 | Offline recording | `mP14z` | `exports/m2-discovery/mP14z.png` | Replaces draft MAP-12 |
| M2-14 | Interrupted adventure recovery (Finish and save or Discard) | `PQi0Q` | `exports/m2-discovery/PQi0Q.png` | Replaces draft MAP-15 |
| M2-15 | Another tab while recording (Guild placeholder) | `tv4Zj` | `exports/m2-discovery/tv4Zj.png` | New |

## Canonical screens (53)

Every row is the single canonical reference. "Superseded reference" points to the older draft kept in the archive for history only.

| ID | Screen | Page in `wayborn.pen` | Node | Export | Superseded reference (archive page · node) | Pending corrections |
| --- | --- | --- | --- | --- | --- | --- |
| MAP-01 | Idle world map | 04 World Map & Adventure | `fZwfz` | `exports/world-map-adventure/fZwfz.png` | 08 · `Evvel` | — |
| MAP-02 | Adventure mode selection | 04 World Map & Adventure | `kxkXb` | `exports/world-map-adventure/kxkXb.png` | 08 · `pbYZE` | — |
| MAP-03 | Active adventure tracking | 04 World Map & Adventure | `ruNT7` | `exports/world-map-adventure/ruNT7.png` | 08 · `oiqaF` | Corrected 7 Dec 2026 |
| MAP-04 | Rival territory details | 04 World Map & Adventure | `uUbkm` | `exports/world-map-adventure/uUbkm.png` | 08 · `LqwJR` | Corrected 7 Dec 2026 |
| MAP-05 | Adventure completion | 04 World Map & Adventure | `TPImf` | `exports/world-map-adventure/TPImf.png` | 08 · `Y7wS92` | Corrected 7 Dec 2026 |
| MAP-24 | First capture explanation | 04 World Map & Adventure | `cXicS` | `exports/world-map-adventure/cXicS.png` | — | Created 7 Dec 2026 (decision 7); trigger timing to define |
| MAP-06 | Paused adventure | 04 World Map & Adventure | `DmeiF` | `exports/world-map-adventure/DmeiF.png` | 08 · `DBVEV` | — |
| MAP-08 | Closing the loop | 04 World Map & Adventure | `vGDSb` | `exports/world-map-adventure/vGDSb.png` | 08 · `HP9cd` | — |
| MAP-09 | Own territory details | 04 World Map & Adventure | `M9404I` | `exports/world-map-adventure/M9404I.png` | 08 · `tsFao` | Corrected 7 Dec 2026 |
| MAP-10 | Territory captured feedback | 04 World Map & Adventure | `eozek` | `exports/world-map-adventure/eozek.png` | 08 · `Ntp8c` | Corrected 7 Dec 2026 |
| ENT-01 | Welcome | 05 Authentication & Onboarding | `Be2Ru` | `exports/auth-onboarding/Be2Ru.png` | 07 · `TNfqD` | Corrected 7 Dec 2026 |
| ENT-02 | Sign in | 05 Authentication & Onboarding | `uQLzt` | `exports/auth-onboarding/uQLzt.png` | 07 · `j0K3A` | Corrected 7 Dec 2026 |
| ENT-03 | Registration | 05 Authentication & Onboarding | `QElap` | `exports/auth-onboarding/QElap.png` | 07 · `gOmdL` | — |
| ENT-04 | Choose username | 05 Authentication & Onboarding | `r8fUk` | `exports/auth-onboarding/r8fUk.png` | 07 · `C18my` | — |
| ENT-05 | Choose specialization | 05 Authentication & Onboarding | `Ac1v2` | `exports/auth-onboarding/Ac1v2.png` | 07 · `lbe70` | — |
| ENT-06 | Location permissions | 05 Authentication & Onboarding | `Y83ppM` | `exports/auth-onboarding/Y83ppM.png` | 07 · `n0SCEs` | Corrected 7 Dec 2026 |
| ENT-07 | Intro 1 · Lift the fog | 05 Authentication & Onboarding | `yCQ3g` | `exports/auth-onboarding/yCQ3g.png` | 07 · `U0XkDW` | — |
| ENT-10 | Intro 2 · Close the loop | 05 Authentication & Onboarding | `Bg4nu` | `exports/auth-onboarding/Bg4nu.png` | 07 · `ORsUF` | — |
| ENT-11 | Intro 3 · Enter the world | 05 Authentication & Onboarding | `fRaRs` | `exports/auth-onboarding/fRaRs.png` | 07 · `su24F` | — |
| ENT-16 | Verify email | 05 Authentication & Onboarding | `zxa3n` | `exports/auth-onboarding/zxa3n.png` | — | Corrected 7 Dec 2026 |
| ENT-17 | Password recovery | 05 Authentication & Onboarding | `PHK0P` | `exports/auth-onboarding/PHK0P.png` | — | Corrected 7 Dec 2026 |
| ENT-18 | Choose a new password | 05 Authentication & Onboarding | `agfs5` | `exports/auth-onboarding/agfs5.png` | — | Created 7 Dec 2026 (recovery step 2) |
| ACT-01 | Your adventures | 06 Activity & Adventure History | `Fy8DV` | `exports/activity-history/Fy8DV.png` | 09 · `fhs8e` | Corrected 7 Dec 2026 |
| ACT-04 | Tivoli evening loop | 06 Activity & Adventure History | `W1DSa` | `exports/activity-history/W1DSa.png` | 09 · `OgxsK` | Corrected 7 Dec 2026 |
| SOC-01 | News from your world | 06 Activity & Adventure History | `y8l2H` | `exports/activity-history/y8l2H.png` | 13 · `SRgBT` | — |
| ACT-11 | Rewards breakdown | 06 Activity & Adventure History | `aKhab` | `exports/activity-history/aKhab.png` | — | Corrected 7 Dec 2026 |
| PRF-01 | Main Profile | 07 Profile & Cosmetics | `S97fui` | `exports/profile-cosmetics/S97fui.png` | — | Corrected 7 Dec 2026 |
| COS-01 | Customize avatar | 07 Profile & Cosmetics | `VNqMN` | `exports/profile-cosmetics/VNqMN.png` | — | — |
| COS-02 | Collection | 07 Profile & Cosmetics | `bKnRj` | `exports/profile-cosmetics/bKnRj.png` | — | — |
| COS-03 | Cosmetics shop | 07 Profile & Cosmetics | `mJFUn` | `exports/profile-cosmetics/mJFUn.png` | — | — |
| COS-04 | Item preview and purchase | 07 Profile & Cosmetics | `X9BuA` | `exports/profile-cosmetics/X9BuA.png` | — | — |
| GLD-01 | Discover guilds | 08 Guilds & Competition | `hivtG` | `exports/guilds-competition/hivtG.png` | 11 · `ZZXQd` | — |
| GLD-03 | Create guild | 08 Guilds & Competition | `kc4B9` | `exports/guilds-competition/kc4B9.png` | 11 · `n1rLz9` | — |
| GLD-04 | Guild overview | 08 Guilds & Competition | `R7dPv` | `exports/guilds-competition/R7dPv.png` | 11 · `uK21K` | — |
| GLD-07 | Guild details and members | 08 Guilds & Competition | `Yq6ev` | `exports/guilds-competition/Yq6ev.png` | 11 · `wIUQc` | — |
| GLD-12 | Competition and leaderboard | 08 Guilds & Competition | `CsaQs` | `exports/guilds-competition/CsaQs.png` | 11 · `mvnwG` | — |
| GOL-01 | Goals overview | 09 Goals & Rewards | `vEIfo` | `exports/goals-rewards/vEIfo.png` | 12 · `lwUJX` | Corrected 7 Dec 2026 |
| GOL-02 | Goal details | 09 Goals & Rewards | `qRVG7` | `exports/goals-rewards/qRVG7.png` | 12 · `sKEYQ` | — |
| GOL-03 | Claim reward | 09 Goals & Rewards | `IyBKE` | `exports/goals-rewards/IyBKE.png` | 12 · `Ayr2I` | Corrected 7 Dec 2026 |
| GOL-04 | Reward collected | 09 Goals & Rewards | `NmtsA` | `exports/goals-rewards/NmtsA.png` | 12 · `jlRYp` | Corrected 7 Dec 2026 |
| GOL-05 | Completed goals | 09 Goals & Rewards | `JH8f1` | `exports/goals-rewards/JH8f1.png` | 12 · `S6R0U` | — |
| SOC-02 | Territory loss details | 10 Social & Notifications | `DxlrG` | `exports/social-notifications/DxlrG.png` | 13 · `B3jMZ` | Corrected 7 Dec 2026 |
| SOC-03 | Friends | 10 Social & Notifications | `Fpsaa` | `exports/social-notifications/Fpsaa.png` | 13 · `YUjpc` | — |
| SOC-04 | Find players and requests | 10 Social & Notifications | `T0jnb` | `exports/social-notifications/T0jnb.png` | 13 · `N9YrMH` | — |
| SOC-13 | Notifications inbox | 10 Social & Notifications | `YKlyx` | `exports/social-notifications/YKlyx.png` | — | Corrected 7 Dec 2026 |
| SOC-14 | Public player profile | 10 Social & Notifications | `ShsZh` | `exports/social-notifications/ShsZh.png` | — | — |
| SET-01 | Settings | 11 Settings & Account | `FrxIO` | `exports/settings-account/FrxIO.png` | 14 · `Owiq0` | — |
| SET-02 | Account | 11 Settings & Account | `yxxCj` | `exports/settings-account/yxxCj.png` | 14 · `hmr84` | Corrected 7 Dec 2026 |
| SET-04 | Map & display | 11 Settings & Account | `eAzaC` | `exports/settings-account/eAzaC.png` | 14 · `yI3wi` | — |
| SET-05 | Notifications | 11 Settings & Account | `nrsE0` | `exports/settings-account/nrsE0.png` | 14 · `VOvF5` | — |
| SET-06 | Privacy and location | 11 Settings & Account | `t6n926` | `exports/settings-account/t6n926.png` | 14 · `K5YFl4` | — |
| SET-08 | Sign out sheet | 11 Settings & Account | `bcfBn` | `exports/settings-account/bcfBn.png` | 14 · `fvyvc` | — |
| SET-09 | Delete account sheet | 11 Settings & Account | `fOKqN` | `exports/settings-account/fOKqN.png` | 14 · `t6Jzrs` | — |

## Screens without a canonical design (74 draft or superseded references)

These IDs have no canonical native design. Their drafts are state references only and need native versions before implementation; see also `FINAL_DESIGN_AUDIT.md` §1 and §8 for states that have no frame at all.

| ID | Draft title | Archive page | Archive node | Draft export | Note |
| --- | --- | --- | --- | --- | --- |
| ENT-08 | How do you explore? | 07 Superseded · Entry & Onboarding drafts (former main 02) | `v6DWx` | `exports/app/ENT-08.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| ENT-09 | Find your place | 07 Superseded · Entry & Onboarding drafts (former main 02) | `J1xIY` | `exports/app/ENT-09.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| ENT-12 | Could not sign in | 07 Superseded · Entry & Onboarding drafts (former main 02) | `ynjT7` | `exports/app/ENT-12.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| ENT-13 | Location is off | 07 Superseded · Entry & Onboarding drafts (former main 02) | `QOfR5` | `exports/app/ENT-13.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| ENT-14 | Session expired | 07 Superseded · Entry & Onboarding drafts (former main 02) | `ETQAe` | `exports/app/ENT-14.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| ENT-15 | Service unavailable | 07 Superseded · Entry & Onboarding drafts (former main 02) | `W0dlV4` | `exports/app/ENT-15.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| ACT-02 | A story starts outside | 09 Superseded · Activity & Journal drafts (former main 05) | `I95Zw` | `exports/app/ACT-02.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| ACT-03 | Friends on the move | 09 Superseded · Activity & Journal drafts (former main 05) | `PMm7i` | `exports/app/ACT-03.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| ACT-05 | Your private route | 09 Superseded · Activity & Journal drafts (former main 05) | `jtH0F` | `exports/app/ACT-05.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| ACT-06 | Saved on this device | 09 Superseded · Activity & Journal drafts (former main 05) | `tDnfm` | `exports/app/ACT-06.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| ACT-07 | Adventure not accepted | 09 Superseded · Activity & Journal drafts (former main 05) | `oBdwf` | `exports/app/ACT-07.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| ACT-08 | No shared stories yet | 09 Superseded · Activity & Journal drafts (former main 05) | `IzP9J` | `exports/app/ACT-08.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| ACT-09 | Journal unavailable | 09 Superseded · Activity & Journal drafts (former main 05) | `kytDa` | `exports/app/ACT-09.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| ACT-10 | Choose an audience | 09 Superseded · Activity & Journal drafts (former main 05) | `MtpUD` | `exports/app/ACT-10.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| CHR-01 | Ismar | 10 Superseded · Character & Shop drafts (former main 06) | `K2PZ56` | `exports/app/CHR-01.png` | Superseded by the canonical Profile & Cosmetics set (PRF-01, COS-01 to COS-04); no one-to-one mapping is recorded. State reference only. |
| CHR-02 | Your adventurer | 10 Superseded · Character & Shop drafts (former main 06) | `rBn28` | `exports/app/CHR-02.png` | Superseded by the canonical Profile & Cosmetics set (PRF-01, COS-01 to COS-04); no one-to-one mapping is recorded. State reference only. |
| CHR-03 | The road to level 9 | 10 Superseded · Character & Shop drafts (former main 06) | `jWDI3` | `exports/app/CHR-03.png` | Superseded by the canonical Profile & Cosmetics set (PRF-01, COS-01 to COS-04); no one-to-one mapping is recorded. State reference only. |
| CHR-04 | A world uncovered | 10 Superseded · Character & Shop drafts (former main 06) | `rPThO` | `exports/app/CHR-04.png` | Superseded by the canonical Profile & Cosmetics set (PRF-01, COS-01 to COS-04); no one-to-one mapping is recorded. State reference only. |
| CHR-05 | Your territories | 10 Superseded · Character & Shop drafts (former main 06) | `gRzgv` | `exports/app/CHR-05.png` | Superseded by the canonical Profile & Cosmetics set (PRF-01, COS-01 to COS-04); no one-to-one mapping is recorded. State reference only. |
| CHR-06 | Marks of adventure | 10 Superseded · Character & Shop drafts (former main 06) | `QWJyR` | `exports/app/CHR-06.png` | Superseded by the canonical Profile & Cosmetics set (PRF-01, COS-01 to COS-04); no one-to-one mapping is recorded. State reference only. |
| CHR-07 | First footsteps | 10 Superseded · Character & Shop drafts (former main 06) | `a8l7k` | `exports/app/CHR-07.png` | Superseded by the canonical Profile & Cosmetics set (PRF-01, COS-01 to COS-04); no one-to-one mapping is recorded. State reference only. |
| CHR-08 | Your coin pouch | 10 Superseded · Character & Shop drafts (former main 06) | `Esyyd` | `exports/app/CHR-08.png` | Superseded by the canonical Profile & Cosmetics set (PRF-01, COS-01 to COS-04); no one-to-one mapping is recorded. State reference only. |
| CHR-09 | Outfit your story | 10 Superseded · Character & Shop drafts (former main 06) | `m5Isbf` | `exports/app/CHR-09.png` | Superseded by the canonical Profile & Cosmetics set (PRF-01, COS-01 to COS-04); no one-to-one mapping is recorded. State reference only. |
| CHR-10 | Forest cloak | 10 Superseded · Character & Shop drafts (former main 06) | `eouL0` | `exports/app/CHR-10.png` | Superseded by the canonical Profile & Cosmetics set (PRF-01, COS-01 to COS-04); no one-to-one mapping is recorded. State reference only. |
| CHR-11 | A new look is yours | 10 Superseded · Character & Shop drafts (former main 06) | `M1ctfr` | `exports/app/CHR-11.png` | Superseded by the canonical Profile & Cosmetics set (PRF-01, COS-01 to COS-04); no one-to-one mapping is recorded. State reference only. |
| CHR-12 | Not enough coins | 10 Superseded · Character & Shop drafts (former main 06) | `UpvDz` | `exports/app/CHR-12.png` | Superseded by the canonical Profile & Cosmetics set (PRF-01, COS-01 to COS-04); no one-to-one mapping is recorded. State reference only. |
| CHR-13 | Maja | 10 Superseded · Character & Shop drafts (former main 06) | `k3LQp` | `exports/app/CHR-13.png` | Superseded by the canonical Profile & Cosmetics set (PRF-01, COS-01 to COS-04); no one-to-one mapping is recorded. State reference only. |
| CHR-14 | Save your changes | 10 Superseded · Character & Shop drafts (former main 06) | `v8bV2` | `exports/app/CHR-14.png` | Superseded by the canonical Profile & Cosmetics set (PRF-01, COS-01 to COS-04); no one-to-one mapping is recorded. State reference only. |
| CHR-15 | Shop unavailable | 10 Superseded · Character & Shop drafts (former main 06) | `JaITo` | `exports/app/CHR-15.png` | Superseded by the canonical Profile & Cosmetics set (PRF-01, COS-01 to COS-04); no one-to-one mapping is recorded. State reference only. |
| GLD-02 | Guilds near your world | 11 Superseded · Guild & Competition drafts (former main 07) | `O4Q2zD` | `exports/app/GLD-02.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| GLD-05 | Request sent | 11 Superseded · Guild & Competition drafts (former main 07) | `e2ln03` | `exports/app/GLD-05.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| GLD-06 | Heron | 11 Superseded · Guild & Competition drafts (former main 07) | `Q9gmd2` | `exports/app/GLD-06.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| GLD-08 | Keep the company | 11 Superseded · Guild & Competition drafts (former main 07) | `Ueytq` | `exports/app/GLD-08.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| GLD-09 | Join requests | 11 Superseded · Guild & Competition drafts (former main 07) | `IoBAT` | `exports/app/GLD-09.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| GLD-10 | Leave Heron? | 11 Superseded · Guild & Competition drafts (former main 07) | `ie6mo` | `exports/app/GLD-10.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| GLD-11 | Heron territory | 11 Superseded · Guild & Competition drafts (former main 07) | `j5qWUm` | `exports/app/GLD-11.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| GLD-13 | Standings | 11 Superseded · Guild & Competition drafts (former main 07) | `lK66D` | `exports/app/GLD-13.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| GLD-14 | Rules of the frontier | 11 Superseded · Guild & Competition drafts (former main 07) | `n1syvh` | `exports/app/GLD-14.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| GLD-15 | A frontier remembered | 11 Superseded · Guild & Competition drafts (former main 07) | `C8asQU` | `exports/app/GLD-15.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| GLD-16 | A new season dawns | 11 Superseded · Guild & Competition drafts (former main 07) | `pLbh6` | `exports/app/GLD-16.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| GLD-17 | No competition today | 11 Superseded · Guild & Competition drafts (former main 07) | `xncLv` | `exports/app/GLD-17.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| GLD-18 | Guild access changed | 11 Superseded · Guild & Competition drafts (former main 07) | `K6wDVF` | `exports/app/GLD-18.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| GOL-06 | Level 9 | 12 Superseded · Goals & Rewards drafts (former main 08) | `GpuBU` | `exports/app/GOL-06.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| GOL-07 | Waiting for confirmation | 12 Superseded · Goals & Rewards drafts (former main 08) | `w7bU7U` | `exports/app/GOL-07.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| GOL-08 | A new day ahead | 12 Superseded · Goals & Rewards drafts (former main 08) | `N2Ooqv` | `exports/app/GOL-08.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| SOC-05 | A new companion? | 13 Superseded · Social & Notifications drafts (former main 09) | `RVwbn` | `exports/app/SOC-05.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| SOC-06 | Choose what you share | 13 Superseded · Social & Notifications drafts (former main 09) | `rbHCF` | `exports/app/SOC-06.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| SOC-07 | A quiet inbox | 13 Superseded · Social & Notifications drafts (former main 09) | `pFRwG` | `exports/app/SOC-07.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| SOC-08 | Manage friendship | 13 Superseded · Social & Notifications drafts (former main 09) | `QAe7P` | `exports/app/SOC-08.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| SOC-09 | Report a concern | 13 Superseded · Social & Notifications drafts (former main 09) | `sIi25` | `exports/app/SOC-09.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| SOC-10 | Report received | 13 Superseded · Social & Notifications drafts (former main 09) | `gYgHr` | `exports/app/SOC-10.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| SOC-11 | This story is private | 13 Superseded · Social & Notifications drafts (former main 09) | `vnhUl` | `exports/app/SOC-11.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| SOC-12 | Notifications unavailable | 13 Superseded · Social & Notifications drafts (former main 09) | `K8De1` | `exports/app/SOC-12.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| SET-03 | Make it yours | 14 Superseded · Settings & Account drafts (former main 10) | `z99yga` | `exports/app/SET-03.png` | Folded into canonical SET-04; this draft is a state reference only. |
| SET-07 | Privacy first | 14 Superseded · Settings & Account drafts (former main 10) | `ZoHLZ` | `exports/app/SET-07.png` | Folded into canonical SET-06; this draft is a state reference only. |
| SET-10 | Confirm deletion | 14 Superseded · Settings & Account drafts (former main 10) | `l9yqU7` | `exports/app/SET-10.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| SET-11 | Deletion requested | 14 Superseded · Settings & Account drafts (former main 10) | `OauMA` | `exports/app/SET-11.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| SET-12 | Blocked players | 14 Superseded · Settings & Account drafts (former main 10) | `c5DlAr` | `exports/app/SET-12.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| SET-13 | Your data | 14 Superseded · Settings & Account drafts (former main 10) | `d9jJ3` | `exports/app/SET-13.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| SET-14 | Change password | 14 Superseded · Settings & Account drafts (former main 10) | `l02B4G` | `exports/app/SET-14.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| MAP-07 | Weak GPS signal | 08 Superseded · Refined World Map and MAP state drafts (former main 04) | `a6nRB` | `exports/app/MAP-07.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| MAP-11 | Finish adventure? | 08 Superseded · Refined World Map and MAP state drafts (former main 04) | `zC4ia` | `exports/app/MAP-11.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| MAP-12 | Offline recording | 08 Superseded · Refined World Map and MAP state drafts (former main 04) | `DnEDG` | `exports/app/MAP-12.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| MAP-13 | Sync pending | 08 Superseded · Refined World Map and MAP state drafts (former main 04) | `hIa6a` | `exports/app/MAP-13.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| MAP-14 | Sync confirmed | 08 Superseded · Refined World Map and MAP state drafts (former main 04) | `yMiyM` | `exports/app/MAP-14.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| MAP-15 | Interrupted adventure | 08 Superseded · Refined World Map and MAP state drafts (former main 04) | `mdNhN` | `exports/app/MAP-15.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| MAP-16 | Map layers | 08 Superseded · Refined World Map and MAP state drafts (former main 04) | `OxHM8` | `exports/app/MAP-16.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| MAP-17 | Map unavailable | 08 Superseded · Refined World Map and MAP state drafts (former main 04) | `Pn4rW` | `exports/app/MAP-17.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| MAP-18 | Browse preview | 08 Superseded · Refined World Map and MAP state drafts (former main 04) | `csfTA` | `exports/app/MAP-18.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| MAP-19 | Overlapping capture | 08 Superseded · Refined World Map and MAP state drafts (former main 04) | `reBW6` | `exports/app/MAP-19.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| MAP-20 | Invalid loop | 08 Superseded · Refined World Map and MAP state drafts (former main 04) | `gL9D3` | `exports/app/MAP-20.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| MAP-21 | Save failed | 08 Superseded · Refined World Map and MAP state drafts (former main 04) | `q22pdR` | `exports/app/MAP-21.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| MAP-22 | Tracking permission lost | 08 Superseded · Refined World Map and MAP state drafts (former main 04) | `D0p0ZO` | `exports/app/MAP-22.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |
| MAP-23 | Pending account work | 08 Superseded · Refined World Map and MAP state drafts (former main 04) | `wcydM` | `exports/app/MAP-23.png` | No canonical native design yet. Draft wireframe kept as a state reference; a native design is still required. |

## Explorations and superseded concept sets (archive only)

| Set | IDs | Archive page | Status |
| --- | --- | --- | --- |
| Profile pass 1 | PRF-A `t0nsfp`, PRF-B `sWxSX`, PRF-C `hgHDZ` | 15 Rejected · Profile pass 1 (former main Archive / REJECTED Profile Pass 1) | Rejected; do not implement |
| Profile pass 2 | PRF2-A `cDjQ0`, PRF2-B `R3DMA`, PRF2-C `U4YS7w` | 16 Exploration · Profile pass 2 (former main 11) | Superseded composition studies |
| Profile & avatar flow | PRF-01 (old) `nv19J`, AVT-01 `yFTzz` | 17 Superseded · Profile & Avatar flow (former main 12) | Superseded by PRF-01 and COS-01 on page 07 |
| Cosmetics & shop drafts | COS-01 to COS-04 (old) | 18 Superseded · Cosmetics & Shop (former main 13) | Superseded by COS-01 to COS-04 on page 07; art and state logic remain the source |
| Avatar integration | AVI-01 to AVI-04 | 19 Superseded · Avatar integration (former main 14) | Superseded; AVI-04 state logic remains a valid reference |
| Native experience | NAT-01 to NAT-04 | 20 Exploration · Native experience (former main Native Experience Exploration) | Approved direction concepts; canonical screens supersede them |

## Missing states

Missing states and interaction states are tracked in `FINAL_DESIGN_AUDIT.md` (§1, §8) and in each area document under "Not designed yet". They are also listed on the canonical inventory board (`wayborn.pen`, page 01, node `YWyy5`).
