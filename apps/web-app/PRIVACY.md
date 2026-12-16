# XIV Dye Tools — Privacy Guide (web app)

> Also available in: [日本語](PRIVACY.ja.md) · [Deutsch](PRIVACY.de.md) · [Français](PRIVACY.fr.md) · [한국어](PRIVACY.ko.md) · [中文](PRIVACY.zh.md). This English version is the authoritative text.

**Last updated:** 2026-12-14 · Covers **xivdyetools.app** and **beta.xivdyetools.app**. The Discord
bot has its own policy: [`apps/discord-worker/PRIVACY_POLICY.md`](../discord-worker/PRIVACY_POLICY.md).

XIV Dye Tools runs in your browser. The color tools — the Palette Extractor, Harmony Explorer,
Dye Comparison, Gradient Builder, Dye Mixer, Accessibility Checker, Budget Suggestions, Swatch
Matcher and Glamour Reader — do their work on your device. Nothing you upload, pick or type is sent anywhere unless
a section below says so,
and the sections below are the complete list.

## Images and camera captures

- In the color tools, uploaded, pasted, dragged-in and camera-captured images never leave your
  device, and are never written to browser storage. They are read with the browser's Canvas API,
  held in the page's memory for that session only, and discarded when you clear the image, close the
  tab or reload.
- The Palette Extractor says the same thing where you pick a file — "Images are read in your
  browser and never uploaded", beside a padlock. That notice is plain text, not a link; this
  document is reached from **About XIV Dye Tools** (a button in the header) → **POLICIES** →
  **Privacy**.
- **One exception, and only if you choose it.** When you submit or edit a community preset, you
  can attach an optional **preview image** to it. That image is uploaded to `api.xivdyetools.app`,
  converted to WebP, stored with the preset, and shown publicly from `shots.xivdyetools.app` once a
  moderator approves it. Item 3 under Network access below says how to remove it.

## Character files (`.chara`)

- A `.chara` file (Anamnesis, Ktisis, Brio) is parsed on your device. Its character name is never
  sent anywhere, and never used as a preset name, an author name, or anything else other people
  can see. Submitting a glamour to the community presets requires you to type a name yourself —
  the field starts empty on purpose, because the character name and the file name are both places
  players put their real name.
- **Names saved on this device.** New character-color saves in the Swatch Matcher use a generic
  localized name. Older character records can still carry their saved nickname or file name. If
  you save a glamour or its palette without typing a name, that record can still fall back to the
  character's nickname, then the `.chara` file name. These names stay in your browser's storage;
  they are never uploaded, and the community path above never reads them. The app has no
  per-record rename or delete control. **Advanced Settings → Clear Saved Palettes** removes all
  saved palette collections. Character collections require clearing the site's data through your
  browser, which also clears your other locally saved work and sign-in token.
