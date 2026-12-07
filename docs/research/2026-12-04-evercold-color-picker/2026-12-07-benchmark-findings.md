# Evercold free color picker: what the official guide and the benchmark show

**Date:** 2026-12-07
**Status:** Current. It follows up the [note of 2026-12-04](README.md) and the [caption record of 2026-12-05](2026-12-05-broadcast-captions.md), whose bodies stay as written; where either disagrees with this file, this file wins. Nothing described here is built. It rests on seven kinds of source, kept apart throughout: official text (the Evercold benchmark guide, the Evercold site and two Lodestone topics, quoted exactly), what the maintainer saw in the benchmark's character creator, what the benchmark's own color file holds, what the benchmark's executable and data sheets hold (section 3, "Where the limits are stored", and section 5, "What the executable and today's file add"), what today's color file holds, read from the maintainer's installed game (section 5), what appearance presets saved by the benchmark's creator hold (section 5a), and what was computed here from those. The color file (`chara/xls/charamake/human.cmp` in the benchmark) is game data: it is not in this repository and must never be committed, and neither must palettes taken from it. The same goes for the benchmark's executable (`game/ffxiv_dx11.exe`) and for code or palettes copied out of it. The benchmark is a pre-release build, so everything seen in it or read from its file describes the benchmark, not the released game.
**Sources:** the [benchmark page and guide](https://na.finalfantasyxiv.com/benchmark/) (English; the [Japanese page](https://jp.finalfantasyxiv.com/benchmark/) carries the same guide), the Lodestone topics cited in section 1, the [Evercold site](https://na.finalfantasyxiv.com/evercold/) (section 6, D1), and eight comments on [issue #477](https://github.com/FlashGalatine/xivdyetools/issues/477) that hold the detail this file leaves out: [Hands-on benchmark findings](https://github.com/FlashGalatine/xivdyetools/issues/477#issuecomment-7486289984), [Skin picker limits by clan and gender, and Hrothgar fur](https://github.com/FlashGalatine/xivdyetools/issues/477#issuecomment-7491065358), [The benchmark's human.cmp](https://github.com/FlashGalatine/xivdyetools/issues/477#issuecomment-7491153113), [Where the skin limits are stored](https://github.com/FlashGalatine/xivdyetools/issues/477#issuecomment-7493855662), [Which step reads which block, and today's file](https://github.com/FlashGalatine/xivdyetools/issues/477#issuecomment-7494035062), [The Eyelash Color grid, and the Lips sliders](https://github.com/FlashGalatine/xivdyetools/issues/477#issuecomment-7494375263), [The saved appearance file](https://github.com/FlashGalatine/xivdyetools/issues/477#issuecomment-7495438330) and [The lips test, and a correction](https://github.com/FlashGalatine/xivdyetools/issues/477#issuecomment-7496172919). The second and third comments say every result in them was derived twice, independently; in the first, each palette grid was read twice. The other five were not derived twice: each says its results, or its one measurement, were derived or measured once. One press report is used where no official text exists, and is marked press each time: Dengeki Online's report of the broadcast, <https://dengekionline.com/article/202612/96214>.

In short: Evercold is patch 8.0, releasing on 2027-02-23. Its character creator adds a full color mode for skin, eye and hair color (fur color for Hrothgar) and keeps the palettes beside it. Lip color and face paint stay palette-only and gain colors, so the caption record's statement B9, that lip color is on the picker, is wrong. In the benchmark the skin picker's saturation and brightness are limited by race, and in three races its brightness ceiling differs by clan and gender as well. Those limits are a fixed table in the benchmark's executable, and the code that reads the table checks saturation and brightness only, not hue. The benchmark's color file keeps today's size but changes what several of its blocks hold, so this repository's palette generator must not be run on it. The benchmark's saved appearance file stores skin, hair, highlight and eye colors as RGB (a skin or hair color taken from a palette too; a palette pick of the other colors was not tested), and the palette-only steps as cell numbers (section 5a). How `.chara` exports will carry a picked color is still not known.

## Terms used here

- **Shader half and interface half.** The game's `human.cmp` holds every palette twice. `packages/core/scripts/build-character-colors.ts` names the two copies: the interface half, which its header says is what the character creator shows as swatches, and the shader half, which is what the game renders from (a color float in a `.chara` file stores its square root). The Swatch Matcher's sheets in `packages/core/src/data/character_colors/` are the interface half of today's file, which the maintainer checked against today's creator for hair and highlights only, on 2026-09-28 (see the [`.chara` corpus profile](../2026-09-28-chara-corpus-profile/README.md)). In the benchmark the creator shows the shader half for lips, tattoo and face paint (sections 2 and 5), and its code reads the shader half for every step, hair and highlights included (section 5); a hair pick saved from the creator was stored as its shader-half value (section 5a).
- **Grid addresses.** `R6·C3` is row 6, column 3 of a palette grid as the Swatch Matcher draws it: eight cells to a row, R1 at the top. Every grid measured in the benchmark also has eight cells to a row.
- **Statement ids** (A1 to D4) are those of the caption record. Section 6 gives the outcome of each.

## 1. What official text says

All quotes in this section are from the English benchmark guide at <https://na.finalfantasyxiv.com/benchmark/>, unless another page is named.

### Release and version

- The Lodestone topic "FINAL FANTASY XIV: Evercold Releases February 23, 2027!" (<https://na.finalfantasyxiv.com/lodestone/topics/detail/8874f1c53cc82ba16ae400053034af16e65dbe3f>, posted 2026-10-31) gives "Release Date Tuesday, February 23, 2027" and "Early Access Scheduled for Friday, February 19, 2027 at 1:00 a.m. (PST)".
- The Lodestone topic "Evercold Benchmark Available Now!" (<https://na.finalfantasyxiv.com/lodestone/topics/detail/4699f88f06bd1de7f7303a59653aa6d385a9065a>, posted 2026-12-07 08:00 UTC) says: "The benchmark also lets you get an early look at the updated character creation tool coming in Patch 8.0!"
- **Evercold is patch 8.0.** The guide says the same tool "will undergo a major update in Evercold", and its defect note (below) speaks of "characters in Patch 8.0". The caption record had to take this on the repository's own reading; it now has an official source.

### Full color mode and the palettes

- "The new full color mode allows you to select skin, eye, and hair color (fur color for Hrothgar) from a full spectrum. Select a color by clicking directly with the mouse or by adjusting hue, saturation, and brightness (HSB) values for finer control. Full color mode also allows hex code* input with copy and paste support, making it easy to apply your favorite colors."
- "* Hex code: a six-character hexadecimal code consisting of numbers and letters that represent RGB values and is commonly used in design software."
- "* The range of HSB values available in full color mode may be restricted by character race and other customizable elements."
- "Colors can still be selected via the previously available color palettes. The button located above the color picker allows you to toggle color selection mode and is available when selecting skin, eye, and hair color (fur color for Hrothgar). When multiple colors can be selected, as with highlights, the mode for each color picker can be toggled separately."
- "As part of this update, color previews in the palettes have been changed to more closely reflect the actual color when applied." and "* Some RGB values may change as a result of this update, but colors in use on a character will not be affected and it will not result in any colors no longer being available."

So the full color list is closed: skin, eye, and hair (fur for Hrothgar), with highlights covered only by the toggle sentence. The palettes are not retired.

### Palette-only colors and the new steps

- "New color variations have been added for features available only through color palettes, such as lip color and face paint. In addition to colors suited to each race, more vivid colors are now available, greatly expanding the range of possible expressions."
- "Previously, hair color was automatically applied to both eyebrows and eyelashes, but their colors can now be selected separately. However, the option remains to apply hair color, should you prefer a cohesive look." and "Male Highlanders do not have the option to customize eyebrow and eyelash color."
- Lips: "Opacity can now be adjusted more finely, with the original three levels increased to 16." The guide adds gloss and "multiple options for lip contour", and "* Lip color and contour options are not available for Hrothgar characters."
- Face paint: "this update allows you to choose up to three designs. As well as a greater range of colors, there are now 16 levels of opacity rather than two. The color, opacity, and orientation can be set individually for each layer of face paint".
- "The character creation tool will continue to evolve throughout Evercold, with future updates adding new customizable elements and usability improvements!"

### Saved appearance data

- "Appearance data can be saved for use when creating characters in the retail version."
- "Character appearance data saved using this benchmark software can only be used on the PC on which the Windows version has been installed."
- "Data for up to 40 characters may be saved", in a folder of the benchmark's own.
- "This data can also be loaded from the benchmarks for FINAL FANTASY XIV: A Realm Reborn and its expansions, as well as the beta and retail versions of the game."

### The one official defect note

No known-issues notice for the benchmark was found. The guide has one defect note: "We have discovered an issue when creating a male Viera with face types 1-3 wherein selecting eyelashes under Other Features prevented characters from being created as they appear in the Patch 7.x series." The planned fix: "we plan to update the game so that the Match Hair Color setting under Eyelash Color will also apply to eyelashes selected under Other Features, while the character's original eyelashes will appear black." Nothing ties this note to the bugs mentioned on air (A2).

### What official text does not say

- How a picked color is stored, in the game's saved appearance data or anywhere else, and the format of that data.
- Any number for the HSB ranges, or whether hue is restricted at all.
- What the palettes hold or how big they are.
- No official digest of the 2026-12-04 broadcast was out on 2026-12-07, in English or in Japanese.

## 2. What the benchmark's creator shows

Seen by the maintainer in the benchmark's creator, with five screenshots measured against the repository's sheets (detail in the [Hands-on comment](https://github.com/FlashGalatine/xivdyetools/issues/477#issuecomment-7486289984)). The test character's clan and gender were not recorded at the time; its skin limits match only the Duskwight woman's row in section 3, and its saved preset has since shown that it was a Duskwight woman (section 5a).

**The steps.** The Appearance list reads: Body, Face, Jaw, Skin Color, Hairstyle, Hair Color, Eyes, Eye Color, Eyelash Color, Eyebrows, Eyebrow Color, Nose, Mouth, Lips, Lip Contour, Ears, Other Features, Tattoos, Tattoo Color, Face Paint 1, Face Paint 2, Face Paint 3, Voice.

**Which color steps have the picker.** Skin Color, Hair Color and Eye Color have the picker, beside the palette as the guide says. Eye and hair take the full S and B range on the test character; skin is limited (section 3). Lips and Eyebrow Color were seen as palette-only; Face Paint 1 and Tattoo Color were seen as palettes. Face paint is palette-only by the guide; tattoo is left out of its full color list. Eyebrow Color also has a Match Hair Color checkbox, which shows the line "Hair color matching enabled" when on.

**The palettes seen.** Every swatch is one flat color, so each cell could be read exactly; each grid was read twice, and the readings agree in every cell. All four grids have eight cells to a row.

| Step | Cells | Rows, in order |
| --- | --- | --- |
| Lips | 200 (25 rows) | R1 to R12: today's dark lip palette, in its shader half (a gray row and 11 hue rows). R13 to R23: a lighter block of 88 colors, 11 hue rows in the same hue order, no gray row. R24 and R25: 16 strong colors. |
| Face Paint 1 | 192 (24 rows) | R1: a gray row. R2 to R22: 21 hue rows, in today's face paint hue order at about twice the density; R2, R4 and so on to R22 equal the Lips lighter block exactly. R23 and R24: the same 16 strong colors. Face Paint 2 and 3 were not looked at in these screenshots. |
| Tattoo Color | 208 (26 rows) | R1 to R24: today's 192 tattoo colors, in their shader half. R25 and R26: the 16 strong colors at about 0.8 of their brightness. |
| Eyebrow Color | 240 (30 rows) | R1: a gray row. R2 to R30: a regular ramp of twelve hues 30 degrees apart, each at four saturations, in five steps of brightness (four in the last block). No sheet in the repository holds it. |

Two of the selected cells show the difference from the Swatch Matcher's sheets: Lips R1·C1 reads 173,173,173 (`#ADADAD`, where the sheet has `#F8F8F8`) and Tattoo Color R1·C8 reads 0,0,0 (the sheet has `#262626`). Both are the values the repository's shader lists hold for those cells. The other readouts are in the comment.

What follows from the measurements:

- **For lips and tattoo, the creator shows the shader half.** Lips R1 to R12 equal the repository's shader-half dark lips in all 96 cells, and Tattoo Color R1 to R24 equal the shader-half tattoo palette in all 192, in index order. No interface sheet fits either grid. The benchmark's file later confirmed this for Face Paint 1 as well (section 5).
- **No brightening.** Today's creator draws its swatches about 1.086 times brighter than their values (corpus profile). In the benchmark each swatch is drawn at its readout.
- **The same 16 strong colors appear on three steps**, and none is in any sheet the repository holds. They are not new to the game's file (section 5).
- **Lips are one grid.** No Dark and Light switch is visible. Whether the lighter block is today's light lip palette cannot be told from the repository, whose four lip and face paint interface sheets are byte-identical and which has no shader list for light lips.
- **Addresses keep their place where measured.** Lips R1 to R12 and Tattoo Color R1 to R24 keep today's order: a cell's address is the same and only its color differs.

**Seen after the comments were posted.** Two more screenshots and one observation by the maintainer, made in the benchmark on 2026-12-07 and recorded here first; their detail has since been posted as the [Eyelash Color grid and Lips sliders comment](https://github.com/FlashGalatine/xivdyetools/issues/477#issuecomment-7494375263). The character they were read on was not recorded. The last item below is a later test, with eight screenshots and a comment of its own, on Preset A's Midlander woman (section 5a).

- **Eyelash Color is the eyebrow grid.** The step shows a palette of 240 (30 rows) and a Match Hair Color checkbox, unchecked in the screenshot. Measured here, once: all 240 cells equal block 6 of the benchmark's file, which is identical to the Eyebrow Color block (section 5). The selected cell, R1·C8, reads 11,11,11 for both PREVIOUS and CURRENT.
- **Lips has three controls.** A Lip Color swatch with a Change button, an Opacity slider and a Gloss slider, each running from Light to Heavy. In the screenshot Opacity is at 15 with its PREVIOUS mark at 4, and Gloss is at 7 with its PREVIOUS mark at 3; the maintainer had set both to their highest value. The Lip Color readout is 50,10,43 (`#320A2B`), which is Lips R19·C8.
- **Lip colors look different from row 17 down.** With Opacity and Gloss both at their highest, the colors of rows 1 to 16 look muted or darker on the character, and those from row 17 down look more vibrant. Row 17 starts at entry 128, where the alpha byte of the Lips block steps down, but a test made since shows that the alpha byte is not the cause: the boundary is a change of hue in the palette (next item).
- **The lips test: each lip color is drawn at its palette color on both sides of row 17.** Eight screenshots of one character in the creator's fifth environment, which has no moving parts, changing only the lip cell and the two sliders (detail in the [lips test comment](https://github.com/FlashGalatine/xivdyetools/issues/477#issuecomment-7496172919)). Measured here, once: the chin reads the same in every shot, so the lighting held. At Opacity 15 and Gloss 0, R16·C1 and R17·C1 each come out at 0.85, 0.96 and 0.92 of their palette color's R, G and B, and R16·C8 and R17·C8 each come out a few levels above theirs. At Opacity 11 and Gloss 5 the first pair is at 0.93 or so of the palette color, again alike. If the alpha byte were applied as an opacity (60 to 71 percent for R1 to R16 and 25 to 29 percent from R17 down), a row 17 lip would sit much closer to the skin color, and it does not. What was seen is the palette itself: rows 1 to 12 are the dark block, rows 13 to 16 are the lighter block's yellow, orange and brown rows (R16·C8 is `#511A03`), and row 17 is where that block turns red (R17·C8 is `#550A07`), with pink, purple, blue and green after it.

## 3. The skin picker's limits

Seen by the maintainer: the limits of the Skin Color picker's S and B sliders, all four read on each of the 32 clan and gender sheets (detail in the [Skin limits comment](https://github.com/FlashGalatine/xivdyetools/issues/477#issuecomment-7491065358)). S and B are percentages, 0 to 100.

S-Min, S-Max and B-Min have one value for the whole race:

| Race | S-Min | S-Max | B-Min |
| --- | --- | --- | --- |
| Hyur | 5 | 57 | 15 |
| Elezen | 1 | 63 | 15 |
| Lalafell | 5 | 64 | 15 |
| Miqo'te | 1 | 66 | 15 |
| Roegadyn | 3 | 53 | 15 |
| Au Ra | 1 | 72 | 15 |
| Hrothgar | 0 | 83 | 9 |
| Viera | 0 | 53 | 15 |

B-Max, by clan and gender:

| Race | Clan | Women | Men |
| --- | --- | --- | --- |
| Hyur | Midlander | 93 | 90 |
| Hyur | Highlander | 93 | 84 |
| Elezen | Wildwood | 93 | 93 |
| Elezen | Duskwight | 97 | 93 |
| Lalafell | Plainsfolk | 89 | 89 |
| Lalafell | Dunesfolk | 89 | 89 |
| Miqo'te | Seeker of the Sun | 93 | 88 |
| Miqo'te | Keeper of the Moon | 97 | 93 |
| Roegadyn | Sea Wolf | 86 | 86 |
| Roegadyn | Hellsguard | 86 | 86 |
| Au Ra | Raen | 89 | 89 |
| Au Ra | Xaela | 89 | 89 |
| Hrothgar | Helions | 100 | 100 |
| Hrothgar | The Lost | 100 | 100 |
| Viera | Rava | 95 | 95 |
| Viera | Veena | 95 | 95 |

**How they were read.** All 64 numbers for the women were read twice; the first pass did not note the gender, and the second, on women, matched it in every cell. Of the men, the Midlander and the Highlander were read twice with the same four numbers. The posted comment says the upper limits of the Wildwood, Duskwight, Seeker and Keeper men were read twice as well; the maintainer's tally of the readings records the Duskwight man's S-Max and B-Max and the Seeker and Keeper men's B-Max as read twice, and the Wildwood man once. The other men's cells were read once, and the Dunesfolk man was reported as the same as the Plainsfolk man. The 32 sheets have 13 distinct rows of four limits.

**What the limits follow.** Computed here by setting the readings beside the benchmark file's skin palettes (shader half, rounded to whole numbers):

- **Three limits belong to the race, not the sheet.** S-Max is the race's most saturated swatch over all four of its sheets in seven of the eight races, and B-Max is the race's brightest swatch in the five races where B-Max has one value. So many sheets read a limit their own palette does not reach: Sea Wolf men read S-Max 53 where their own palette stops at S 23.
- **Two floors.** S-Min is the race palette's lowest S, but never above 5 (Hyur and Lalafell read 5 where their palettes start at 26 and 28). B-Min is the race palette's lowest B, but never above 15 (Hrothgar, whose palette goes down to 9, reads 9). 5 and 15 are the only whole numbers that fit every cell. They were fitted to the readings and do not come from the file's palettes.
- **Au Ra's S-Max is 72**, on all four Au Ra sheets, where no Au Ra skin swatch is above S 67.24 (67 rounded) in either half of the file or in today's data.
- **In Hyur, Elezen and Miqo'te, B-Max follows the sheet.** On eight of their twelve sheets it is the sheet's own brightest swatch. On four it is above it: Midlander men (90, own brightest 89.02), Highlander men (84, 79.61), Wildwood men (93, 89.02) and Seeker women (93, 92.16). Eight of the twelve are below the race's brightest swatch, so in these races a color one sheet can reach may be out of reach on another sheet of the same race. These three are also exactly the races whose men's and women's skin sheets are identical in today's shader half and differ in the benchmark's file; whether that is why is not determined.
- **Together this reproduces 120 of the 128 cells.** The eight it misses are the four Au Ra S-Max cells and the four B-Max cells above the sheet's own brightest swatch. Apart from the race spans, this description was fitted after the readings were known. In the comment's words, "no single computed quantity gives those eight cells and the other cells too": searches over many definitions (both halves, every entry of a sheet, the tints, today's data, several measures of brightness and groupings) found none, and no table of the limits was found in the file. So these values are stored for the sheet (or the race), or computed in a way the searches did not cover, from this file or from data outside it. The color file does not settle which; the executable does: they are stored ("Where the limits are stored", below). A misreading is unlikely: three of the four B-Max cells were read twice by the tally (all four by the comment), and Au Ra's 72 was read on all four sheets.
- **Hrothgar's limits match the shader half of the Hrothgar sheets.** The shader half gives S 0 to 83 and B 9 to 100, all four limits; the interface half would give S 0 to 84 and B 8 to 91. For the other seven races the two halves of the skin palette are identical in the benchmark's file (section 5), so they cannot show which half the limits follow.

**Where the limits are stored.** Read from the benchmark's executable (`game/ffxiv_dx11.exe`, built 2026-11-25, SHA-256 `8320f89bc824cd1a5528c6df4f385c22b81425680ef8e2820bc320d8c34ed193`) on 2026-12-07, after the comments were posted: the file was searched for the readings, and the code that uses what was found was disassembled. The offsets below are for this build only. None of this was tested in the creator; it was derived once, and the detail is in the [Where the skin limits are stored comment](https://github.com/FlashGalatine/xivdyetools/issues/477#issuecomment-7493855662).

- **The limits are a fixed table in the executable.** It has 32 records of four 32-bit integers, in the order S-Max, S-Min, B-Max, B-Min, at file offset `0x29EF1A0` (in the `.data` section). A record's index is (clan − 1) × 2, plus 1 for women, with the clans in the order of the B-Max table above. All 128 numbers equal the readings, and the table has the same 13 distinct rows. So the eight cells that the palettes do not explain (Au Ra's S-Max and the four B-Max cells) and the two floors are stored numbers. The code reads them and does not compute them from a palette. How the developers chose them is not in the files.
- **No data sheet holds them.** The benchmark has new sheets for the creator, `CMTLooks2Color` and `CMTLooks2ColorInitParam` among them. As read here (their columns have no names), they hold the list of steps, the size of each palette and a starting H, S and B for each clan and gender, and no limits. A search of every sheet file in the benchmark for seven of the table's rows found no table. `UIColorPickerTable` has a header and no data file.
- **The check is a box in S and B, and hue is not tested.** Twelve functions read the table. Two return a record. The other ten test a color against it: S-Min ≤ S ≤ S-Max and B-Min ≤ B ≤ B-Max, on whole numbers, with both ends allowed. The ones that take H, S and B never use H, and a record has no field for hue. By these checks any S inside the limits goes with any B inside them, so on a Hrothgar S 0 with B 100 passes. Whether the picker's own interface code limits hue in some other way was not traced.
- **A stored skin color gets a looser check.** Two of the ten allow S from S-Min − 1 to S-Max + 2 and B from B-Min − 1 to B-Max + 2. The looser check is the one for which calls were found: two functions that go through a whole appearance record call it on the skin color, and a third does the same comparison in line. One of the two appears to reject the record when the check fails. The other replaces the skin color with the first entry of the sheet's palette, taken from a copy of the 32 skin palettes that the executable carries; each copy is byte-identical to that sheet's shader-half skin block in the color file. This margin covers the 34 swatches that sit less than half a point beyond their sheet's limit (section 9). They would pass without it: the conversion rounds S and B to whole numbers before any test (below), and so, once rounded, all 34 are inside the exact limits too ("What the limits leave out", below). No direct call was found to the eight strict checks, so where the picker applies the exact limits was not traced.
- **Three fixed full ranges, and no table, for the other pickers.** Next to the function that returns a skin record are three that each return a fixed record of S 0 to 100 and B 0 to 100, and four functions call all four of them. Which of the three belongs to which step was not traced. The function that replaces a bad skin color tests the hair color bytes against one of them.
- **In the appearance record these functions read, a skin color is three bytes of RGB.** Red is at offset `0x08`, green at `0x24` and blue at `0x25`; hair is at `0x0A`, `0x1B` and `0x1C`. The gender is at `0x01` and the clan at `0x04`, where today's record has them, and `0x08` and `0x0A` are where today's record keeps the skin and hair palette cell. This is the record in memory. The saved appearance file has since been read and has the same bytes (section 5a); `.chara` exports were not looked at (section 9).
- **The conversions round to the nearest whole number.** RGB to HSB uses the standard HSV formulas and rounds H, S and B half up; H is capped at 360 and is not wrapped to 0. HSB to RGB rounds each channel half up, and H 360 gives the same color as H 0. This is the rule assumed in the dye count below, apart from H 360 staying 360.

**What the limits leave out.** Computed from the readings, the benchmark's file and the dye database, with S and B as whole numbers:

- **The palette is inside.** Held to its own sheet's limits, every one of the 6,144 skin swatches in the file's shader half is inside. In the interface half, which differs only for Hrothgar, four are outside (two Helions swatches, for men and for women). Today's data, held to the same limits, has 537 entries outside in its shader half and 444 in its interface half, most of them above B-Max; most of that reflects the benchmark's re-tint of the skin palettes (section 5).
- **The dyes.** Each sheet admits between 55 (Sea Wolf, Hellsguard) and 111 (Helions, The Lost) of the 125 dyes. 51 dyes are inside all 32 sheets' limits. 14 are inside none, all more saturated than 83: Rust Red, Mesa Red, Coeurl Yellow, Ruby Red, Dragoon Blue, Turquoise Blue, Carmine Red, Neon Pink, Bright Orange, Neon Yellow, Neon Green, Metallic Red, Metallic Ruby Red and Metallic Dark Blue. Nine dyes differ between sheets of one race, all on B-Max (for example, within Hyur and Miqo'te, Snow White is outside for Highlander men and Seeker men only; it is also outside on all four Roegadyn sheets). Every other race's limits lie inside Hrothgar's. The per-sheet table is in the comment.
- **Not read or not tested in the creator.** Whether the picker limits hue was not read. Whether the S and B limits are independent (whether a corner of the S and B box, such as S 0 with B 100 on a Hrothgar, can be set) was not tested. The executable's checks do not test hue and treat S and B as independent ("Where the limits are stored", above).

**Seen after the comments were posted.** These observations by the maintainer, made in the benchmark on 2026-12-07, are recorded here first:

- In the full color picker, H, S and B can be set only as whole numbers; no fractional or decimal value can be entered for them. The hex field is a separate case (the second test below).
- The pasted code `#332618` (RGB 51, 38, 24; the Base PREVIOUS color of the Fur Color screenshot, section 4, which the Skin limits comment found in no palette of the repository or of the benchmark's file) reads H 31, S 53, B 20. Nudging a slider and moving it back gives `#332618` again. That does not show whether a pasted code is kept as typed or moved to the nearest whole-number H, S and B. Computed here with the standard HSV formulas: H 31, S 53, B 20 (exact values H 31.11, S 52.94, B 20.00) converts back to exactly `#332618` when each channel is rounded, so the two cases look the same. With each channel truncated it would give `#332517`, so the test fits rounding and not truncation, if the creator uses the standard formulas. A code that does not convert back to itself can tell the two apart in the hex field; the next test is one.
- The pasted code `#E4DFD0` (the dye Snow White; exact values H 45.00, S 8.77, B 89.41) reads H 45, S 9, B 89. Moving the S slider back one step and then to its first value gives `#E3DECF`. Computed here with the standard HSV formulas: `#E3DECF` is the color of H 45, S 9, B 89 when each channel is rounded, and truncation would give `#E2DDCE`. So in this test the hex field showed the pasted code until a slider was moved, the readout showed it rounded, and moving the S slider one step and back replaced it with the color of the whole numbers shown. In the maintainer's words a nudge "may produce a different hex"; this is the one case read. Which picker and which character it was read on was not recorded, and whether the color applied before a slider moves is the pasted code was not known then. A preset saved since holds the pasted code, for a skin color pasted and saved with no slider moved (section 5a); the color drawn on the character before a slider moves was not measured.

**How many dyes are off the whole-number grid.** Measured from the Fur Color screenshot (section 4): the readout rounds to the nearest whole number. Its Base PREVIOUS color, `#332618`, reads H 31, S 53, B 20, where rounding down would give S 52 and rounding up H 32. Computed here, under an assumption for the rest: that the creator converts RGB to HSB with the standard HSV formulas, rounds H, S and B to whole numbers with ties half up (H 360 becoming 0), and converts back by rounding each channel half up. Under that assumption 31 of the 125 dyes are on the grid (their code converts back to itself) and 94 are not; an off-grid dye moves by at most 3 in one channel (Neon Green) and by 1 at the median. Under the other rules tried (counting a dye as on the grid if any whole-number triple gives its code; truncating channels instead of rounding) the count on the grid is 22 to 33, so about three dyes in four are off the grid under every rule tried. Truncation (22 on the grid) does not fit the `#332618` nudge test above, so among the rules that fit the observations the count is 31 to 33. The executable's conversions, read since, follow the assumed rule except that H 360 stays 360, which gives the same color as H 0; by its code the count is 31 ("Where the limits are stored", above). Apart from the two benchmark tests above, none of this was observed. Being off the grid did not stop the hex field from showing a dye's code as pasted (the `#E4DFD0` test). Codes to repeat that test with, each off the grid under every rule tried:

| Dye | Code | Exact H, S, B | Whole H, S, B | Code if moved to the grid | Where it can be tried |
| --- | --- | --- | --- | --- | --- |
| Violet Purple | `#6F5AA2` | 257.50, 44.44, 63.53 | 258, 44, 64 | `#715BA3` | Skin on any sheet (inside every sheet's S and B limits; hue limits not read), eye or hair |
| Metallic Sky Blue | `#49F8FD` | 181.67, 71.15, 99.22 | 182, 71, 99 | `#49F6FC` | Eye or hair |
| Neon Green | `#BAF913` | 76.43, 92.37, 97.65 | 76, 92, 98 | `#BDFA14` | Eye or hair (the largest move of any dye) |

Grays are the cleanest test of S 0, on the eye or hair picker, since B moves in steps of 1 percent: Slate Grey `#656565` would become `#666666` under every rule tried, and Jet Black `#1E1E1E` would become `#1F1F1F` under rounding (it stays itself only under truncation, which the nudge test does not fit).

## 4. Hrothgar fur

Seen by the maintainer, with one screenshot. The Fur Color step has two colors side by side, **Pattern** and **Base**. Each has its own toggle between palette and picker, a hue ring around a saturation and brightness square, H, S and B sliders, a hex field, and PREVIOUS and CURRENT swatches with RGB readouts. Both pickers accept the full range of S and B. Below them is a **Pattern** checkbox, which looked checked; what it does was not tested. Fur Color in palette mode was not looked at.

- **Statement B13 is confirmed and goes further.** The captions said fur color "finally" supports the picker. It does, for two colors, not one.
- **The caption record's item 5 under "What else Evercold may ask" needs another look.** It says Hrothgar fur needs no separate work, because core keys fur color to the hair sheets of Helions and The Lost. With two colors on the step, which of them, if either, is today's hair color value is not settled. The benchmark's saved file keeps Base in the hair color's bytes, the first of which is where today's record keeps the hair palette cell, and Pattern in the highlight color's (section 5a); which color a version 8 cell becomes is still open (section 9). In the benchmark's sheets the step is the Hair Color kind: its first color starts from the sheet's hair palette, and its second from H 0, S 0 and a low B (section 5). Today's glossary also says the customize value in the lip slot is a fur pattern "and is not a color"; in the benchmark a pattern has a color of its own.

## 5. The benchmark's color file

Read from the file the maintainer extracted from the benchmark (186,752 bytes), compared entry by entry with the repository's sheets and with the grids in section 2 (detail in the [human.cmp comment](https://github.com/FlashGalatine/xivdyetools/issues/477#issuecomment-7491153113)). The file is game data and is not in the repository.

**Same size, new meanings.** The color area has today's layout: 18 shared blocks of 256 colors (9 in each half), then 32 clan and gender blocks of 1,280. What the shared blocks hold changed:

| Shared block | Today | In the benchmark's file |
| --- | --- | --- |
| 0 | Eye color | Unchanged: the 192 swatches are the same in both halves. |
| 1 | Hair highlights | The 192 swatches unchanged in both halves, then the 16 strong colors. |
| 2 | Dark lips (first 128 entries) and dark face paint (last 128) | One Lips palette of 200 entries. Its shader half is the measured Lips grid, 200 of 200 cells. |
| 3 | Tattoo and other features | The 192 swatches unchanged in both halves, then 16 more. Its shader half is the measured Tattoo Color grid, 208 of 208. |
| 4 | Light lips and light face paint, split the same way | One Face Paint palette of 192 entries. Its shader half is the measured Face Paint 1 grid, 192 of 192. |
| 5 and 6 | Unused | The Eyebrow Color palette (240 of 240 cells), twice: the two blocks are identical, and so are their two halves. |
| 7 and 8 | Unused | Two more copies of block 3. |

- **The measured grids are the shader half.** The interface half of the same blocks matches only 25 of 200 Lips cells, 17 of 192 Face Paint cells and 0 of 208 Tattoo Color cells. The Eyebrow grid cannot show it, since its halves are identical. Blocks 5 and 6 are byte-identical, and so are blocks 3, 7 and 8, so nothing in the file tells which step reads which copy. The executable does ("What the executable and today's file add", below).
- **The 16 strong colors** are the last two rows of Lips and Face Paint, follow the 192 highlight swatches in both halves, and follow the 192 hair swatches of the 28 sheets that are not Hrothgar. Tattoo Color has them at about 0.8 of the brightness in its shader half. The repository keeps only the first 192 entries of the highlight and hair palettes, so it cannot show whether those 16 are new there. Today's file can: they are not new (below).
- **Lips and face paint.** Lips R1 to R12 (shader half) are today's dark lip palette in its shader half, 96 of 96. The Face Paint block's interface half holds today's 96-color sheet with 80 new colors between its rows; its shader half, which the creator shows, holds none of today's sheet. The alpha byte of both blocks steps at entry 128 (counting from 0), where today's layout ends the lips part of a block; the Lips palette now runs past it. What the game does with that byte is settled only in part (below).

**Skin.** The four Hrothgar sheets (Helions and The Lost) are unchanged in both halves. The other 28 sheets changed in every entry of the shader half and in all but nine entries of the interface half, and their two halves are now identical; in today's file the halves differ in all 192 entries of every sheet. Each new value is today's shader-half value at the same address, multiplied channel by channel by one tint per sheet (tint / 255) and rounded, which reproduces all 5,376 entries exactly. There are 12 tints, two of which the comment gives: the Midlander, Wildwood, Duskwight, Seeker of the Sun and Keeper of the Moon men share one, and the women of the same five clans share another. The order is kept, so an address keeps its place in the shade ramp. Against what the Swatch Matcher shows now, the same address moves by a mean RGB distance of 2.3 (Rava women) to 35.5 (Highlander men).

**Hair** is unchanged in both halves, all 32 sheets. The two cells check 3 of the caption record names are as they are today: hair for Raen women at R6·C3 is `#FFDC98` in the interface half and `#E5D2AC` in the shader half, and highlights at the same address are `#E1BA70` and `#FFBA56`. Which one the creator shows has to be read in the creator. For hair, a pick at another cell has since been saved as its shader-half value (section 5a); no hair or highlight swatch has been read on screen.

**The 4,480 bytes after the colors** read as 80 records of 14 small numbers (0.4 to 2.5), mostly in identical pairs; the build script's header calls them the height and scale tables. Today's file is not in the repository. Compared with the installed game's file since: they are identical (below).

**What `build-character-colors.ts` would do with this file.** It was not run; its reading was reproduced separately, after that reproduction matched the unchanged repository files byte for byte.

- It would finish without an error. Its only check is a minimum file size. It would write all 11 of its files, and change 6: the four lip and face paint sheets, `race_specific/skin_colors.json` and `shader/race_specific.json`.
- Three of the four lip and face paint sheets would hold the wrong palette, because the script still reads 96 entries at the old places, and all four would come from the interface half, which is not what the creator shows.
- No sheet would hold Lips R13 to R16, the 16 tattoo colors after the first 192, the eyebrow palette, or the strong colors after the highlight and hair swatches; 16 of the 80 new face paint colors would land nowhere.
- These tests would fail, by reading their source: `packages/core/src/services/chara/__tests__/chara-palette-provider.test.ts` (it compares with XIVCharaKit's bundled palettes), the `#621C33` lip swatch in `packages/bot-logic`'s swatch tests, and `apps/web-app/e2e/swatch-json-palettes.spec.ts`, which pins the first Midlander male skin swatch. XIVCharaKit 0.1.0-beta.4 bundles the same shared palettes, so it needs the same update.

Do not run `build-character-colors.ts` on the benchmark's file, and do not commit the file or any palette taken from it.

**What the executable and today's file add.** Read on 2026-12-07 from the benchmark's executable and data sheets (the same build as in section 3) and from today's `chara/xls/charamake/human.cmp` in the maintainer's installed game (version `2026.11.25.0000.0000`; its eye, highlight, tattoo and dark lip palettes equal the repository's `shader/shared.json` in every entry). Neither file is in the repository. None of this was tested in the creator; it was derived once, and the detail is in the [Which step reads which block comment](https://github.com/FlashGalatine/xivdyetools/issues/477#issuecomment-7494035062).

- **Which step reads which block.** One function in the executable fetches a palette color for a creator step, by the kind number the `CMTLooks2` sheet gives the step. Every kind reads the shader half; the function never reads the interface half.

  | Step | Block it reads | Size |
  | --- | --- | --- |
  | Face Paint 1, 2 and 3 | 4, all three | 192 |
  | Lips | 2 | 200 |
  | Tattoo Color, Limbal Ring Color, Ear Clasp Color | 3 | 208 |
  | Eyebrow Color | 5 | 240 |
  | Eyelash Color | 6 | 240 |
  | Eye Color | 0 | 192 |
  | Hair Color and Fur Color | the sheet's hair block; block 1 (highlights) for the second color | 192 |
  | Skin Color | the sheet's skin block | 192 |

  Blocks 7 and 8 belong to two kinds that no step in the benchmark's sheets has, so nothing in the creator reads them. Eyelash Color and Eyebrow Color read identical blocks, so both show the eyebrow grid of section 2. Face Paint 2 and 3 have their own value in the appearance record and share Face Paint 1's palette. Ear Clasp Color is a step on three sheets (by the sheet's row order, Wildwood men and women and Keeper of the Moon women) and Limbal Ring Color on the four Au Ra sheets. Today's client labels its tattoo palette the same way: Limbal Ring Color for Au Ra, and Ear Clasp Color for Wildwood men and women and Keeper of the Moon women ([terminology reference](../../reference/ffxiv-terminology.md#character-creation-color-sheets)).
- **The 16 strong colors are not new.** The 16 entries after the highlight swatches are in today's file, identical in both halves, and all 32 hair blocks are byte-identical to today's in both halves. The eye, highlight and tattoo blocks are identical to today's in every byte, so the 16 tattoo entries after the first 192 are not new to the file either. Today's block 8 is already a copy of the tattoo block, with its 16 extra entries, and today's blocks 5, 6 and 7 are copies of the eye block. The maintainer had suspected as much: NPCs in Solution Nine have feature colors that players cannot pick. Whether the benchmark's Hair Color and Highlights palettes now offer the 16 is still to be read; the sheets give both a size of 192.
- **Hair and highlights: the shader half, by the files.** Besides the fetch function, the sheet `CMTLooks2ColorInitParam` gives each clan and gender a starting H, S, B and palette cell. With H, S and B truncated to whole numbers, the cell's shader-half color matches the starting hair color on all 32 sheets, and its interface-half color on 4 (the Hrothgar sheets, where the halves agree). For skin the shader half matches on 31 sheets (Helions women are off by one) and the interface half on 28, the four Hrothgar sheets being the ones it misses. The executable's own palette copies (eyes, highlights, skin and hair) are shader halves too. This is not a reading of a swatch (section 9).
- **The Fur Color screenshot's PREVIOUS colors are starting colors from that sheet.** The first Hrothgar row (Helions men, by the sheet's order) starts Base at H 32, S 53, B 20, which converts to `#332618`, and Pattern at H 0, S 0, B 1, which converts to 3, 3, 3: the two colors of section 4. `#332618` reads back as H 31, which is the readout the screenshot showed (section 3). They are not palette entries, which is why the Skin limits comment found them in no palette.
- **The alpha byte, in part.** It is unchanged from today at every entry of both blocks in both halves. The step at entry 128 is today's boundary between a block's lips part and its face paint part, carried over, so Lips R17 to R25 carry what were face paint alphas (64 to 75 in the shader half, against 153 to 180 for R1 to R16). One function, which builds a character's shader colors from palette cells, squares a lips entry's R, G and B and passes its alpha on unsquared as the fourth value of the lip color. What the shader does with that value, whether a character made in the benchmark's creator goes through that function, and how face paint's alpha is used were not traced. Tested since in the creator (section 2): lip colors on either side of row 17 are drawn at the same strength, for the lightest pair of cells at two settings of Opacity and Gloss and for the darkest pair at one, so the creator does not apply the byte as an opacity. The difference the maintainer first saw at row 17 is a change of hue in the palette. The Lips step's row in the `CMTLooks2` sheet also holds, for each clan and gender, three numbers that fit a starting cell, Opacity and Gloss: Gloss is 3 on every sheet and Opacity is 4 on most women's sheets, which are the two PREVIOUS marks in the screenshot.
- **The 4,480 bytes after the colors** are identical to today's.

**Still not determined:** whether the lips alpha byte has any effect on a character made in the creator (the test found none on the color's strength), and what face paint's alpha does.

## 5a. The benchmark's saved appearance file

Read on 2026-12-07 from appearance presets saved by the benchmark's creator (`FFXIV_CHARA_BENCHnn.dat` in the benchmark's folder under `My Games`; none is in the repository). The maintainer made seven for this: Preset A set every color field to a value that appears nowhere else in the file, and B to G each changed one thing. Five saved earlier in the day were read as well. Derived once; the detail, with each preset's settings, is in the [saved appearance file comment](https://github.com/FlashGalatine/xivdyetools/issues/477#issuecomment-7495438330).

**The file** is version 9 and 244 bytes, where presets saved by earlier benchmarks are version 8 and 212 bytes. Its appearance record is 56 bytes long, where version 8 has 26. The checksum was not reproduced.

**The record.** Offsets are within the record.

| Field | Bytes | What is stored |
| --- | --- | --- |
| Skin Color | `0x08`, `0x24`, `0x25` | R, G, B |
| Hair Color; Fur Color, Base | `0x0A`, `0x1B`, `0x1C` | R, G, B |
| Highlights; Fur Color, Pattern | `0x0B`, `0x1D`, `0x1E` | R, G, B |
| Eye Color, right | `0x09`, `0x26`, `0x27` | R, G, B |
| Eye Color, left | `0x28`, `0x29`, `0x2A` | R, G, B |
| Lips | `0x14` | cell number, counting from 0 |
| Lips, Opacity and Gloss | `0x22` | Gloss in the high four bits, Opacity in the low four |
| Tattoo Color | `0x0D` | cell number |
| Eyelash Color | `0x1F` | cell number, or 255 for Match Hair Color |
| Eyebrow Color | `0x20` | cell number, or 255 for Match Hair Color |
| Face Paint 1, color and opacity | `0x19`, `0x2F` | cell number; 0 to 15 |
| Face Paint 2, color and opacity | `0x31`, `0x32` | cell number; 0 to 15 |
| Face Paint 3, color and opacity | `0x34`, `0x35` | cell number; 0 to 15 |

The first byte of each color is where today's record keeps that color's palette cell, except for the left eye: `0x28` is past the end of a 26-byte record, and by the saved appearance file comment today's record keeps the left eye's cell at `0x0F`. The skin and hair bytes the executable gave (section 3) are confirmed, and so are the lips, tattoo, eyelash, eyebrow and face paint color bytes, which the Which step reads which block comment had inferred from a column of the `CMTLooks2Color` sheet. Bytes `0x0F`, `0x21` and `0x23` were not identified; no preset varied them.

What the presets show:

- **A picked color is stored as its RGB,** for skin, hair, highlights, both eyes and both fur colors. Preset A's two eyes were given different colors, and each is in the file.
- **A palette pick of skin or hair is stored the same way.** No cell number is kept, so a saved character cannot tell a palette pick from a picker color. Preset C tested this for skin and hair; a palette pick of highlights, of an eye color or of a fur color was not tested.
- **A hair pick is stored as its shader-half value.** A hair pick at Midlander women's R2·C3 was stored as `#FFEEBB`, the shader half's value; the interface half has `#FFE7A1`. This is the first reading for hair that comes from the creator and not from the code. It is a stored value; no reading of the swatch on screen is recorded.
- **A pasted code off the whole-number grid is stored as pasted.** Skin pasted as `#E4DFD0` and saved without moving a slider is `#E4DFD0` in the file, not the `#E3DECF` of the whole numbers shown (section 3).
- **The palette-only steps store a cell number in one byte.** For lips it runs over the whole palette of 200 (R17·C1 is 128).
- **Lips has an Opacity (0 to 15) and a Gloss (0 to 7) in one byte, each face paint has its own opacity (0 to 15), and Match Hair Color is the value 255** in the eyelash or eyebrow byte.
- **Every preset's skin color is inside its sheet's limits** (section 3), twelve presets on six sheets. One is at Au Ra's S-Max of 72 and one at Duskwight women's B-Max of 97.
- **The test character of section 2 was a Duskwight woman.** Its preset is among the five, with the lip and tattoo cells of the first screenshots.
- **The lips pair.** Two presets differ only in the lip cell, R16·C1 and R17·C1, on either side of the alpha step. The test of section 2, made under fixed lighting on Preset A's character with the same two cells, shows no difference in how strongly the color is applied.

## 6. Against the caption record

Outcome of each statement of the [caption record](2026-12-05-broadcast-captions.md). **Source**: official (the guide or a Lodestone topic), benchmark (seen in the creator or read from its files), press (Dengeki's report only).

| Id | Outcome | Source | What settles it |
| --- | --- | --- | --- |
| A1 | Confirmed | Official | The benchmark topic is posted 2026-12-07 08:00 UTC. |
| A2 | Consistent, not confirmed | Official | No known-issues notice; the guide's one defect note (male Viera eyelashes) is not tied to what was said on air. |
| A3 | Confirmed | Official | "coming in Patch 8.0"; Evercold is 8.0. |
| A4 | Confirmed and extended | Official, benchmark | Saves load in the retail Windows version on the same PC; up to 40; retail, beta and earlier benchmark data load. Official text gives no format; the benchmark's saved file has since been read (section 5a). |
| A5 | Not covered | | |
| A6 | Stands for the broadcast; the date is now official | Official | Release 2027-02-23, early access 2027-02-19 (Lodestone, 2026-10-31). |
| B1 | Confirmed | Official | Full color mode for skin; palettes still available. |
| B2 | Partly | Official, benchmark | Palette previews changed, and "Some RGB values may change"; colors in use are not affected. The file re-tints 28 skin sheets in every entry. The two fit only if the re-tint changes what is displayed and not what is applied, which no source says. |
| B3 | Corrected | Official, benchmark | The range "may be restricted by character race"; the benchmark limits it by race, and by clan and gender in three races. |
| B4 | Narrowed | Official | The full color list is skin, eye and hair (fur), with highlights by toggle. |
| B5 | Settled for skin | Benchmark | Skin is cut at B 15 (9 on Hrothgar) and at an S-Max per race; the bright end per race or sheet. Saturation is cut too, which the record's reading excluded. Eye and hair (on the first character) and fur show no cut. |
| B6 | Confirmed | Official, benchmark | Hair is in the guide's full color list, with palettes kept; Hair Color has both in the benchmark. |
| B7 | Confirmed | Official, benchmark | The toggle sentence names highlights; in the benchmark a highlight color was set with the picker and saved as its RGB (section 5a). |
| B8 | Confirmed | Official, benchmark | Eye color is on the picker; the code is six-character RGB hex with copy and paste. Official text has nothing on the two eyes differing; in the benchmark the two eyes of one preset were given different colors, and the saved file holds each as its own RGB (section 5a). |
| B9 | **Contradicted** | Official, benchmark | Lip color is palette-only and gains colors; Lips is a palette of 200 in the benchmark. |
| B10 | Confirmed | Official, press, benchmark | Official: eyelash color separate, with a match-hair option; not for male Highlanders. Press: chosen from preset colors. In the benchmark, Eyelash Color is a palette of 240, the eyebrow grid, with a Match Hair Color checkbox (section 2). |
| B11 | Settled | Official, benchmark | Eyebrow color is a step of its own (official); in the benchmark, a palette of 240 with a Match Hair Color checkbox. |
| B12 | Confirmed | Official, benchmark | Three layers; color, opacity and orientation per layer. In the benchmark, Face Paint 1 is a palette of 192. |
| B13 | Confirmed, and wider | Official, benchmark | Fur color is on the picker; the benchmark has two fur colors, Pattern and Base. |
| B14 | Partly settled | Press, benchmark | A press image caption says Miqo'te ear ornament color can be changed; Elezen appears only as a heading. The test character's step list had no such step (section 2). By the benchmark's data sheets, Ear Clasp Color is a step on three clan and gender sheets (by the data sheet's row order, Wildwood men and women and Keeper of the Moon women), and by its executable the step reads the tattoo block (section 5). Today's client already labels the tattoo palette Ear Clasp Color on those three sheets (section 5). It was not looked at in the creator. |
| B15 | Tattoo settled; limbal ring by the files only | Benchmark | In the benchmark, Tattoo Color is a palette of 208. By the benchmark's data sheets and executable, Limbal Ring Color is a step on the four Au Ra sheets and reads the same block (section 5); it was not looked at in the creator. |
| B16 | Partly | Official, press | Pupil size and eye highlights are official; that the two eyes cannot differ is press. |
| B17 | Confirmed | Official | Opacity in 16 levels, gloss, four lip contours (Lip Contour in the step list); not for Hrothgar. |
| B18 | Press, hedged | Press only | Undo is being considered for a later update. |
| C1 | Corrected | Press only | Nose darkness for Lalafell, Viera and Roegadyn; Miqo'te war paint on or off; Au Ra horns. The captions' uncertain race is Viera. |
| C2 | Confirmed | Press only | Contact lenses get their own slot, apart from face accessories. |
| C3 | Confirmed, without the timing | Press only | A separate makeup category is planned; the timing is not in the report. |
| D1 | Confirmed | Official | "removable components on certain gear" ([Evercold site](https://na.finalfantasyxiv.com/evercold/)). |
| D2 | Confirmed | Press only | Dengeki's report; no official text. |
| D3 | Partly | Official, press | The [Evercold site](https://na.finalfantasyxiv.com/evercold/) lists "removable components on certain gear" for Evercold and adds "Content may be released via patch updates." Which gear is covered, and when, rests on the press. |
| D4 | Not covered | | |

## 7. Lines this settles in the two earlier files

Their bodies are not edited. Line numbers are those of the files as they stand on 2026-12-07; each entry quotes the line's first words.

### Lip color on the picker (B9 and what was built on it)

Contradicted by the guide's "features available only through color palettes, such as lip color and face paint", and by the Lips palette seen in the benchmark.

- Caption record 10 ("According to the captions, the free color picker…"), 15 ("Lip color joins the picker."), 56 (B9), 105 ("Which steps other than skin use the picker…"), 129 ("Lips are a picker category."), 136 (`ColorCategory`…), 138 (`EVERCOLD_DEPRECATED_CATEGORIES`…), 142 (`renderPaletteRail`…), 157 (`CharacterColor`…), 170 (`card.swatchOffGrid`…), 181 ("User guide `## The Color Sheets`"), 192 ("`tools.character.evercoldNotice`, first sentence"), 206 ("Lips. Besides the picker…").
- Caption record 180 ("`tools.md`, the paragraph naming…") and 194 ("User guide, `### Evercold notice`"): "the other four palettes are not affected" is still wrong, for another reason. Lips and face paint gain colors (official), and in the benchmark Tattoo Color gains 16.

### Release and version

Settled by the two Lodestone topics.

- Caption record 26 ("The captions never say that Evercold is 8.0…"), 42 (A6), 104 ("When the picker ships"), 197 ("The notice text and the user guide were left alone…": the date is now official), 237 ("The release date of 8.0…").
- README 51 ("When the picker ships."): Evercold is 8.0 and the creator is part of it.
- README 21 ("This note rests on one frame.") and 47 ("Public reporting could not add to this…"): official text now exists; the digest still does not.

### The palettes stay

Settled by the guide: palettes stay for skin, eye and hair, and lip color and face paint are palette-only.

- Caption record 14 ("The notice above the eye, hair and skin grids…") and 128 ("The presets stay in the game for skin and hair."): eye keeps its palette too.
- Caption record 191 (`tools.character.evercoldNoticeTitle`…) and 193 ("`tools.character.evercoldNotice`, second sentence…"): the notice's premise fails for every palette, eye included.
- README 9 ("Give the Swatch Matcher the creator's picker."), 11 ("Decide what stays of the presets."), 52 ("Which steps other than skin use the picker…"), 67 (`ColorCategory`…: which categories keep presets), 69 (`EVERCOLD_DEPRECATED_CATEGORIES`…), 215 ("`## 9. Swatch Matcher` heading") and 216 ("The paragraph naming `EVERCOLD_DEPRECATED_CATEGORIES`"): the game keeps the grids beside the picker. What the Swatch Matcher keeps is still the maintainer's decision.

### Palette contents and shape

Seen in the benchmark and read from its file.

- Caption record 49 (B2): partly; see B2 in section 6.
- Caption record 140 (`updateSelectionCard`…) and 145 (`gridTitleEl`…): the measured palettes keep eight cells to a row; their sizes are 200, 192, 208 and 240.
- Caption record 158 ("`getSkinColors`, `getHairColors` and the loaders"): the benchmark's skin values changed in 28 sheets; hair did not.
- Caption record 172 ("OG worker: `ColorSheetCategory`…"): skin addresses keep their order and are re-tinted.
- Caption record 203 ("The sheets may no longer show what the creator shows."): answered for lips, tattoo and face paint (the shader half); for 28 skin sheets the halves are now identical; for hair and highlights the benchmark's files point to the shader half (section 5); a hair pick saved from the creator was stored as its shader-half value (section 5a), and no hair or highlight swatch has been read on screen.
- README 45 ("A longer step list."): the benchmark's list adds Ears and calls the lip line Lip Contour.
- README 77 (`renderPaletteRail`…) and 98 (`apps/web-app/src/locales/en.json`: `tools.character.eyeColors`…): Lips and Face Paint are one grid each in the benchmark, so the Dark and Light pair is in doubt.
- README 122 ("`packages/core/src/services/CharacterColorService.ts`: `getEyeColors`…"), 126 ("…`SHARED_SIZES`, `RACE_PALETTE_SIZE`, `SHADER_PALETTES`") and 133 ("…`index.json`: `meta.gridColumns`…"): shared palette sizes and block meanings change in the benchmark's file.
- README 137 ("`packages/core/scripts/build-character-colors.ts`…") and 138 ("`packages/core/scripts/README.md`…"): the re-check has been done on the benchmark's file; see section 5.

### Limits by race, clan and gender

Official text (restricted by race) and the readings in section 3.

- Caption record 50 (B3) and 52 (B5).
- Caption record 106 ("Whether any limit by clan remains…") and 147 ("`config-sidebar.ts`: `isRaceSpecificColorSheet`"): the skin palettes are still 32 clan and gender sheets in the file, and the skin picker's limits need clan and gender.
- Caption record 204 ("Some dyes may not be reproducible in the creator."): the limits and dye counts in section 3.
- README 53 ("Whether any limit by clan remains for skin or hair…"), 68 (`RACE_SPECIFIC_CATEGORIES`…) and 94 ("…`config-sidebar.ts`: `isRaceSpecificColorSheet`"): "drop them" no longer follows; skin limits depend on clan and gender.

### The new steps

- Caption record 54 (B7), 55 (B8), 57 (B10), 58 (B11), 59 (B12), 60 (B13), 62 (B15), 69 (B17) and 76 (C1): see section 6. C1 rests on the press only.
- Caption record 61 (B14): partly settled, by the press and by the benchmark's data sheets and executable (section 6).
- Caption record 107 ("Whether the new steps are colors the Swatch Matcher should match") and README 54 ("Whether the new steps…"): Eyebrow Color is a palette of 240 with a match-hair switch; Eyelash Color shows the same grid and has the same switch (section 2); Fur Color has two colors.
- Caption record 207 ("Hrothgar fur needs no separate work."): see section 4.

### The record's checks and open questions

- Caption record 218 ("The benchmark is released on 2026-12-07…"): no known-issues notice exists; the guide's one defect note is in section 1.
- Caption record 220 to 226, checks 1 to 7: 1 is answered for every step seen; 2 in part (eight to a row, the sizes above, one Lips grid; per clan for skin); 3 for lips, tattoo and face paint; not for hair or highlights, though one hair pick was saved as its shader-half value (section 5a) and the benchmark's files point to the shader half for both (section 5); 4 for the format (six-character hex), not for a pasted code outside a limit; 5 not done; 6 for both sets (240 entries each; Eyelash Color shows the eyebrow grid, section 2); 7 not in the creator, and in part from the benchmark's sheets and executable (Ear Clasp Color is a step on three sheets and reads the tattoo block, section 5).
- Caption record 228 ("Not a check in the creator…"): saving and loading are official (A4). Official text gives no format; the benchmark's saved file has since been read (section 5a): a version 9 file in the benchmark's folder under `My Games`, where earlier benchmarks save version 8. How it carries data saved by the current client, and how it relates to a `.chara` export, are still open (section 9).
- Caption record 232 ("How the game stores a picked color…") and 233 ("Whether a palette choice made today becomes…"), and README 55 ("How the game stores a picked color…"): answered for the benchmark's own saves (section 5a): RGB for skin, hair, highlights and eyes, for a skin or hair color taken from a palette too (a palette pick of the other colors was not tested), and a cell number for the palette-only steps. `.chara` exports, and which color a version 8 cell becomes, are still open (section 9).
- Caption record 234 to 236 ("Whether the palette mode is per clan and gender…", "What the eyelash and eyebrow sets contain.", "The thresholds of the restricted range…"): answered in part, as above.

## 8. What this means for the Swatch Matcher TODO

- **The notice's premise is gone.** The game does not retire its palettes; they stay beside the picker for skin, eye and hair, and the other palettes change too. What the Swatch Matcher shows beside its grids is a decision for the web app, not a fact about the game.
- **"Closest reachable skin color" is a different question from "closest swatch".** It needs the clan and the gender, not only the race, and it needs the limit table in section 3, because the two floors, Au Ra's S-Max and four B-Max values cannot be computed from the palette: the table is a list of numbers in the benchmark's executable. In the benchmark the sliders move only in whole numbers of H, S and B. In one test, on a picker that was not recorded, the hex field showed a pasted off-grid dye code (`#E4DFD0`), and moving a slider one step and back replaced it with the color of the whole numbers shown (section 3). The skin picker stores a pasted off-grid code as pasted when no slider is moved (section 5a).
- **The picker's box is not the palette.** If the S and B limits are independent (the executable's checks treat them so; not tested in the creator), each sheet's reachable area is an S and B box, 13 different boxes over the 32 sheets. In the benchmark, no sheet has a swatch near the box's bright, saturated corner, and 68 to 88 percent of each box is more than 2 points (distance in S and B) from every swatch of the sheet, so the picker reaches skin colors no swatch has, and the closest swatch to a dye need not be the closest color a player can set. Hue was not read in the creator; the executable's checks do not test it.
- **Sheets the repository lacks** (as seen in the benchmark): Lips as one palette of 200, 104 of whose colors (the lighter block of 88 and the 16 strong colors) are in no sheet the repository holds, Face Paint as a palette of 192 with its 80 new colors and its shader half, the 16 tattoo colors after the first 192, the Eyebrow Color palette of 240, which Eyelash Color shows too (section 2), and the 16 strong colors. By the executable, Face Paint 2 and 3 share Face Paint 1's palette (section 5); their grids were not measured in the creator, and the saved file keeps a cell number and an opacity for each (section 5a).
- **The Dark and Light split for lips and face paint is in doubt.** Each is one grid in the benchmark.
- **Where the creator shows the shader half** (lips, tattoo and face paint in the benchmark; a hair pick was saved as its shader-half value, section 5a, but no hair swatch was read on screen), the Swatch Matcher's sheets, which are the interface half, are not what the creator shows. Addresses still line up where measured.
- **The palette build script needs a guard before it meets the retail file.** Run unchanged, it would succeed and write wrong sheets (section 5). Two checks can tell the layouts apart using only data the repository already has: today's file gives four byte-identical lip and face paint interface sheets, and gives two halves that differ in every entry of every skin sheet (6,144 entries). In the benchmark's file the four slices the script would cut differ from each other (inferred from section 5: they come from different blocks and include filler), and 28 skin sheets have identical halves.
- **Older share links** name a sheet cell. A skin cell keeps its address but, in the benchmark, not its color; whether the retail game keeps the re-tint is not known.

## 9. Still not known, and what to check next

- **How a picked color is stored,** in the game's saved appearance data and in `.chara` exports from Anamnesis, Ktisis and Brio. Official text is silent. Check whether a custom color, a highlight hex for example, survives saving and reopening a Windows benchmark appearance, and treat native saves and third-party exports as separate checks. For the benchmark's own saves this is answered: RGB for skin, hair, highlights and eyes, and a cell number for the palette-only steps (section 5a). A custom color is in the saved file; whether a saved preset was opened again in the creator is not recorded. Third-party exports are still to check, and so is a version 8 preset opened in the benchmark and saved again, which would show how a palette cell is converted.
- **Whether the picker limits hue,** and whether the S and B limits are independent: on a Hrothgar, can S 0 and B 100 be set together? The executable's checks say no hue limit and yes (section 3). Confirm both in the creator.
- **What a pasted code does** outside a skin limit (paste on a non-Hrothgar skin sheet the codes of the caption record's check 4, such as `#FFFFFF` and `#120445`). For a code off the whole-number grid there is one reading, `#E4DFD0` in section 3, on a picker that was not recorded; the codes in the table there can repeat it on each picker. The color saved before a slider moves is the pasted code (section 5a).
- **What happens at a limit:** 34 shader-half skin swatches sit beyond their sheet's limit by less than half a point; does the picker show such a swatch unchanged? The executable's check of a stored skin color allows a margin that covers all 34, and its conversion rounds S and B first, which puts all 34 inside the exact limits as well (section 3). What the picker shows is still to be read.
- **Hair and highlight cells against both halves.** The two cells to read are Raen women at R6·C3: hair `#FFDC98` (interface) or `#E5D2AC` (shader), highlights `#E1BA70` or `#FFBA56`. The files point to the shader half (section 5), so expect `#E5D2AC` and `#FFBA56`. A hair pick saved from the creator was stored as its shader-half value (section 5a); highlights have no such reading yet. Also whether Hair Color and Highlights gain two rows (the strong colors follow both in the file, as they do today; the sheets give both palettes 192 cells).
- **Eye and hair on every race:** they took the full range on the first character; other races were not read. The executable has one fixed full range for each of three other pickers and no table by clan for them (section 3).
- **The Eyelash Color set, Face Paint 2 and 3, ear ornament color and the limbal ring.** By the executable, Eyelash Color shows the eyebrow grid, Face Paint 2 and 3 show Face Paint 1's grid, and Ear Clasp Color and Limbal Ring Color show the tattoo grid (section 5). Eyelash Color has since been measured and is the eyebrow grid (section 2). Face Paint 2 and 3 were each set to a cell in one preset and saved (section 5a), but their grids were not measured; Ear Clasp Color and Limbal Ring Color were not looked at in the creator. For lips, that test has been made: the alpha step does not change how strongly a lip color is applied (section 2). Face paint's alpha was not tested.
- **Fur Color in palette mode,** which sheet each of Pattern and Base shows, and what the Pattern checkbox does. By the executable, the step's first color reads the sheet's hair block and its second the highlights block; by the starting values in the benchmark's sheets, the first is Base and the second Pattern (section 5). Neither palette was looked at in the creator. The saved file agrees: Base is in the hair color's bytes and Pattern in the highlight color's (section 5a).
- **Appearance data saved from the current client:** does a palette color arrive as the same cell? The benchmark's record keeps no cell for a skin or hair color, palette picks included (section 5a; a palette pick of highlights or eyes was not tested), so the question is which color a version 8 cell becomes.
- **The retail data.** The benchmark is pre-release; the palettes, the limits (in the released executable, where the table can be found again by searching for its first rows) and the file's layout have to be checked again in the released game's files before any palette data is built from them.
- **The broadcast's official digest** was not out on 2026-12-07. The next check is 2026-12-21, for the digest and for a known-issues notice. The statements that rest on the press or the captions alone, in whole or in part, are the ones to check first: A2, A5, B2, B10, B14, B16, B18, C1 to C3, D2 to D4.
