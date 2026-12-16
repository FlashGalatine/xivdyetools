# What's New — XIV Dye Tools

Product-level release notes for players, covering every surface (web app,
Discord bot, link previews). Newest release first.

<!--
FORMAT CONTRACT — the Discord release-announcement webhook parses this file
with a strict grammar; entries that break it are silently skipped. (The
bot's /changelog command shows its OWN notes, apps/discord-worker/
CHANGELOG-laymans.md, in the same grammar — keep the bot bullets here too;
this file is the product-wide summary.)

  ## [x.y.z] - YYYY-MM-DD
  ### Section Title            (emoji in section titles is welcome)
  - Short, self-contained bullet

Rules:
- Newest entry first.
- Say which surface changed (web app / Discord bot / link previews).
- Bullets must stand alone (they are translated into six languages).
- Push edits to this file as their own small commit — the announcement
  fires on any push to main touching this exact root path, and a focused
  commit keeps the announced release readable.
- The announcement only fires while the bot's GitHub webhook is active. A
  release pushed while it is disabled is not announced; the next push to
  main that touches this file announces the newest entry.

  (This line used to add "the announcement webhook caps payloads at 10 KB",
  which was wrong twice over and would push someone into trimming release
  history for no reason. 10 KB is the PRESET-SUBMISSION endpoint's cap;
  `/webhooks/github` allows 1 MiB. And that cap applies to GitHub's push
  payload, which carries commit metadata only — this file's contents are
  fetched separately from raw.githubusercontent.com, and only the newest
  entry is ever rendered, so the file's own size never enters into it.)
-->

## [5.17.0] - 2026-12-16

### Picking dyes on your phone
- On narrow phones in portrait mode, the web app’s dye palette opens from the bottom. Swipe down on its title or tap the larger close button.
- Turn your phone sideways to see swatches beside search and filters in the web app. Swipe right on the palette title or left on the Options title to close the panel.

### Community Presets
- If you submit a duplicate preset from your phone, the web app closes Options and shows the matching preset. Tap Back once to return to the gallery.
- If you skip a dye slot in `/preset edit`, the Discord bot tells you which slot to fill first and leaves your preset unchanged.

### Swatch Matcher and Palette Extractor
- Links you share from the web app’s Swatch Matcher now keep your latest matching method and result count. Older links with all-numeric hex colors work again.
- When you switch languages in the web app, the name above your reverse match updates right away. The Korean and Chinese hair and skin headings now match the game.
- If you replace or clear an image while it’s loading, the web app’s Palette Extractor won’t bring the old image back.

### Market prices and color matching
- The market API can still find your World or data center when one directory is down. Cached prices keep their original expiration time.
- The Harmony API now reports the distance unit it used to rank dye matches, including on the OKLCH Lightness wheel.

### Privacy and Terms
- The web app’s privacy guide explains how we count link previews when browser analytics are off. We also clarified the wording on account recovery and liability in the translated web app and Discord bot policies.

## [5.16.0] - 2026-12-14

### Easier navigation on phones
- Tap the tool name at the top of the web app to see all ten tools and their descriptions. Longer names wrap to fit your phone.
- Tap the three dots for language, theme, Advanced Settings, What's New and About.

## [5.15.0] - 2026-12-14

### Find dyes faster on a phone
- In the web app, tap Recent to reuse your last five dye picks across tools. Reloading clears the list.
- See swatches sooner with compact controls, larger favorite stars and one Filters button for category and spectrum.
- On taller phone screens, search and dye slots stay in view while you scroll.

## [5.14.3] - 2026-12-14

### Picking dyes on a phone
- On the web app, rotating your phone from portrait to landscape keeps your dye selection in the slot you tapped.
- On phones, the web app opens Options and the Color Palette one at a time. Back or Escape closes the open panel.
- The web app’s tool menu now fits narrow screens, and you can scroll to the last row of dyes without cutting it off.

## [5.14.2] - 2026-12-07

### A corrected Evercold notice in the Swatch Matcher
- The web app’s Swatch Matcher notice wrongly said that Evercold would retire the preset palettes and that the tool’s swatches would be replaced by a color picker. Evercold’s character creator keeps the palettes and adds a full color mode for eye, hair, and skin colors.
- The Evercold notice in the web app’s Swatch Matcher now says, in all six languages, that some palette previews may change and that the tool’s swatches show the current game.
- The web app’s Swatch Matcher now shows its Evercold notice on the Highlights sheet as well as the Eye, Hair, and Skin sheets, because highlights can also use Evercold’s new full color mode.
- The Swatch Matcher guide now says that Evercold keeps the palettes and adds a full color mode, and that lip color and face paint stay palette-only and gain new colors.

## [5.14.1] - 2026-11-22

### Finding and sharing presets
- In the web app, you can search official presets by their translated names, even offline. Alphabetical sorting now carries across pages, and switching languages updates your search.
- Saved presets in the web app now tell you when a preset is unavailable to the public. If it becomes public again, it reappears in Saved.
- If you submit a dye combination that already exists, the web app opens the matching preset when you have access to it.
- If you delete a preset or remove its preview image, XIV Dye Tools now retries automatically if the image removal is interrupted.

### Editing presets in Discord
- Type part of a preset name in `/preset edit` to search all your presets, even if you have more than 25. You can edit a pending preset or resubmit a rejected one. Only you can see the bot’s reply.
- The Discord bot now tells you whether another preset already uses your dyes or your preset changed while you were editing it.

### Picking dyes and checking prices
- The Swatch Matcher notice now shows Evercold’s confirmed release date of **February 23, 2027**, in all six languages. The Swatch Matcher guide has the date too.
- On phones, canceling the web app’s Color Palette returns keyboard focus to the dye slot that opened it. Dye Comparison confirms a random pick only when it fills a slot.
- Market price lookups can still return a price when it can’t be saved for reuse. Market and character lookups recover from temporary storage problems.
- Shared XIV Dye Tools links can still show their preview cards on Discord and X when a saved copy of the image can’t be read or updated.

### Sign-in and privacy
- The web app clears temporary sign-in details when you return from Discord or XIVAuth. The Privacy Guide now explains in all six languages how to finish resetting Glamour edits if item names were unavailable during the first reset.

## [5.14.0] - 2026-11-16
### 👆 Tap a slot to pick its dye
- Web app: tap an empty slot or card in a tool to open the Color Palette and fill it with the next dye you pick. Tap a filled slot to replace its dye.
- Web app: the Color Palette marks every dye the tool is using with a ring and a check mark, and highlights the dye in the slot you're filling.
- Web app: in the Dye Mixer, Gradient Builder, Dye Comparison and Accessibility Checker, the Color Palette shows one button per slot and says which slot you're filling, for example "Choosing dye 2 of 4".
- Web app: in the Dye Mixer, Gradient Builder, Dye Comparison and Accessibility Checker, tapping a marked dye in the Color Palette removes it when no slot is selected.
- Web app: on phones, the Color Palette closes by itself after a pick when a slot tap opened it. Opened with the round palette button, it stays open.
- Web app: Dye Comparison and the Accessibility Checker show an "Add Dye" tile after your dyes until all four slots are full.
- Web app: the Dye Mixer no longer takes the same dye twice. A saved or shared pair with the same dye in both slots loads with only the first slot filled.

### 📋 Glamour Reader: a shorter list for social media
- Web app: the Glamour Reader's list sheet has a new Abridged switch. It gives a short version for a post, with one Obtained line per piece and one Dyes line when the piece is wearing a dye.
- Web app: in the Glamour Reader, Copy list and Save .md follow the Abridged switch, and the app remembers your choice on this device.
- Web app: every piece in the Glamour Reader's list sheet has its own switch, so you can leave pieces out of the copied or saved list until you reload.

### 🖥️ Smaller windows and phones
- Web app: dye card menus stay on screen in smaller windows and on phones, so every option can be clicked.
- Web app: with Options and the Color Palette both open, the Dye Mixer and Gradient Builder no longer scroll sideways, and the Dye Mixer's grid of 30 blends stays whole.
- Web app: in smaller windows, Harmony Explorer dye markers shrink with the color wheel, Dye Comparison's "What actually differs" values stay readable, and the Swatch Matcher grid gets more room.
- Web app: in the Swatch Matcher, a swatch chosen with the keyboard stays in view, and closing a side panel keeps your result in view.

### 🎨 Light and Dark themes
- Web app: hover highlights and the glow around the Dye Mixer's result now use your theme's red instead of gold, in both Light and Dark.
- Web app: in the Light theme, the Color Palette's Apply button and selected filters now have white text on red, which is easier to read.

### 🔗 Link previews and links
- Link previews: Chinese cards now show Simplified Chinese character shapes, and Japanese cards show Japanese ones.
- Web app and Discord bot: the X link in the About window and in `/about` now goes to @FlashGalatine, the account's new name.

### ⚙️ Behind the scenes
- Web app: the app is about 65 KB lighter to load.
- Web app and Discord bot: the Palette Extractor and `/extractor` build a palette from an image faster, with the same results.
- Behind the scenes: updated moderation tools for community presets.

## [5.13.0] - 2026-11-02
### 🖥️ Smaller windows and easier scrolling
- Web app: the main scrollbar sits against the edge of the content area, long tool pages scroll all the way down on desktop and mobile, and the Dye Mixer shows one main scrollbar.
- Web app: the Color Palette's stray sideways scrollbar is gone, and full dye names show on hover. Near the top of the panel, a name opens below its dye.
- Web app: with Options and the Color Palette both open in a smaller window, the Swatch Matcher, Harmony Explorer, Dye Comparison and Accessibility Checker no longer lose their left side. In tight windows some text can still shorten, dye card menus can run past the left edge, and some sideways scrolling remains. Closing a side panel makes more room.
- Web app: in the Swatch Matcher, matches move under the grid when there's no room beside it, and in a desktop window picking a swatch or a dye scrolls to its results. Phones can now reach the grid's first column.

### 🌐 Dye names and translations
- Web app, Discord bot and link previews: German and French dye names now match the game, for example Schneeweiß. Search by the in-game name, because the older full German names no longer match.
- Web app and Discord bot: 65 more gear pieces show Korean names in the Glamour Reader and `/glamour`.
- Discord bot: clan suggestions follow your language, and `/swatch` slot and order choices and preset sort choices follow your Discord app's language.
- Link previews: default Harmony cards say ten harmony types in all six languages.

### 🎨 Color tools
- Web app: changing language keeps Swatch Matcher matches and sharing ready to use, and saved display settings apply to the first Accessibility Checker and Dye Comparison results.
- Web app: newly selected Dye Comparison dyes and changed Gradient Builder steps load their prices when prices are on, and the Gradient Builder asks for a Start dye before its End dye.
- Web app: exported match distances name the selected matching method and keep small differences visible.
- Discord bot: `/harmony` shows every result's distance using your selected matching method, and `/swatch` keeps left and right eyes separate when their colors differ.

### 🗂️ Presets and character files
- Web app: preset vote checks stay fresh after voting or changing accounts, and edited presets refresh the Mine view.
- Web app: replacing or clearing a character closes its export sheet, and long file names and character labels keep emoji intact.
- Web app: new character-color saves in the Swatch Matcher use a generic name in your language. Older saves keep their names.
- Discord bot: `/preset favorite list` keeps your saved order and fits long names, and tells unavailable presets apart from a temporary problem.
- Discord bot: `/glamour` keeps long item notes within Discord's limit, tries a short message if its card can't be delivered, and can be used 5 times a minute.

### 🔒 Sign-in and privacy
- Web app: signing in with an XIVAuth account that has a verified character now gives you that character's name instead of "XIVAuth User". That name then replaces the author name on the presets under that account, unless a ban is active.
- Web app: if XIVAuth can't return your characters when you sign in, the name already on your account stays and goes on the presets under that account, unless a ban is active. A new account then gets the "XIVAuth User" name until a later sign-in finds a verified character.
- Discord bot: all six languages of the privacy policy now explain that each web app sign-in replaces the author name on the presets under that account, unless a ban is active.
- Web app: all six privacy guides explain local saves and deletion, vote checks and kept pre-edit versions more precisely.
- Discord bot: all six privacy policies explain the clan, gender and tool label shown on character cards, and when a pre-edit version is kept.
- Behind the scenes: stronger login and abuse protection across the site and bots.

## [5.12.0] - 2026-10-26
### 🗂️ A new character-file reader
- Web app and Discord bot: a character file that only holds gear, with no appearance colors, now opens in the Glamour Reader and with `/glamour`.
- Web app and Discord bot: a lip color the file has switched off no longer shows, and the lip is blended over the skin only when the file's extra colors are on.
- Web app and Discord bot: when a file doesn't say whether highlights, face paint or lip color are switched on, the color is shown or noted but never matched to a dye or saved.
- Web app and Discord bot: a color, a piece of gear or a dye value the file holds but the reader can't use is flagged, and a dye value that isn't a dye is no longer shown as undyed.
- Web app and Discord bot: a damaged character file (a repeated field, an unusually large number or a very deeply nested one) is now turned away as unreadable.
- Web app: a character file that can't be read now gets a plain message.
- Web app: About now links the open-source license of the character file reader.

## [5.11.3] - 2026-10-20
### 👗 Shorter Acquisition lines
- Web app and Discord bot: older tomestone gear lists its direct Poetics purchase without repeating the exchange that also requires the base item.

## [5.11.2] - 2026-10-16
### 🗂️ Character files: clearer checks
- Web app and Discord bot: only .chara files are read. A pose file, an image or anything else is turned away right away with a message saying so.
- Web app and Discord bot: character files can be up to 8 KB, and normal exports are under 3 KB. If you attached an image to a character in Anamnesis, save the character again without the image.
- Web app: a damaged character file gets a short error naming the broken field instead of a long or confusing one.

## [5.11.1] - 2026-10-12
### 👗 Glamour Reader and /glamour
- Web app and Discord bot: 803 more pieces have an Acquisition line, each checked against the official Online Store, the quest's own rewards or a second independent source, mostly official Lodestone pages (15 follow a set-mate or were decided by hand). Seasonal gear names its event and the year it was first offered, such as "Valentione's Day (2026)".
- Web app and Discord bot: a piece is named by a look-alike you can still get when the lowest-numbered item with that look has no known source, so more Acquisition lines are filled. Retired tomestone accessories show their Augmented versions, and Housemaid's gear shows Loyal Housemaid's; a twin that takes dyes still comes first.
- Web app and Discord bot: the copy-ready glamour list leaves out pieces that show nothing, like The Emperor's New items, but keeps the Gloves, and the Robe unless your character is female.
- Web app and Discord bot: the list writes an Off Hand line only for a shield or a secondary tool. The Glamour Reader and the /glamour card still show every piece you wear.
- Web app: a Monk's fists, a Bard's quiver, a Red Mage's focus or a crafting tool's second model is no longer listed twice in the copy-ready list.
- Web app: Acquisition lines you rewrote in the export sheet keep applying. If the piece now has a known source, the sheet offers it once.
### 📜 Privacy and Terms, every language
- Web app and Discord bot: the Privacy and Terms documents pointed to a Discord invite that had expired. Every language now links the current invite, so deletion and appeal requests reach us again.
- Web app: the Privacy Guide now says how saved work can be deleted today. Clear Saved Palettes removes all saved palettes at once; saved Budget swaps and Swatch Matcher character colors can only be cleared from your browser's site data.
- Discord bot: the Privacy Policy describes the first-run flag as it works. It is set the first time you run a command, whether or not you see the welcome notice.

## [5.11.0] - 2026-10-09
### ⚙️ Web app: settings and tools you can rely on
- Web app: the Swatch Matcher keeps the palette you picked, saved dye filters work as soon as a tool opens, and settings from a shared link no longer snap back.
- Web app: changing the language keeps your results, the Options sidebar always shows the current settings, and switching themes keeps your place.
- Web app: shortcuts pause while a menu is open, Escape closes just the top thing, and tool shortcuts work on French (AZERTY) keyboards.
- Web app: Budget always loads market prices (the Privacy Guide now says so), keeps your latest search, and shows RGB, HSV and LAB on its target card.
- Web app: Chinese and Korean servers get market prices, and the tools say so when the market board can't be reached.
- Web app: saved presets are no longer wrongly marked "Removed by its author", a failed vote or delete says so, and Manage Collections updates right away.
- Web app: a custom color's card menu offers only what works with a custom color.
### 👗 Glamour Reader and /glamour
- Web app and Discord bot: 379 more pieces have an Acquisition line, and gear that only came from a coffer now names the quest, vendor or activity where you get it.
- Web app and Discord bot: retired Dated, Aetherial and Deepmist gear is named by a look-alike you can still get. When none exists, the Glamour Reader keeps the piece's name and says it is retired.
- Web app: facewear shows where to get its unlock item, which covers every color of the style.
- Discord bot: `/glamour` cards name items and your character's clan in Korean, Chinese and Japanese, with Japanese letterforms for kanji.
- Discord bot: `/manual` explains every verdict a `/glamour` card can show, and Brio character files work alongside Anamnesis and Ktisis.
### 🤖 Discord bot
- Discord bot: colors typed as six digits, like `000000`, work everywhere, and `/gradient` and `/mixer` find a dye for every step when you filter dyes out.
- Discord bot: `/contrast` and `/compare` show the same ratio for the same two dyes and never round a failing ratio up; German and French use decimal commas.
- Discord bot: `/preset submit` and `/preset edit` name the dye you picked twice, and a hiccup while saving no longer wipes your preferences or favorite presets.
- Discord bot: more replies in your language, from `/gradient`'s start and end dyes to a `/swatch` slot your file doesn't have and a file the bot can't read.
- Discord bot: `/extractor` shows only the colors a picture really has, and if `/budget` can't find your world, only you see the message.
### 🎨 Colors, names and link previews
- Web app and Discord bot: gradients and mixes from a grey dye or grey hex code stay true to the other color instead of passing through purple or pink.
- Web app: facewear and character-creation color names match the game in every language.
- Link previews: shared Gradient Builder and Palette Extractor links preview what the page shows, and a color you named yourself comes back by name.
### 📜 Policies
- Web app and Discord bot: the privacy policies give a fixed date: moderation posts made after 2026-10-05 never show your Discord user ID. The Terms list all ten tools in every language.

## [5.10.5] - 2026-10-05
### 🌏 Race and clan names in Korean and Chinese
- Web app and link previews: Korean race and clan names now match the game's Korean client, for example 휴런 for Hyur and 중원 부족 for Midlander.
- Web app and link previews: four Chinese clan names now match the game's Chinese client: Helions, The Lost, Rava and Veena.
- Discord bot: when a `/glamour` card names the race a piece is made for, Korean now uses the game's own race names, for example 로스가르 for Hrothgar.

## [5.10.4] - 2026-10-04
### 📜 Privacy Guide: community presets and deleting your data
- Web app: the Privacy Guide has a new section on community presets. It lists what we keep when you sign in to share presets, and for how long.
- Web app: that includes daily-limit counts, moderation records and the posts our moderators see in our Discord server. New posts there don't show your Discord user ID.
- Web app: a new section explains how to delete your data. Delete a preset or a vote yourself, or ask us privately by email or Discord DM. We handle requests within 30 days.
- Web app: the guide is updated in all six languages. Find it under About.

## [5.10.3] - 2026-10-04
### 📜 Discord bot Privacy Policy updated
- Discord bot: the Privacy Policy now covers moderation records. If a moderator bans someone from community presets, a ban record and a moderation log are kept, and the policy says what they hold.
- Discord bot: a lifted ban's name and reason are cleared at once and the record is deleted 90 days later. Ban log entries are kept for 12 months.
- Discord bot: presets that need review are posted to a private moderation channel in our Discord server, and published presets to a private log channel. New posts don't show your Discord user ID, and a deletion request removes the posts about you.
- Discord bot: the policy now says which name is shown on your presets: your Discord display name, or your verified character's name if you signed in on the web app with XIVAuth. The policy is updated in all six languages.
### 🛡️ Moderation
- Discord bot: moderators' approve, reject and revert buttons now act only on the version of a preset they saw. A preset that changed since then is shown again for review.

## [5.10.2] - 2026-10-04
### 📜 Privacy Guide and Terms of Service corrected
- Web app: a preview image you attach to a community preset is uploaded and shown once a moderator approves it. The Privacy Guide now says so. Images in the color tools still never leave your device.
- Web app: signing in with XIVAuth keeps your verified character's name as your author name, and a linked Discord ID if you have one. The sign-in note no longer says "No character data".
- Web app: the Privacy Guide now describes "Reset Settings" correctly and lists the example links community presets can carry. Both documents are updated in all six languages.
### 🪞 Glamour Reader
- Web app: the character-file card now says what the Glamour Reader sends to name your gear: the equipment model numbers and the facewear ID, nothing else.
### 🤖 Discord bot
- /preferences reset now also clears a language or home world saved by older versions of the bot, so a setting you reset no longer comes back.
### 🔒 Behind the scenes
- Web app and Discord bot: security and privacy improvements from our latest review.

## [5.10.1] - 2026-09-28
### 📜 Privacy Policy and Terms of Service updated
- Web app and Discord bot: the Privacy Policy and Terms of Service now cover the Glamour Reader and the `/glamour` command. They were written before both arrived.
- Nothing about how your data is handled has changed. The documents now describe what the tools already did.
- To name your gear, the tools send only the equipment model numbers and the facewear id from your character file. Those numbers are looked up in XIVAPI, a community game-data service.
- Your character file itself is never uploaded by the web app, and the Discord bot reads it in memory and discards it. Your character's name is never sent or stored.
- Web app: Acquisition lines you rewrite in the Glamour Reader are saved on your own device. "Reset all" in the Glamour list deletes them.
- Discord bot: the Terms of Service now list the newer commands, including `/swatch` and `/glamour`.
- Both documents are updated in all six languages. In the web app, find them under About.

## [5.10.0] - 2026-09-27
### 👗 New in the web app: the Glamour Reader
- Web app: drop in a character file and read it as a glamour: every piece, its dyes, and whether the game lets you wear it that way. It's the tenth tool (press 0).
- Web app: pieces that look identical, like Dated Hempen Coif and Hempen Coif, are named as the one you can actually wear and dye. Tap +N to pick another.
- Web app: Copy list and Export .md open a preview with an "Acquisition:" line filled in for each piece, in the GPOSERS submission format. Edit any line first; your edits are remembered on this device.
- Web app: the list of dyes on your glamour moved from the Swatch Matcher to the Glamour Reader. A file loaded in one tool is already in the other.
- Link previews: a shared Glamour Reader link shows its own preview card, and the site's preview card shows all ten tools.
- Link previews: the one-line description on a tool's preview card now wraps onto a second line instead of being cut off at the card's edge.
- Discord bot: new `/glamour` command. Attach a character file and the bot lists the glamour: each dyed piece, its dyes, whether it can be worn, and the whole outfit in the GPOSERS format.

## [5.9.3] - 2026-09-27
### 📂 Your character file stays loaded
- Web app: the Swatch Matcher keeps your character file when you go to another tool and come back, or switch the app's language. It stays until you press SWAP, reload the page or close the tab.
- Web app: the Tribe & Gender selectors unlock once the file is gone. They used to stay locked after you left the Swatch Matcher or reloaded, until you loaded a file and pressed SWAP.
- Your file is still read only on your own device, and it is never saved in your browser.

## [5.9.2] - 2026-09-21
### 🔤 One spelling of "color" everywhere
- Web app and Discord bot: the English text now spells things the American way throughout — "color" rather than "colour", "behavior" rather than "behaviour". Both surfaces used to mix the two spellings from one screen to the next.
- Dye names are untouched: Ash Grey, Goobbue Grey, Slate Grey and Charcoal Grey keep the spelling the game gives them.
- The other five languages are unaffected, and nothing changed what it does — only how the English words are spelled.

### 🏷️ The presets tool is called Community Presets
- Web app: the tool is now titled **Community Presets**, the name the guides and the Discord bot already used. It had been showing "Preset Palettes" in the app only.
- Renamed in all six languages, using the same wording the bot already uses.
- Nothing about the tool changed — only its name.

## [5.9.1] - 2026-09-20
### 🧒 Lalafell character files can be read at last
- Web app: the Swatch Matcher now accepts a Lalafell `.chara` file. Dropping one always used to fail straight away with "unrecognised value 'Lalafel'" — the file writes that race name with one L at the end, and the tool was only looking for the spelling with two. This never worked before now.
- Discord bot: the same file attached to `/swatch` returns a card instead of that error.
- Your file is still read on your own device in the web app.

### 🎨 Two colors that were read off the wrong sheet
- Web app and Discord bot: a Hrothgar character file that leaves the race out could show a fur-pattern number as a lip color. The tools now work the clan out from the file and read the right sheet.
- Web app and Discord bot: an Au Ra's limbal ring was sometimes labeled and matched as a tattoo. It is matched as a limbal ring now.
- Character files name both a race and a clan, and the two could disagree. The clan is the one the tools trust from now on, so a file with an odd or missing race name still opens.

## [5.9.0] - 2026-09-20
### 🌐 More of XIV Dye Tools in your language
- Web app: the Privacy Policy and Terms of Service can now be read in Japanese, German, French, Korean and Chinese. The links in About open the version for the language you chose; the English text remains the official one.
- Discord bot: its Privacy Policy and Terms of Service are available in the same five languages, linked from the top of the English pages.
- Discord bot: every option and sub-command in the command menu now shows its hint in your Discord language. Before, only each command's one-line summary was translated and the 137 hints underneath stayed in English.
- Discord bot: the topic list in `/manual topic` is translated, and `/about` no longer shows an English sentence under a translated heading.

### 🔎 Find a dye without its special letters
- Discord bot: typing `schneeweiss` now finds Schneeweiß and `creme` finds crème. About a third of the German and French dye names used to need the accent or the ß typed exactly. Japanese names typed in half-width characters are found too.
- Developers: the public dye search at data.xivdyetools.app matches the same way, so a search may return more dyes than before.

### 🗣️ The game's own words, one name for each thing
- Web app and Discord bot: the Market Board is now called what the game calls it in each language: "tableau des ventes" in French, 장터 in Korean and 市场布告板 in Chinese. The web app used two or three different names for it, and one Chinese label was a typo.
- Web app and Discord bot: Korean and Chinese say "server" (서버, 服务器) where those versions of the game do, and Chinese calls a Data Center 大区.
- Web app: the menu uses the tools' proper names, Swatch Matcher and Harmony Explorer, in every language. It still said "Character Matcher" and "Color Harmony Explorer".
- Web app, Discord bot and link previews: "glamour" is now the word each version of the game uses: Projektion in German, mirage in French, 코디 in Korean, ミラプリ in Japanese and 幻化 in Chinese. The old Korean and Japanese words meant something quite different in everyday speech.
- Link previews: the Swatch Matcher and Harmony Explorer cards show those names in all six languages, and the Budget card names the Market Board in French and Korean too.
- Web app: the Privacy Policy now sends you to Advanced Settings, the real name of the panel behind the gear icon, to reset settings or switch analytics on or off.
- Web app: a tool has the same name on its own page and in the "send to…" menu on a dye card, and the settings panel uses the same labels as the tools.
- Discord bot: a French preset with no votes reads "0 vote" instead of "0 votes".
- Web app: German speaks to you as "du" everywhere. About fifty older messages in the tutorial, presets and error texts still said "Sie".
- Web app: the Dye Mixer's two paint models have proper names in Chinese and German, and the English mixing-mode picker reads "Spectral - Realistic Paint" with its missing space restored.
- Discord bot: the "nearest dye" label reads the same on every card in every language. In French it still said "found".

### 📜 Terms of Service
- Web app and Discord bot: one sentence in each Terms of Service was reworded so it can only be read one way. The line about consumer-protection rights now says plainly that it means the law of the place where you live. Nothing you agreed to changed.

### 🪶 What's New stays light
- Web app: the What's New window shows the newest twenty or so releases and links to the older ones on GitHub, so it no longer grows with every release.

## [5.8.1] - 2026-09-18
### 📖 Discord bot: /manual catches up with 5.0
- Discord bot: `/manual` now lists every command. `/comparison`, `/contrast`, `/accessibility` (and its short name `/a11y`), `/budget`, `/preset`, `/changelog` and `/stats` were missing from it.
- Discord bot: the 📸 Image Matching Tips topic now describes `/extractor image` instead of `/match_image`, a command removed in 5.0, with the right numbers: 3 to 10 colors, images up to 10 MB, BMP accepted.
- Discord bot: the help for `/swatch` explains attaching a `.chara` file instead of the old pick-by-number grid, and the help for `/harmony`, `/gradient`, `/mixer` and `/preferences` matches what those commands do today.
- Discord bot: all of this is corrected in every one of the bot's six languages.

## [5.8.0] - 2026-09-17
### 🔗 Share a palette from the Palette Extractor
- Web app: the Palette Extractor's Share button is back, beside Export. The link carries the colors on the bar (up to five, in order) and your matching method — not your picture and not hand-picked colors — and whoever opens it sees the same colors as equal bands, matched to dyes with the same method (their own dye filters still apply). Links pasted into Discord show a preview card again.

### 🔙 Back behaves in Presets, and prices show on a preset
- Web app: pressing Back from a preset returns you to the list you were on — same tab, same search, no reload — instead of rebuilding the Presets tool.
- Web app: with "Show prices" on, a preset's dyes show the current market price (lowest listing and where) rather than only the vendor cost; the prices were being fetched but never displayed.
- Web app: "Submit to Community" from Make a palette shows an error if the form fails to load instead of doing nothing; right-clicking the Palette Extractor's zoom view no longer picks a color; importing collections skips a broken record instead of stopping; editing a preset can no longer silently shorten its dye list; add-to-collection menus stay on screen near the window edge; a vote no longer flips back when a slow server check lands after you clicked.

### 👁️ Discord bot: left and right eyes told apart, and a sturdier /manual
- Discord bot: `/swatch` labels the eye rows EYES·L and EYES·R when your character's eyes differ (EYES·LR when they match), including off-grid colors, where both rows used to read the same "EYES · OFF GRID".
- Discord bot: `/manual` Spectrum & Prices shows a brief "thinking…" and then the answer, instead of occasionally failing with "The application did not respond" when the bot had to look up your world's region from scratch.
- Discord bot: `/preset submit` and `/preset edit` flag a too-short or too-long name or description in the command box before sending, instead of returning an error afterwards.

## [5.7.0] - 2026-09-16
### 📋 Copy your glamour list, or save it as a file
- Web app: two new buttons in "Dyes on this glamour" — **Copy list** and **Export .md** — write your outfit in the format glamour showcases such as GPOSERS ask for: a bold slot name, the piece, a "Dye 1" / "Dye 2" line for each dye it is actually wearing, and an "Acquisition:" line left blank for you to fill in.
- Web app: Copy keeps the bold — paste into Word, Google Docs or Discord and the slot names come through as real bold text, not asterisks. Editors that only take plain text get the same lines without formatting marks. Export .md saves the list as a Markdown file.
- Web app: only what you are wearing is listed, in the template's own order (Main Hand through Feet, then Earrings, Necklace, Bracelets, Right Ring, Left Ring and Facewear). Empty slots and undyed channels are left out, so there is nothing to delete before you submit. A dye the app does not know is written by its number, and a piece with no item name keeps its slot with the name left empty. Neither the copied text nor the saved file includes your character's name.
- Web app: the list is the whole outfit whichever view you are in, and the buttons switch on once item names have arrived. If names cannot be fetched they still work, because your slots and dyes come from the file itself.

### 📜 Terms of Service, and both policies one tap away
- Web app: the site now has a Terms of Service, covering community preset submissions and sign-in, and About has a new **Policies** row linking to it and to the Privacy Policy. The Privacy Policy was corrected in five places so it describes exactly what the app does today; the bot's policy gained the same clarity about its operational logs.

## [5.6.0] - 2026-09-06
### 🔗 Look a glamour piece up anywhere, straight from the list
- Web app: click a piece's icon or its name in "Dyes on this glamour" and a menu opens with five places to look it up — Mirapri, GarlandTools, Teamcraft, GamerEscape, and the Lodestone.
- Web app: the Lodestone entry opens into its five regions — North America, Europe, Japan, Germany and France — and each searches in that region's own language.
- Web app: the small piece icons in the Dyes view open the same menu, which is the only way to reach the item from that view. The icon and the name are both proper buttons, so you can tab to one and press Enter.
- Web app: pieces the game gives no item for (NPC outfits and props) have no menu, because there is nothing to look up.
- Web app: facewear offers only the name-based sites and looks up the untinted name first. GamerEscape opens the matching "The Faces We Wear" unlock item so you get facewear details instead of similarly named headgear. If the lookup fails, the menu says so instead of offering a dead link.
- Web app: use the arrow keys to choose a site or Lodestone region, Escape to go back, and Tab to continue through the tool. Facewear menus keep your place while names load, and switching tools or replacing the list cancels any menu still loading.
- Web app: Eorzea Collection is deliberately not in the list. It numbers its items its own way, so the game's number for a piece opens a *different* item there instead of failing visibly — the worst way for a link to be wrong. Only Eorzea Collection can supply the matching numbers, so adding it back needs their say-so.

## [5.5.0] - 2026-09-05
### 🖼️ Palette Extractor: one column, all three answers
- Web app: a color bar now sits right under your image — one segment per extracted color, as wide as its share of the picture, with the percentage on it. Tap a segment and its dye card lights up below.
- Web app: the loupe stays where you put it. Click or tap the image and it parks there showing the color it read and the closest dye's name; drag it to hunt for the exact pixel.
- Web app: add your own picks with the `+` tile at the end of the bar. Picks join as fixed-width numbered blocks after a small gap (never a percentage — they are not part of the image share), each gets its own card, **Clear picks** removes them all, and you can hold up to six. The count reads "6 + 2", never "8 of 6".
- Web app: the "Auto-extract" button is gone — the palette is pulled the moment an image loads and again quietly whenever you change the color count, matching method or dye filters, with your picks kept.
- Web app: nothing is drawn over your image any more (the numbered circles and red crosshair are gone); dye filters now apply to the extracted colors too; vibrancy boost finally changes the order; changing the matching method no longer reshuffles the palette; and the color count and vibrancy settings no longer go stale after a Reset or Restore backup.
- Web app: a color never silently drops off the bar when the filters run out of unique dyes, a replacement picture starts clean, tapping + twice focuses the pick you already have, and a picture the browser cannot open says so.
- Web app: the site no longer asks your browser what cameras you have on every visit, and now tells it that it wants no camera access at all. Taking a photo on your phone is unchanged and goes through your own camera app, which takes a better picture than the old built-in preview did.

## [5.4.0] - 2026-09-05
### 🎨 Choose your color wheel in the Harmony Explorer
- Web app: a new **Color wheel** setting in Harmony's options lets you pick which wheel the harmony angles are measured on: RGB (the screen wheel, unchanged default), RYB (the painter's wheel, where red's complement is green), Munsell (the perceptual wheel behind Japan's JIS color standard), OKLCH hue (perceptually even spacing) or OKLCH lightness (keeps every partner at the base dye's brightness).
- Web app: the ring repaints for the wheel you pick and the harmony dots sit on it, so what you see matches the dyes suggested. Share links always carry the wheel, so a link you send opens on the wheel you made it with — even if the person opening it had a different one selected.
- Web app: swapping a dye by hand pins it to that slot, and those pins now clear when you change the wheel — a slot points at a different color on a different wheel.
- Discord bot: `/harmony` gains a `wheel` option with the same five choices; the card names the wheel when it is not the default, and the embed title is now a link that opens the web app on the same wheel.
- Link previews: a shared harmony link previews with the wheel it was made on, and the preview's footer prints a short wheel tag beside the matching method — including on the wide Twitter/X preview, which has no room for the full name.
- Nothing changes unless you choose a wheel — the default is exactly what the tools did before.

## [5.3.0] - 2026-09-04

### ⚙️ Settings stopped stacking on top of each other

- Web app: on a phone, the gear in the top-right opened Advanced Settings *and* the tool's own Options at the same time, one printed straight through the other. Harmony Type and Matching Mode ran across the Reset and Backup rows, so neither panel could be read and both were awkward to tap. The gear now opens Advanced Settings and nothing else.
- Web app: the tool's Options panel has its own button in the bottom-left corner, opposite the Color Palette button — so each panel opens from its own side of the screen. On a phone Options slides in from the left over the tool; on a desktop it is the same column as before, and the new button is how you bring it back after closing it.
- Web app: every pop-up in the app — the welcome box, Advanced Settings, the theme and language pickers — was being drawn *underneath* the toolbar and the two corner buttons. On a phone the Color Palette button sat on top of the welcome box's "Get started" button and ate taps aimed at it, so the button looked broken. Pop-ups now sit above everything else.
- Web app: notification messages appear along the bottom of the screen, the same strip as the corner buttons, and were being drawn behind them. They are now on top.

### 📋 What's New was opening on the wrong release

- Web app: the What's New window opened on the August 16 notes for everyone, whatever version you were actually running. Seven releases' worth of notes had been written but never shown to anyone, and three more releases had never been written down at all. The window now lists every release, newest first.

## [5.2.0] - 2026-09-04

### 🎨 The color mixing actually mixes now

- Discord bot: `spectral` mixes and gradients came out almost black. A blue-to-yellow `/gradient` rendered nine near-black steps out of eleven, and even white mixed with black came back nearly black instead of a mid gray. The mode is meant to imitate real paint pigments, and now it does — blue and yellow make a green. The web app was always correct here; the two now match exactly.
- Web app: the Mixer's RYB mode promised "Blue + Yellow = Olive" and now genuinely makes green. It had been running on a paint model that could not mix reliably — mixing a dye *with itself* failed to return that same dye for more than half of all dyes. Both problems are gone.
- Everywhere: the web app and the Discord bot had quietly been using two different recipes for RYB mixing, so the same two dyes could give you one color on the site and another in Discord. There is one recipe now.

### 🔗 Shared links

- Link previews: sharing a Mixer link always previewed it in one fixed mode, whichever of the six you had actually picked — including the Mixer's own default. Whoever you sent it to saw a different color from the one on your screen. The preview now uses your mode.
- Link previews: the dye a Mixer preview named was chosen by a different measurement than the one printed beside it, so it could disagree with the page the link opens — on about half of all mixes for some settings. It now names the dye your chosen method actually picks.

### 📏 Matching

- Everywhere: the OKLAB matching option was measuring on a scale that under-weighted how colorful two dyes are next to how light or dark they are. Roughly one search in four now returns a different, closer dye. It is also relabelled `ΔEOK2`, the precise name of the formula. The default matching method is unchanged, so this only affects you if you chose OKLAB yourself.
- Web app: the Matching Algorithm setting now says that your choice changes *which dye you get*, not just the score shown beside it — measured against the default, the alternatives return a different closest dye between a quarter and nearly half of the time, and nothing on the page said so.
- Web app: the Triadic, Tetradic and Square harmony descriptions stopped promising "vibrant, balanced palettes", "rich combinations" and "dynamic variety". There is no evidence behind those claims for these three schemes, so they now describe the shape they make on the color wheel. Analogous and Monochromatic keep their wording — research does back those two.

<!--
BACKFILL, ARCHIVE ONLY — this block will never be announced, and that is
intended. The webhook renders parseAll(content)[0], i.e. only the newest entry,
and 5.2.0/5.3.0 above it are already memoised under KV `announced:v:<version>`.
[5.1.1] exists so the product-level history has no hole for the 2026-09-03
merges (#158–#163), which shipped with no announcement at the
time. Do not "fix" it by moving it to the top: that would re-announce work
players received in early September as though it were new.
-->

## [5.1.1] - 2026-09-03

### 🎨 Harmony gives one answer, wherever you ask

- Everywhere: `/harmony` in the Discord bot and the website's Harmony Explorer had been working from different color math, so the same dye and the same harmony type could hand you two different sets of dyes depending on where you asked. It showed up most on pale and near-gray dyes — `/harmony analogous` on Snow White answered Neon Green and Kobold Brown while the site showed Pure White and Pearl White. One answer now, in both places, and the site's results are the ones that stayed.
- Link previews: the picture that unfurls when you paste a harmony link into Discord had been choosing its dyes a third way of its own. It matches the page the link opens now.
- Everywhere: filters on Harmony pick the closest dye you are *allowed* to have. They used to find the closest dye overall and then, if it was filtered out, look for something near *that* — which is not the same thing, and could land further from the color you asked for than it needed to.
- Discord bot: `/harmony` has two more types to pick from, **Compound** and **Shades**. The web app has always offered them.

### 👗 Your whole glamour, not just the dyed parts

- Web app: the Swatch Matcher's glamour list only ever showed pieces carrying a dye, so an accessory could never appear in it at all — no earring, necklace, bracelet or ring in the game is dyeable — and worn-but-undyed armor was reduced to a number in the footnote. A new "Show all" switch beside the Pieces/Dyes toggle changes the list from one row per dyed channel to one row per piece your character is wearing, each with its icon, item name and slot. Your choice is remembered.
- Web app: facewear is listed too. The glasses were already being looked up on every import and then thrown away. `.chara` files do not store a facewear tint, so the color chip is read from the color word in the item's English name; an item with no color word gets a plain chip and says the color is unknown, rather than inventing one.
- Web app: a piece dyed only on its second channel used to draw one chip in the *first* chip's place, so the picture said channel one while your file said channel two. Dyeable pieces now always show both channels, with a plain chip for an empty one and the text naming it ("Metallic Orange + Undyed").
- Web app: a glamour with nothing dyed on it gets the list instead of nothing at all — the whole panel used to disappear, which would have hidden the new switch from exactly the character that needs it most.

### 🔀 Sending a dye to another tool

- Web app: Harmony's three "send to Comparison / Mixer / Accessibility" actions had **never** done anything — they passed the dye in a form no tool in the app reads. Budget was sending a dye *name*, and the Result Card and Gradient an ID no tool would accept for any of the 125 dyes. All of them hand the dye over correctly now, and a dye that cannot be sent no longer navigates away and then apologizes.

### 🌏 Reading the app in your own language

- Web app: Japanese, Korean and Chinese text is drawn in the right typeface again. 75 style blocks across 22 components named a font directly and fell back to whatever the browser happened to pick, which is how a Japanese reader ends up seeing Chinese letterforms for kanji the two languages share.
- Discord bot: bold text on cards rendered too thin in Japanese, Korean and Chinese — headings and dye names meant to stand out were drawn at the lightest weight and blended into the rest of the card. Latin text was never affected.
- Discord bot: `/budget quick preset` listed its 22 dye names in English no matter what language you use. All 125 dye names have been translated for a long time; that one menu just was not asking for them.
- Discord bot: harmony names and color-vision names in the command menus disagreed with the website in Japanese, Korean, Chinese and German. Both come from the same place now.
- Web app: if your account had been blocked from submitting community presets, the app answered "Failed to submit preset" — which is not what happened — with the real reason readable only in English underneath. It says you are blocked, in your own language.
- Web app: the "Show ΔE" switch works. Turning it off left the match-quality number on every result card exactly where it was, and the same setting is what the Accessibility checker, Dye Comparison and Budget use to keep that number off their cards — so all three were showing you a number they had been written not to show.

### 🔗 Link previews and other fixes from the same merges

- Link previews: sharing a color from the Swatch Matcher unfurled the generic tool picture instead of your color, and the link dropped the reader on the plain tool page rather than the cell you shared. Both work now.
- Link previews: a link you shared in your own language showed a card in that language and then opened the site in whatever language the reader's browser preferred. The link now carries your language through to the page.
- Everywhere: 4K and ultrawide screenshots — the most common thing a player has to extract a palette from — were being refused before they were even read — by the bot's `/extractor image` and by community-preset preview uploads, which share one image service. (The website's Palette Extractor reads images in your browser and was never affected.) They work now.
- Web app: the color palette's category headings (Neutral, Reds, Blues…) and the entire Community Presets flow were stuck in English for every language. Both are translated now, and screens update the moment you switch language.
- Web app: dialogs opened on top of dialogs stopped responding; the number keys 1–9 did nothing; the camera kept running after you navigated away from the Palette Extractor; saved presets past the first page were falsely marked "removed by author"; the Extractor's match scores were measured one way and labeled another; and a shared single-dye comparison link opened someone else's dyes. All fixed.
- Discord bot: a batch of small fixes — missing color chips on `/gradient` steps and `/harmony`'s base color, text running off the edge of cards in Japanese and Korean, a stale version in `/stats`, preset names with Japanese, Korean or Chinese characters showing as empty boxes, `/preferences set` quietly dropping an option, and `/budget` blaming your own world when market data was simply unavailable.

## [5.1.0] - 2026-08-31

### 🔒 A privacy pass over everything

- Web app: the Palette Extractor no longer remembers your last image between visits. Pictures you upload, paste or photograph are used while the tab is open and are gone when you close it — nothing is kept on your device any more, and if an earlier visit saved one, the app wipes it the next time you open the page.
- Web app: every page load used to open a connection to an outside price service before you had asked for anything — handing it your IP address for a request that never came. That connection is gone; prices are still fetched normally when a tool actually needs them.
- Web app: the sign-in box now says plainly what signing in creates — an account record holding your Discord or XIVAuth ID and username. The privacy guide covers how to ask for it to be removed.
- Discord bot: the counters behind the per-command limits no longer leave Cloudflare. They used to be kept by an outside company, which meant your Discord ID sat in someone else's database purely to count how often you used a command.
- Discord bot: `/preferences set world:` now checks that the world or data center you type actually exists and saves it with the game's own spelling, instead of storing whatever you typed.
- Discord bot: the privacy policy was refreshed — it now lists your preset favorites, the one-time welcome notice and your saved preference fields, along with the commands to view or delete them.
- Everywhere: the servers stopped writing things into their logs that they had no business writing — your IP address on the web side, your Discord ID on the bot side when a rate-limit check failed. Those logs were never kept anywhere, so nothing about you was stored; the lines simply should not have been written in the first place.

## [5.0.0] - 2026-08-28

### 🎨 The 5.0 redesign

- Web app: every tool was rebuilt on the new console look — a slim top bar with a tool rail on desktop, a slide-over Advanced Options panel, and redesigned result cards that never overflow, in any of the six languages.
- Web app: themes are now just Light and Dark on the new red-accent palette; if you had one of the older themes selected, the closest of the two is picked for you automatically.
- Web app: on phones the color palette drawer now starts closed (with a one-time hint on how to open it), so the tool you opened is the first thing you see.
- Web app: keyboard shortcuts finally work — they had been silently disabled — and Shift+S shares the tool you are looking at.
- Web app: fonts now ship with the app instead of being fetched from Google, so pages load a little faster and no font request leaves your browser.
- Discord bot: every command's picture was redrawn — sharper, smaller cards that stay readable at Discord's display size, with dye names in your language.
- Discord bot: pick light or dark cards with `/preferences set theme`.

### ⚠️ Old share links stop working

- Everywhere: share links now key on the game's own dye numbers, so a link you save today keeps working even if the game reshuffles items — but links made before 5.0 that used the old item numbers no longer open. Please re-share anything you posted earlier.
- Discord bot: the old `/match`, `/match_image`, `/favorites`, `/collection` and `/language` commands are gone. Color matching lives in `/extractor`, and `/preferences` covers your language and theme.

### 📏 One matching vocabulary

- Everywhere: the six matching methods are the same list on every surface — ΔE2000 (the default), ΔEOK, ΔE76, REDMEAN, RGB DIST and DISTINGUISH % — and quality bands are calibrated per method, so a "close" match means the same thing wherever you read it.
- Everywhere: the Facewear colors are no longer mixed into the dye list — they are their own set, and the dye list is the game's 125 real dyes.

### 🧰 Every tool, reworked

- Web app: Harmony — click a node on the wheel to jump to that dye, and each result card offers alternate companion dyes you can swap in with one tap.
- Web app: Palette Extractor — click anywhere on your picture to sample that exact color; the auto-extract button is still there.
- Web app: Gradient — pin any step to a dye you own and the gradient bends through it.
- Web app: Mixer — a mixing field shows six blending models across five ratios at once; tap a cell to see the nearest dye.
- Web app: Accessibility — a lens view shows how your palette reads under four kinds of color vision, with the worst pair called out.
- Web app: Comparison — a duel view with a plain verdict on how far apart two dyes really are, and what differs.
- Web app: Budget — prices follow the real Patch 7.5 market groups (one price per Spectrum tier), so coffer-only dyes are no longer shown as costing about 1 gil.
- Web app: Swatch — drop a `.chara` character file from Anamnesis or Ktisis and every color on your character is matched to a dye, entirely on your device, and the "Dyes on this glamour" list now names the actual pieces (icon, item name in your language, a +N badge for look-alike items, and a Pieces/Dyes switch) — only the gear's model numbers leave your device, never the file; a notice explains that the eye, hair and skin preset palettes are going away with the Evercold expansion.
- Web app: your saved palettes, dye swaps and character records now live in one place and carry over automatically — nothing to redo.

### 🖼️ Community presets

- Web app: the presets gallery has a saved shelf, sign-in, a submit form and a My Submissions view that shows why a preset was rejected.
- Web app and Discord bot: presets can carry a preview picture (reviewed by the moderators before it shows), a link to the glamour it comes from, one main category and up to two extra ones.
- Web app and Discord bot: three new categories — Appearance, Zones, and Raids & Trials; the old catch-all "Community" category is retired.
- Web app and Discord bot: presets now hold 3 to 6 dyes.

### ♿ New commands

- Discord bot: `/contrast` measures WCAG contrast between up to four dyes — the letter grades are gone, the ratios speak for themselves.
- Discord bot: `/a11y` is a shorter way to type `/accessibility`, and both now simulate four color-vision lenses.
- Discord bot: `/changelog` shows the bot's own release notes without leaving Discord, and `/manual` grew topics for color vision, contrast, matching methods, dye prices and character files.
- Discord bot: `/swatch` now takes a `.chara` character file, and `/budget` prices by the real market groups — one price per Spectrum tier, never an invented per-dye number.

### 🔗 Link previews

- Link previews: sharing any tool link now unfurls a redrawn card — full-bleed color bands that stay recognizable even as a tiny thumbnail, localized when the link carries a language, with a proper X/Twitter variant.
- Link previews: bare tool links (no dye in them) and the site's front page finally get real preview images instead of a broken picture.

## [4.12.0] - 2026-07-19

### 📜 Full release history in the web app

- Web app: a new scroll-icon button in the header opens the release history, so you can catch up on everything that changed — not just the latest version.
- Web app: the automatic "What's New" popup after updates no longer shows up empty.

### ⚡ Palette Extractor feels much faster

- Web app: the "Extracting…" state now actually appears while a palette is being extracted.
- Web app: big images extract much faster — a 4K screenshot now takes a fraction of the time, with no visible loss in palette quality.

### 🛟 Your settings can no longer silently stop saving

- Web app: uploaded images now live in their own, much larger storage area, so a large image can no longer fill the space your settings, favorites, and collections need.

### 🔧 Under-the-hood reliability

- Web app and Discord bot: a broad batch of behind-the-scenes fixes from a full code audit — more accurate Market Board price handling and general hardening.
