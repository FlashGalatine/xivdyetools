/**
 * SwatchTool full color mode (beta): the Palette / Full color switch on the skin, eye,
 * hair and highlights chips, the lazily imported picker panel, and a picked color as
 * the selection. `FULL_COLOR_MODE` is flipped through the constants mock; the panel
 * module is the real one, wrapped so each mount is recorded.
 *
 * The mocks follow swatch-tool.test.ts.
 *
 * @module components/__tests__/swatch-tool.full-color.test
 */

import { describe, it, expect, beforeEach, afterEach, beforeAll, vi } from 'vitest';
import type { Dye } from '@xivdyetools/types';
import { makeImportedCharacter, makeImportedSlot } from '../../__tests__/mocks/imported-chara';
import { SwatchTool } from '../swatch-tool';
import { CharaSessionService } from '@services/chara-session-service';
import { ConfigController } from '@services/index';
import type { SwatchConfig } from '@shared/tool-config-types';
import { createTestContainer, cleanupTestContainer } from '../../__tests__/component-utils';
import { mockDyes } from '../../__tests__/mocks/services';
import type { FullColorPanelOptions } from '../swatch-full-color';

interface MountRecord {
  options: FullColorPanelOptions;
  setWho: ReturnType<typeof vi.fn>;
}

const { fc, mockGetAllDyes, mockGetDyeById, mockCharaFindClosestDyes } = vi.hoisted(() => ({
  fc: { gate: false, loads: 0, mounts: [] as MountRecord[] },
  mockGetAllDyes: vi.fn(),
  mockGetDyeById: vi.fn(),
  mockCharaFindClosestDyes: vi.fn(),
}));

vi.mock('@shared/constants', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  get FULL_COLOR_MODE() {
    return fc.gate;
  },
}));

// Counts every load. With the gate off a load is a failure, so the factory throws.
vi.mock('../swatch-full-color', async (importOriginal) => {
  fc.loads++;
  if (!fc.gate) throw new Error('the full color module was loaded with the gate off');
  const real = await importOriginal<typeof import('../swatch-full-color')>();
  return {
    ...real,
    mountFullColorPanel: (container: HTMLElement, options: FullColorPanelOptions) => {
      const panel = real.mountFullColorPanel(container, options);
      const setWho = vi.fn(panel.setWho);
      fc.mounts.push({ options, setWho });
      return { ...panel, setWho };
    },
  };
});

vi.mock('@services/dye-service-wrapper', () => ({
  DyeService: {
    getInstance: vi.fn().mockReturnValue({
      getAllDyes: mockGetAllDyes,
      getDyeById: mockGetDyeById,
      findClosestDyes: vi.fn(),
      getCategories: vi.fn().mockReturnValue(['Base', 'Craft']),
    }),
  },
}));