- To name the gear in the Glamour Reader, the app asks our API for the item behind each slot. The
  request carries only the equipment **model numbers** from the file and the id of its facewear
  (up to 27 small integers and 12 fixed slot names per file) — not the file, not the name, not the colors, not the dyes.
  Our API looks those numbers up in [XIVAPI](https://xivapi.com/), a community game-data service,
  which is sent the numbers and nothing about you. The item names, where each item is obtained,
  and the item icons come back from the same host (`data.xivdyetools.app`).

## What is stored on your device

`localStorage` holds lightweight preferences and your own saved work: theme, language, per-tool
settings (including the analytics switch below), favorite dyes, saved palettes and collections,
any Acquisition lines (and Abridged's Obtained lines) you rewrote in the Glamour Reader's
"Glamour list", and — if you sign in — your community-presets session token. Nothing here is a
tracking identifier. Your browser's site-data controls clear all of it. Inside the app, each of
these clears one part:

- **Advanced Settings → Reset Settings** puts every tool's settings back to their defaults. It
  does not delete your saved work.
- **Advanced Settings → Clear Favorites** deletes your favorite dyes.
- **Advanced Settings → Clear Saved Palettes** deletes all your saved palettes at once. The app has
  no control that deletes a single palette.
- **Saved community presets** in the Presets tool are separate. Clear Saved Palettes does
  not remove them. Use each preset's save toggle to remove its saved copy, or clear your
  browser's site data to remove all of them.
- Swaps you save in Budget Suggestions and character colors you save in the Swatch Matcher have no
  delete control in the app; your browser's site-data controls clear them.
- Signing out deletes the session token.
- "Reset all" in the Glamour list clears both forms of an edited line for each piece it can
  identify. Other outfits that share that piece also lose those edits. If item names are
  unavailable, edits you saved while the names were available can remain. Use "Reset all" again
  when the names are available.

When you start signing in with Discord or XIVAuth, this tab uses `sessionStorage` to remember
a PKCE verifier and a random value that links the reply to your request. It also remembers
the provider where needed and the page or tool to return to. The app
clears these details when it processes the sign-in result, including cancellation or failure.
If you leave sign-in before returning to the app, the details can remain until you start another
sign-in, sign out, or end the tab session.

`IndexedDB` holds one thing: a cache of market-board prices already fetched, so the same lookup is
not repeated. It holds no images — an earlier version of the app kept your last extractor image
there, and that copy is deleted the first time you open the app after this update. Your browser's
site-data controls clear it.

## Network access

The app talks only to these first-party hosts (the site's Content-Security-Policy allows nothing
else) plus the third parties named below:

1. **Market-board prices** (optional — the "Enable Market Board" switch in the settings column;
   Budget Suggestions always loads them, because it compares dyes by price): item ids and the world
   or data center you chose go to our proxy at `data.xivdyetools.app`, which fetches from
   [Universalis](https://universalis.app).
2. **Gear names and icons for `.chara` imports** — `data.xivdyetools.app` (see above).
3. **Community presets** (`api.xivdyetools.app`): browsing while signed out sends no account information. While signed in,
   opening a public community preset can send your sign-in token to check whether you already voted. If the preset is unavailable publicly, the app can also
   send your token to check whether your account may view it. These checks do not store a record of your view. Signing in
   through `auth.xivdyetools.app` with Discord or XIVAuth creates an account record right away,
   whether or not you go on to submit or vote. With Discord, the record holds your Discord user ID
   and your display name (your username if you have no display name). With XIVAuth, the record
   holds your XIVAuth ID and the name of your verified character. If you have no verified character
   when you sign in, the name is "XIVAuth User" followed by the first 8 characters of your XIVAuth
   ID. If XIVAuth cannot return your characters when you sign in, the name already on your account
   stays (a new account gets the same "XIVAuth User" name). If your XIVAuth account is linked to
   Discord,
   the record also holds that Discord user ID. The name
   in the record is shown as the author of every preset you publish, and is updated on all of them
   each time you sign in (not while a ban is active). If you later link Discord to your XIVAuth
   account, your presets, votes and daily-limit counts move to that Discord user ID the next time you
   sign in (again, not while a ban is active). Presets and votes you
   submit are stored under that account. Submitting a preset counts as your vote for it; if a
   published preset already has the same dyes, your submission becomes a vote for that preset
   instead. A preset includes the details you enter and the optional preview image described under Images
   above. If an edit to a published preset requires review, we keep the version before the first
   such edit until a moderator restores it or the preset is deleted. To remove a
   preview image, use the preset’s edit form or delete the preset from **My Submissions**. The next time the gallery fetches that preset, it will show no
   preview. The old image URL may still work while cleanup is pending
   (see *Deleting your data*).

   The Presets API checks the text locally first. A match goes straight to priority review. Otherwise,
   when available and within our usage limit, our server sends the current name and description
   together, separated by a space, to
   [Google Cloud Natural Language](https://cloud.google.com/natural-language/docs/data_usage) for
   moderation. We attach no account IDs, author names, tags, example links or preview images. We
   never open the example link. Please keep personal details out of both text fields. Google may
   also process the preset name and description outside your country.

   A moderator must approve each new community preset and any change to its name or description before
   publication. An edit that needs review takes the preset out of the gallery while it is pending.
   Automated checks only set the order of review. If a check is unavailable, the preset still waits
   for a moderator.

   Google says it processes the text in memory without storing it and temporarily logs request details
   such as time and size. In Cloudflare D1 we keep a review priority until a moderator decides. We
   discard the scores and Google’s response. A separate usage counter records only times and unit
   counts. Entries stop counting against the limit after just over 32 days. We delete them in
   batches on later check attempts.

   What else is kept about your presets, and
   for how long, is under *Community presets: what we keep* below; how to delete it is under
   *Deleting your data*. Preset preview images are served from `shots.xivdyetools.app`; avatars
   load from Discord's CDN.
4. **Share links**: a share link encodes the dyes or colors you chose in its URL. Opening one loads
   that URL like any page; link previews on Discord and elsewhere are rendered by our own
   `og-worker`, which sees only the URL.
5. **Usage analytics** (opt-in — see below): `data.xivdyetools.app`.

Fonts are self-hosted. There are no third-party analytics scripts, ad or social trackers, and no
cookies.

### Links that take you to other sites

Separately from the list above, some buttons **navigate** you to a community database rather than
fetching anything in the background. The Glamour Reader's "Open in…" menu on a glamour piece opens
[Mirapri](https://mirapri.com/), [Garland Tools](https://www.garlandtools.org/),
[Teamcraft](https://ffxivteamcraft.com/), [Gamer Escape](https://ffxiv.gamerescape.com/) or the
Lodestone; a dye result card can open Universalis, Garland Tools, Teamcraft or
[Saddlebag Exchange](https://saddlebagexchange.com/).

What travels in those links is the game's own item — its numeric item id, or the item's name in the
language that site uses. Nothing about you, your palette, your character or your session is in the
URL. They open in a new tab with the referrer suppressed, so the site you land on is not told which
page you came from. Once you are there you are on someone else's site, under their privacy policy.

A community preset can also carry an **example link**, which the preset's author chose. It points to
a page on one of these sites: Eorzea Collection, Mirapri, Reddit, X, Bluesky, Instagram, pixiv,
Misskey, or the official Final Fantasy XIV site, which includes the Lodestone. The app shows no
example link to any other site. The link is the author's, and it carries nothing about you. It
opens the same way: in a new tab, with the referrer suppressed.

## Community presets: what we keep

This section applies only if you sign in to community presets. Everything here is stored on
Cloudflare — the account record by our sign-in service (`auth.xivdyetools.app`), the rest by our
presets service (`api.xivdyetools.app`) — except the posts in our Discord server.

- **Your account record, presets and votes** (item 3 above) are kept until you delete them or ask
  us to delete them (see *Deleting your data*).
- **Daily limits.** Daily limits count submission attempts that reach moderation, changes to a preset's name or description, and preview-image processing attempts. Changes to tags or the example link count as edits only when extended checks are enabled. Those checks examine tags and link paths locally. Unchanged text fields do not use an edit slot. Failed image decoding and timeouts remain counted. For preview-image attempts only, cheap validation rejections and image-storage/database failures are refunded. If the result of a database write cannot be confirmed, the attempt remains counted. A submission attempt remains counted once moderation starts, even if no preset is created. The count
  records your account ID, the kind of action, the preset and the time, and is deleted after
  **30 days**; deleting the preset does not delete it sooner.
- **Posts in our Discord server.** Our moderators work in two private channels of our Discord
  server. The moderation channel gets each preset, edit or preview image that needs review: the
  post shows the preset (such as its name, description, category and dyes) and the author name,
  or, for a preview image, the preset's name and the image, and it is updated when a moderator
  decides. If a moderator bans you, the moderation channel also gets a post with your author name,
  the reason and how many of your presets were hidden. Moderators can also post the list of presets
  waiting for review, with their author names, in the moderation channel. The submission log records moderator decisions by preset name, including reasons for rejection or
  reversion. Older posts may show automatically published presets and their authors. Posts made after 2026-10-05 do not show your Discord user ID; posts made on or before
  that date may. The posts
  stay in those channels, under [Discord's Privacy Policy](https://discord.com/privacy), until a
  moderator deletes them or until you request deletion.
- **Failed notifications.** If a preset cannot be posted to our Discord server, we keep a record
  naming the preset and the error, so a moderator can catch up. It holds nothing about your
  account. It is deleted **30 days** after a moderator resolves it, after **90 days** if nobody
  does, and at once if the preset is deleted.
- **Ban records.** If a moderator bans you from community presets, the ban record holds your
  Discord user ID or, if you signed in with an XIVAuth account that is not linked to Discord, the
  account ID our sign-in service gave you instead (a random identifier, not your XIVAuth ID). It
  also holds the author name shown on your presets at the time of the ban,
  the Discord user IDs of the moderator who issued the ban and of the one who lifted it, the reason
  the moderator gave, and the dates of the ban and of its lifting. The record is kept while the ban
  is active. When the ban is lifted, the author name and the reason are cleared from the ban record
  at once, and the record is deleted **90 days** later. The moderation-log entries for the ban keep
  the reason, as described next.
- **The moderation log.** Each moderation action is logged with the moderator's Discord user ID,
  the action, an optional reason and the time. A ban, unban, hide or restore also names the account
  it applied to, and is deleted after **12 months**, or sooner for a hide or restore if its preset
  is deleted. Any other entry about a preset (such as approve, reject or revert) names the preset,
  and is kept as long as the preset exists.

The Discord bot keeps the same records for presets submitted through it; see
[its policy](../discord-worker/PRIVACY_POLICY.md).

### Stored identity checks and ban scope

Our sign-in service keeps a session revision with your account. Authorized services can privately retrieve your stored internal account ID, linked Discord user ID if present, and revision, or check whether a session still matches the stored sign-in links. The lookup returns no XIVAuth ID, name, character roster or provider token. Stored links are not fresh upstream verification. An unsafe link change is refused; moving presets, votes and daily-limit counts requires a safely accepted link and cannot bypass an active ban.

When linked-identity moderation is enabled, an authorized moderator privately reviews the exact IDs before creating or expanding a ban, or lifting one particular ban. A ban can cover several internal account IDs and Discord user IDs confirmed for that ban or preserved when a link changes. Existing restrictions survive unlinking until moderator review lifts them; later bans do not automatically spread to previously detached identities. These associations enforce only that ban and grant no account access. They follow the ban record's retention: deletion 90 days after lifting.

ID review uses moderator-only ephemeral Discord responses, separate from the ordinary channel posts described in this policy. We do not promise when Discord deletes these responses. Our presets database briefly stores the acting moderator's ID, reviewed IDs and revisions, selected ban and action, proposal hash, nonce, outcome and deadlines. Confirmation records contain no names, provider tokens or freeform reasons. They expire within 15 minutes and become eligible for bounded request-triggered and daily cleanup; deletion can wait until a successful sweep.

When account-link recovery is enabled, our sign-in service stores affected provider/account IDs, expected associations and revisions, intended change, status and deadlines; the presets service stores a matching operation receipt. Neither recovery record contains names, provider tokens, character rosters or freeform reasons. The operation deadline is at most 15 minutes. Completed or refused records become eligible for cleanup 24 hours after the later of the deadline or acknowledgement; an abort confirmed to have no remote receipt uses its finish time instead of acknowledgement. Cleanup is best-effort. Unresolved changes with an applied or unknown remote result remain pending for operator review after the deadline, including before erasing their recovery records for a deletion request.

## Usage analytics (opt-in)

Analytics are **off by default**. They run only while **Advanced Settings → Enable Analytics** is
switched on, and never if your browser sends the
[Global Privacy Control](https://globalprivacycontrol.org/) signal — even with the switch on. The
server enforces this too: it accepts telemetry only from the app's own origins, and discards any
batch that carries your browser's `Sec-GPC` signal before writing it. Turning the switch off stops
sending immediately, in every open tab, and discards anything not yet sent.

When enabled, the app sends small batches of these events to our API (`data.xivdyetools.app`),
which stores them in Cloudflare Analytics Engine:

- **Tool views** — which tool was opened, whether it was the tool the page loaded into, a share
  link, or a deliberate switch, and how many seconds the tab was visible on it.
- **Dye picks** — the numeric id of a dye you explicitly picked from the palette drawer or a dye
  grid, and which tool you were in. Random-dye buttons and picks the tool did not accept are not
  counted; your palette as a whole is never sent.
- **Character-file imports** — whether a `.chara` file parsed, and which program family produced it
  (Anamnesis, Ktisis, Brio, other). Never the file or the character.
- **Theme switches** — the theme you deliberately switched to.

Each batch also carries five coarse dimensions: app version, environment (production or beta), UI
language, current theme, and a viewport bucket (phone / tablet / desktop).

What is **never stored with your events**: your IP address, user agent or device details, any
account, session or client identifier, cookies, page URLs, colors or images you work with, search
text, preset text, character or world names, or anything that would let two visits be linked. The
server discards everything about the request except the validated events, and the event list is an
allowlist — anything else is dropped. (Your IP reaches our server the way it reaches every website
you visit; what happens to it is the next section.)

Analytics Engine keeps the data for about three months. The code is open source:
[`apps/web-app/src/services/telemetry-service.ts`](src/services/telemetry-service.ts) (what the
browser sends) and
[`apps/api-worker/src/telemetry/schema.ts`](../api-worker/src/telemetry/schema.ts) (what the server
accepts).

## Your IP address, and what the servers log

Every website you visit receives your IP address — it is how the reply finds you. Ours is handled
by Cloudflare, and here is the whole of what we do with it.

- **Abuse prevention.** Our API counts requests per IP over a 60-second window so one source cannot
  flood the service. The counting is done by Cloudflare's own rate-limiting service, which we hand
  the address to without storing it ourselves. There is a fallback path, used only on a deployment
  where that service is not wired up, which instead keeps a counter in Cloudflare KV under a key
  containing the address, for **120 seconds**. Neither path writes your address to a database, and
  neither is connected to your analytics events.
- **Your IP is never stored alongside anything you did** — not your events, not your presets, not
  your votes. It is not used to link visits, build a profile, or identify you.
- **Operational logs.** Our workers can print short diagnostic lines while handling a request.
  Persistent log collection (Cloudflare Workers Logs) is switched **off** on every one of our
  workers, so these lines are visible only to a maintainer watching a live stream while debugging,
  and are not retained afterwards. If we ever turn persistent logging on, we will say so here
  first. The Discord bot's logs are covered by
  [its own policy](../discord-worker/PRIVACY_POLICY.md).

## How to verify

1. Open DevTools → Network, enable "Preserve log".
2. Use any tool with an image or a `.chara` file.
3. You will see no image upload — only the requests listed above, and `/v1/telemetry` beacons only
   if you switched analytics on. The one image upload the app ever makes is a preset preview image
   that you attach yourself (see Images above).

## Deleting your data

Some of it you can delete yourself, at any time unless a moderator has banned you from community
presets (while a ban is active, ask us instead):

- **A preset:** delete it from **My Submissions**. The votes on it, the
  moderation-log entries about it and any failed-notification record for it are deleted with it.
  Its daily-limit counts expire on their own after 30 days, and the posts about it in our Discord
  server stay unless you ask us (below).
  An already-open gallery can show the old preview until it refreshes. If deleting the stored image or
  clearing its cached public URL fails, we retry. The old URL can still serve the image in the
  meantime. Copies people have already saved stay on their devices.
- **A vote:** select the vote button on that preset again.
- **Your session:** signing out deletes the session token from this browser and asks our sign-in
  service to revoke it.

For anything else — your account record, or everything under your account at once — ask us
privately:

1. **Email:** FlashGalatineFGC@gmail.com, with the subject "XIV Dye Tools Privacy".
2. **Discord:** join https://discord.gg/5VUSKTZCe5 and send a direct message to "Flash Galatine".

Say whether you sign in with Discord or with XIVAuth, and include your Discord user ID or the
author name shown on your presets. Please don't ask in a public GitHub issue: that would publish
the very details you want removed.

We handle deletion requests within **30 days**. A request also removes the posts about you and
your presets from our Discord server, except the post about a ban that is still active. An active
ban record is not deleted on request; once the ban is lifted, it follows the retention under *Community presets:
what we keep*.

## Questions?

Open an issue on [GitHub](https://github.com/FlashGalatine/xivdyetools/issues) or ask on Discord.
For a deletion request, use the private routes under *Deleting your data* instead.
We are happy to document further guarantees if it helps the community feel safe using the tools.
