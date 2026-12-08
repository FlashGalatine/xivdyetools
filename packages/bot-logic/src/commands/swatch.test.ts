/**
 * /swatch business-logic tests — the character-file frame against core's own
 * fixture corpus (real parse rules, real palette sheets, real dye matching).
 */
import { describe, it, expect, vi } from 'vitest';
import {
  inspectCharaForTools,
  resolveCharaForTools,
} from '@xivdyetools/core';
import { generateNearestSheet, generateSwatchCard } from '@xivdyetools/svg';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dyeService } from '../input-resolution.js';
import { executeSwatch, type SwatchInput } from './swatch.js';
import { createTranslator } from '../i18n/index.js';
import { readCharaForTools } from './chara-identity.js';
import {
  DUSKWIGHT_HETEROCHROMIA,
  HROTHGAR_HELIONS,
} from './__fixtures__/chara-fixtures.js';

// BUG-125: a passthrough — every test renders the real card unless one asks
// the generator to throw once. The nearest sheet is spied the same way, so the
// typed-color tests can read the rows it was given.
vi.mock('@xivdyetools/svg', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@xivdyetools/svg')>();
  return {
    ...actual,
    generateSwatchCard: vi.fn(actual.generateSwatchCard),
    generateNearestSheet: vi.fn(actual.generateNearestSheet),
  };
});
// The facade stays wrapped so a test can force a bot-side read failure.
vi.mock('@xivdyetools/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@xivdyetools/core')>();
  return {
    ...actual,
    resolveCharaForTools: vi.fn(actual.resolveCharaForTools),
  };
});

const FIXTURES: Record<string, string> = {
  'duskwight-heterochromia.chara': DUSKWIGHT_HETEROCHROMIA,
  'hrothgar-helions.chara': HROTHGAR_HELIONS,
};
const fixture = (name: string): string => FIXTURES[name];

/** The fixture as an object, for format-proof field injection. */
const parsedFixture = (name: string): Record<string, unknown> =>
  JSON.parse(fixture(name)) as Record<string, unknown>;

/**
 * The Duskwight fixture with a Ktisis nickname, injected by object merge
 * rather than string surgery so a re-vendored fixture cannot silently turn
 * the injection into a no-op. Players routinely use their real name here —
 * and as the `.chara` export filename ("Firstname Lastname.chara").
 */
const WITH_NICKNAME = JSON.stringify({
  ...parsedFixture('duskwight-heterochromia.chara'),
  Nickname: 'Real Name',
});

/**
 * Minimal heterochromia file, both eyes pushed OFF GRID: `LEyeColor: 169`
 * (left eye, index hex `#87C0A3` — a sage green) and `REyeColor: 42` (right
 * eye, index hex `#DCBA6C` — a golden tan), each paired by name with an
 * extended float (`LeftEyeColor`/`RightEyeColor`) set to a saturated primary
 * nowhere near either index colour — pure blue and pure red — so neither
 * lands on an eye, nothing is un-crossed, and ΔE2000 goes far past
 * `OFF_GRID_DELTA_E2000` (6).
 * Every other colour key is omitted, so hair/skin/lip/etc. all resolve inert
 * and the only two live rows are the eyes (BUG-006).
 */
const HETEROCHROMIA_OFF_GRID = JSON.stringify({
  IsExtendedAppearanceValid: true,
  REyeColor: 42,
  LEyeColor: 169,
  LeftEyeColor: '0, 0, 1',
  RightEyeColor: '1, 0, 0',
});

/** Equal live blue eyes share one row even when both are off grid. */
const HETEROCHROMIA_SHARED_OFF_GRID = JSON.stringify({
  IsExtendedAppearanceValid: true,
  REyeColor: 42,
  LEyeColor: 42,
  RightEyeColor: '0, 0, 1',
  LeftEyeColor: '0, 0, 1',
});

/** The slot: route's output captured from the code before the helper extraction. */
const readFixture = (name: string): string =>
  readFileSync(fileURLToPath(new URL(`./__fixtures__/${name}`, import.meta.url)), 'utf8');

/** The glyph clip ids carry a per-process counter (xdtm0, xdtm1, …); two renders differ only there. */
const stableIds = (svg: string): string => svg.replace(/xdtm\d+/g, 'xdtm0');

