# Swatch Matcher

**Match character colors to FFXIV dyes**

The Swatch Matcher finds the FFXIV dyes closest to your character's customization colors — hair, eyes, skin, highlights, lips, tattoos and face paint. Pick a swatch from the same color sheets the character creator uses, or drop in a `.chara` file and read every color on your character at once.

> **Note**: This tool was called "Character Color Matcher" in v3.x. In the 5.0 tool rail it is the **Swatch** chip; the tool menu lists it as **Swatch Matcher**.

---

## Two Ways In

### Pick a swatch from the grid

The color sheet on the left is the character creator's palette, eight swatches to a row. Click any cell and its closest dyes appear on the right. Nothing else is required — clan and gender only matter for the two race-specific sheets (hair and skin).

### Drop a `.chara` file

Above the grid is a **Drop a .chara file** zone (or press **Choose file**). It accepts character files exported by **Anamnesis, Ktisis or Brio**, named `.chara` and up to 8 KB (an Anamnesis export with an attached image is larger: save the character again without the image). The file is read entirely on your device — nothing is uploaded, and the screenshot some tools embed in the file is never opened. When it loads:

- A **CHARACTER FILE** card shows which tool made it, your character's name, a **LOCAL ONLY** chip, and the clan and gender it found. **SWAP** loads a different file.
- The **CLAN & GENDER** selectors in the settings column become a read-only readout, so hair and skin are looked up on the right sheet automatically.
- Any problems reading the file are listed on an amber warnings card rather than hidden.
- A file that can't be read gets a plain message ("Couldn't read this character file..."), and a slow or failed read asks you to try again. The character you had loaded stays loaded.

---

## The Color Sheets

A row of chips above the grid switches between seven palettes:

**Eye · Hair · Highlights · Skin · Tattoo / Limbal · Lips · Face paint**

Lips and Face paint have a **Dark / Light** toggle beside the chips — the same one control the game gives you, with two ranges. The header above the grid names the sheet and how many swatches it holds.

| Palette | What it covers |
|---------|----------------|
| **Eye** | Iris colors |
| **Hair** | Hair colors for your clan and gender |
| **Highlights** | Hair highlight colors |
| **Skin** | Skin tones for your clan and gender |
| **Tattoo / Limbal** | Limbal rings and racial tattoos |
| **Lips** | Lip colors (Dark or Light range) |
| **Face paint** | Face paint colors (Dark or Light range) |

Every swatch has a grid address — **R3·C5** means row 3, column 5, counted the way the sheet is laid out in the creator — so you can find it again in-game.

**Available clans** (for hair and skin): Hyur (Midlander, Highlander), Elezen (Wildwood, Duskwight), Lalafell (Plainsfolk, Dunesfolk), Miqo'te (Seeker of the Sun, Keeper of the Moon), Roegadyn (Sea Wolf, Hellsguard), Au Ra (Raen, Xaela), Hrothgar (Helions, The Lost), Viera (Rava, Veena).

### Evercold notice

The Eye, Hair, Highlights and Skin sheets carry a note about Evercold (February 23, 2027). The expansion's character creator adds a full color mode for eye, hair and skin colors (fur color for Hrothgar), which highlights can switch to separately, and colors can still be chosen from the palettes. Some palette previews may change with the expansion. This tool shows the palette swatches as they are in the current game. Lip color and face paint stay palette-only and gain new colors in Evercold.

---

## Reading the Results

### The selection card

Picking a swatch (or a character slot) writes one plain sentence — which palette and cell you chose, the closest dye, and how far away it sits — followed by **IN THE CREATOR**: a five-row excerpt of the sheet centered on your cell, with the row and column numbers highlighted so you can match it against the game.

### CLOSEST DYES

The best matches, one card each, ranked by color distance. Each card shows the dye swatch beside your color, the distance in the current unit (ΔE2000 by default — see below), the hue and stain readouts, and the dye's color values, source and cost. The **⋮** menu on a card offers **Inspect Dye in…** (Harmony, Budget, Accessibility, Comparison, Swatch), **Transform Dye in…** (Gradient, Mixer) and **Open in browser…** (Universalis, GarlandTools, TeamCraft, Saddlebag).

Settings for the list live in the settings column (the gear icon on phones): **Max Results** (1–6), **Matching Algorithm**, display options, and the dye filters (exclude metallic, pastel, dark, cosmic, Ishgardian, expensive, coffer, vendor or crafted dyes).

### SEND TO

At the bottom of the flow a row of buttons sends the matched dyes on to **Harmony Explorer**, **Dye Comparison**, **Gradient Builder** or **Accessibility Checker**.

