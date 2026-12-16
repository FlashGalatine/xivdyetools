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
import { ColorService, ConfigController, LanguageService } from '@services/index';
import type { SwatchConfig } from '@shared/tool-config-types';
import { createTestContainer, cleanupTestContainer } from '../../__tests__/component-utils';
import { mockDyes } from '../../__tests__/mocks/services';
import type { FullColorPanelOptions } from '../swatch-full-color';
import { amber } from '../chara-ui';
import { ShareService } from '@services/share-service';
import { ToastService } from '@services/toast-service';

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
      const v = i === 23 ? 5 : (i + 1) * 10;
      const hex = `#${v.toString(16).padStart(2, '0').repeat(3)}`.toUpperCase();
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

/** Where jsdom starts; the share-link tests move it and put it back. */
const INITIAL_URL = window.location.href;
const INITIAL_CLIPBOARD = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

interface ToolInternals {
  selectionContext: { source: string; hex?: string; category?: string } | null;
  selectedColor: unknown;
  buildSelectionExcerpt: (anchor: number) => HTMLElement;
  pickCharaSlot: (hex: string, gridRef: unknown, slot: string) => void;
  fullColorPanel: unknown;
  fullColorMode: Record<string, boolean>;
  selectionCardContainer: HTMLElement;
  reverseSection: HTMLElement;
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
    window.history.replaceState(null, '', INITIAL_URL);
    if (INITIAL_CLIPBOARD) Object.defineProperty(navigator, 'clipboard', INITIAL_CLIPBOARD);
    else Reflect.deleteProperty(navigator, 'clipboard');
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
  type ShareButtonEl = HTMLElement & {
    shareParams: Record<string, unknown>;
    disabled: boolean;
    shareOrigin: string;
    share: () => void;
  };
  const shareButton = () => rightPanel.querySelector('v4-share-button') as ShareButtonEl;
  const openLink = (query: string) =>
    window.history.replaceState(null, '', `/swatch/?${query}&v=1`);

  describe.each([false, true])('legacy sheet links (full color gate: %s)', (gate) => {
    let previousGate: boolean;
    beforeEach(() => {
      previousGate = fc.gate;
      fc.gate = gate;
    });
    afterEach(() => {
      fc.gate = previousGate;
    });

    it.each([
      ['color=141414', 1],
      ['color=050505', 23],
      ['color=0A0A0A', 0],
      ['i=5&color=141414', 5],
    ])('reopens %s on palette cell %i', async (query, index) => {
      openLink(`sheet=eyeColors&${query}`);
      tool = mount();
      await flush();

      expect(outlined().map((cell) => cell.dataset.index)).toEqual([String(index)]);
      expect(shareButton().shareParams).toMatchObject({ slot: 'eyeColors', i: index });
      expect(shareButton().disabled).toBe(false);
      expect(panelShown()).toBeNull();
    });

    it('reports an invalid legacy hex once and leaves the selection empty', async () => {
      const toastError = vi.spyOn(ToastService, 'error');
      openLink('sheet=eyeColors&color=1111');
      tool = mount();
      await flush();

      expect(toastError).toHaveBeenCalledTimes(1);
      expect(outlined()).toHaveLength(0);
      expect(shareButton().disabled).toBe(true);
    });
  });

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