it('the slot route output is unchanged by the helper extraction', async () => {
  const result = await executeSwatch({
    fileText: fixture('duskwight-heterochromia.chara'),
    locale: 'en',
    slot: 'hair',
  });
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  // svg captured from the unmodified executeSwatch (BASE da1a77f0) before the extraction
  expect(stableIds(result.svgString)).toBe(stableIds(readFixture('swatch-slot-hair.svg')));
  expect(result.embed).toEqual({
    title: 'Character swatch',
    description: 'HAIR `#BF6F69`\nhttps://xivdyetools.app/swatch',
    color: 0xbf6f69,
  });
});

describe('typed color', () => {
  it('draws the nearest-dye sheet for a hex with no file', async () => {
    const result = await executeSwatch({ color: '#7B7DBD', locale: 'en' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.svgString).toContain('#7B7DBD');
    expect(result.svgString).toContain('/SWATCH');
    expect(result.svgString).toContain('Full color');
    expect(result.embed.color).toBe(0x7b7dbd);
    expect(result.embed.description).toContain('`#7B7DBD`');
    // Full color is beta only, so the link goes where the mode exists.
    expect(result.embed.description).toBe('`#7B7DBD`\nhttps://beta.xivdyetools.app/swatch');
  });

  it('accepts no-hash and 3-digit shorthand', async () => {
    const plain = await executeSwatch({ color: '7b7dbd', locale: 'en' });
    const short = await executeSwatch({ color: '#abc', locale: 'en' });
    expect(plain.ok && short.ok).toBe(true);
    if (!plain.ok || !short.ok) return;
    expect(plain.embed.description).toContain('`#7B7DBD`');
    expect(short.embed.description).toContain('`#AABBCC`');
    expect(short.embed.color).toBe(0xaabbcc);
  });

  it('ranks an exact dye first with five rows', async () => {
    const all = dyeService.getAllDyes();
    const exact = all.find((d) => all.filter((o) => o.hex.toUpperCase() === d.hex.toUpperCase()).length === 1)!;
    vi.mocked(generateNearestSheet).mockClear();
    const result = await executeSwatch({ color: exact.hex, locale: 'en' });
    expect(result.ok).toBe(true);
    const args = vi.mocked(generateNearestSheet).mock.calls[0][0];
    expect(args.rows).toHaveLength(5);
    expect(args.rows[0]).toMatchObject({ rank: 1, hex: exact.hex, deltaE: 0 });
  });

  it.each(['red', 'Dalamud Red', '101', '#12', '', 'x'.repeat(200)])(
    'rejects %s as INVALID_COLOR',
    async (color) => {
      vi.mocked(generateNearestSheet).mockClear();
      const result = await executeSwatch({ color, locale: 'en' });
      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error).toBe('INVALID_COLOR');
      expect(result.errorMessage).toContain('is not a hex color');
      expect(result.errorMessage).toContain('#7B7DBD');
      // at most 32 characters of the input come back
      // the echo is capped at 32 characters, ellipsis included
      expect(result.errorMessage).not.toContain('x'.repeat(32));
      if (color.length > 32) expect(result.errorMessage).toContain('x'.repeat(31) + '…');
      expect(generateNearestSheet).not.toHaveBeenCalled();
    }
  );

  it('sanitises the echoed input without touching the intended code span', async () => {
    const result = await executeSwatch({ color: '@everyone [x](http://y) `a`', locale: 'en' });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBe('INVALID_COLOR');
    // no live mention, masked link or code span from the input
    expect(result.errorMessage).not.toContain('@everyone');
    expect(result.errorMessage).not.toContain('[x](http://y)');
    expect(result.errorMessage).not.toContain('`a`');
    // the example's code span survives intact
    expect(result.errorMessage).toContain('`#7B7DBD`');
    expect(result.errorMessage.match(/(?<!\\)`/g)).toHaveLength(2);
  });

  it('ignores order and slot on the color path', async () => {
    const plain = await executeSwatch({ color: '#7B7DBD', locale: 'en' });
    const withOpts = await executeSwatch({ color: '#7B7DBD', locale: 'en', order: 'hardest', slot: 'hair' });
    expect(plain.ok && withOpts.ok).toBe(true);
    if (!plain.ok || !withOpts.ok) return;
    expect(stableIds(withOpts.svgString)).toBe(stableIds(plain.svgString));
    expect(withOpts.embed).toEqual(plain.embed);
    // a honoured slot would have put its label into the target text
    expect(withOpts.embed.description).not.toContain('HAIR');
  });

  it('a file wins over a color and says the color was ignored', async () => {
    const fileText = fixture('duskwight-heterochromia.chara');
    const without = await executeSwatch({ fileText, locale: 'en' });
    const withColor = await executeSwatch({ fileText, color: '#7B7DBD', locale: 'en' });
    expect(without.ok && withColor.ok).toBe(true);
    if (!without.ok || !withColor.ok) return;
    expect(stableIds(withColor.svgString)).toBe(stableIds(without.svgString));
    expect(withColor.embed.description).toBe(
      `${without.embed.description}\nThe color was ignored because a file was attached.`
    );
    expect(without.embed.description).not.toContain('ignored');
    // the slot: route carries the same note
    const slot = await executeSwatch({ fileText, color: 'zzz', slot: 'hair', locale: 'en' });
    expect(slot.ok).toBe(true);
    if (!slot.ok) return;
    expect(slot.embed.description?.endsWith('The color was ignored because a file was attached.')).toBe(true);
  });

  it('a failure drawing the sheet is GENERATION_FAILED and logs the class only', async () => {
    vi.mocked(generateNearestSheet).mockImplementationOnce(() => {
      throw new TypeError('secret #7B7DBD');
    });
    const warn = vi.fn();
    const result = await executeSwatch({ color: '#7B7DBD', locale: 'en', logger: { warn } });
    expect(result).toMatchObject({ ok: false, error: 'GENERATION_FAILED' });
    expect(warn).toHaveBeenCalledWith('[swatch] generation failed: TypeError');
  });

  it('neither file nor color is still PARSE_FAILED', async () => {
    const result = await executeSwatch({ locale: 'en' });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBe('PARSE_FAILED');
  });
});

describe('executeSwatch', () => {
  it('renders the character sheet with live slots only', async () => {
    const result = await executeSwatch({
      fileText: fixture('duskwight-heterochromia.chara'),
      locale: 'en',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.svgString).toContain('<svg');
    expect(result.svgString).toContain('/SWATCH');
    expect(result.svgString).toContain('SLOT');
    expect(result.svgString).toContain('NEAREST DYE');
    // Heterochromia: split eyes carry an ·L/·R suffix on the slot LABEL (this
    // fixture has 6 live slots, so the cap drops the safest one)
    expect(result.svgString).toMatch(/·(L|R)</);
    const height = Number(/height="(\d+)"/.exec(result.svgString)?.[1]);
    expect(height).toBeLessThanOrEqual(350);
    // The footer counts what parsed: 5 of 6. The export stores Mouth 2, whose
    // lip-colour bit (0x80) is clear, so the library reads the lip as disabled
    // (lipDisabled) — an intentional change from the legacy parser, which
    // never read Mouth and counted 7 (xivcharakit integration register).
    expect(result.svgString).toContain('nearest by ΔE2000 · 5 of 6 slots');
    // …and the embed names every dropped slot
    expect(result.embed.description).toMatch(/Dropped \(safest\)/);
    expect(result.embed.description).toContain('xivdyetools.app/swatch');
  });

  it('past five live slots the SAFEST match drops, whatever the order', async () => {
    const text = fixture('duskwight-heterochromia.chara');
    const a = await executeSwatch({ fileText: text, locale: 'en' });
    const b = await executeSwatch({ fileText: text, locale: 'en', order: 'hardest' });
    expect(a.ok && b.ok).toBe(true);
    if (!a.ok || !b.ok) return;

    const names = (svg: string): string[] =>
      [...svg.matchAll(/font-weight="600">([^<]+)<\/text>/g)].map((m) => m[1]);
    // Same rows either way (order differs, set does not)
    expect(new Set(names(a.svgString))).toEqual(new Set(names(b.svgString)));
  });

  it('slot: routes to the 14J·2 nearest sheet with the chip still /SWATCH', async () => {
    const result = await executeSwatch({
      fileText: fixture('duskwight-heterochromia.chara'),
      locale: 'en',
      slot: 'hair',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.svgString).toContain('/SWATCH');
    expect(result.svgString).toContain('RANK');
  });

  it('a missing slot is a sentence, not a frame', async () => {
    const result = await executeSwatch({
      fileText: fixture('hrothgar-helions.chara'),
      locale: 'en',
      // Hrothgar have fur-gated hair highlights; ask for a slot the file
      // cannot serve live. Highlights are fur-inert on Hrothgar.
      slot: 'highlights',
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBe('SLOT_MISSING');
    expect(result.errorMessage).toBe('Highlights is not a live slot in this file.');
  });

  // The sentence used to carry the option's raw English value ("highlights",
  // "limbal") into every language.
  it.each(['ja', 'de', 'fr', 'ko', 'zh'] as const)(
    'a missing slot is named in the reader’s language (%s)',
    async (locale) => {
      const result = await executeSwatch({
        fileText: fixture('hrothgar-helions.chara'),
        locale,
        slot: 'highlights',
      });
      if (result.ok) throw new Error('expected SLOT_MISSING');
      const t = createTranslator(locale);
      const name = t.t('card.swatchSlotName.highlights');
      expect(name).not.toBe('card.swatchSlotName.highlights');
      expect(name).not.toBe('Highlights');
      expect(result.errorMessage).toBe(t.t('card.swatchSlotMissing', { slot: name }));
      expect(result.errorMessage).not.toContain('highlights');
    },
  );

  it('a file that fails to parse names the failure — never a frame', async () => {
    const result = await executeSwatch({ fileText: '{not valid json', locale: 'en' });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBe('PARSE_FAILED');
    expect(result.errorMessage.length).toBeGreaterThan(0);
  });

  it('a file that fails to parse is refused in the reader’s language, not with the parser’s English (HC-002)', async () => {
    const result = await executeSwatch({ fileText: '{not valid json', locale: 'de' });
    if (result.ok) throw new Error('expected a refusal');
    const de = createTranslator('de');
    expect(de.t('card.charaFileReason.unreadable')).not.toBe('card.charaFileReason.unreadable');
    expect(result.errorMessage).toBe(
      de.t('card.swatchParseError', { message: de.t('card.charaFileReason.unreadable') })
    );
    expect(result.errorMessage).not.toContain('not valid JSON');
  });

  it("names the clan in the reader's language on the identifier line (HC-001)", async () => {
    const de = await executeSwatch({ fileText: fixture('duskwight-heterochromia.chara'), locale: 'de' });
    if (!de.ok) throw new Error(de.errorMessage);
    expect(de.svgString).toContain('DUNKELALB ♀');
    expect(de.svgString).not.toContain('DUSKWIGHT');

    const en = await executeSwatch({ fileText: fixture('duskwight-heterochromia.chara'), locale: 'en' });
    if (!en.ok) throw new Error(en.errorMessage);
    expect(en.svgString).toContain('DUSKWIGHT ♀');
  });

  it('localizes slot shorts (DE)', async () => {
    const result = await executeSwatch({
      fileText: fixture('duskwight-heterochromia.chara'),
      locale: 'de',
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.svgString).toContain('HAUT');
    // Farbstoff, not Farbe: the column names the nearest DYE (core de `labels.dye`).
    expect(result.svgString).toContain('NÄCHSTER FARBSTOFF');
  });

  describe('chara-name privacy (PRIVACY_POLICY §3)', () => {
    it('the nickname fixture really carries the nickname — guards the guards below', () => {
      expect(inspectCharaForTools(WITH_NICKNAME).metadata.Nickname.value).toBe('Real Name');
    });

    it('never displays the character name on the card or the embed', async () => {
      const result = await executeSwatch({ fileText: WITH_NICKNAME, locale: 'en' });

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.svgString).not.toContain('Real Name');
      expect(result.embed.title).not.toContain('Real Name');
      expect(result.embed.description).not.toContain('Real Name');
      expect(result.embed.title).toBe('Character swatch');
    });

    it('never displays the character name on the slot: route either', async () => {
      const result = await executeSwatch({ fileText: WITH_NICKNAME, locale: 'en', slot: 'hair' });

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.svgString).not.toContain('Real Name');
      expect(result.embed.title).not.toContain('Real Name');
      expect(result.embed.description).not.toContain('Real Name');
      expect(result.embed.title).toBe('Character swatch');
    });

    it('never returns the Ktisis nickname anywhere in the result', async () => {
      const result = await executeSwatch({ fileText: WITH_NICKNAME, locale: 'en' });

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(JSON.stringify(result)).not.toContain('Real Name');
    });

    it('takes no filename — the attachment name cannot reach the renderer', () => {
      // Type-level guard: `SwatchInput.fileName` was removed in 3.0.0. If the
      // field ever returns, the excess-property error below disappears and
      // the `@ts-expect-error` itself fails type-check.
      const input: SwatchInput = {
        fileText: fixture('duskwight-heterochromia.chara'),
        locale: 'en',
        // @ts-expect-error — no `fileName` on SwatchInput (chara-name privacy, 3.0.0)
        fileName: 'duskwight.chara',
      };
      expect(input.fileText).toContain('"Tribe": "Duskwight"');
    });

    it('prints only a known producer token — a hand-edited TypeName is omitted', async () => {
      // `TypeName` is free text the uploader controls; only the exporter
      // families print (as a fixed token), so the identifier line can never
      // carry a name smuggled in through that field.
      const base = parsedFixture('duskwight-heterochromia.chara');
      const named = await executeSwatch({
        fileText: JSON.stringify({ ...base, TypeName: 'Firstname Lastname' }),
        locale: 'en',
      });
      const known = await executeSwatch({
        fileText: JSON.stringify({ ...base, TypeName: 'Anamnesis Character File' }),
        locale: 'en',
      });

      expect(named.ok && known.ok).toBe(true);
      if (!named.ok || !known.ok) return;
      expect(named.svgString).not.toContain('Firstname');
      expect(named.svgString).not.toContain('FIRSTNAME');
      expect(named.embed.description).not.toContain('Firstname');
      expect(known.svgString).toContain('DUSKWIGHT ♀ · ANAMNESIS');
      expect(known.svgString).not.toContain('CHARACTER FILE');
    });
  });

  describe('BUG-006: off-grid eyes keep their L/R marker', () => {
    // The marker rides the slot LABEL line ("EYES·L"), not the address line.
    // The address line's off-grid token already fills its 56px lead budget
    // (I18N-011 in @xivdyetools/svg — "OFF GRID" alone clears it by ~1.4px),
    // so a suffix there used to ellipsise away on an off-grid row in 5 of 6
    // locales. The label line has real headroom for every locale's slot
    // short + "·LR" (worst case "AUGEN·LR" at ~60.96 of 56px once the lead
    // line's letterSpacing: 0.8 is counted — a bare `textWidth` call
    // understates it at 54.56px, since textWidth/fitText don't model
    // letter-spacing; the ~5px overhang past the 56px budget is absorbed by
    // the 10px gutter before the swatch pair, no collision, no ellipsis),
    // which is what makes the marker survive regardless of grid state or
    // locale. en is the primary case now that width is no longer a factor;
    // zh below is the kept CJK case.
    it('gives heterochromia off-grid eyes distinct ·L / ·R LABEL markers, addr unmarked', async () => {
      const result = await executeSwatch({ fileText: HETEROCHROMIA_OFF_GRID, locale: 'en' });

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      // Independent card inputs pin both winning colours and separate rows.
      const card = vi.mocked(generateSwatchCard).mock.calls.at(-1)![0];
      expect(card.rows).toHaveLength(2);
      expect(card.rows[0]).toMatchObject({ slotLabel: 'EYES·L', sourceHex: '#0000FF', addrWarn: true });
      expect(card.rows[1]).toMatchObject({ slotLabel: 'EYES·R', sourceHex: '#FF0000', addrWarn: true });
      expect(card.stripHexes).toEqual(['#0000FF', '#FF0000']);

      // The label carries the marker — the `<` confirms it is the full,
      // un-ellipsised text-node content.
      expect(result.svgString).toContain('EYES·L<');
      expect(result.svgString).toContain('EYES·R<');
      // The address line is the bare OFF-GRID token, on both rows, with no
      // suffix anywhere.
      expect(result.svgString).not.toContain('OFF GRID·');
      expect(result.svgString.match(/OFF GRID</g)?.length).toBe(2);

      // The marker also rides `label` into the embed's off-grid lines
      // (`card.swatchOffGrid`), not just the card row — pin the literal slot
      // names rather than something derived from the same lookup table.
      expect(result.embed.description).toContain('EYES·L off grid');
      expect(result.embed.description).toContain('EYES·R off grid');
    });

    it('gives heterochromia off-grid eyes their LABEL marker in a CJK locale too (zh)', async () => {
      const result = await executeSwatch({ fileText: HETEROCHROMIA_OFF_GRID, locale: 'zh' });

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      // "眼睛" (EYES) + "·L"/"·R" — well inside the 56px budget (see the fix
      // report), unlike the address line's "网格外" (OFF GRID), which is
      // deliberately left unmarked.
      expect(result.svgString).toContain('眼睛·L<');
      expect(result.svgString).toContain('眼睛·R<');
      expect(result.svgString).not.toContain('网格外·');
      expect(result.svgString.match(/网格外</g)?.length).toBe(2);
    });

    it('merges equal-colour off-grid eyes into one row with an ·LR LABEL marker', async () => {
      const result = await executeSwatch({
        fileText: HETEROCHROMIA_SHARED_OFF_GRID,
        locale: 'en',
      });

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const card = vi.mocked(generateSwatchCard).mock.calls.at(-1)![0];
      expect(card.rows).toHaveLength(1);
      expect(card.rows[0]).toMatchObject({ slotLabel: 'EYES·LR', sourceHex: '#0000FF', addrWarn: true });
      expect(card.stripHexes).toEqual(['#0000FF']);

      // Now visible directly (no locale/width workaround needed for ·LR).
      expect(result.svgString).toContain('EYES·LR<');
      expect(result.svgString).not.toContain('OFF GRID·');
      // Only one live row total (the merged eye row).
      expect(result.svgString.match(/OFF GRID</g)?.length).toBe(1);
    });
  });
});

describe('the lip line', () => {
  // The export stores Mouth 2 (lip-colour bit clear), which the library reads
  // as a disabled lip; setting the bit (130) keeps the lip live, so these
  // tests still pin the blend line against independent literal colours.
  const LIP_ON = { ...parsedFixture('duskwight-heterochromia.chara'), Mouth: 130 };

  it('names the color the blend was made from: the creator swatch for an unedited lip', async () => {
    const text = JSON.stringify(LIP_ON);
    const result = await executeSwatch({ fileText: text, locale: 'en' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.embed.description).toContain(
      'raw #621C33, blended #AE8F98'
    );
  });

  /**
   * The other arm: once the file's own lip colour beats the creator swatch
   * (off grid), the blend was made from that colour, so it is the raw one the
   * line names. Pure blue at the fixture's 0.6 opacity is nowhere near any
   * lip-sheet entry.
   */
  it('names the file’s own color as raw once it won the verdict', async () => {
    // Independently computed: fixture SkinColor decodes to #F0D5DE;
    // linear-sRGB composite of #0000FF at 0.6 over that skin is #9F8DF3.
    const text = JSON.stringify({ ...LIP_ON, MouthColor: '0, 0, 1, 0.6' });
    const result = await executeSwatch({ fileText: text, locale: 'en' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.embed.description).toContain(
      'Lip α 0.60 — raw #0000FF, blended #9F8DF3',
    );
    expect(result.embed.description).not.toContain('raw #621C33');
    const target = await executeSwatch({ fileText: text, locale: 'en', slot: 'lip' });
    if (!target.ok) throw new Error(target.errorMessage);
    expect(target.embed.description).toContain('LIP `#9F8DF3`');
  });
});

describe('slots the file leaves without an index', () => {
  /**
   * A live float with no index key behind it (`floatOnly`): the row is still
   * drawn, off grid, and the embed's off-grid line says there is no index
   * rather than printing `null` or borrowing the float for both values.
   */
  it('an eye with only a live float is an off-grid row whose index reads —', async () => {
    const text = JSON.stringify({ IsExtendedAppearanceValid: true, LeftEyeColor: '0, 0, 1' });
    const result = await executeSwatch({ fileText: text, locale: 'en' });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const card = vi.mocked(generateSwatchCard).mock.calls.at(-1)![0];
    expect(card.rows).toHaveLength(1);
    expect(card.rows[0]).toMatchObject({ slotLabel: 'EYES·L', sourceHex: '#0000FF', addr: 'OFF GRID', addrWarn: true });
    expect(card.stripHexes).toEqual(['#0000FF']);
    expect(result.svgString).toContain('OFF GRID<');
    expect(result.embed.description).toMatch(/off grid — index —, live #0000FF/);
    expect(result.embed.description).not.toContain('null');
  });

  /**
   * A real character file whose only colour field is switched off (the
   * highlights index with EnableHighlights false) parses fine but has nothing
   * live to match. That is a sentence, not an empty card, and the reply names
   * the problem in the reader's language. (A file with no colour field at all
   * never gets this far: the parser refuses it as some other JSON document.)
   */
  it('a file with no live colour slot is refused with NO_LIVE_SLOTS', async () => {
    const text = JSON.stringify({ EnableHighlights: false, Highlights: 36 });
    // Sanity: the fixture really resolves to a switched-off highlights slot with nothing to match.
    const highlights = (await readCharaForTools({ fileText: text })).slots.find(
      (s) => s.slot === 'highlights',
    );
    expect(highlights).toMatchObject({ active: false, interpretation: 'inactive', matchHex: null });

    const en = await executeSwatch({ fileText: text, locale: 'en' });
    expect(en).toEqual({
      ok: false,
      error: 'NO_LIVE_SLOTS',
      errorMessage: 'No live color slots in this file.',
    });

    const de = await executeSwatch({ fileText: text, locale: 'de' });
    expect(de).toMatchObject({ ok: false, error: 'NO_LIVE_SLOTS' });
    if (de.ok) return;
    expect(de.errorMessage).toBe(createTranslator('de').t('card.swatchNoSlots'));
    expect(de.errorMessage).not.toBe(en.ok ? '' : en.errorMessage);
  });
});

describe('executeSwatch — a generation failure is logged (BUG-125)', () => {
  /** Every argument the logger received, one string per argument. */
  const loggedLines = (warn: ReturnType<typeof vi.fn>): string[] =>
    warn.mock.calls.flat().map(String);

  /**
   * The final catch used to be bare. The line names the error's class and
   * never its message: core's parser and colour helpers quote what they were
   * given, and here that is the player's file (PRIVACY_POLICY §3).
   */
  it('logs the error class, never the message, when the card generator throws', async () => {
    vi.mocked(generateSwatchCard).mockImplementationOnce(() => {
      throw new RangeError('Real Name');
    });
    const warn = vi.fn();
    const result = await executeSwatch({ fileText: WITH_NICKNAME, locale: 'en', logger: { warn } });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBe('GENERATION_FAILED');

    const lines = loggedLines(warn);
    expect(lines).toContain('[swatch] generation failed: RangeError');
    for (const line of lines) expect(line).not.toContain('Real Name');
  });

  /**
   * The read's catch logs too: its try also runs the resolver and the
   * nickname strip, so a bot-side bug there used to look like an unreadable
   * file with nothing in the log. The line names the class and code only —
   * the parser's reason quotes field values from the file.
   */
  it('logs the parse failure by class and code, never the file', async () => {
    // A malformed colour no longer refuses the whole file (the library keeps
    // it as an unresolved slot), so this uses a structural refusal: a
    // duplicate key whose name and values carry the canary.
    const warn = vi.fn();
    const result = await executeSwatch({
      fileText: '{"HairTone":10,"Real Name":"Real Name","Real Name":"Real Name"}',
      locale: 'en',
      logger: { warn },
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBe('PARSE_FAILED');
    const lines = loggedLines(warn);
    expect(lines).toContainEqual(expect.stringMatching(/^\[swatch\] parse failed: \S+ DUPLICATE_KEY$/));
    for (const line of lines) expect(line).not.toContain('Real Name');
  });

  it('logs a bot-side failure inside the read, so it is not mistaken for a bad file', async () => {
    vi.mocked(resolveCharaForTools).mockImplementationOnce(() => {
      throw new TypeError('Real Name');
    });
    const warn = vi.fn();
    const result = await executeSwatch({ fileText: WITH_NICKNAME, locale: 'en', logger: { warn } });

    expect(result).toMatchObject({ ok: false, error: 'PARSE_FAILED' });
    const lines = loggedLines(warn);
    expect(lines).toContain('[swatch] parse failed: TypeError');
    for (const line of lines) expect(line).not.toContain('Real Name');
  });
});
