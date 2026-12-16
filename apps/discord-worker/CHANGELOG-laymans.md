# What's New — XIV Dye Tools Discord bot

Plain-language release notes for the Discord bot, shown inside Discord by
`/changelog`. Newest release first. The web app keeps its own file
(`apps/web-app/CHANGELOG-laymans.md`), and the product-level notes that the
release-announcement webhook posts live at the repository root.

<!--
FORMAT CONTRACT — /changelog parses this file with a strict grammar
(src/services/changelog-parser.ts); entries that break it are silently
skipped, and src/services/changelog-parser.test.ts checks the file on every
test run:

  ## [x.y.z] - YYYY-MM-DD
  ### Section Title            (emoji in section titles is welcome)
  - Short, self-contained bullet

Rules:
- Newest entry first, versions strictly descending. The newest entry may LAG
  package.json (a security-only or dependency patch has nothing to say here)
  but must never be AHEAD of it — the test enforces both, and that every
  `## ` header is on the grammar. Notes for work that has not shipped yet go
  straight into the upcoming version's block (bump package.json alongside);
  there is no `Unreleased` block here — an off-grammar header is dropped at
  the top and silently MERGED into the entry above it anywhere else.
- The newest entry must render inside /changelog's 4000-character embed
  budget (the test renders it); split or trim rather than let it be cut.
- Only user-visible bot changes. Dependency bumps, lint passes, internal
  refactors and security-only patches are folded out
  (docs/developer-guides/release-process.md).
- Write for players: what changed for them and how to reach it. Name commands
  with a leading slash in backticks.
- The file is bundled into the Worker at deploy time (wrangler Text rule), so
  editing it is a deploy: `apps/discord-worker/**` is on the deploy workflow's
  path filter.
-->

## [5.10.1] - 2026-12-15

### Presets and Swatch Matcher

- If you skip a dye slot when editing a preset, the bot tells you which one to fill first. Your dye won’t silently move to an earlier slot.
- Swatch Matcher checks your saved language and theme together. On the beta bot, the color option also follows your Discord language.

### Privacy and Terms

- We clarified translations about account recovery, children’s data and liability limits. The Japanese and Korean Terms now reflect the rule against submitting copyrighted content to community features.

## [5.9.13] - 2026-11-22
### Editing your presets
- Use `/preset edit` to update a pending preset or resubmit a rejected one. Only you can see the bot's reply.
- If another preset already uses your dye combination, the bot explains what to change. If your preset changed while you were editing it, the bot asks you to run the command again.

## [5.9.11] - 2026-11-15
### Changed
- `/about` now links to @FlashGalatine on X, the account's new name.

## [5.9.9] - 2026-11-01
### Changed
- The privacy policy now says what happens to your preset author name if XIVAuth can't return your characters when you sign in to the web app: the name already on your account stays, and a new account gets the "XIVAuth User" label. All six languages were updated.

