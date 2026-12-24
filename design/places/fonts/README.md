# Fonts

**Option 1 approved by Ismar on 24 December 2026:** "for the fonts the first one, change every text". Google's button keeps Roboto, as Google asks. He asked to check whether the fonts look AI generated and to replace those that do. [Real app screens in three sets](options.png)

| Font today | Used for | Finding |
| --- | --- | --- |
| Inter | Every label, number and button | The most common default in generated designs. Replace. |
| Pixelify Sans | Names, big titles, the wordmark | A common first choice for pixel games, and hard to read: "Trailkeeper" and "Explore" need a second look. Replace. |
| Roboto | Only "Continue with Google" | Follows Google's button. Keep. |

| Option | Text | Names and titles |
| --- | --- | --- |
| 1, recommended | Signika, drawn for signposts and wayfinding | Jersey 20, a pixel font with plain letter shapes |
| 2 | Overpass, drawn from road signs | Jersey 20 |

- All of them are free to use in the app (SIL Open Font License) and have the letters č, š, ž, ć and đ.
- Alegreya Sans and Atkinson Hyperlegible were tried and left out: the first sets numbers and spaces too tightly, the second crosses out every zero.
- Jersey 20 has no "≈", like Pixelify Sans, so estimates stay in the text font.
- Signika's heaviest weight is Bold. Text that is ExtraBold or Black today becomes Bold.
- The wordmark changes with the font. The W in the app's icon is drawn by hand and stays.
- Both text fonts are narrower than Inter, so nothing gets longer.

## In the app

[buildFonts.py](../../../prototype/map/tools/buildFonts.py) cuts the app's files from the [originals](source/). Signika and Jersey 20 are drawn smaller than the fonts they replace, so the script enlarges them until the capitals are as tall as before and keeps the height of a line. Every size and position in the approved frames still holds. The frames themselves keep the old fonts.