vi.mock('@services/index', () => ({
  getContrastColor: vi.fn(() => '#FFFFFF'),
  ThemeService: {
    getCurrentTheme: vi.fn().mockReturnValue('standard-dark'),
    getAllThemes: vi.fn().mockReturnValue([]),
    isDarkMode: vi.fn().mockReturnValue(true),
    setTheme: vi.fn(),
    subscribe: vi.fn().mockReturnValue(() => {}),
  },
  dyeService: {
    getAllDyes: mockGetAllDyes,
    getDyeById: mockGetDyeById,
    findClosestDyes: vi.fn(),
    getCategories: vi.fn().mockReturnValue(['Base', 'Craft']),
  },
  LanguageService: {
    t: (key: string) => key,
    tInterpolate: (key: string, params: Record<string, string>) =>
      `${key}: ${Object.values(params).join('/')}`,
    getDyeName: (itemId: number) => `Dye-${itemId}`,
    getRace: (key: string) => `race:${key}`,
    getClan: (key: string) => `clan:${key}`,
    getAcquisition: (key: string) => `acq:${key}`,
    getCurrency: (key: string) => `cur:${key}`,
    getVisionType: (key: string) => `vision:${key}`,
    getCurrentLocale: () => 'en',
    subscribe: vi.fn().mockReturnValue(() => {}),
  },
  StorageService: {
    getItem: vi.fn((key: string) => (key === 'xivdyetools_swatch_v3_migrated' ? true : null)),
    setItem: vi.fn(),
    removeItem: vi.fn(),
  },
  ColorService: {
    hexToRgb: vi.fn((hex: string) => ({
      r: parseInt(hex.slice(1, 3), 16) || 0,
      g: parseInt(hex.slice(3, 5), 16) || 0,
      b: parseInt(hex.slice(5, 7), 16) || 0,
    })),
    getDistanceForMethod: vi.fn(() => 15),
    calculateDistanceWithMethod: vi.fn(() => 15),
    calculateColorDistance: vi.fn(() => 15),
    getColorDistance: vi.fn(() => 15),
    getDeltaE: vi.fn(() => 15),
  },
  MarketBoardService: {
    getInstance: vi.fn().mockReturnValue({
      getShowPrices: vi.fn().mockReturnValue(false),
      getWorldNameForPrice: vi.fn().mockReturnValue(null),
      fetchPricesForDyes: vi.fn().mockResolvedValue(new Map()),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  },
  ConfigController: {
    getInstance: vi.fn().mockReturnValue({
      getConfig: vi.fn().mockReturnValue({}),
      subscribe: vi.fn().mockReturnValue(() => {}),
      setConfig: vi.fn(),
    }),
  },
  RouterService: {
    subscribe: vi.fn().mockReturnValue(() => {}),
    getCurrentToolId: vi.fn().mockReturnValue('swatch'),
    navigateTo: vi.fn(),
  },
}));

/** Every palette starts at a non-black cell, so PREVIOUS never equals the panel's fallback. */
vi.mock('@xivdyetools/core', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  CharacterColorService: class MockCharacterColorService {
    private mockColors = Array.from({ length: 24 }, (_, i) => {
      const hex = `#${((i + 1) * 10).toString(16).padStart(2, '0').repeat(3)}`.toUpperCase();
      const v = (i + 1) * 10;
      return { index: i, hex, rgb: { r: v, g: v, b: v } };
    });
    getEyeColors() {
      return this.mockColors;
    }
    getHighlightColors() {
      return this.mockColors;
    }
    getLipColorsDark() {
      return this.mockColors;
    }
    getLipColorsLight() {
      return this.mockColors;
    }
    getTattooColors() {
      return this.mockColors;
    }
    getFacePaintColorsDark() {
      return this.mockColors;
    }
    getFacePaintColorsLight() {
      return this.mockColors;
    }
    async getHairColors() {
      return this.mockColors;
    }
    async getSkinColors() {
      return this.mockColors;
    }
    findClosestDyes(...args: unknown[]) {
      return mockCharaFindClosestDyes(...args) ?? [];
    }
  },
}));

vi.mock('@shared/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

vi.mock('@components/v4/result-card', () => ({}));

vi.mock('@services/chara-resolve-service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@services/chara-resolve-service')>()),
  resolveCharaEquipment: vi.fn(() => new Promise(() => {})),
}));

const CATEGORIES = [
  'eyeColors',
  'hairColors',
  'highlightColors',
  'skinColors',
  'tattooColors',
  'lipColorsDark',
  'lipColorsLight',
  'facePaintColorsDark',
  'facePaintColorsLight',
] as const;
const FULL_COLOR_CATEGORIES = ['eyeColors', 'hairColors', 'highlightColors', 'skinColors'];

/** The mock palette's first cell (see the core mock above). */
const FIRST_HEX = '#0A0A0A';

interface ToolInternals {
  selectionContext: { source: string; hex?: string; category?: string } | null;
  selectedColor: unknown;
  buildSelectionExcerpt: (anchor: number) => HTMLElement;
  pickCharaSlot: (hex: string, gridRef: unknown, slot: string) => void;
  fullColorPanel: unknown;
}