## [5.9.8] - 2026-11-01
### Changed
- The privacy policy now explains that every time you sign in to the web app, the name from that sign-in (your Discord name, or your XIVAuth verified character's name or an "XIVAuth User" label if you have none) replaces the author name on the presets under that account, unless a ban is active. That includes presets you submitted through the bot if you sign in with Discord or an XIVAuth account linked to it. All six language versions are updated.

## [5.9.7] - 2026-10-27
### Favorite lists and clearer replies
- `/preset favorite list` keeps your saved order, fits long names into its reply, and distinguishes unavailable presets from a temporary service problem. Your favorites stay saved.
- `/glamour` detects when Discord cannot deliver its card and tries one short fallback message.
### Your language and privacy
- Clan suggestions and validation use your language. Swatch slot/order choices and preset sort choices are translated too.
- New preview-image decisions omit the moderator's name. The privacy policy now explains the clan, gender and tool label shown on character cards, and when an edit snapshot is kept, in all six languages.

## [5.9.6] - 2026-10-27
### Privacy policy
- The policy now explains private ID review, bans that continue after unlinking, and temporary recovery records for the new moderation features when enabled. All six language versions are updated.

## [5.9.4] - 2026-10-27
### 🎨 Clearer character and harmony results
- `/harmony` shows every result's distance using your selected matching method, including hue-first searches.
- `/swatch` keeps left and right eyes separate when the colors being matched differ, even if the file gives them the same palette index.
- `/glamour` keeps unusually long item notes within Discord's message limit while preserving help and share links.

## [5.9.0] - 2026-10-26
### 🗂️ A new character-file reader for /swatch and /glamour
- `/glamour` now opens a character file that only holds gear and has no appearance colors.
- `/swatch` leaves out a lip color the file has switched off, and shows the lip blended over the skin only when the file's extra colors are on.
- When a file doesn't say whether highlights, face paint or lip color are switched on, `/swatch` says some colors weren't matched instead of guessing.
- `/swatch` and `/glamour` now say when a color, a piece of gear or a dye value in the file couldn't be read, instead of leaving it out silently.
- A character file with damaged text is turned away as unreadable.

## [5.8.15] - 2026-10-16
### 🗂️ Clearer file checks for /swatch and /glamour
- `/swatch` and `/glamour` say right away when the attachment isn't a .chara file, instead of trying to read it.
- Character files can be up to 8 KB, and normal exports are under 3 KB. If you attached an image to a character in Anamnesis, save the character again without the image.

## [5.8.14] - 2026-10-11
### 👗 A tidier /glamour list
- `/glamour`'s copy-ready list leaves out pieces that show nothing, like The Emperor's New items, but keeps The Emperor's New Gloves, and the Robe unless your character is female.
- The Off Hand line appears only for a shield or a secondary tool, so an Off Hand under a weapon that takes none, such as a quiver or focus from a different weapon, is left out. The card still shows every piece.

## [5.8.13] - 2026-10-11
### 📜 Privacy Policy and Terms
- Contacting us works again: the Privacy Policy and Terms of Service pointed to a Discord invite that had expired, and every language now links the current one.
- The Privacy Policy describes the first-run flag as it works: the bot sets it the first time you run a command, whether or not you see the welcome notice.
- Each translated document links to the same language's version of the other document.

## [5.8.12] - 2026-10-11
### 👗 /glamour names gear you can still get
- `/glamour` names a look-alike you can still get when the lowest-numbered item with that look has no known source, so more pieces in the list have an Acquisition line. For example, it names the Augmented Crystarium Ring of Fending instead of the retired original.
- A twin that takes dyes still comes first, so a dyed piece keeps its dyes.

## [5.8.11] - 2026-10-06
### 📖 /manual explains /glamour in full
- `/manual`'s character-file topic now lists every verdict a `/glamour` card can show, including the race name and the dash for a model with no item behind it.
- `/manual` says the bot picks the twin for you, and that the web app's Glamour Reader, linked at the end of every `/glamour` reply, lets you pick a different one.
- `/manual` says the list's labels and Acquisition lines are in English in every language, and that a blank Acquisition line means no source is known.
- The `/swatch` and `/glamour` help and file hints now say Brio character files work too, alongside Anamnesis and Ktisis.

## [5.8.9] - 2026-10-06
### 🌏 Item names in your language
- `/glamour` cards now name items in Korean, Chinese and Japanese instead of falling back to English.
- Japanese cards draw kanji in Japanese letterforms; some used to appear in their Chinese forms.

## [5.8.7] - 2026-10-06
### 🎨 Truer greys and cleaner palettes
- `/gradient` and `/mixer` no longer tint a grey dye: a gradient from Slate Grey, Jet Black or Metallic Silver to blue stays blue instead of passing through purple.
- `/extractor` shows only the colours a picture really has, without empty rows.

## [5.8.6] - 2026-10-06
### 📏 Numbers that agree
- `/contrast` and `/compare` show the same contrast ratio for the same two dyes, and never round a failing ratio up to a passing one.
- German and French show a decimal comma in every `/contrast` and `/compare` number.
- `/gradient` no longer cuts off step numbers like "10–12".
- `/glamour` cards keep each count next to its word in the footer, and long German footers fit.

## [5.8.5] - 2026-10-06
### 🎨 Colours you type, and filters that keep their matches
- Colours typed as six digits, like `000000` or `333333`, work everywhere instead of being refused.
- `/gradient` and `/mixer` find a dye for every step when you filter dyes out, instead of showing no match.
- `/glamour`'s copy-ready list no longer shows placeholder names for pieces with no item, and it keeps your facewear.

## [5.8.4] - 2026-10-06
### 🧹 Fewer surprises
- `/preset submit` and `/preset edit` name the dye you picked twice, instead of a vague error.
- `/gradient` names its start and end dyes in your language.
- When your character file doesn't have the `/swatch` slot you asked for, the bot names that slot in your language.
- If `/budget` can't find the world you asked for, only you see the message.
- `/budget` and `/preferences` no longer run out of time while they check a world name.
- A hiccup while saving no longer wipes your preferences or your favourite presets.
- `/extractor color` says when it couldn't draw the card, instead of saying no match was found.
- `/preferences set` no longer says the clan and gender options change `/swatch`. `/swatch` reads both from your character file.

## [5.8.2] - 2026-10-05
### 🌏 The bot speaks your language
- `/glamour` and `/swatch` cards name your character's clan in your language, for example 중원 부족 or WIESLÄNDER, instead of in English.
- When the bot can't read a character file, it says why in your language: too big, not uploaded to Discord, or not readable.
- German and French cards say "dyes" on the dye-problem chip, and German no longer guesses an item's gender.
- `/manual` now explains `/glamour` as well as `/swatch` in its character-file topic, in all six languages.
- Character-creation color names in `/manual` and on the cards match the game, for example Strähnen in German and 瞳の輪郭 in Japanese.

## [5.8.1] - 2026-10-05
### 🌏 Korean race names
- When a `/glamour` card names the race a piece is made for, Korean now uses the game's own race names, for example 휴런 for Hyur and 로스가르 for Hrothgar.

## [5.8.0] - 2026-10-04
### 📜 Privacy Policy updated
- The Privacy Policy now covers moderation records. If a moderator bans someone from community presets, the bot keeps a ban record and a moderation log, and the policy says what they hold.
- It also says how long they are kept: a lifted ban's name and reason are cleared at once and the record is deleted 90 days later, and ban log entries are kept for 12 months.
- Presets that need review are posted to a private moderation channel in our Discord server, and published presets to a private log channel. New posts don't show your Discord user ID, and a deletion request removes the posts about you.
- It also says that submitting a preset counts as your vote for it, and that you can delete your presets in the web app.
- The policy now says which name is shown on your presets: your Discord display name, or your verified character's name if you signed in on the web app with XIVAuth.
- The updated policy is available in all six languages.
### 🛡️ Moderation
- Moderators' approve, reject and revert buttons now act only on the version of a preset they saw. A preset changed since then asks them to review it again.
### 🔧 Fixes
- `/preferences reset` now also clears a language or home world saved by older versions of the bot, so a setting you reset no longer comes back.

## [5.7.1] - 2026-09-28
### 📜 Privacy Policy and Terms of Service updated
- The Privacy Policy now says how `/swatch` and `/glamour` handle a character file: it is read in memory, then discarded, and never stored.
- To name your gear, `/glamour` sends only the equipment model numbers and the facewear id from the file. They are looked up in XIVAPI, a community game-data service.
- The Terms of Service now list the newer commands, including `/swatch` and `/glamour`.
- Nothing about how the bot handles your data has changed. The documents were behind the bot, and now match it in all six languages.

## [5.7.0] - 2026-09-28
### 👗 New: `/glamour`
- Attach a character file to `/glamour` and the bot lists the glamour it wears: every dyed piece, its dyes, and whether the game lets that character wear it.
- Some items look identical to others. The bot names the one your character can actually wear and dye, and says why.
- The message holds the whole outfit in the GPOSERS submission format, ready to copy, including the pieces that didn't fit on the picture.
- Your character's name never appears. The picture says whose file it is by clan and gender only.

## [5.6.5] - 2026-09-28
### 🎨 `/swatch` uses the character creator's own colors
- Lip, face paint and some highlight colors are now the exact shades the creator shows, so the dyes `/swatch` suggests for them change to match.
- The tattoo / limbal row had been using the eye colors by mistake. It uses the real tattoo colors now.
- A skin or hair color you customized reads "OFF GRID" again; one straight from the creator never does.

## [5.6.4] - 2026-09-28
### 👀 `/swatch` reads character files more accurately
- For characters with a different color in each eye, the `EYES·L` and `EYES·R` rows were the wrong way round. They're on the right sides now.
- No more false "OFF GRID" rows: a color that came straight from the character creator is no longer called off the palette. A color you really did customize still is.
- The gear line no longer lists a dye on an empty slot, such as a hidden weapon.

## [5.6.3] - 2026-09-21
### 🔤 One spelling of "color" everywhere
- The bot's English text now spells things the American way — "color" rather than "colour". Command descriptions, card labels and `/manual` used to mix the two.
- Dye names keep the game's own spelling, so Ash Grey and Slate Grey are unchanged.
- The other five languages are unaffected.

## [5.6.2] - 2026-09-20
### 🧒 Lalafell character files work in `/swatch` at last
- Attaching a Lalafell `.chara` file to `/swatch` always came back with "unrecognised value 'Lalafel'" instead of a card. The file writes that race name with one L at the end and the bot was only looking for the spelling with two. This has never worked until now.
- A Hrothgar file that leaves the race out no longer has its fur-pattern number matched as a lip color, and an Au Ra's limbal ring is matched as a limbal ring rather than a tattoo.
- Character files name both a race and a clan, and the two could disagree. The bot trusts the clan from now on, so a file with an odd or missing race name still works.

## [5.6.0] - 2026-09-20
### 🌐 The command menu speaks your language all the way down
- When you type a command, every option and sub-command now shows its hint in your Discord language: Japanese, German, French, Korean or Chinese. Until now only the command's one-line summary was translated, and the 137 hints underneath it stayed in English.
- The topic list in `/manual topic` is translated too.
- `/about` no longer has an English sentence sitting under its "Built on" heading.
- The bot's Privacy Policy and Terms of Service can now be read in Japanese, German, French, Korean and Chinese. The English text is still the official one, and it links to each translation at the top.

### 🔎 Finding a dye by its name in your language
- You can type a dye name without its special letters. In German, `schneeweiss` now finds Schneeweiß; in French, `creme` finds crème. Before, about a third of the German and French dye names could only be found by typing the accent or the ß exactly.
- Japanese names typed in half-width characters are found as well.

### 🗣️ The game's own words
- Chinese: the Market Board is 市场布告板 and a Data Center is 大区, the names the Chinese version of the game uses.
- Korean: a World is 서버 and a Data Center is 데이터 센터, as in the Korean version of the game.
- The word for a glamour in the image-matching help now follows each version of the game. The Japanese help footer used a word that means something quite different in everyday Japanese.
- French: a preset nobody has voted on yet says "0 vote", which is correct French, instead of "0 votes".
- `/extractor image` says "1 color" rather than "1 colors" when an image has a single color.
- The "nearest dye" label on the harmony, swatch and extractor cards now reads the same on every card. In French it still said "found", and in German one card called a dye a color.
- German `/about` says "Betrieben mit Cloudflare Workers" instead of an English "Powered by".

### 📜 Terms of Service
- Two sentences were reworded so they can only be read one way: color matching works from a hex code or from colors taken out of an image, and the line about consumer-protection rights now says plainly that it means the law of the place where you live. Nothing you agreed to changed.

## [5.5.8] - 2026-09-18
### 📖 /manual catches up with the bot you are using
- `/manual` now lists every command. `/comparison`, `/contrast`, `/accessibility` (and its short name `/a11y`), `/budget`, `/preset`, `/changelog` and `/stats` were missing. The four analysis commands and `/preset` have their own Analysis and Community Presets sections now, and `/changelog` and `/stats` sit under Bot Information.
- The 📸 Image Matching Tips topic is about `/extractor image`. It still described `/match_image`, a command removed in 5.0, and had the numbers wrong: you can ask for 3 to 10 colors, an image can be up to 10 MB, and BMP files work too.
- `/swatch` is explained as it works today: attach a `.chara` file exported from Anamnesis or Ktisis. The old help described picking colors by number from a grid, which no longer exists.
- The help for `/harmony` lists all 10 harmony types and the 5 color wheels, `/gradient` shows the right option names and 2 to 12 steps, `/mixer` explains that it blends at five ratios, and `/preferences` shows the real options, including dye filters.
- `/preferences filters set` no longer says your filters affect `/match`, a command that was removed in 5.0; they affect `/harmony`, `/gradient` and `/mixer`.
- The 👤 Character File topic names all seven color slots `/swatch` reads, adding highlights and tattoo or limbal ring.
- Every one of these is corrected in all six languages the bot speaks, not only in English — and the harmony, color-wheel and dye-category names in the help now match the names the bot's command menu and cards show you in your language.

## [5.5.7] - 2026-09-16
### 👁️ Left and right eyes are told apart on the swatch card
- `/swatch`: when your character's eyes are two different colors, the two eye rows are labeled EYES·L and EYES·R (EYES·LR when they share one color) — including when the color is off the dye grid, where both rows used to read the same "EYES · OFF GRID".
- `/manual` Spectrum & Prices: the bot now shows a brief "thinking…" and then the answer, instead of occasionally failing with "The application did not respond" when it had to look up your world's region from scratch.
- `/preset submit` and `/preset edit`: Discord checks the name (2–50 characters) and description (10–200 characters) before sending, so a too-short or too-long value is flagged in the command box instead of coming back as an error.

## [5.5.0] - 2026-09-05
### 🎨 /harmony can use a different color wheel
- `/harmony` has a new `wheel` option: RGB (default), RYB (the painter's wheel — red's complement is green), Munsell (JIS), OKLCH hue, or OKLCH lightness. The dyes it suggests change with the wheel.
- The card names the wheel under the harmony type when it is not the default, and the embed's title is now a link that opens the web app on the same wheel.
- Leave the option out and nothing changes.

## [5.4.0] - 2026-09-04

### 🐛 Fixes

- **Spectral mixes and gradients came out almost black.** Picking `spectral` on `/mixer` or `/gradient` gave you a near-black color at almost every setting: a blue-to-yellow gradient rendered nine near-black steps out of eleven, and even white mixed with black came back as very-nearly-black instead of a mid gray. The mode is meant to imitate how real paint pigments combine, and it now does — blue and yellow make a green, the way they do on a palette. The website's Mixer was always doing this correctly; only the bot was affected, and the two now agree exactly.
- **`/harmony analogous` and friends give the right answer on the `oklab` matching method.** If you had set `matching: ΔEOK` in `/preferences`, or passed it to a command, the dye it picked was measured on a scale that under-weighted how colorful two dyes were compared with how light or dark they were. Roughly one search in four now returns a different, closer dye. The default (`ΔE2000`) is unchanged, so this only affects you if you deliberately chose the OKLAB option.

### 🔧 Changes

- **The OKLAB matching method is now labeled `ΔEOK2`** everywhere it appears — the method pickers, `/budget`'s comparison column, `/preferences`, and the cards. It is the more precise name for the formula the bot actually uses, and the old label named a slightly different one. Nothing about how you pick it has changed.

## [5.3.0] - 2026-09-03

### 🌐 Fixes

- **`/budget quick preset` listed its 22 dye names in English no matter what language you use.** Every one of the 125 dye names has been translated for a long time; that one menu just was not asking for them. It now shows them in your language, like every other dye list in the bot.
- **Harmony names and color-vision names in the command menus disagreed with the website** in Japanese, Korean, Chinese and German. Both now come from the same place the site uses, so a harmony called one thing on the page is called the same thing in Discord.
- **Bold text on cards rendered too thin in Japanese, Korean and Chinese.** Headings and dye names that were meant to stand out were being drawn at the lightest weight instead, so they blended into the rest of the card. Latin text was never affected.

## [5.2.0] - 2026-09-03

### ✨ New

- `/harmony` has two more types to pick from: **Compound** and **Shades**. The web app has always offered them; now the bot does too.

### 🐛 Fixes

- `/harmony` picks the same dyes the website's Harmony Explorer does. The two had been working from different color math, so asking for the same harmony on the same dye in both places could give you two different sets of dyes — most noticeably on pale or near-gray dyes, where `/harmony analogous` on Snow White answered Neon Green and Kobold Brown while the site showed Pure White and Pearl White. One answer now, in both places.
- The picture that shows up when you paste a harmony link into Discord matches the page the link opens. It had been choosing its dyes a third way of its own.
- Filters on `/harmony` now pick the closest dye you are *allowed* to have, rather than the closest one to a dye that was filtered out.

## [5.1.3] - 2026-09-02

### 🐛 Fixes

- An image that arrives empty now says the file could not be read, instead of a generic "processing failed" message.
- 4K and ultrawide screenshots were being refused by `/extractor image` before they were even read — the image service behind it now accepts anything up to 4K. They work now.

## [5.1.2] - 2026-09-02

### 🐛 Fixes

- `/gradient` shows a color chip beside every step again. They had been missing from the list, while the Start and End lines above kept theirs.
- `/harmony` shows a color chip beside the base color, which was the one line in that reply without one.
- `/gradient`'s summary sentence no longer runs off the edge of the picture in Japanese and Korean — it wraps properly instead of losing the last third.
- `/stats` reports the version the bot is actually running. It had been stuck on an old number and disagreed with `/about`.
- Preset pictures with Japanese, Korean or Chinese names no longer show empty boxes where the characters should be. The picture now draws what it can, and the text beside it carries the full name.
- `/preferences set` with several options at once saves all of them. Occasionally one could be quietly dropped while the reply still said it had been saved.
- The preset name autocomplete on `/preset favorite remove` no longer comes up empty for some long-standing users.
- When market data is unavailable, `/budget` says so instead of telling you your own world does not exist.

## [5.1.0] - 2026-08-30

### 🐛 Fixes

- `/preferences set world:` now checks that the world or data center you type actually exists and saves it with its official spelling — an unknown name is refused instead of being saved as typed.
- `/about`, `/manual` and `/changelog` are now rate-limited like every other command (30 uses per minute).

### 🔒 Privacy

- The counters behind those per-command limits no longer leave Cloudflare — they used to be kept by an outside company. Nothing changes in how the limits behave.
- The privacy policy was refreshed: it now lists your preset favorites, the one-time welcome notice, and your saved preference fields, plus the commands to view or delete them.

## [5.0.1] - 2026-08-29

### 🔒 Your character's name stays yours

- `/swatch` no longer shows your character's name or your file's name anywhere — the card and the reply are simply titled "Character swatch". Many exports are named after the character, and some players use their real name, so neither reaches the channel now.

## [5.0.0] - 2026-08-28

### 🎨 Every card redrawn

- Every command's picture was redrawn — sharper, smaller cards that stay readable at Discord's display size, with dye names in your language.
- Pick light or dark cards with `/preferences set theme` (dark is the default).
- Replies are now one line plus a share link under the picture — the card carries everything, so nothing is printed twice.

### ⚠️ Commands that went away

- The deprecated `/language` command is gone — `/preferences set language` replaces it. (`/match`, `/match_image`, `/favorites` and `/collection` had already been retired in 4.0; color matching lives in `/extractor`.)
- `/swatch` no longer takes a color or a grid position — it takes a `.chara` character file now (see below).
- `/budget find` no longer takes a result count — the new ledger always shows the whole picture — and `/extractor image` drops its `vibrancy_boost` switch, which never did anything.
- Share links now key on the game's own dye numbers, so links made with the 4.x bot no longer open; re-share anything you posted earlier.

### 📏 One matching vocabulary

- Every `matching:` option offers the same six methods as the web app — ΔE2000 (the new default), ΔEOK, ΔE76, REDMEAN, RGB DIST and DISTINGUISH % — and every card scores with the method you picked, including `/gradient` and `/harmony`, which used to ignore it.
- Quality bands are calibrated per method, so a "close" match means the same thing on every card.
- The Facewear colors are no longer mixed into the dye list — the dye list is the game's 125 real dyes.

### ♿ New and reworked commands

- `/contrast` measures WCAG contrast between up to four dyes — the letter grades are gone, the ratios speak for themselves.
- `/a11y` is a shorter way to type `/accessibility`, and both now simulate four color-vision lenses.
- `/changelog` — this command — shows the bot's release notes without leaving Discord; `/manual` grew topics for color vision, contrast, matching methods, dye prices and character files.
- `/swatch` takes a `.chara` character file from Anamnesis or Ktisis and matches every color on your character to a dye.
- `/budget` prices by the real Patch 7.5 market groups — one price per Spectrum tier, never an invented per-dye number — and shows the vendor price when that is cheaper than the board.
- `/mixer` mixes in RYB by default, the same as the web app's Mixer, so the same two dyes blend the same way on both surfaces.
- `/harmony` learned the inverted-tetradic type.
- `/about` lists every command by category, the dye count and the bot's version.

### 🖼️ Community presets

- Three new categories — Appearance, Zones, and Raids & Trials; the old catch-all "Community" category is retired.
- Known issue: `/preset submit` and `/preset edit` still speak the old preset format (2–5 dyes, old item numbers) and can be rejected by the updated preset service — fixed in 5.1. Until then, submit and edit presets in the web app; browsing, voting and favorites work as before.

### 🤫 Quieter replies

- `/preferences` replies are private to you — `show`, `set` and `reset` used to post your settings to the channel.
- New users (no saved preferences yet) get a one-time private introduction to 5.0 the first time they use the bot.

### 🌏 Your language, everywhere

- Slash-command descriptions and many option choices show in your Discord language in the command picker (Japanese, German, French, Korean, Chinese).
- Type a dye name in your own language: autocomplete and typed names match English or your language, and suggestions are labeled in your language.
- Seven `/budget` messages that showed raw key names (no world set, a missing preset, and the like) now read as proper sentences.
- Korean and Chinese text on cards was re-checked against every string the bot can draw — no missing characters.

### 🔒 Privacy

- The privacy policy spells out exactly which usage statistics the bot records, and the bot no longer records which server a command was used in — only whether it was a server or a DM.

## [4.7.0] - 2026-07-19

### 🛟 Reliability

- When Discord fails mid-reply, the bot says so instead of leaving you on an endless "Bot is thinking…".
- `/budget` on a world no longer shows the datacenter's cheapest price as your world's price, and during Universalis outages it serves recent prices (marked as stale, at most 15 minutes old) instead of failing.
- `/preset` exact-name lookups find the preset even when many share a prefix, and favorite-preset autocomplete is instant.
- Preset moderation buttons work again, so submitted presets no longer sit unreviewed.
- `/stats` unique-user counts no longer stop at 1,000.

## [4.6.0] - 2026-05-12

### 🧩 The options the web app had

- `/harmony`: choose how many companion dyes (1–3), the matching method, strict matching and no-duplicates.
- `/extractor color` and `/extractor image`: matching method and no-duplicates options.
- `/gradient`: up to 12 steps, four more color-space modes and a sixth matching method.
- `/mixer`: pick the matching method.
- `/accessibility`: compare up to six dyes, with five vision modes.
- `/swatch`: OKLCH-weighted matching.
- `/budget find`: choose how many results (1–20).
- `/preset favorite`: favorite community presets and list them later.
- `/preferences set`: six display toggles (hex, RGB, HSV, LAB, ΔE, acquisition) for the values shown on cards.

## [4.5.0] - 2026-04-29

### 🧹 Patch 7.5 follow-through

- The `/preferences filters set allied_society` toggle is gone — after Patch 7.5's dye consolidation the Allied Society vendors no longer carry dyes, so there was nothing left to filter.
- Korean and Chinese dye names render fully on cards again — the bundled fonts were re-cut to cover every name.

## [4.3.0] - 2026-04-03

### 🎛️ Dye filters

- `/preferences filters set`, `show` and `reset`: nine on/off filters that decide which kinds of dye the matching commands may suggest.

## [4.2.0] - 2026-03-14

### 🪙 Budget prices after the Patch 7.5 consolidation

- `/budget` looks prices up by the consolidated market-board items Patch 7.5 introduced, so dyes that now share one listing get the right price — and the lookup is faster.

## [4.1.1] - 2026-03-01

### 🪙 Budget quick picks

- The `/budget` quick picks are now the 16 Cosmic Exploration dyes and the 4 Cosmic Fortunes dyes, replacing Metallic Silver, Metallic Gold and Pastel Pink.

## [4.1.0] - 2026-02-27

### 🖼️ Palette Extractor

- `/extractor image` no longer suggests the same dye for several palette slots — when a flat image matches one dye over and over, later slots move on to the next-best distinct dye.

## [4.0.1] - 2026-02-09

### 🐛 Fixes

- `/budget` without a home world set now explains what to do instead of showing a broken picture.
- Replies no longer hang when Discord is slow — calls time out and the bot tells you.
- Dye names in your language no longer occasionally come back in someone else's language under heavy use.

## [4.0.0] - 2026-02-05

### 🚀 The v4 bot

- `/extractor` merges `/match` and `/match_image`: `color` finds the closest dyes to a color or dye name, `image` extracts a palette from a picture.
- `/gradient` (formerly `/mixer`) blends between two colors with a choice of color spaces and matching methods.
- `/mixer` is new: blend two dyes with six mixing models, including a paint-like spectral mix.
- `/swatch`: match your character's skin, hair, eyes, highlights, lips, tattoos and face paint to dyes, for all 16 clans.
- `/preferences`: one place for language, blending, matching, result count, clan, gender, world and market settings.
- `/stats`: a public summary plus admin views.
- `/dye info` and `/dye random` draw cards; `/comparison` adds LAB values; `/harmony` gains a `color_space` option.
- Japanese, Chinese and Korean text renders properly on every card.
- `/language` is marked deprecated and points at `/preferences set language`; `/match`, `/match_image`, `/favorites` and `/collection` are no longer offered.
- The bot posts a summary in the announcement channel when a new version ships.

Releases before 4.0 (1.0 – 2.3, December 2025 – January 2026) predate these notes; the technical history is in CHANGELOG.md.