### Share

**Share** copies a link that reopens this exact cell — the link carries the sheet and the cell's position (plus clan and gender for hair and skin), not just the color, so it lands on the right swatch even when two cells share a shade.

---

## With a Character File Loaded

### THIS CHARACTER

One card per color slot: **Left eye, Right eye, Hair, Highlights, Skin, Tattoo, Limbal ring, Lips, Face paint**. Each card shows the color, its grid address (or an amber **OFF GRID** tag when the file holds an arbitrary color that has no cell), and the closest dye with its distance. Slots the file doesn't set stay as dashed placeholders with the reason — for example *"Highlights are switched off in this file"* or *"On Hrothgar this field is a fur pattern, not a color."*

Lips get special handling: the game draws the lip color over the skin, so the card shows the **BLEND** you actually see and matches dyes to that, not to the raw cell. A lip color the file switches off shows as off, and the blend needs the file's extra colors to be live (Anamnesis files don't have them, so they show no blended tint).

When a file doesn't say whether highlights, face paint or lip color are switched on, the card is marked **UNCONFIRMED**: the color is shown, but it is never matched to a dye, saved, picked or exported. If a file stores the two eyes' colors under the wrong eye, the corrected colors are shown with a note.

Click a slot card to make it the selection: the sentence and excerpt follow it, and the grid switches to that slot's sheet with numbered **pins** marking where each of your character's colors sits (two colors on one cell share a pin, e.g. **1·2**).

**Save character colors** stores the closest dye for every slot as a set on this device (see [Favorites & Collections](favorites-collections.md)).

### DYES ON THIS GLAMOUR

This section moved to the [Glamour Reader](glamour-reader.md) (key `0`) in 5.13.0. The file card's
**Glamour Reader →** link opens it with the same file loaded; its guide covers the gear and its
dyes, the in-game verdict, twins, **Make a palette** and the Glamour list.

---

## Reverse Matching

Pick any dye in the **Color Palette** drawer (or enter a hex under **Custom Color**) while the Swatch Matcher is open and the grid lights up as many closest swatches on the current sheet as **Max Results** allows (1–6), ranked by glow. A **Closest Swatches** panel lists them; clicking one runs the normal forward match. Other tools' **Inspect Dye in… → Swatch Matcher** lands here the same way.

---

## Why Match Character Colors?

### Coordinate with Your Character
Find dyes that match your character's:
- **Hair color** for seamless wig/hat coloring
- **Eye color** for accessories and accents
- **Skin tone** for natural-looking gear

### Create Themed Glamours
Build outfits that complement your character's features:
1. Match a dye to your hair color
2. Use it for chest piece accents
3. Create a cohesive look

### Planning Before Character Creation
If you're making a new character:
1. Browse available colors per clan
2. See what dyes would match each option
3. Plan your glamour before committing

---

## Market Board Integration

Turn on **Market Board** in the settings column to see current prices on the matched dye cards for your data center and world.

---

## Tips

- **Some colors have no exact match** - FFXIV dyes don't cover every possible shade
- **Check multiple alternatives** - The 2nd or 3rd match might work better in-game
- **Lighting matters** - Colors appear differently in various zones
- **Test in-game** - Use the dye preview before committing
- **Use the address** - R·C is the same position you scroll to in the creator

---

## Understanding Delta E

Distances are ΔE2000 by default — the industry-standard measure of how different two colors look. You can switch the **Matching Algorithm** to ΔEOK2, ΔE76, Weighted RGB (redmean), RGB or a 0–100 percentage; the unit printed beside **CLOSEST DYES** follows your choice.

| ΔE2000 | Band | Meaning |
|--------|------|---------|
| under 5 | SAME | You would not tell them apart |
| 5 to 10 | CLOSE | A very good stand-in |
| 10 to 20 | NEAR | In the same family, but visibly different |
| 20 and up | FAR | A different color |

Here the band shows as the color of the distance number; the Dye Comparison tool prints the word
itself. Every other matching method has its own calibrated cut-offs on its own scale, so compare the
band, never the raw number, across methods. See the [Glossary](../../reference/glossary.md) for more.

---

## Related Tools

- [Palette Extractor](palette-extractor.md) - Find dyes from any color
- [Harmony Explorer](color-harmony.md) - Build on your matches
- [Dye Comparison](dye-comparison.md) - Compare matched dyes
- [Budget Suggestions](budget-suggestions.md) - Find affordable options
- [Glamour Reader](glamour-reader.md) - Read the same file's gear and dyes
- [Favorites & Collections](favorites-collections.md) - Where saved character colors and palettes go
