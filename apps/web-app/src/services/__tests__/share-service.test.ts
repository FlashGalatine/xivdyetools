/**
 * XIV Dye Tools - ShareService Unit Tests
 *
 * Pins the 5.0 share-URL grammar: every dye-class slot keys on a stainID,
 * bare colours travel as the slot's `hex*` param, and the two are mutually
 * exclusive per slot. The gradient (`start`/`end` vs `hexStart`/`hexEnd`)
 * and mixer (`dyeA`/`dyeB` vs `hexA`/`hexB`) rules mirror harmony's
 * (`dye` vs `hex`).
 *
 * @module services/__tests__/share-service.test
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mockDyes } from '../../__tests__/mocks/services';

const { mockGetByStainId, mockToastError, mockToastSuccess } = vi.hoisted(() => ({
  mockGetByStainId: vi.fn(),
  mockToastError: vi.fn(),
  mockToastSuccess: vi.fn(),
}));

vi.mock('../toast-service', () => ({
  ToastService: {
    error: mockToastError,
    success: mockToastSuccess,
    warning: vi.fn(),
    info: vi.fn(),
  },
}));

// The share URL carries the sharer's locale (og-worker localizes the unfurl
// from `?lang=` and from nothing else — OG-I18N-001); tests flip it here.
const langState = { locale: 'en' };
vi.mock('../language-service', () => ({
  LanguageService: {
    t: (key: string) => key,
    getCurrentLocale: () => langState.locale,
  },
}));

vi.mock('../dye-service-wrapper', () => ({
  dyeService: {
    getByStainId: mockGetByStainId,
  },
}));

vi.mock('@shared/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

import { ShareService } from '../share-service';

describe('ShareService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetByStainId.mockImplementation((id: number) => mockDyes.find((d) => d.stainID === id));
  });

  // ==========================================================================
  // validateShareParams — the per-slot "stainID XOR hex" rule
  // ==========================================================================

  describe('validateShareParams', () => {
    describe('swatch', () => {
      it('accepts a cell address (slot + i) — what swatch-tool writes', () => {
        expect(
          ShareService.validateShareParams({
            tool: 'swatch',
            params: { slot: 'eyes', i: 12, algo: 'ciede2000' },
          })
        ).toEqual([]);
        // i = 0 is a real cell
        expect(
          ShareService.validateShareParams({ tool: 'swatch', params: { slot: 'hair', i: 0 } })
        ).toEqual([]);
      });

      it('accepts a bare colour on hex, or the legacy color alias', () => {
        expect(
          ShareService.validateShareParams({ tool: 'swatch', params: { hex: 'aabbcc' } })
        ).toEqual([]);
        expect(
          ShareService.validateShareParams({ tool: 'swatch', params: { color: '#aabbcc' } })
        ).toEqual([]);
      });

      it('rejects a link with neither a cell nor a colour, and a malformed hex', () => {
        expect(
          ShareService.validateShareParams({ tool: 'swatch', params: { algo: 'ciede2000' } })
        ).toEqual(['Missing required parameter: slot + i (or hex)']);
        expect(
          ShareService.validateShareParams({ tool: 'swatch', params: { hex: 'zzz' } })
        ).toEqual(['Invalid hex color: zzz']);
        // slot without an index is not an address
        expect(
          ShareService.validateShareParams({ tool: 'swatch', params: { slot: 'eyes' } })
        ).toEqual(['Missing required parameter: slot + i (or hex)']);
      });

      it('validates a swatch link with slot + hex and no i', () => {
        // A full color selection (beta): the picker's color on its chip, no cell.
        expect(
          ShareService.validateShareParams({
            tool: 'swatch',
            params: { slot: 'skinColors', hex: 'C08060', algo: 'ciede2000', limit: 3 },
          })
        ).toEqual([]);
        expect(
          ShareService.validateShareParams({
            tool: 'swatch',
            params: { slot: 'eyeColors', hex: 'C0806' },
          })
        ).toEqual(['Invalid hex color: C0806']);
      });
    });

    describe('gradient', () => {
      it('accepts two stainID endpoints', () => {
        expect(
          ShareService.validateShareParams({ tool: 'gradient', params: { start: 1, end: 2 } })
        ).toEqual([]);
      });

      it('accepts two bare-colour endpoints', () => {
        expect(
          ShareService.validateShareParams({
            tool: 'gradient',
            params: { hexStart: 'aabbcc', hexEnd: '112233' },
          })
        ).toEqual([]);
      });

      it('accepts a mixed pair: one dye, one bare colour', () => {
        expect(
          ShareService.validateShareParams({
            tool: 'gradient',
            params: { start: 1, hexEnd: 'abc' },
          })
        ).toEqual([]);
      });

      it('rejects the pre-fix encoding of a custom endpoint (stainID 0)', () => {
        // `stainID ?? 0` was what the tool used to emit for a custom colour;
        // 0 is not a stainID and must never validate.
        const errors = ShareService.validateShareParams({
          tool: 'gradient',
          params: { start: 0, end: 2 },
        });
        expect(errors).toHaveLength(1);
        expect(errors[0]).toMatch(/start/);
      });

      it('rejects a slot with neither its stainID nor its hex', () => {
        const errors = ShareService.validateShareParams({ tool: 'gradient', params: {} });
        expect(errors).toHaveLength(2);
        expect(errors[0]).toMatch(/start/);
        expect(errors[1]).toMatch(/end/);
      });

      it('rejects a slot carrying both its stainID and its hex', () => {
        const errors = ShareService.validateShareParams({
          tool: 'gradient',
          params: { start: 1, hexStart: 'aabbcc', end: 2 },
        });
        expect(errors).toHaveLength(1);
        expect(errors[0]).toMatch(/start/);
        expect(errors[0]).toMatch(/hexStart/);
      });

      it('rejects a malformed hex', () => {
        const errors = ShareService.validateShareParams({
          tool: 'gradient',
          params: { start: 1, hexEnd: 'zzzzzz' },
        });
        expect(errors).toHaveLength(1);
        expect(errors[0]).toMatch(/hexEnd/);
      });
    });

    describe('mixer', () => {
      it('accepts two stainID inputs', () => {
        expect(
          ShareService.validateShareParams({
            tool: 'mixer',
            params: { dyeA: 1, dyeB: 2, ratio: 50 },
          })
        ).toEqual([]);
      });

      it('accepts bare-colour inputs', () => {
        expect(
          ShareService.validateShareParams({
            tool: 'mixer',
            params: { hexA: 'aabbcc', dyeB: 2, ratio: 50 },
          })
        ).toEqual([]);
        expect(
          ShareService.validateShareParams({
            tool: 'mixer',
            params: { hexA: 'aabbcc', hexB: '#112233', ratio: 50 },
          })
        ).toEqual([]);
      });

      it('rejects the pre-fix encoding of a custom input (stainID 0)', () => {
        const errors = ShareService.validateShareParams({
          tool: 'mixer',
          params: { dyeA: 1, dyeB: 0 },
        });
        expect(errors).toHaveLength(1);
        expect(errors[0]).toMatch(/dyeB/);
      });

      it('rejects a slot carrying both its stainID and its hex', () => {
        const errors = ShareService.validateShareParams({
          tool: 'mixer',
          params: { dyeA: 1, hexA: 'aabbcc', dyeB: 2 },
        });
        expect(errors).toHaveLength(1);
        expect(errors[0]).toMatch(/dyeA/);
      });

      it('rejects a malformed hex', () => {
        const errors = ShareService.validateShareParams({
          tool: 'mixer',
          params: { dyeA: 1, hexB: '12345' },
        });
        expect(errors).toHaveLength(1);
        expect(errors[0]).toMatch(/hexB/);
      });
    });

    describe('harmony', () => {
      it('accepts a bare-colour base (what the tool emits for a custom base)', () => {
        expect(
          ShareService.validateShareParams({
            tool: 'harmony',
            params: { hex: 'aabbcc', harmony: 'complementary' },
          })
        ).toEqual([]);
      });

      it('rejects a base carrying both dye and hex', () => {
        const errors = ShareService.validateShareParams({
          tool: 'harmony',
          params: { dye: 1, hex: 'aabbcc', harmony: 'complementary' },
        });
        expect(errors).toHaveLength(1);
        expect(errors[0]).toMatch(/dye/);
      });

      it('still requires the harmony type', () => {
        const errors = ShareService.validateShareParams({
          tool: 'harmony',
          params: { dye: 1 } as never,
        });
        expect(errors).toEqual(['Missing required parameter: harmony']);
      });
    });

    // og-worker's crawler route reads `?colors=` with
    // `.replace(/^#/, '').toUpperCase()` then `/^[0-9A-F]{6}$/`, and slices the
    // survivors to 5 — so anything this accepts but that filter drops would
    // unfurl as a card the page disagrees with.
    describe('extractor', () => {
      it('accepts a palette of bare RRGGBB entries plus the matching method', () => {
        expect(
          ShareService.validateShareParams({
            tool: 'extractor',
            params: { colors: ['8E5A3C', 'C9A96A', '112233'], algo: 'ciede2000' },
          })
        ).toEqual([]);
      });

      it('accepts the full five the OG card can draw and rejects a sixth', () => {
        const five = ['8E5A3C', 'C9A96A', '112233', 'AABBCC', 'FFFFFF'];
        expect(
          ShareService.validateShareParams({ tool: 'extractor', params: { colors: five } })
        ).toEqual([]);

        const errors = ShareService.validateShareParams({
          tool: 'extractor',
          params: { colors: [...five, '000000'] },
        });
        expect(errors).toHaveLength(1);
        expect(errors[0]).toMatch(/at most 5/);
      });

      it('rejects a non-hex entry, naming it', () => {
        const errors = ShareService.validateShareParams({
          tool: 'extractor',
          params: { colors: ['8E5A3C', 'ZZZZZZ'] },
        });
        expect(errors).toHaveLength(1);
        expect(errors[0]).toMatch(/ZZZZZZ/);
      });

      it('rejects the 3-digit shorthand — og-worker drops it from the unfurl', () => {
        const errors = ShareService.validateShareParams({
          tool: 'extractor',
          params: { colors: ['abc'] },
        });
        expect(errors).toHaveLength(1);
        expect(errors[0]).toMatch(/abc/);
      });

      it('rejects an RRGGBB-share pair — that spelling is the image path only', () => {
        const errors = ShareService.validateShareParams({
          tool: 'extractor',
          params: { colors: ['8E5A3C-31'] },
        });
        expect(errors).toHaveLength(1);
        expect(errors[0]).toMatch(/8E5A3C-31/);
      });

      it('rejects a link with no palette at all — the colours ARE the link', () => {
        expect(
          ShareService.validateShareParams({ tool: 'extractor', params: { algo: 'ciede2000' } })
        ).toEqual(['Missing required parameter: colors']);
        expect(
          ShareService.validateShareParams({ tool: 'extractor', params: { colors: [] } })
        ).toEqual(['Missing required parameter: colors']);
      });
    });
  });

  // ==========================================================================
  // parseSharedPaletteColor — the extractor palette grammar, read side
  // ==========================================================================

  describe('parseSharedPaletteColor', () => {
    it('upper-cases and strips a leading # from a well-formed entry', () => {
      expect(ShareService.parseSharedPaletteColor('8e5a3c')).toBe('8E5A3C');
      expect(ShareService.parseSharedPaletteColor('#c9a96a')).toBe('C9A96A');
      expect(ShareService.parseSharedPaletteColor(' AABBCC ')).toBe('AABBCC');
    });

    it('accepts the NUMBER parseUrl() hands back for an all-digit entry', () => {
      // `?colors=112233` round-trips as a number through parseListParam
      expect(ShareService.parseSharedPaletteColor(112233)).toBe('112233');
    });

    it('rejects anything og-worker would filter out of the unfurl', () => {
      expect(ShareService.parseSharedPaletteColor('abc')).toBeNull();
      expect(ShareService.parseSharedPaletteColor('8E5A3C-31')).toBeNull();
      expect(ShareService.parseSharedPaletteColor('8E5A3CD')).toBeNull();
      expect(ShareService.parseSharedPaletteColor('ZZZZZZ')).toBeNull();
      expect(ShareService.parseSharedPaletteColor('')).toBeNull();
      expect(ShareService.parseSharedPaletteColor(null)).toBeNull();
      expect(ShareService.parseSharedPaletteColor(-1)).toBeNull();
    });
  });

  // ==========================================================================
  // generateUrl — the hex slot is emitted instead of (not beside) the dye slot
  // ==========================================================================

  describe('generateUrl', () => {
    it("carries the sharer's locale as ?lang= when it is not English (OG-I18N-001)", () => {
      langState.locale = 'ja';
      try {
        const { url } = ShareService.generateUrl({
          tool: 'harmony',
          params: { dye: 1, harmony: 'triadic' },
        });
        expect(new URL(url).searchParams.get('lang')).toBe('ja');
      } finally {
        langState.locale = 'en';
      }
    });

    it('keeps English share URLs free of ?lang= (stable og cache keys)', () => {
      const { url } = ShareService.generateUrl({
        tool: 'harmony',
        params: { dye: 1, harmony: 'triadic' },
      });
      expect(new URL(url).searchParams.get('lang')).toBeNull();
    });

    it('emits hexStart/hexEnd for bare-colour gradient endpoints', () => {
      const { url } = ShareService.generateUrl({
        tool: 'gradient',
        params: { hexStart: 'aabbcc', end: 2, steps: 5 },
      });
      const q = new URL(url).searchParams;
      expect(q.get('hexStart')).toBe('aabbcc');
      expect(q.get('start')).toBeNull();
      expect(q.get('end')).toBe('2');
      expect(q.get('hexEnd')).toBeNull();
    });

    it('emits hexA/hexB for bare-colour mixer inputs', () => {
      const { url } = ShareService.generateUrl({
        tool: 'mixer',
        params: { dyeA: 1, hexB: '112233', ratio: 75 },
      });
      const q = new URL(url).searchParams;
      expect(q.get('dyeA')).toBe('1');
      expect(q.get('hexA')).toBeNull();
      expect(q.get('hexB')).toBe('112233');
      expect(q.get('dyeB')).toBeNull();
      expect(q.get('ratio')).toBe('75');
    });

    it('builds on beta.xivdyetools.app only when asked', () => {
      const data = {
        tool: 'swatch' as const,
        params: { slot: 'eyeColors', hex: 'AABBCC', algo: 'ciede2000' as const, limit: 3 },
      };
      const beta = ShareService.generateUrl(data, { origin: 'beta' }).url;
      expect(beta.startsWith('https://beta.xivdyetools.app/swatch/')).toBe(true);
      expect(new URL(beta).searchParams.get('hex')).toBe('AABBCC');
      expect(new URL(beta).searchParams.get('v')).toBe('1');

      expect(ShareService.generateUrl(data).url.startsWith('https://xivdyetools.app/swatch/')).toBe(
        true
      );
      expect(
        ShareService.generateUrl(data, { origin: 'production' }).url.startsWith(
          'https://xivdyetools.app/swatch/'
        )
      ).toBe(true);
    });

    it('shareAndCopy copies the link built on the origin it is given', async () => {
      const writeText = vi.fn(() => Promise.resolve());
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
      const data = { tool: 'swatch' as const, params: { slot: 'eyeColors', hex: 'AABBCC' } };

      const beta = await ShareService.shareAndCopy(data, { origin: 'beta' });
      expect(beta?.url.startsWith('https://beta.xivdyetools.app/swatch/')).toBe(true);
      expect(writeText).toHaveBeenLastCalledWith(beta?.url);

      const production = await ShareService.shareAndCopy(data);
      expect(production?.url.startsWith('https://xivdyetools.app/swatch/')).toBe(true);
    });
  });

  // ==========================================================================
  // parseSharedHex — read side of the hex slots
  // ==========================================================================

  describe('parseSharedHex', () => {
    it('normalizes RRGGBB, #RRGGBB and RGB', () => {
      expect(ShareService.parseSharedHex('AaBbCc')).toBe('#aabbcc');
      expect(ShareService.parseSharedHex('#aabbcc')).toBe('#aabbcc');
      expect(ShareService.parseSharedHex('abc')).toBe('#aabbcc');
      expect(mockToastError).not.toHaveBeenCalled();
    });

    it('accepts an all-digit hex that parseUrl coerced to a number', () => {
      // parseUrl() turns "112233" into the number 112233 — the value is
      // still a valid RRGGBB and must not be lost on the way in.
      const parsed = ShareService.parseUrl(
        'https://xivdyetools.app/gradient/?hexStart=112233&end=2&v=1'
      );
      expect(parsed?.params.hexStart).toBe(112233);
      expect(ShareService.parseSharedHex(parsed!.params.hexStart)).toBe('#112233');
    });

    it('rejects a malformed value loudly', () => {
      expect(ShareService.parseSharedHex('zzzzzz')).toBeNull();
      expect(ShareService.parseSharedHex(undefined)).toBeNull();
      expect(mockToastError).toHaveBeenCalledWith('share.invalidHex');
    });
  });

  // ==========================================================================
  // resolveSharedDye — stainID grammar, loud rejection of legacy itemIDs
  // ==========================================================================

  describe('resolveSharedDye', () => {
    it('resolves a stainID', () => {
      expect(ShareService.resolveSharedDye(2)).toBe(mockDyes[1]);
      expect(ShareService.resolveSharedDye('2')).toBe(mockDyes[1]);
    });

    it('rejects a legacy itemID loudly instead of guessing', () => {
      expect(ShareService.resolveSharedDye(5729)).toBeNull();
      expect(mockToastError).toHaveBeenCalledWith('share.legacyLink');
      expect(mockGetByStainId).not.toHaveBeenCalled();
    });

    it('rejects an unknown stainID loudly', () => {
      expect(ShareService.resolveSharedDye(200)).toBeNull();
      expect(mockToastError).toHaveBeenCalledWith('share.invalidDye');
    });
  });

  // ==========================================================================
  // copyToClipboard — the toasts are keyed, never English literals
  // ==========================================================================

  describe('copyToClipboard toasts', () => {
    const setClipboard = (impl: (() => Promise<void>) | null): void => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: impl ? { writeText: vi.fn(impl) } : undefined,
      });
    };

    it('reports success through share.linkCopied', async () => {
      setClipboard(() => Promise.resolve());

      await expect(
        ShareService.copyToClipboard('https://xivdyetools.app/harmony/?dye=2&v=1')
      ).resolves.toBe(true);
      expect(mockToastSuccess).toHaveBeenCalledWith('share.linkCopied');
    });

    it('reports a total failure through errors.copyLinkFailed + share.copyManually', async () => {
      setClipboard(() => Promise.reject(new Error('denied')));
      // Kill the textarea fallback too, so both paths fail. jsdom has no
      // execCommand at all, so this has to be defined rather than spied on.
      Object.defineProperty(document, 'execCommand', {
        configurable: true,
        value: vi.fn(() => false),
      });

      await expect(
        ShareService.copyToClipboard('https://xivdyetools.app/harmony/?dye=2&v=1')
      ).resolves.toBe(false);
      expect(mockToastError).toHaveBeenCalledWith('errors.copyLinkFailed', 'share.copyManually');
    });
  });

  // ==========================================================================
  // List params (BUG-015)
  // ==========================================================================

  describe('parseUrl list params', () => {
    const parse = (query: string) =>
      ShareService.parseUrl(`https://xivdyetools.app/comparison/?${query}&v=1`)?.params;

    /**
     * `dyes` must be a list at every arity. Both consumers gate on
     * `Array.isArray`, so a bare number silently restores nothing while the
     * page still loads — the failure reads as "wrong dyes", not as an error.
     */
    it.each([
      ['three ids', 'dyes=45,102,7', [45, 102, 7]],
      ['two ids', 'dyes=45,102', [45, 102]],
      ['one id', 'dyes=45', [45]],
    ])('parses %s as an array', (_label, query, expected) => {
      expect(parse(query)?.dyes).toEqual(expected);
    });

    /**
     * `colors` (extractor) is in LIST_PARAMS for the same reason: a
     * one-colour palette is still a palette, and the consumer loops it.
     */
    it.each([
      ['a three-colour palette', 'colors=8E5A3C,C9A96A,112233', ['8E5A3C', 'C9A96A', '112233']],
      ['a one-colour palette', 'colors=8E5A3C', ['8E5A3C']],
    ])('parses %s as an array', (_label, query, expected) => {
      expect(parse(query)?.colors).toEqual(expected);
    });

    it('gives a one-id list the same shape as a multi-id list', () => {
      const one = parse('dyes=45')?.dyes;
      const many = parse('dyes=45,102')?.dyes;
      expect(Array.isArray(one)).toBe(true);
      expect(Array.isArray(many)).toBe(true);
      expect(typeof one).toBe(typeof many);
    });

    it('keeps a non-list numeric param scalar', () => {
      // Only keys in LIST_PARAMS become arrays; `dye` stays a number so the
      // single-dye receivers that read it are unaffected.
      expect(parse('dye=45')?.dye).toBe(45);
    });

    it('does not coerce a leading-zero value into a number', () => {
      // parseFloat('012345') is 12345; the round-trip check keeps it a string
      // so a bare colour starting with a digit survives the parse.
      expect(parse('hexes=012345,123456')?.hexes).toEqual(['012345', '123456']);
    });

    it('reads true and false, and leaves 1 and 0 as numbers', () => {
      expect(parse('flag=true')?.flag).toBe(true);
      expect(parse('flag=false')?.flag).toBe(false);
      expect(parse('flag=1')?.flag).toBe(1);
      expect(parse('flag=0')?.flag).toBe(0);
    });
  });
});
