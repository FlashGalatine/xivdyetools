# Evercold free color picker: what the broadcast's captions add

**Date:** 2026-12-05
**Status:** Current as a reading of machine captions. Superseded in part on 2026-12-07 by the [benchmark record](2026-12-07-benchmark-findings.md): statement B9 (lip color on the picker) is wrong, B3 and C1 are corrected, and the lines of this file that it settles are listed there. It follows up the [note of 2026-12-04](README.md), whose body stays as written; where the two disagree, this file wins, except where the benchmark record says otherwise. It does not meet that note's reminder: the official digest was not out, and it is still the one to cite. Nothing here is built. Besides the note's Status line and its row in the [research index](../index.md), one paragraph was changed because of it: the planned-work paragraph of the Swatch Matcher section in [`tools.md`](../../projects/web-app/tools.md). No interface text, user guide or code was changed.
**Source:** A caption file for Letter from the Producer LIVE Part 94 (broadcast 2026-12-04), supplied by the maintainer and not committed here. It is machine speech recognition of the Japanese audio, with the interpreter's English run into it.
**Method:** The file was read in five sections, and a second reader re-checked each section against the captions. The statements that matter here were collected, audited against the captions once more, and then compared with this repository and with XIVCharaKit, each comparison checked against the code. See [How this was made](#how-this-was-made).

Most of the broadcast covered character creation. After it came per-part gear options for 8.0, shown on the game client (185:36 to 219:56), and then announcements and closing remarks. From that last part this record uses the note on the benchmark's known bugs (A2), the next broadcast (A5), the absence of a release date (A6), and the one caption of the name Evercold (see [How far to trust this](#how-far-to-trust-this)).

According to the captions, the free color picker is part of the 8.0 character creator, and it covers skin, hair, eye and lip color. A palette mode stays beside the picker for skin and hair. The picker shows a color code that can be copied and pasted. Eyelash color is a new step, and it is chosen from a set, not with the picker. A benchmark that contains the new creator is due on Monday 2026-12-07 at 17:00 JST.

Three things follow for this repository:

1. **The notice above the eye, hair and skin grids is now wrong in part.** Its title says the preset palettes are being retired, in six languages. The game keeps a palette mode for skin and hair.
2. **Lip color joins the picker.** The Swatch Matcher treats the lip sheets as unaffected, and the user guide says so.
3. **Several open questions can be checked by hand from 2026-12-07,** in the benchmark's creator. The list is under [What to check in the benchmark](#what-to-check-in-the-benchmark).

The captions say nothing on how the game stores a picked color. Every row of the note marked `file format` is where it was, and so is the wait on Anamnesis, Ktisis, Brio and XIVCharaKit.

## How far to trust this

- **The source is machine captions.** Words are misrecognized, the two languages run together, and some passages cannot be read at all. It is not the official digest and not a translation by a person.
- **Timestamps** are the caption file's own, as `MM:SS` with the minutes running past 60. The file opens with a test broadcast; the show starts at 42:11 and the file ends at 248:19.
- **Confidence.** `high`: said plainly in Japanese, and either repeated or matched by the interpreter's English. `medium`: said once, or with some garbling, and the reading given is the natural one. `low`: garbled, inferred from a demonstration, or carried by one language only. A label such as `medium-high` or `low-medium` means the statement sits between the two levels.
- **"Not stated"** means the captions hold nothing on the point. It does not mean the developers said no.
- **The captions never say that Evercold is 8.0, and they give no release date for 8.0.** They say 8.0. The name is captioned once, misrecognized as エヴーコールド (240:28), for a 7-inch single from the merchandise segment (223:39 to 223:46). エバーコール at 55:43, during a hair demonstration, may be the name too. The single's cover is said to follow the last cut of the benchmark trailer (242:06, low), and that is the nearest the captions come to linking the name with 8.0. This repository takes Evercold to be the 8.0 expansion (an archived [translation audit](../../audits/2026-08-20-web-app-i18n/I18N_AUDIT_2026-08-20.md) calls it "the 8.0 expansion name"), and every sentence below that connects the broadcast to Evercold rests on that.
- **The picker's form is not in the captions.** They say "color picker", "full color" and "color code". The HSB layout and the `#` hex field are known only from the frame described in the note.

## What the captions say

Each statement has a letter and a number so that later documents can cite it.

### Schedule and versions

| # | Statement | Where | Confidence |
| --- | --- | --- | --- |
| A1 | A benchmark that contains the 8.0 character creator is released on Monday 2026-12-07 at 17:00 JST (08:00 UTC). It was held back from the day of the broadcast in case of defects or download trouble. The year is not spoken; it follows from the weekday. | 147:16 「来週12月7日月曜日の日本時間5時に公開」; 46:38; 45:37 | high |
| A2 | Part of the benchmark's character creation has known bugs. The Japanese says they are already written up on the site; the interpreter says they will be announced. None is named on air. | 245:21; 246:10 to 246:18 | medium |
| A3 | Everything shown in the creator is presented as 8.0 character creation, the picker included. Patch 8.1 is named only for the items under [8.1 and later](#81-and-later). | 43:19 「8.0でやってきます新しいキャラクターカスタマイズオプション」; 177:20 | high |
| A4 | A player on PC can save their current character-creation data now, load it into the benchmark, and customize from their own character. The sentence trails off there. A character made in the benchmark can be saved and used for the benchmark run. Nothing is said about the data's format, or about data going from the benchmark back to the game. | 148:23 to 148:44; 85:49 | medium-high |
| A5 | The next broadcast, in early January, covers the battle changes and Job Evolve, probably over two days. In the test broadcast before the show, a speaker says one on systems will probably come after that (14:26). | 47:57, 246:24; 14:26 | medium |
| A6 | Not stated: the release date of 8.0. The closing remarks mention only finishing 8.0 and a media tour. | 247:27 | |

### Colors in the 8.0 creator

| # | Statement | Where | Confidence |
| --- | --- | --- | --- |
| B1 | Skin color is "full color", and the earlier palette mode is still there. | 51:35 「肌の色フルカラー対応になりました」; 51:47 「従来のパレットモードもあります」 | high |
| B2 | The palette (the skin palette, by context) looks different from today's, but its contents are unchanged. The old display dates from what the captions give as 申請, in English "AIR", almost certainly A Realm Reborn, and it did not show the correct colors. It has been re-matched so that the swatches show the right color. In the speaker's words, it is not that the earlier colors cannot be reproduced. | 51:57 to 52:40 「中身は変わってないです」 | medium-high |
| B3 | Colors that could not be made before "for each race and so on" can now all be made. By context it is said of the picker, since the palette's contents are unchanged (B2). Whether the palette mode is still limited by clan is not stated. | 52:49 | medium |
| B4 | The full-color picker is not only for skin. It was added to what is captioned 紙, read as 髪 (hair, as B6 confirms), and to "various places". | 53:24 | medium-high |
| B5 | The picker does not offer every color. Very bright whites and extreme blacks are restricted for shader reasons, so that the result does not look like a bug. No threshold is given. The count is captioned 6万5535色 in Japanese and "60000 plus colors" in English, and what it counts is unclear. In the demonstrations skin was taken to what a speaker calls "Hulk" (108:34, read as a saturated green) and to a strong red (108:52 to 108:58), so the limit appears to cut brightness and darkness, not hue or saturation. | 53:34 to 54:31; 89:32; 108:34 to 108:58 | medium |
| B6 | Hair color supports both the color picker and the palette mode. | 54:59 「カラーピッカーとパレットモードと両方対応しております」; 90:59 | high |
| B7 | Hair highlights are adjusted finely in three demonstrations, which suggests a picker. The captions never say picker or palette for them. | 55:28, 123:52, 149:18 | low |
| B8 | Eye color is set with the picker. The picker shows a color code, and its value can be copied and pasted, "which makes it easy to share". The format of the code is not given. The two eyes can differ. | 63:16 to 63:43 「ここにカラーコードが載ってます」; 62:50 | medium-high |
| B9 | Lip color is changed with the picker. It is said once, plainly, and no interpreter line for it survives. | 71:02 to 71:09 「リップの色、え、ピッカーで変わるようになりました」 | medium |
| B10 | Eyelash color is new, and it is not on the picker: the color is chosen from a set. The reason given is captioned as "a packet problem", which may be a recognition error and is not relied on here. A "same as hair color" checkbox exists; while it is on, picking a lash color changes nothing, and a message says so. Even matched to the hair, lashes come out slightly darker, by design. How visible the color is depends on race, gender, face and eye type. The set shown includes a whitish entry (65:22). A speaker then proposes green (65:41), so the set probably has one. | 65:02 to 65:11 「こっちはカラーピッカーではなくて」; 66:21; 67:25 to 68:02; 66:31 to 67:11; 64:29, 97:55; 65:22 to 65:41 | medium |
| B11 | Eyebrows are "as before". Right after, a color whose name is cut off in the captions (ゲの色) is said to come "from the palette too". The likeliest reading is eyebrow color; a clipped "eyelash" or facial hair cannot be ruled out. | 69:46; 70:00 | low-medium |
| B12 | Three face paints can be worn at once, and the resolution of all face paints was raised. Each layer has its own pattern and color, and apparently its own intensity (that word is garbled). Picker or palette for face paint color is not stated. | 77:07 to 77:21; 78:02 to 78:59 | medium |
| B13 | Hrothgar: read through heavy garbling (「大毛色がついにカラピカ太陽になりました」, read as 体毛色 and カラーピッカー対応), the fur color "finally" supports the color picker. A further remark about swapping the pattern cannot be used. | 107:55; 108:07 | low-medium |
| B14 | Ear ornament color can be chosen for a race captioned 見手, almost certainly Miqo'te, and for Elezen. "Each race" gets what is captioned カラータイ, probably カラー対応 (color support), on small details like this. Picker or palette is not stated, and the other details are not named. | 102:47; 167:46; 103:42 | medium |
| B15 | Not stated: tattoo color and the limbal ring. Three garbled lines may concern an iris color or a ring and are leads only. On an Au Ra a speaker wonders whether blue "including the scales" would be better; whether scales have a color of their own is not said. | 136:29, 138:18, 140:56; 141:51 | |

### Other creator options

| # | Statement | Where | Confidence |
| --- | --- | --- | --- |
| B16 | Eyes gain a pupil size and a strength for the eye highlight. The weakest setting removes the highlight, and it cannot differ between the two eyes. Pupil size has a limit that depends on race; it exists because eyes that are fully black were rejected. | 56:37; 60:39; 62:50; 93:37 to 93:45; 110:46 to 111:09 | high |
| B17 | Lips gain a color intensity, a gloss setting from matte to shiny (called new), and a lip line that changes the edge of the lip color very slightly. | 71:36; 72:28; 73:46 | high for gloss and lip line, medium for intensity |
| B18 | Undo did not make it in time and is planned for a later update (the word before "update" is garbled, probably "patch"). Whether that means the benchmark only or 8.0 at release is not said. A speaker advises copying the color code of a color worth keeping. | 119:08; 124:18 | medium |

### 8.1 and later

| # | Statement | Where | Confidence |
| --- | --- | --- | --- |
| C1 | From 8.1, some racial features get on/off switches, and Au Ra horns can be chosen independently of the face. The examples are a dark nose on two races (captioned ラフェル, most likely Lalafell, and エラ, uncertain), the black nose tip of Roegadyn, and a feature of a race captioned 見って, probably Miqo'te. The speaker calls the list already announced. | 169:18 to 174:05 | medium |
| C2 | 8.1 adds contact lenses. They get their own slot, separate from "face accessories" (faceアクセサリーと別枠), and are meant to be swapped casually. The lens shown made the eye look like several colors bleeding into each other. How a lens color is chosen is not stated. | 174:15; 174:46; 176:29 to 177:08 | high for the feature and its slot |
| C3 | Makeup may become its own category later, "not 8.1, somewhat further ahead" in the speaker's guess. Whether it would sit in the creator or be added as a separate system is undecided. For 8.0 it lives inside the face paint items. | 181:06 to 183:27 | medium |

### Gear options in 8.0

These were shown on the game client, not in the creator.

| # | Statement | Where | Confidence |
| --- | --- | --- | --- |
| D1 | Gear gets per-part options in the same menu as the existing visor toggle, captioned 同パーツのオプション1 and 同パーツのオプション2 (197:54 to 197:55), read as "body part option 1" and "2". A piece may have two or only one, and gear without support has none. Some options are not a plain on and off. | 185:36 to 187:02; 197:52; 199:24; 212:30 | medium-high |
| D2 | An option hides a part (a pendant, belt, scarf, hat cord, shield, tights, pocket, cape or back piece) or changes a part's shape or size (the thickness of a hood, collar fur, the height of a hat, a head piece that becomes a cap). One body option made a tattoo disappear; which tattoo is not clear. | 191:43; 198:58 to 199:34; 203:39 to 204:37; 211:28; 213:26 to 214:10 | medium |
| D3 | The options ship in 8.0. Gear made for 8.0 supports more of them, not all gear is covered, and more is to be added over time. | 219:56; 196:05; 212:30 | high |
| D4 | Not stated: where an option's state is stored (the item, the glamour plate or the character), and whether another player sees it. | | |

### Not stated at all

- Any new race, clan or gender.
- Any new dye, or any change to dyes or dye channels. The one use of 染める (to dye) is about coloring eyelashes (149:56).
- Worlds or data centers.
- How the game stores a picked color, and anything about `.chara` files or the three producers.

## What this settles in the note

### "Not known yet", line by line

| The note's line | Now |
| --- | --- |
| When the picker ships | **Partly closed.** The picker is part of the 8.0 creator and not an 8.1 feature (A3), on this repository's reading of Evercold as 8.0. The "Patch 8.1" headline the note quotes may refer to the 8.1 items in C1 and C2; that is a guess, since the article was not read. The release date is not stated (A6), so 2027-02-23 is neither confirmed nor contradicted. |
| Which steps other than skin use the picker, and whether highlights, lips, tattoo and face paint keep their sheets | **Partly closed.** Picker: skin (B1), hair (B6), eye (B8), lips (B9), "various places" (B4), and Hrothgar fur at low to medium confidence (B13). Not the picker: eyelash color (B10). Probably a palette: eyebrow color (B11). Not stated: highlights (B7 only suggests a picker), tattoo color, the limbal ring, face paint color and ear ornament color. A palette mode is stated only for skin and hair, so whether the lip, highlight, tattoo and face paint sheets stay is still open. |
| Whether any limit by clan remains, and whether today's sheets survive as presets or as the `ORIGIN` default | **Partly closed.** A palette mode stays for skin (B1) and hair (B6), and the skin palette's contents are unchanged (B2). The picker lifts the limit on what a race can have (B3). Still open: whether the palette mode is per clan and gender, whether the hair palette's contents are unchanged, and how `ORIGIN` is filled. |
| Whether the new steps are colors the Swatch Matcher should match | **Informed, not decided.** Eyelash color is a set with a same-as-hair switch (B10). Eyebrow color is probably a palette (B11). The lip line changes the edge of the lip color; whether it has a color of its own is not stated (B17). Each of three face paints has its own color (B12). Ear ornament color (B14) is a color-bearing detail the note's list lacks; whether it is today's Ear Clasp Color, which shares the `tattooColors` sheet, is not established. What the eyelash and eyebrow sets contain is unknown, so there is no data to ship, and the decision stays with the maintainer. |
| How the game stores a picked color, and how the producers will write it | **Open.** Nothing in the captions bears on it. A4 concerns the game's own saved character-creation data and gives no format. |

### The reminder's look-for list

| The reminder asked about | The captions |
| --- | --- |
| The picker | As in the table above. |
| New or changed dyes and the ways to get them | Not stated. |
| A new clan, race or gender option | Not stated. |
| Equipment slots, glamour or dye channels | Slots and dye channels: not stated. New in 8.0: per-part gear options (D1 to D4). |
| Facewear | Nothing for 8.0. In 8.1, contact lenses get a slot of their own, "separate from face accessories" (C2). |
| New worlds or data centers | Not stated. |
| The date of the release | Not stated (A6). |
| The date of a benchmark | Monday 2026-12-07, 17:00 JST (A1). |
| Saved character data | A4. It belongs to XIVCharaKit's side, and its section in the kit's `docs/compatibility.md` carries the same reading. |

## What changes in "Affected areas"

Rows are named as the note names them. No row moves to a firmer Basis on the file side, because nothing was said about storage. Three shifts run through the tables:

- **The presets stay in the game for skin and hair.** Rows written as if the grids go away now have "the presets stay beside the picker" as the base case for those two. That describes the game. What the Swatch Matcher keeps is still a decision (step 3 of the TODO).
- **Lips are a picker category.** Rows that list eye, hair and skin are one short.
- **The "new steps" are concrete.** Eyelash color, eyebrow color, face paints 2 and 3, and ear ornament color (which may be today's Ear Clasp Color; see item 3 under [What else Evercold may ask](#what-else-evercold-may-ask-of-this-repository)).

### Web app

| Row | Reading now |
| --- | --- |
| `ColorCategory`, `COLOR_CATEGORIES`, `isColorCategory` | With a palette mode kept for skin and hair, a picker mode beside the sheet fits better than a category that replaces it. Lips join the affected categories (B9). Basis stays `announced`. |
| `RACE_SPECIFIC_CATEGORIES` | "If not, drop them" is weaker: the palette mode stays (B1, B6), and whether it is per clan is not stated (B3). `announced` overstates this row; it is closer to `unknown`. |
| `EVERCOLD_DEPRECATED_CATEGORIES`, `createEvercoldNotice`, `updateEvercoldNotice` | The list's own definition, "Categories whose preset palettes are retired", no longer fits skin and hair. Lips become a picker category, though whether the lip palette is retired is not stated. The notice has to be reworded and cannot simply be removed at launch (see [the next section](#statements-that-are-now-wrong-or-have-lost-their-premise)). |
| `updateColorGrid`, grid build loop | For skin and hair, "instead of, or above, the grid" narrows to beside or above. |
| `updateSelectionCard`, `buildSelectionExcerpt` | "Hide it for free-picker categories" applies to the picker mode only. The excerpt survives only if the 8.0 palette keeps a row and column layout, which is not stated (B2 says only that it looks different). |
| `performReverseMatch`, `updateReverseResults` | A ranked list stays valid in palette mode. B8 supports showing a dye's code to paste into the creator; the code's format is not stated. |
| `renderPaletteRail`, `PALETTES` | The lip chip and its Dark/Light toggle become a free-or-preset decision (B9). |
| `getShareParams`, `loadFromShareUrl`, and `share-service.ts` `SwatchShareParams` | An old skin link still names something in the creator (B1, B2). For the other sheets nothing is stated. B8 is consistent with a link that carries only a code, and does not decide the grammar. |
| `loadColors` | "The chunk holding hair and skin data may become unneeded" is less likely. Its Basis is `likely`; the facts argue for `unknown`. |
| `gridTitleEl`, `GRID_WIDTH_DESKTOP` | Whether the color count and the eight-column layout carry over to the 8.0 palette mode is unknown. |
| `tool-config-types.ts`: `SwatchConfig` | A mode beside `colorSheet` fits B1 and B6. Whether race and gender stay depends on B3. |
| `config-sidebar.ts`: `isRaceSpecificColorSheet` | "Once hair and skin are pickers" is no longer the premise. CLAN & GENDER stays needed for as long as a palette mode is per clan, which is not stated. |
| `dye-palette-drawer.ts`: `renderCustomColor`, `handleApplyCustomColor` | The picker has a code field that takes a pasted value (B8), so `unknown` firms up on that point. Today a hex typed there is matched backward onto the sheet's cells and is not a selection of its own. |
| `tools.character.evercoldNoticeTitle`, `tools.character.evercoldNotice` | See the next section. |
| `tools.character.eyeColors` to `tools.character.facePaintLight`, `tools.character.noColorSelected` | "Retire" does not apply to a sheet that stays. `noColorSelected` stays true while grids stay. |
| `swatch.whoHead`, `swatch.whoHint` and the other `swatch.*` strings | True for as long as a palette mode needs clan and gender. |

### Core and types

| Row | Reading now |
| --- | --- |
| `CharacterColor`, `CharacterColorMatch`; `SharedColorCategory`, `RaceSpecificColorCategory` | Picker use is stated for skin, hair, eyes, lips and "various places", not only the three the note names. Keeping index-bearing colors and today's category names for skin and hair fits the row's "separate custom mode" option; the facts do not require it. Basis unchanged. |
| `getSkinColors`, `getHairColors` and the loaders | The "stay for presets" branch is supported for skin and hair (B1, B6) and not decided. B2 says only the skin palette's contents are unchanged. |
| `CharaSlotId`, `SLOT_ORDER`, `isKnownPathSegment`, `SheetKey`, `buildSheets` | The new steps now have names: eyelash color, eyebrow color, face paints 2 and 3, and ear ornament color. None has a sheet, key, slot or label of its own today. Ear ornament color would share the `tattooColors` sheet and the `limbal` slot only if it is today's Ear Clasp Color (耳飾りの色, which the client gives the `tattooColors` sheet for Wildwood and female Keepers of the Moon) offered more widely, and not if it is a new step; see item 3 under [What else Evercold may ask](#what-else-evercold-may-ask-of-this-repository). Basis unchanged; the slot side stays `file format`, and core cannot add a slot before a kit release does. |
| `build-character-colors.ts`, its `README.md` row, `createCharaPaletteProvider` | A new question, from B2: see item 1 under [What else Evercold may ask](#what-else-evercold-may-ask-of-this-repository). |
| `check-bundle-size.js`, `vite-plugin-core-json.ts` | Dropping the per-race data is not forced. Basis stays `unknown`. |

### Discord `/swatch` and the OG worker

No row changes its Basis or its decision.

| Row | Reading now |
| --- | --- |
| `floatWon`, `addrWarn`, and the note's sentence that OFF GRID may become the usual case | Unchanged. That palettes stay in the creator does not show that a file stores a palette index. |
| `card.swatchOffGrid` embed line, lip raw-vs-blend | Lip color is on the picker (B9), and lips gain an intensity, a gloss and a lip line (B17). Whether the intensity is what a `.chara` file's lip opacity holds today is unknown. |
| `SLOT_KEYS`, `SLOT_OPTION_IDS`, `COLOUR_FIELDS`, and the rows that follow them | "Whether face paint splits into three" now has a basis on air (B12), and in 8.0 a face paint layer may be makeup (C3). Storage is unknown, so the rows stay `file format`. |
| OG worker: `ColorSheetCategory`, `VALID_SHEETS`, `resolveCellHex` | Supported for skin only: an old skin link still names something in the creator (B1, B2); whether its index and clan still pick out the same swatch is not stated. Hair keeps a palette mode with nothing said of its contents. |
| OG worker: `SwatchParams` | The picker's code can be copied (B8) but its format is not given, so hex against HSB is not closed. |

### Documents to revise

| Row | Reading now |
| --- | --- |
| `tools.md` `## 9. Swatch Matcher` heading; user guide intro and `### Pick a swatch from the grid` | "Where preset grids sit today" becomes "beside them" for skin and hair. |
| `tools.md`, the paragraph naming `EVERCOLD_DEPRECATED_CATEGORIES`; user guide `### Evercold notice` | The notice is not simply replaced at launch, and "the other four palettes are not affected" is already wrong for lips. |
| User guide `## The Color Sheets` | Mark lips as well. |
| User guide **Available clans** and the CLAN & GENDER bullet | Open under B3. |
| User guide `### The selection card` and `### Planning Before Character Creation` | They hold for the palette mode only if it keeps a row and column layout and stays per clan; neither is stated. |

Rows not listed here are unchanged by the captions.

## Statements that are now wrong or have lost their premise

| Where | What it says | What the captions do to it |
| --- | --- | --- |
| `tools.character.evercoldNoticeTitle` in all six locale files | "Evercold (February 23, 2027): preset palettes are being retired", and the same in ja, de, fr, ko and zh. | **Contradicted for skin and hair** (B1, B6). For eye color nothing is stated about a palette. |
| `tools.character.evercoldNotice`, first sentence | Eye, hair and skin colors are switching to a free color picker. | True, and one short: lip color too (B9), and "various places" (B4). |
| `tools.character.evercoldNotice`, second sentence; the user guide's `### Evercold notice`; `tools.md`, planned-work paragraph | The preset swatches here will be replaced by a picker. | This is the web app's plan, not a claim about the game. Its premise is gone for skin and hair. The paragraph in `tools.md` now says so. |
| User guide, `### Evercold notice` | "The other four palettes are not affected." | **Wrong for lips** (B9). Open for highlights, tattoo and limbal ring, and face paint. |
| `swatch-tool.ts`, the comments on `EVERCOLD_DEPRECATED_CATEGORIES` and `updateEvercoldNotice` | The listed palettes are retired; "skin is confirmed, eye and hair are announced". | Same as the title. Hair and eye are now confirmed by the broadcast as well. Another comment in the same file already allows the presets to stay as shortcuts. |

The notice text and the user guide were left alone on purpose. The guide quotes the notice's title, the notice exists in six languages under the locale gates, and a change to it ships the web app. Step 5 of the TODO already covers replacing the notice at launch. What this adds is a case for correcting the title before launch, as a change of its own with the guide in the same change, once the broadcast's written notes confirm B1 and B6. The note's reminder asks for those notes before any step starts, and the benchmark (A1) can show the palette mode first-hand in the meantime. A reworded title that keeps the date 2027-02-23 would repeat a date the captions neither confirm nor contradict (A6).

## What else Evercold may ask of this repository

These go beyond the picker itself.

1. **The sheets may no longer show what the creator shows.** The game file `human.cmp` keeps two palettes for each sheet: an interface half, which the creator draws, and a shader half, which the game shades with and which the color floats in a `.chara` file follow. The color sheets here are the interface half, which the maintainer checked against the creator's own RGB readouts on 2026-09-28 (see the [`.chara` corpus profile](../2026-09-28-chara-corpus-profile/README.md)). B2 says the 8.0 creator re-matched how a palette is displayed, by context the skin palette, because the old display did not show the correct colors. Whether the 8.0 creator shows the interface half, the shader half or something else is not stated, and nothing is said of the other sheets. If it changed, the Swatch Matcher's skin swatches, and the dyes matched to them, would no longer be the creator's. The benchmark can answer this (check 3 below).
2. **Some dyes may not be reproducible in the creator.** The picker restricts very bright whites and extreme blacks (B5), with no threshold given. The dye database has dyes near both ends: Pure White is `#F9F8F4`, and Jet Black `#1E1E1E` has the lowest brightness, though Gunmetal Black `#181820` and Metallic Dark Blue `#120445` are darker to the eye. Any planned feature that tells a player to type a dye's code into the creator (the note's proposed change to the reverse-match rows, and its proposed rewording of the user guide's planning section) needs to know where the limit is and what the creator does with a code outside it.
3. **New colors to decide on.** Eyelash color (a set, with the same-as-hair switch), eyebrow color, three face paints with a color each, and ear ornament color. Today the `tattooColors` sheet is also the Ear Clasp Color for Wildwood Elezen and female Keepers of the Moon, according to the [terminology glossary](../../reference/ffxiv-terminology.md). Whether B14 is that feature offered to more of the two races, or a different one, is not established. On eyelash color, a speaker expects that it will probably come into how a player coordinates a glamour (66:00, medium), which bears on whether a lash sheet is worth matching once its contents are known.
4. **Lips.** Besides the picker, lips gain an intensity, a gloss and a lip line (B17). The user guide's lip BLEND text and the `/swatch` lip line describe today's file values. Whether they survive depends on storage.
5. **Hrothgar fur needs no separate work.** Core keys Hrothgar fur color as `hairColors` for Helions and The Lost, so B13, if it holds, is covered by the hair rows. Fur pattern, which takes the lip slot in a `.chara` file, is not a color and is not what B13 is about.
6. **Gear part options are a watch item.** No code here reads, stores or shows a per-piece option such as the visor state. The Glamour Reader, the GPOSERS list, `/glamour` and the API's resolver read a piece as a model and two dyes, and "invisible" in the guides means one of The Emperor's New items. That is accurate today. It becomes incomplete only if a character file ever records an option that hides a piece, and D4 leaves that unknown.
7. **Contact lenses are an 8.1 item.** Facewear here means the glasses id a `.chara` file carries, the Facewear line of the GPOSERS list, and the eleven Facewear colors. Whether the broadcast's "face accessories" are that Facewear is not stated. A lens slot would sit beside it, and its storage is unknown.
8. **Racial feature switches and Au Ra horns are 8.1 items** (C1). Where they are stored is not stated; the nearest customize values the kit reads today are `FacialFeatures` and `Head`. Nothing in this repository models them.
9. **Makeup** may become its own category later, "not 8.1, somewhat further ahead" in the speaker's guess (C3); whether it sits in the creator is undecided. In 8.0 it sits inside the three face paints.
10. **Nothing to do yet for the dye database, the clan lists or market data.** The captions are silent on all three, which is not the same as no change.

XIVCharaKit's side is recorded in the kit's `docs/compatibility.md`, in its Evercold color-picker follow-up, with the customize fields each statement comes nearest to.

## What to check in the benchmark

The benchmark is released on 2026-12-07 at 17:00 JST (A1). These are checks by hand in its creator; nothing in this repository automates them. Part of its character creation has known bugs (A2), so a result seen there is evidence about the benchmark first, and the benchmark's own notice should be read alongside.

1. **Each color step: picker, palette or both.** Skin, hair, highlights, eye, eyelash, eyebrow, lips, tattoo or limbal ring, each of the three face paints, ear ornaments, and Hrothgar fur.
2. **The palette mode's shape.** Is it per clan and gender? How many swatches does a sheet hold (192 for skin and hair today), and how many to a row (eight today)? Do lips and face paint keep a Dark and Light pair? The user guide tells readers that a grid address is the same position in the creator.
3. **What a palette cell reads.** Compare a cell's RGB readout with both halves this repository holds (item 1 above says what the halves are). If a cell's on-screen color is sampled instead, allow for the current creator drawing its swatches about 1.086 times brighter than their values, clipping the brightest ([corpus profile](../2026-09-28-chara-corpus-profile/README.md)); whether the 8.0 creator does the same is part of what this check finds. Skin, tattoo and dark lips separate the halves almost everywhere: skin and tattoo never agree, and dark lips agree in 1 cell of 96. Hair differs in most cells, and highlights in only 40 of 192. Two cells are worth naming, because the maintainer read them in the creator on 2026-09-28: hair for Raen, female, at index 42, which is R6·C3 in the Swatch Matcher's eight-column grid (`#FFDC98` in the interface half, `#E5D2AC` in the shader half), and highlights at the same index and address (`#E1BA70` and `#FFBA56`). Eye color cannot separate the halves, because they are identical. For face paint and the light lip sheet the repository holds the interface half only.
4. **The color code.** Its format (six-digit hex or something else), which steps show it, and what happens when a code outside the allowed range is pasted: `#FFFFFF`, `#000000`, Pure White's `#F9F8F4`, Jet Black's `#1E1E1E`, Gunmetal Black's `#181820` and Metallic Dark Blue's `#120445`.
5. **`ORIGIN` for an existing character.** Load appearance data saved from the current client (A4) and see whether a color chosen from a palette arrives as the same value.
6. **The eyelash and eyebrow sets.** How many entries, and their values (from a readout where the creator shows one; a screenshot sample needs the allowance in check 3).
7. **Ear ornament color.** Which clans have it, picker or palette, and whether it is today's Ear Clasp Color.

Not a check in the creator, and only a lead for XIVCharaKit: the benchmark can save a character made in it for its own run (A4, 85:49). Whether that save is a file a player can reach, its format, and how it relates to data saved by the current client or to a `.chara` export are not stated. XIVCharaKit reads JSON `.chara` documents, and nothing in this repository reads the game's own saved data.

## Still not known

- How the game stores a picked color, and how Anamnesis, Ktisis and Brio will write one to a `.chara` file.
- Whether a palette choice made today becomes a stored color, an index or both.
- Whether the palette mode is per clan and gender, and whether eye, lip, highlight, tattoo and face paint colors keep a palette at all.
- What the eyelash and eyebrow sets contain.
- The thresholds of the restricted range, and the format of the color code.
- The release date of 8.0, and where the 2027-02-23 date came from. Both `CHANGELOG-laymans.md` files (root and web app) call it "confirmed"; the broadcast neither supports nor contradicts it (A6), and the files checked do not record a source. Both are dated release records and are not edited.
- Everything in the official digest that the captions lost or garbled.

## How this was made

The caption file has 8,538 lines. It was read in five sections, each by one reader, and a second reader re-checked every extracted statement against the captions, correcting some and adding 16 that the first reading missed, for 185 statements. The 34 that bear on this repository or on XIVCharaKit were set out as a fact sheet. 33 were audited against the captions a third time: 25 stood as written and 8 were corrected, and the corrected forms are the ones used above. The audit skipped B9, which was read in the captions directly. The fact sheet was then compared with four areas (the web app; core, types and the color data; the bots, the OG worker, the Glamour Reader and every date the repository states; XIVCharaKit in its own repository), and a second reviewer checked each comparison against the code and against the fact sheet. Most comparisons needed a correction, usually for reading more into a statement than it says: taking a palette in the creator to mean an index in a file, taking B2 to cover every sheet when it is said of skin, or taking the web app's plan for a claim about the game. Only the corrected forms are used here.

No game build, benchmark, producer source or `.chara` export was examined, and the official digest was not available.