describe('SwatchTool full color mode', () => {
  let container: HTMLElement;
  let rightPanel: HTMLElement;
  let tool: SwatchTool | null;

  beforeEach(() => {
    container = createTestContainer();
    rightPanel = document.createElement('div');
    container.appendChild(rightPanel);
    tool = null;
    fc.mounts = [];
    vi.clearAllMocks();
    mockGetAllDyes.mockReturnValue(mockDyes);
    mockGetDyeById.mockImplementation((id: number) => mockDyes.find((d) => d.id === id));
    // Core's matcher as far as these tests need it: the first `count` dyes of the pool.
    mockCharaFindClosestDyes.mockImplementation(
      (_color: unknown, pool: { getAllDyes: () => Dye[] }, options: { count: number }) =>
        pool
          .getAllDyes()
          .slice(0, options.count)
          .map((dye, rank) => ({ dye, distance: rank + 1 }))
    );
    Element.prototype.scrollIntoView = vi.fn();
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
  });

  afterEach(() => {
    tool?.destroy();
    CharaSessionService.setSession(null);
    cleanupTestContainer(container);
    vi.restoreAllMocks();
    vi.mocked(ConfigController.getInstance().getConfig).mockImplementation(() => ({}) as never);
  });

  const mount = (): SwatchTool => {
    const t = new SwatchTool(container, { leftPanel: rightPanel, rightPanel, drawerContent: null });
    t.init();
    return t;
  };
  const flush = async () => {
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 0));
  };
  const internals = () => tool as unknown as ToolInternals;
  const seedController = (config: Partial<SwatchConfig>) =>
    vi
      .mocked(ConfigController.getInstance().getConfig)
      .mockImplementation(((key: string) => (key === 'swatch' ? config : {})) as never);

  const modeSwitch = () => rightPanel.querySelector<HTMLElement>('[data-swatch-mode]');
  const modeButton = (mode: 'palette' | 'full') =>
    rightPanel.querySelector<HTMLButtonElement>(`[data-swatch-mode] [data-mode="${mode}"]`)!;
  const host = () => rightPanel.querySelector<HTMLElement>('[data-full-color-host]');
  const panelShown = () => host()?.querySelector('[data-full-color-panel]') ?? null;
  const cells = (): HTMLButtonElement[] =>
    Array.from(rightPanel.querySelectorAll<HTMLButtonElement>('button[data-index]'));
  const grid = () => cells()[0]?.parentElement as HTMLElement;
  const outlined = () => cells().filter((c) => c.style.outline.includes('var(--theme-primary)'));
  const cards = () =>
    Array.from(
      rightPanel.querySelectorAll<HTMLElement & { data?: { dye: Dye } }>('v4-result-card')
    );
  const railChip = (labelKey: string): HTMLButtonElement =>
    Array.from(rightPanel.querySelectorAll<HTMLButtonElement>('button')).find(
      (b) => b.textContent === labelKey
    )!;
  const lastMatch = () => {
    const calls = mockCharaFindClosestDyes.mock.calls;
    const [color, , options] = calls[calls.length - 1] as [
      { index: number; hex: string },
      unknown,
      { count: number; matchingMethod: string },
    ];
    return { color, options };
  };
  const switchToFull = async (): Promise<void> => {
    modeButton('full').click();
    await vi.waitFor(() => expect(panelShown()).not.toBeNull());
  };
  /** Commit a hex through a picker's hex field, as typing it and pressing Enter does. */
  const commitHex = (category: string, hex: string): void => {
    const field = host()!.querySelector<HTMLInputElement>(
      `[data-fc-picker="${category}"] [data-fc="hex"]`
    )!;
    field.value = hex.replace('#', '');
    field.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const showChip = async (category: string): Promise<void> => {
    tool!.setConfig({ colorSheet: category as SwatchConfig['colorSheet'] });
    await flush();
  };

  describe('gate off (production)', () => {
    it('renders no mode switch on any chip', async () => {
      tool = mount();
      await flush();
      for (const category of CATEGORIES) {
        await showChip(category);
        expect(modeSwitch(), category).toBeNull();
        expect(host(), category).toBeNull();
      }
    });

    it('never imports the full color module', async () => {
      tool = mount();
      await flush();
      // Even a remembered mode cannot open the panel with the gate off.
      (tool as unknown as { fullColorMode: Record<string, boolean> }).fullColorMode.eyeColors =
        true;
      await showChip('hairColors');
      await showChip('eyeColors');
      await flush();

      expect(fc.loads).toBe(0);
      expect(cells()).toHaveLength(24);
      expect(grid().style.display).not.toBe('none');
    });
  });

  describe('gate on', () => {
    beforeAll(() => {
      fc.gate = true;
    });

    it('shows the switch on skin, eye, hair and highlights only', async () => {
      tool = mount();
      await flush();
      for (const category of CATEGORIES) {
        await showChip(category);
        const shown = modeSwitch();
        if (FULL_COLOR_CATEGORIES.includes(category)) {
          expect(shown, category).not.toBeNull();
          expect(shown!.getAttribute('role')).toBe('radiogroup');
          expect(shown!.getAttribute('aria-label')).toBe('fullColor.modeLabel');
          expect(modeButton('palette').getAttribute('aria-checked')).toBe('true');
          expect(modeButton('full').getAttribute('aria-checked')).toBe('false');
        } else {
          expect(shown, category).toBeNull();
        }
      }
    });

    it('Full color hides the grid and the Evercold notice and mounts the panel', async () => {
      tool = mount();
      await flush();
      expect(rightPanel.querySelector('.evercold-notice')).not.toBeNull();

      await switchToFull();

      expect(grid().style.display).toBe('none');
      expect(rightPanel.querySelector<HTMLElement>('.evercold-notice')!.style.display).toBe('none');
      expect(host()!.style.display).not.toBe('none');
      expect(fc.mounts).toHaveLength(1);
      expect(fc.mounts[0].options.category).toBe('eyeColors');
      expect(modeButton('full').getAttribute('aria-checked')).toBe('true');
      // The palette name without a count
      expect(rightPanel.querySelector('.section-title')!.textContent).toBe(
        'tools.character.eyeColors'
      );
    });

    it('selects PREVIOUS at once: matches, card and Share are live', async () => {
      tool = mount();
      await flush();

      await switchToFull();

      expect(fc.mounts[0].options.previous).toEqual({ eyeColors: FIRST_HEX });
      expect(internals().selectionContext).toEqual({
        source: 'picker',
        hex: FIRST_HEX,
        category: 'eyeColors',
      });
      expect(lastMatch().color.hex).toBe(FIRST_HEX);
      // maxResults defaults to 3
      expect(cards()).toHaveLength(3);
      const empty = rightPanel.querySelector<HTMLElement>('.v5-empty-state')!;
      expect(empty.style.display).toBe('none');
      // Card and Share: Tasks 5 and 6.
    });

    it('uses the selected cell as PREVIOUS', async () => {
      tool = mount();
      await flush();
      const cell = cells()[5];
      const cellHex = cell.title.split(' · ')[1];
      cell.click();

      await switchToFull();

      expect(fc.mounts[0].options.previous.eyeColors).toBe(cellHex);
      expect(lastMatch().color.hex).toBe(cellHex);
      expect(internals().selectedColor).toBeNull();
    });

    it('a picked color re-runs the match with the same method, limit and filters', async () => {
      // A metallic dye ranks nearest, so the filter below has something to drop.
      const metallic = mockDyes.find((d) => d.isMetallic)!;
      mockGetAllDyes.mockReturnValue([metallic, ...mockDyes.filter((d) => d !== metallic)]);
      seedController({ maxResults: 5, matchingMethod: 'oklab' });
      tool = mount();
      await flush();
      await switchToFull();

      commitHex('eyeColors', '#336699');

      expect(lastMatch().color.hex).toBe('#336699');
      expect(lastMatch().options).toEqual({ count: 5, matchingMethod: 'oklab' });
      expect(cards()).toHaveLength(5);
      expect(cards()[0].data?.dye.id).toBe(metallic.id);

      // A filter change re-runs the picked color's match.
      mockCharaFindClosestDyes.mockClear();
      tool.setConfig({ dyeFilters: { excludeMetallic: true } as never });
      expect(lastMatch().color.hex).toBe('#336699');
      expect(cards()).toHaveLength(5);
      expect(cards().some((c) => c.data?.dye.isMetallic)).toBe(false);
    });

    it('Palette clears the picker selection and restores no cell', async () => {
      tool = mount();
      await flush();
      cells()[5].click();
      await switchToFull();

      modeButton('palette').click();

      expect(internals().selectionContext).toBeNull();
      expect(cards()).toHaveLength(0);
      expect(outlined()).toHaveLength(0);
      expect(panelShown()).toBeNull();
      expect(grid().style.display).not.toBe('none');
      expect(modeButton('palette').getAttribute('aria-checked')).toBe('true');
    });

    it('a chip change clears the picker selection and remembers each chip mode', async () => {
      tool = mount();
      await flush();
      await switchToFull();

      railChip('swatch.palTattoo').click();
      await flush();

      expect(internals().selectionContext).toBeNull();
      expect(cards()).toHaveLength(0);
      expect(panelShown()).toBeNull();
      expect(modeSwitch()).toBeNull();

      // Highlights was never switched: it opens in Palette.
      railChip('swatch.palHighlight').click();
      await flush();
      expect(modeButton('palette').getAttribute('aria-checked')).toBe('true');
      expect(grid().style.display).not.toBe('none');
      expect(panelShown()).toBeNull();

      // Eye remembers Full color.
      railChip('swatch.palEye').click();
      await vi.waitFor(() => expect(panelShown()).not.toBeNull());
      expect(modeButton('full').getAttribute('aria-checked')).toBe('true');
      expect(fc.mounts).toHaveLength(2);
    });

    it('a slot pick on a full color chip returns that chip to Palette', async () => {
      tool = mount();
      await flush();
      await switchToFull();

      internals().pickCharaSlot(
        '#AA3344',
        { paletteBase: 'eyeColors', variant: null, sheetIndex: 3 },
        'leftEye'
      );

      expect(panelShown()).toBeNull();
      expect(internals().fullColorPanel).toBeNull();
      expect(grid().style.display).not.toBe('none');
      expect(modeButton('palette').getAttribute('aria-checked')).toBe('true');
      expect(internals().selectionContext?.source).toBe('slot');
    });

    it('a clan or gender change calls setWho and keeps the selection', async () => {
      tool = mount();
      await flush();
      await showChip('skinColors');
      await switchToFull();
      const setWho = fc.mounts[0].setWho;
      const picked = internals().selectionContext;

      tool.setConfig({ race: 'Highlander', gender: 'Female' });
      await flush();

      expect(setWho).toHaveBeenLastCalledWith('Highlander', 'Female');
      expect(internals().selectionContext).toBe(picked);
      expect(cards()).toHaveLength(3);
      expect(fc.mounts).toHaveLength(1);

      // A loaded .chara locks them: the session itself tells the panel too.
      CharaSessionService.setSession({
        fileName: 'test.chara',
        resolved: makeImportedCharacter({
          race: null,
          tribe: 'Raen',
          gender: 'Male',
          nickname: 'Test Subject',
          slots: [makeImportedSlot({ slot: 'skin', index: 1, sheetIndex: 1 })],
        }),
      });
      await flush();

      expect(setWho).toHaveBeenLastCalledWith('Raen', 'Male');
      expect(internals().selectionContext).toBe(picked);
      expect(cards()).toHaveLength(3);
      expect(fc.mounts).toHaveLength(1);
    });

    it('does not mount after destroy() during the import', async () => {
      tool = mount();
      await flush();
      modeButton('full').click();
      const pendingHost = host();
      tool.destroy();
      await flush();
      await flush();

      expect(fc.mounts).toHaveLength(0);
      expect(pendingHost?.childElementCount ?? 0).toBe(0);
      tool = null;
    });

    it('does not mount after a chip or mode change during the import', async () => {
      tool = mount();
      await flush();
      modeButton('full').click();
      modeButton('palette').click();
      await flush();
      await flush();
      expect(fc.mounts).toHaveLength(0);
      expect(panelShown()).toBeNull();

      modeButton('full').click();
      railChip('swatch.palTattoo').click();
      await flush();
      await flush();
      expect(fc.mounts).toHaveLength(0);
      expect(panelShown()).toBeNull();
    });

    it('never passes index -1 to the grid highlight or the excerpt', async () => {
      tool = mount();
      await flush();
      const excerpt = vi.spyOn(internals(), 'buildSelectionExcerpt');

      await switchToFull();
      commitHex('eyeColors', '#336699');

      expect(lastMatch().color.index).toBe(-1);
      expect(internals().selectedColor).toBeNull();
      expect(outlined()).toHaveLength(0);
      expect(rightPanel.querySelector('[data-index="-1"]')).toBeNull();
      expect(excerpt).not.toHaveBeenCalledWith(-1);
      const share = rightPanel.querySelector('v4-share-button') as HTMLElement & {
        shareParams: Record<string, unknown>;
      };
      expect(share.shareParams.i).not.toBe(-1);
    });
  });
});