    it('gate off: the same link takes the legacy path and renders no switch', async () => {
      // The legacy form: a bare hex selects the sheet cell with exactly that color.
      openLink(`slot=eyeColors&hex=${FIRST_HEX.slice(1)}`);
      tool = mount();
      await flush();
      await flush();

      expect(fc.loads).toBe(0);
      expect(modeSwitch()).toBeNull();
      expect(host()).toBeNull();
      expect(outlined().map((c) => c.dataset.index)).toEqual(['0']);
      expect(internals().selectionContext).toEqual({ source: 'grid' });
      expect(shareButton().shareParams).toMatchObject({ slot: 'eyeColors', i: 0 });
      expect(shareButton().shareParams.hex).toBeUndefined();
      expect(shareButton().shareOrigin).toBe('production');

      // A color with no cell selects nothing, as before.
      tool.destroy();
      openLink('slot=eyeColors&hex=C08060');
      tool = mount();
      await flush();
      await flush();
      expect(fc.loads).toBe(0);
      expect(internals().selectionContext).toBeNull();
      expect(outlined()).toHaveLength(0);
      expect(shareButton().disabled).toBe(true);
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

    describe('a pending clipboard read', () => {
      const startPaste = (category: string): (() => void) => {
        let resolve: (text: string) => void;
        const promise = new Promise<string>((done) => {
          resolve = done;
        });
        const readText = vi.fn(() => promise);
        Object.defineProperty(navigator, 'clipboard', { value: { readText }, configurable: true });
        host()!
          .querySelector<HTMLButtonElement>(`[data-fc-picker="${category}"] [data-fc="paste"]`)!
          .click();
        expect(readText).toHaveBeenCalledOnce();
        return () => resolve('A0C0E0');
      };

      it('keeps the latest hex typed in the same picker', async () => {
        tool = mount();
        await flush();
        await switchToFull();
        const finishPaste = startPaste('eyeColors');
        commitHex('eyeColors', '#336699');
        finishPaste();
        await flush();

        expect(shareButton().shareParams).toMatchObject({ slot: 'eyeColors', hex: '336699' });
        expect(lastMatch().color.hex).toBe('#336699');
      });

      it('keeps the newer cell after switching back to Palette', async () => {
        tool = mount();
        await flush();
        await switchToFull();
        const finishPaste = startPaste('eyeColors');
        modeButton('palette').click();
        cells()[3].click();
        finishPaste();
        await flush();

        expect(shareButton().shareParams).toMatchObject({ slot: 'eyeColors', i: 3 });
        expect(outlined()).toEqual([cells()[3]]);
        expect(panelShown()).toBeNull();
      });

      it('keeps the new picker active after switching from Hair to Highlights', async () => {
        seedController({ colorSheet: 'hairColors' });
        tool = mount();
        await flush();
        await switchToFull();
        const finishPaste = startPaste('hairColors');
        host()!
          .querySelector('[data-fc-picker="highlightColors"] [data-fc="hex"]')!
          .dispatchEvent(new Event('pointerdown', { bubbles: true }));
        commitHex('highlightColors', '#336699');
        expect(lastMatch().color.hex).toBe('#336699');
        finishPaste();
        await flush();

        expect(shareButton().shareParams).toMatchObject({ slot: 'highlightColors', hex: '336699' });
        expect(lastMatch().color.hex).toBe('#336699');
        const hairField = host()!.querySelector<HTMLInputElement>(
          '[data-fc-picker="hairColors"] [data-fc="hex"]'
        )!;
        expect(hairField.value).toBe(FIRST_HEX.slice(1));
      });

      it('keeps the color when a language change replaces the picker', async () => {
        tool = mount();
        await flush();
        await switchToFull();
        commitHex('eyeColors', '#336699');
        const previousPicker = panelShown();
        const finishPaste = startPaste('eyeColors');
        for (const [listener] of [...vi.mocked(LanguageService.subscribe).mock.calls]) {
          listener('fr');
        }
        expect(panelShown()).not.toBe(previousPicker);
        finishPaste();
        await flush();

        expect(shareButton().shareParams).toMatchObject({ slot: 'eyeColors', hex: '336699' });
        expect(lastMatch().color.hex).toBe('#336699');
      });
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

    describe('selection card and reverse matching (Task 5)', () => {
      const card = () => internals().selectionCardContainer;
      const reverseBlock = () => rightPanel.querySelector<HTMLElement>('div[data-fc-reverse]');
      const reverseSection = () => internals().reverseSection;
      const rankedRows = () =>
        Array.from(rightPanel.querySelectorAll('span')).filter((s) =>
          s.textContent?.startsWith('swatch.rowColumn')
        );
      const ringed = () => cells().filter((c) => c.style.boxShadow !== '');
      /** The tool's OFF GRID / warning amber for the current theme, as the DOM reports it. */
      const amberColor = (): string => {
        const probe = document.createElement('div');
        probe.style.color = amber();
        return probe.style.color;
      };

      it('the card shows the Full color tag, hex, H S B and RGB, and no address or excerpt', async () => {
        tool = mount();
        await flush();
        const excerpt = vi.spyOn(internals(), 'buildSelectionExcerpt');
        await switchToFull();
        commitHex('eyeColors', '#7B7DBD');

        const text = card().textContent ?? '';
        expect(card().style.display).toBe('block');
        expect(text).toContain('FULLCOLOR.TAG');
        expect(text).toContain('tools.character.eyeColors');
        // #7B7DBD is H 238 S 35 B 74, RGB 123, 125, 189 (whole numbers)
        expect(text).toContain('fullColor.selSentence: #7B7DBD/238/35/74/123, 125, 189');
        // The best dye, as for any selection (distance is flat in this mock: the first dye)
        expect(text).toContain(`Dye-${mockDyes[0].itemID}`);
        expect(text).not.toMatch(/R\d+·C\d+/);
        expect(text).not.toContain('swatch.inGrid');
        expect(text).not.toContain('swatch.offGrid');
        expect(text).not.toContain('fullColor.outsideRange');
        expect(excerpt).not.toHaveBeenCalled();
      });

      it('the card repeats the range note for a skin color outside the box, not for eye', async () => {
        tool = mount();
        await flush();
        await showChip('skinColors');
        await switchToFull();

        // Midlander Male: S 5 to 57, B 15 to 90. #C08060 is S 50 B 75.
        commitHex('skinColors', '#C08060');
        expect(card().textContent).not.toContain('fullColor.outsideRange');

        commitHex('skinColors', '#0000FF');
        const note = Array.from(card().querySelectorAll<HTMLElement>('div')).find((d) =>
          d.textContent?.startsWith('fullColor.outsideRange')
        );
        expect(note).toBeDefined();
        expect(note!.textContent).toBe(
          'fullColor.outsideRange: clan:midlander/tools.character.male'
        );
        // The amber the tool uses for OFF GRID
        expect(note!.style.color).toBe(amberColor());

        await showChip('eyeColors');
        await switchToFull();
        commitHex('eyeColors', '#0000FF');
        expect(card().textContent).toContain('#0000FF');
        expect(card().textContent).not.toContain('fullColor.outsideRange');
      });

      it('the empty state is hidden for a picker selection', async () => {
        // Even when the filters leave no dye to show
        mockCharaFindClosestDyes.mockImplementation(() => []);
        tool = mount();
        await flush();
        await switchToFull();

        expect(cards()).toHaveLength(0);
        const empty = rightPanel.querySelector<HTMLElement>('.v5-empty-state')!;
        expect(empty.style.display).toBe('none');
      });

      it('picking a dye in full color shows its hex and no ranked swatches', async () => {
        tool = mount();
        await flush();
        await switchToFull();
        const picked = internals().selectionContext;
        const dye = mockDyes[5];

        tool.selectDye(dye);

        const block = reverseBlock();
        expect(block).not.toBeNull();
        expect(reverseSection()!.style.display).toBe('flex');
        expect(block!.textContent).toContain(dye.hex.toUpperCase());
        expect(block!.querySelector('button[data-fc-reverse="copy"]')).not.toBeNull();
        expect(block!.querySelector('button[data-fc-reverse="set"]')!.textContent).toBe(
          'fullColor.reverseSet'
        );
        expect(reverseSection()!.textContent).toContain('fullColor.reverseHead');
        expect(reverseSection()!.textContent).not.toContain('swatch.closestSwatchesHead');
        // Nothing ranked, nothing ringed or selected on the hidden grid
        expect(rankedRows()).toHaveLength(0);
        expect(ringed()).toHaveLength(0);
        expect(outlined()).toHaveLength(0);
        expect(internals().selectedColor).toBeNull();
        expect(internals().selectionContext).toBe(picked);
        // Eye has no range
        expect(block!.textContent).not.toContain('fullColor.reverseInside');
        expect(block!.textContent).not.toContain('fullColor.outsideRange');

        // Copy puts the six digits on the clipboard, as the picker's own Copy does
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
        block!.querySelector<HTMLButtonElement>('button[data-fc-reverse="copy"]')!.click();
        expect(writeText).toHaveBeenCalledWith(dye.hex.replace('#', '').toUpperCase());

        // Back in Palette, the same dye ranks the grid again
        modeButton('palette').click();
        expect(reverseBlock()).toBeNull();
        expect(rankedRows().length).toBeGreaterThan(0);
      });

      it('"Set the picker to this color" selects the dye hex and matches it', async () => {
        // Real distances, so the dye itself is the closest match
        const rgbDistance = (a: string, b: string): number => {
          const x = ColorService.hexToRgb(a);
          const y = ColorService.hexToRgb(b);
          return Math.hypot(x.r - y.r, x.g - y.g, x.b - y.b);
        };
        vi.mocked(ColorService.getDistanceForMethod).mockImplementation(rgbDistance as never);
        mockCharaFindClosestDyes.mockImplementation(
          (color: { hex: string }, pool: { getAllDyes: () => Dye[] }, options: { count: number }) =>
            pool
              .getAllDyes()
              .map((dye) => ({ dye, distance: rgbDistance(color.hex, dye.hex) }))
              .sort((a, b) => a.distance - b.distance)
              .slice(0, options.count)
        );
        try {
          tool = mount();
          await flush();
          await switchToFull();
          const dye = mockDyes[5];
          tool.selectDye(dye);

          reverseBlock()!
            .querySelector<HTMLButtonElement>('button[data-fc-reverse="set"]')!
            .click();

          expect(internals().selectionContext).toEqual({
            source: 'picker',
            hex: dye.hex.toUpperCase(),
            category: 'eyeColors',
          });
          const field = host()!.querySelector<HTMLInputElement>('[data-fc="hex"]')!;
          expect(`#${field.value.replace('#', '')}`.toUpperCase()).toBe(dye.hex.toUpperCase());
          expect(lastMatch().color.hex).toBe(dye.hex.toUpperCase());
          const results = mockCharaFindClosestDyes.mock.results;
          const top = (
            results[results.length - 1].value as Array<{ dye: Dye; distance: number }>
          )[0];
          expect(top.dye.id).toBe(dye.id);
          expect(top.distance).toBe(0);
          expect(cards()[0].data?.dye.id).toBe(dye.id);
          expect(card().textContent).toContain(`Dye-${dye.itemID}`);
          // Still no cell on the hidden grid
          expect(internals().selectedColor).toBeNull();
          expect(outlined()).toHaveLength(0);
        } finally {
          vi.mocked(ColorService.getDistanceForMethod).mockImplementation(() => 15);
        }
      });

      it('reverse text says inside/outside for skin only', async () => {
        tool = mount();
        await flush();
        await showChip('skinColors');
        await switchToFull();

        tool.selectCustomColor('#C08060');
        expect(reverseBlock()!.textContent).toContain(
          'fullColor.reverseInside: clan:midlander/tools.character.male'
        );
        expect(reverseBlock()!.textContent).not.toContain('fullColor.outsideRange');

        tool.selectCustomColor('#0000FF');
        const outside = Array.from(reverseBlock()!.querySelectorAll<HTMLElement>('div')).find((d) =>
          d.textContent?.startsWith('fullColor.outsideRange')
        );
        expect(outside!.textContent).toBe(
          'fullColor.outsideRange: clan:midlander/tools.character.male'
        );
        expect(outside!.style.color).toBe(amberColor());
        expect(reverseBlock()!.textContent).not.toContain('fullColor.reverseInside');

        await showChip('eyeColors');
        await switchToFull();
        tool.selectCustomColor('#0000FF');
        expect(reverseBlock()!.textContent).toContain('#0000FF');
        expect(reverseBlock()!.textContent).not.toContain('fullColor.reverseInside');
        expect(reverseBlock()!.textContent).not.toContain('fullColor.outsideRange');
      });

      it('Clear all dyes clears the reverse dye and re-selects the active picker color', async () => {
        tool = mount();
        await flush();
        await switchToFull();
        commitHex('eyeColors', '#336699');
        tool.selectDye(mockDyes[5]);

        tool.clearDyes();

        expect(reverseBlock()).toBeNull();
        expect(internals().selectionContext).toEqual({
          source: 'picker',
          hex: '#336699',
          category: 'eyeColors',
        });
        expect(lastMatch().color.hex).toBe('#336699');
        expect(cards()).toHaveLength(3);
        expect(card().style.display).toBe('block');
        expect(panelShown()).not.toBeNull();
      });

      it('an off-grid slot returns its own full color chip to Palette', async () => {
        tool = mount();
        await flush();
        await switchToFull();

        internals().pickCharaSlot('#AA3344', null, 'leftEye');

        expect(panelShown()).toBeNull();
        expect(internals().fullColorPanel).toBeNull();
        expect(grid().style.display).not.toBe('none');
        expect(modeButton('palette').getAttribute('aria-checked')).toBe('true');
        expect(internals().selectionContext?.source).toBe('slot');
      });

      it('an off-grid slot of another chip resets that chip only', async () => {
        tool = mount();
        await flush();
        await switchToFull();
        internals().fullColorMode.hairColors = true;

        internals().pickCharaSlot('#AA3344', null, 'hair');

        expect(internals().fullColorMode.hairColors).toBe(false);
        expect(internals().fullColorMode.eyeColors).toBe(true);
        expect(panelShown()).not.toBeNull();
        expect(fc.mounts).toHaveLength(1);
        expect(internals().selectionContext?.source).toBe('slot');
      });

      it('an off-grid highlights slot returns the Hair chip to Palette too', async () => {
        // The Hair chip shows the Highlights picker beside its own.
        tool = mount();
        await flush();
        await showChip('hairColors');
        await switchToFull();

        internals().pickCharaSlot('#AA3344', null, 'highlights');

        expect(internals().fullColorMode.hairColors).toBe(false);
        expect(panelShown()).toBeNull();
        expect(internals().fullColorPanel).toBeNull();
        expect(grid().style.display).not.toBe('none');
        expect(modeButton('palette').getAttribute('aria-checked')).toBe('true');
        expect(internals().selectionContext?.source).toBe('slot');
      });
    });

    describe('sharing and reopening a picked color (Task 6)', () => {
      it.each(['palette', 'full'] as const)(
        'copies and reopens the updated algorithm and limit in %s mode',
        async (mode) => {
          const writeText = vi.fn<(url: string) => Promise<void>>().mockResolvedValue(undefined);
          Object.defineProperty(navigator, 'clipboard', {
            value: { writeText },
            configurable: true,
          });
          seedController({ maxResults: 4, matchingMethod: 'oklab' });
          tool = mount();
          await flush();
          cells()[2].click();
          if (mode === 'full') await switchToFull();
          expect(lastMatch().options).toEqual({ count: 4, matchingMethod: 'oklab' });

          tool.setConfig({ matchingMethod: 'ciede2000' });
          tool.setConfig({ maxResults: 2 });
          expect(cards()).toHaveLength(2);
          shareButton().share();
          await vi.waitFor(() => expect(writeText).toHaveBeenCalledOnce());
          const copied = new URL(writeText.mock.calls[0][0]);
          expect(copied.searchParams.get('algo')).toBe('ciede2000');
          expect(copied.searchParams.get('limit')).toBe('2');
          const copiedHex = lastMatch().color.hex;

          tool.destroy();
          window.history.replaceState(null, '', `${copied.pathname}${copied.search}`);
          tool = mount();
          await vi.waitFor(() => expect(cards()).toHaveLength(2));
          expect(lastMatch().options).toEqual({ count: 2, matchingMethod: 'ciede2000' });
          expect(lastMatch().color.hex).toBe(copiedHex);
          expect(modeButton(mode).getAttribute('aria-checked')).toBe('true');
        }
      );

      it('shares slot + hex (+ race and gender for skin only), never i', async () => {
        tool = mount();
        await flush();
        expect(shareButton().disabled).toBe(true);
        await switchToFull();

        // PREVIOUS is selected at once, so Share is live with it.
        expect(shareButton().disabled).toBe(false);
        expect(shareButton().shareParams).toEqual({
          slot: 'eyeColors',
          hex: FIRST_HEX.slice(1),
          algo: expect.any(String),
          limit: 3,
        });

        commitHex('eyeColors', '#abcdef');
        expect(shareButton().shareParams).toMatchObject({ slot: 'eyeColors', hex: 'ABCDEF' });
        expect(Object.keys(shareButton().shareParams).sort()).toEqual([
          'algo',
          'hex',
          'limit',
          'slot',
        ]);

        // Hair is a race sheet too, but its picker is no cell of it: no race or gender.
        await showChip('hairColors');
        await switchToFull();
        expect(Object.keys(shareButton().shareParams).sort()).toEqual([
          'algo',
          'hex',
          'limit',
          'slot',
        ]);
        expect(shareButton().shareParams.slot).toBe('hairColors');

        await showChip('skinColors');
        await switchToFull();
        commitHex('skinColors', '#C08060');
        expect(shareButton().shareParams).toEqual({
          slot: 'skinColors',
          hex: 'C08060',
          algo: expect.any(String),
          limit: 3,
          race: 'Midlander',
          gender: 'Male',
        });
        expect('i' in shareButton().shareParams).toBe(false);
      });

      it("a clan or gender change refreshes the kept skin selection's share link", async () => {
        tool = mount();
        await flush();
        await showChip('skinColors');
        await switchToFull();
        commitHex('skinColors', '#C08060');
        expect(shareButton().shareParams).toMatchObject({ race: 'Midlander', gender: 'Male' });

        tool.setConfig({ race: 'Highlander', gender: 'Female' });
        await flush();

        expect(shareButton().shareParams).toMatchObject({
          slot: 'skinColors',
          hex: 'C08060',
          race: 'Highlander',
          gender: 'Female',
        });
      });

      it('asks ShareService for the beta origin for a picker selection and not for a cell', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
        const generateUrl = vi.spyOn(ShareService, 'generateUrl');
        tool = mount();
        await flush();

        // A cell: the production origin, asked for by nothing.
        const cellHex = cells()[2].title.split(' · ')[1];
        cells()[2].click();
        expect(shareButton().shareOrigin).toBe('production');
        shareButton().share();
        await vi.waitFor(() => expect(generateUrl).toHaveBeenCalledTimes(1));
        expect(generateUrl.mock.calls[0][1]).toBeUndefined();
        expect(generateUrl.mock.results[0].value.url).toMatch(
          /^https:\/\/xivdyetools\.app\/swatch\//
        );
        await vi.waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
        await flush();

        // A picked color (PREVIOUS is the cell): beta.
        await switchToFull();
        expect(shareButton().shareOrigin).toBe('beta');
        shareButton().share();
        await vi.waitFor(() => expect(generateUrl).toHaveBeenCalledTimes(2));
        expect(generateUrl.mock.calls[1][1]).toEqual({ origin: 'beta' });
        const url = new URL(generateUrl.mock.results[1].value.url as string);
        expect(url.origin).toBe('https://beta.xivdyetools.app');
        expect(url.pathname).toBe('/swatch/');
        expect(url.searchParams.get('hex')).toBe(cellHex.slice(1));
        expect(url.searchParams.get('slot')).toBe('eyeColors');
        expect(url.searchParams.get('i')).toBeNull();
        await vi.waitFor(() => expect(writeText).toHaveBeenCalledTimes(2));

        // Back to Palette: nothing selected, the origin is production again.
        modeButton('palette').click();
        expect(shareButton().shareOrigin).toBe('production');
        expect(shareButton().disabled).toBe(true);
      });

      it('reopens a slot + hex link in full color with that color selected', async () => {
        openLink('slot=skinColors&hex=c08060&race=Highlander&gender=Female&algo=oklab&limit=5');
        tool = mount();
        await vi.waitFor(() => expect(panelShown()).not.toBeNull());
        await flush();

        // The link's settings reach the controller once, as for any link (BUG-019).
        expect(vi.mocked(ConfigController.getInstance().setConfig).mock.calls).toEqual([
          [
            'swatch',
            {
              colorSheet: 'skinColors',
              race: 'Highlander',
              gender: 'Female',
              matchingMethod: 'oklab',
              maxResults: 5,
            },
          ],
        ]);
        expect(modeButton('full').getAttribute('aria-checked')).toBe('true');
        expect(fc.mounts).toHaveLength(1);
        // PREVIOUS is the first palette color; the link's hex is CURRENT.
        expect(fc.mounts[0].options.previous).toEqual({ skinColors: FIRST_HEX });
        expect(fc.mounts[0].options.subrace).toBe('Highlander');
        expect(fc.mounts[0].options.gender).toBe('Female');
        const field = host()!.querySelector<HTMLInputElement>('[data-fc="hex"]')!;
        expect(field.value.replace('#', '').toUpperCase()).toBe('C08060');

        expect(internals().selectionContext).toEqual({
          source: 'picker',
          hex: '#C08060',
          category: 'skinColors',
        });
        expect(internals().selectedColor).toBeNull();
        expect(lastMatch().color.hex).toBe('#C08060');
        expect(lastMatch().options).toEqual({ count: 5, matchingMethod: 'oklab' });
        expect(cards()).toHaveLength(5);
        expect(internals().selectionCardContainer.textContent).toContain('#C08060');
        expect(internals().selectionCardContainer.textContent).not.toContain(FIRST_HEX);

        // Sharing it again gives the same link back.
        expect(shareButton().shareParams).toEqual({
          slot: 'skinColors',
          hex: 'C08060',
          algo: 'oklab',
          limit: 5,
          race: 'Highlander',
          gender: 'Female',
        });
        expect(shareButton().shareOrigin).toBe('beta');
        expect(shareButton().disabled).toBe(false);
      });

      it('reopens an all-digit hex on the eye chip, which the link parser reads as a number', async () => {
        openLink('slot=eyeColors&hex=123456');
        tool = mount();
        await vi.waitFor(() => expect(panelShown()).not.toBeNull());
        await flush();

        expect(internals().selectionContext).toEqual({
          source: 'picker',
          hex: '#123456',
          category: 'eyeColors',
        });
        expect(lastMatch().color.hex).toBe('#123456');
      });

      it('reopens a slot + color link in full color (the og:url form)', async () => {
        // og-worker rewrites a cell-less swatch link's og:url to slot=…&color=…,
        // so a link copied from a social card carries `color`, not `hex`.
        openLink('slot=hairColors&color=C08060');
        tool = mount();
        await vi.waitFor(() => expect(panelShown()).not.toBeNull());
        await flush();

        expect(modeButton('full').getAttribute('aria-checked')).toBe('true');
        expect(internals().selectionContext).toEqual({
          source: 'picker',
          hex: '#C08060',
          category: 'hairColors',
        });
        expect(internals().selectedColor).toBeNull();
        expect(lastMatch().color.hex).toBe('#C08060');
        expect(shareButton().shareParams).toMatchObject({ slot: 'hairColors', hex: 'C08060' });
        expect(shareButton().shareOrigin).toBe('beta');
      });

      it('selects nothing when the tool is destroyed during the import', async () => {
        openLink('slot=eyeColors&hex=C08060');
        tool = mount();
        const pendingHost = host();
        tool.destroy();
        await flush();
        await flush();

        expect(fc.mounts).toHaveLength(0);
        expect(pendingHost?.childElementCount ?? 0).toBe(0);
        expect(internals().selectionContext).toBeNull();
        tool = null;
      });

      it('gate on: slot=tattooColors + hex, and a malformed hex, take the legacy path', async () => {
        openLink(`slot=tattooColors&hex=${FIRST_HEX.slice(1)}`);
        tool = mount();
        await flush();
        await flush();

        expect(modeSwitch()).toBeNull();
        expect(fc.mounts).toHaveLength(0);
        expect(outlined().map((c) => c.dataset.index)).toEqual(['0']);
        expect(internals().selectionContext).toEqual({ source: 'grid' });
        expect(shareButton().shareParams).toMatchObject({ slot: 'tattooColors', i: 0 });
        expect(shareButton().shareOrigin).toBe('production');

        tool.destroy();
        const toastError = vi.spyOn(ToastService, 'error');
        openLink('slot=eyeColors&hex=zz12');
        tool = mount();
        await flush();
        await flush();

        // One toast, as the legacy path gives, and the chip stays in Palette.
        expect(toastError).toHaveBeenCalledTimes(1);
        expect(internals().fullColorMode.eyeColors).not.toBe(true);
        expect(modeButton('palette').getAttribute('aria-checked')).toBe('true');
        expect(fc.mounts).toHaveLength(0);
        expect(internals().selectionContext).toBeNull();
      });

      it('a link with i keeps selecting the cell even when hex is also present', async () => {
        openLink('slot=eyeColors&i=5&hex=C08060');
        tool = mount();
        await flush();
        await flush();

        expect(outlined().map((c) => c.dataset.index)).toEqual(['5']);
        expect(internals().selectionContext).toEqual({ source: 'grid' });
        expect(modeButton('palette').getAttribute('aria-checked')).toBe('true');
        expect(panelShown()).toBeNull();
        expect(fc.mounts).toHaveLength(0);
        expect(shareButton().shareParams).toMatchObject({ slot: 'eyeColors', i: 5 });
        expect(shareButton().shareOrigin).toBe('production');
      });
    });
  });
});
