/**
 * XIV Dye Tools v4.0.0 - Swatch Tool Component (Swatch Matcher)
 *
 * V4 Renamed: character-tool.ts → swatch-tool.ts
 * Match character customization colors to FFXIV dyes.
 * Allows players to find dyes that match their character's hair, eyes, skin, etc.
 *
 * One panel: the .chara reader, the palette rail and colour grid, and the
 * matched dye results. Tribe, gender, count, method and filters live in the
 * v4 ConfigSidebar; the market settings in MarketBoardService.
 *
 * @module components/tools/swatch-tool
 */

import { BaseComponent } from '@components/base-component';
import {
  ColorService,
  ConfigController,
  dyeService,
  LanguageService,
  MarketBoardService,
  RouterService,
  StorageService,
} from '@services/index';
// Type-only: RouterService itself comes through the barrel above
import type { ToolId } from '@services/router-service';
import {
  BAND_METHOD_DP,
  CharacterColorService,
  isMatchingMethod,
  LEGACY_MATCHING_METHOD_MAP,
  normalizeMatchingMethod,
  type CharaSlotId,
} from '@xivdyetools/core';
import { RACE_SUBRACES } from '@xivdyetools/types';
import type { CharacterColor, CharacterColorMatch, SubRace, Gender } from '@xivdyetools/types';
import {
  ICON_TOOL_HARMONY,
  ICON_TOOL_COMPARISON,
  ICON_TOOL_GRADIENT,
  ICON_TOOL_ACCESSIBILITY,
} from '@shared/tool-icons';
import { logger } from '@shared/logger';
import { clearContainer } from '@shared/utils';
import type { Dye, PriceData } from '@xivdyetools/types';
import {
  requestPalette,
  findHeldSlot,
  notifyPaletteSlotsChanged,
  type PaletteSlot,
  type PaletteSlotSource,
} from '@components/palette-slots';
import type {
  SwatchConfig,
  DisplayOptionsConfig,
  MarketConfig,
  MatchingMethod,
  DyeFiltersConfig,
} from '@shared/tool-config-types';
import { DEFAULT_DISPLAY_OPTIONS, DEFAULT_DYE_FILTERS } from '@shared/tool-config-types';
import { isDyeExcluded, hasActiveFilters } from '@shared/dye-filter-utils';
import { METHOD_TAGS } from '@shared/method-tags';
import type { ResultCardData } from '@components/v4/result-card';
// Import v4-result-card custom element to ensure it's registered
import '@components/v4/result-card';
// Import v4-share-button for share functionality
import '@components/v4/share-button';
import type { ShareButton } from '@components/v4/share-button';
import { ShareService } from '@services/share-service';
import { CharaFileCard } from '@components/chara-file-card';
import { CharaSheet, saveCharacterColors, type CharaSlotGridRef } from '@components/chara-sheet';
import {
  MONO,
  SANS,
  amber,
  clanGenderParams,
  hasValidGridCoordinate,
  slotLabel as charaSlotLabel,
} from '@components/chara-ui';
import { CharaSessionService } from '@services/chara-session-service';
import { FULL_COLOR_MODE } from '@shared/constants';
import { hexToHsb, hexToRgbText } from '@shared/full-color/hsb';
// Type-only: the panel itself is a lazy chunk, imported behind FULL_COLOR_MODE.
import type { FullColorCategory, FullColorPanel } from './swatch-full-color';

/** Vite's build environment define (see shared/constants.ts); absent under Vitest. */
declare const __APP_ENV__: string;

// ============================================================================
// Types and Constants
// ============================================================================

export interface SwatchToolOptions {
  /** Unread: v4-layout passes the same element as rightPanel (REFACTOR-005). */
  leftPanel: HTMLElement;
  /** The one panel the tool renders into. */
  rightPanel: HTMLElement;
  /** Unread: v4-layout passes null, and the mobile drawer was removed (REFACTOR-005). */
  drawerContent?: HTMLElement | null;
}

/**
 * Color category options
 *
 * Every value here names a preset sheet; the four with a full color mode
 * (beta) are EVERCOLD_DEPRECATED_CATEGORIES. TODO(evercold-picker): the
 * creator's new color steps (eyelash color, eyebrow color, lip line, face
 * paint 2 and 3) have no value here until their palettes are read from the
 * retail files. See docs/research/2026-12-04-evercold-color-picker/README.md
 */
type ColorCategory =
  | 'eyeColors'
  | 'hairColors'
  | 'skinColors'
  | 'highlightColors'
  | 'lipColorsDark'
  | 'lipColorsLight'
  | 'tattooColors'
  | 'facePaintColorsDark'
  | 'facePaintColorsLight';

const COLOR_CATEGORIES: readonly ColorCategory[] = [
  'eyeColors',
  'hairColors',
  'skinColors',
  'highlightColors',
  'lipColorsDark',
  'lipColorsLight',
  'tattooColors',
  'facePaintColorsDark',
  'facePaintColorsLight',
];

/**
 * Storage keys for character tool. The tool's settings live in
 * ConfigController ('swatch'); this one is a cross-tool handoff, not a setting.
 */
const STORAGE_KEYS = {
  incomingDye: 'v4_swatch_target_dye',
} as const;

/**
 * BUG-001 (2026-10-04 deep-dive): the v3 keys the tool used to keep its own
 * copy of the swatch settings in. The migration below reads them once and
 * removes them. color_index was written on every cell pick and never read.
 */
const LEGACY_SETTING_KEYS = {
  subrace: 'v3_character_subrace',
  gender: 'v3_character_gender',
  colorCategory: 'v3_character_category',
  selectedColorIndex: 'v3_character_color_index',
  maxResults: 'v3_character_max_results',
} as const;

/**
 * Set once the v3 keys have been moved into the controller. Deliberately
 * outside the 'xivdyetools_v4_config_' prefix, so ConfigController's
 * cross-tab storage listener ignores it.
 */
const LEGACY_MIGRATED_KEY = 'xivdyetools_swatch_v3_migrated';

/** The sidebar's max-results slider range (SwatchConfig.maxResults: 1-6). */
const MAX_RESULTS_LIMIT = 6;

/**
 * Categories that are race-specific (need subrace/gender)
 *
 * TODO(evercold-picker): clan and gender exist here only to find the hair or
 * skin sheet. The skin color picked in the 2026-12-04 broadcast is in no
 * clan's sheet, so decide whether skin and hair still need them once the
 * picker ships (a per-clan limit or default may survive: not yet known). See
 * docs/research/2026-12-04-evercold-color-picker/README.md
 */
const RACE_SPECIFIC_CATEGORIES: ColorCategory[] = ['hairColors', 'skinColors'];

/**
 * The sheets that show the Evercold notice: the colors the official benchmark
 * guide names for the full color mode of the Evercold (patch 8.0, February 23,
 * 2027) character creator, which are skin, eye, and hair (fur for Hrothgar),
 * plus highlights through the per-picker toggle. The palettes stay in the
 * game, so these grids stay too; the notice says so.
 *
 * The constant keeps its earlier name because dated research notes cite it.
 *
 * They are also the chips with the Palette / Full color switch, behind
 * FULL_COLOR_MODE (beta only): Full color swaps the grid for the HSB picker
 * panel (swatch-full-color.ts), and the skin picker carries the range read from
 * the 2026-12-07 benchmark. TODO(evercold-picker): what remains is the release
 * gating (the switch stays beta-only until the retail creator is checked
 * against the benchmark), `.chara` picked colors (a file's full color value has
 * no cell, so it reads as OFF GRID today), and the palettes of the creator's
 * new color steps. Affected areas and open questions:
 * docs/research/2026-12-04-evercold-color-picker/README.md
 */
const EVERCOLD_DEPRECATED_CATEGORIES: ColorCategory[] = [
  'eyeColors',
  'hairColors',
  'highlightColors',
  'skinColors',
];

function isFullColorCategory(category: ColorCategory): category is FullColorCategory {
  return EVERCOLD_DEPRECATED_CATEGORIES.includes(category);
}

/** The full color chip each THIS CHARACTER slot belongs to (PREVIOUS for its picker). */
const SLOT_FULL_COLOR: Partial<Record<CharaSlotId, FullColorCategory>> = {
  leftEye: 'eyeColors',
  rightEye: 'eyeColors',
  hair: 'hairColors',
  highlights: 'highlightColors',
  skin: 'skinColors',
};

/**
 * Default values. Each one is also what the tool showed when no v3 key
 * existed, which is why the migration below falls back to them.
 */
const DEFAULTS = {
  subrace: 'Midlander' as SubRace,
  gender: 'Male' as Gender,
  colorCategory: 'eyeColors' as ColorCategory,
  matchCount: 3,
};

// ============================================================================
// Settings validation
// ============================================================================
// Every value that reaches the tool's state is checked first: the persisted
// config (a hand-edited localStorage), a share link, and the legacy v3 keys
// all arrive as unknown.

const SUBRACES: readonly SubRace[] = Object.values(RACE_SUBRACES).flat();

function isColorCategory(value: unknown): value is ColorCategory {
  return typeof value === 'string' && (COLOR_CATEGORIES as readonly string[]).includes(value);
}

/** A tribe, with the 5.0 rename applied: 'Helion' became 'Helions' (the game's plural). */
function toSubRace(value: unknown): SubRace | null {
  const tribe = value === 'Helion' ? 'Helions' : value;
  return typeof tribe === 'string' && (SUBRACES as readonly string[]).includes(tribe)
    ? (tribe as SubRace)
    : null;
}

function isGender(value: unknown): value is Gender {
  return value === 'Male' || value === 'Female';
}

/** A result count clamped to the sidebar's 1-6; null when it is not a count at all. */
function toMaxResults(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 1) return null;
  return Math.min(Math.floor(value), MAX_RESULTS_LIMIT);
}

/**
 * A method this build knows, current or retired. Anything else would
 * normalize to the default, and a bogus share link must not replace a saved
 * method with that.
 */
function isKnownMatchingMethod(value: unknown): value is string {
  return (
    isMatchingMethod(value) ||
    (typeof value === 'string' && Object.hasOwn(LEGACY_MATCHING_METHOD_MAP, value))
  );
}

function objectOrEmpty<T extends object>(value: T | undefined): Partial<T> {
  return typeof value === 'object' && value !== null ? value : {};
}

/** Once per page; the marker key makes it once per browser. */
let legacySettingsMigrated = false;

/**
 * BUG-001 (2026-10-04 deep-dive): the one-time move of the v3_character_* keys
 * into ConfigController, which owns the swatch settings now.
 *
 * All four fields are written, from the v3 value or else the tool's default:
 * that pair is what the tool showed. The persisted controller config is NOT
 * evidence of a choice. The sidebar's display-option and dye-filter fan-outs
 * stored a full swatch config carrying the controller's old defaults
 * (hairColors / SeekerOfTheSun / Female) for anyone who toggled an option, and
 * since 10A the sidebar has no colour-sheet control at all. So "not migrated"
 * is never inferred from that config's absence.
 *
 * Guarded by a module flag as well as the marker, so a browser whose storage
 * writes are dropped (a private window) cannot reset the settings on every
 * remount.
 */
function migrateLegacySwatchSettings(): void {
  if (legacySettingsMigrated) return;
  legacySettingsMigrated = true;
  if (StorageService.getItem<boolean>(LEGACY_MIGRATED_KEY)) return;

  const category = StorageService.getItem<unknown>(LEGACY_SETTING_KEYS.colorCategory);
  const gender = StorageService.getItem<unknown>(LEGACY_SETTING_KEYS.gender);
  const controller = ConfigController.getInstance();
  controller.setConfig('swatch', {
    colorSheet: isColorCategory(category) ? category : DEFAULTS.colorCategory,
    race: toSubRace(StorageService.getItem(LEGACY_SETTING_KEYS.subrace)) ?? DEFAULTS.subrace,
    gender: isGender(gender) ? gender : DEFAULTS.gender,
    maxResults:
      toMaxResults(StorageService.getItem(LEGACY_SETTING_KEYS.maxResults)) ?? DEFAULTS.matchCount,
  });
  // setConfig stores nothing when these equal the defaults, and a 5.14.0 tab
  // still open would then read its own old defaults (hairColors /
  // SeekerOfTheSun / Female) and broadcast them back on its next fan-out.
  controller.persistConfig('swatch');

  for (const key of Object.values(LEGACY_SETTING_KEYS)) {
    StorageService.removeItem(key);
  }
  StorageService.setItem(LEGACY_MIGRATED_KEY, true);
}

/**
 * Grid cell sizes per the 5.0 register: a dense 26px reference chart on
 * desktop (the slot cards' chip size), 44px touch targets on mobile.
 */
const GRID_CELL_DESKTOP = 26;
const GRID_CELL_MOBILE = 44;
/** The swatch grid's own gap, shared by the 8-column template below. */
const GRID_GAP = 4;
/**
 * Width of the desktop swatch grid: 8 cells plus 7 gaps.
 *
 * The grid panel is `width: fit-content`, so ANY child's max-content width can
 * decide the panel's width. Prose children must therefore be capped to this,
 * or a single long sentence resolves fit-content to the whole sentence on one
 * line and blows the panel out (the Evercold notice did exactly that).
 */
const GRID_WIDTH_DESKTOP = GRID_CELL_DESKTOP * 8 + GRID_GAP * 7;
/**
 * Side padding that gives way before the grid has to scroll sideways. The tool's goes
 * first, from 32px to 0, once its column can't fit the grid panel with all of it. Then
 * the panel's own goes from 20px to 8px, with 2px of border beside the grid. These are
 * percentages because a side panel changes the column's width with no window resize.
 * With both panels open that's 8 columns from an 884px window, down from 972px.
 */
const TOOL_PADDING_DESKTOP = `clamp(0px, calc((100% - ${GRID_WIDTH_DESKTOP + 42}px) / 2), 32px)`;
const PANEL_PADDING_DESKTOP = `clamp(8px, calc((100% - ${GRID_WIDTH_DESKTOP + 2}px) / 2), 20px)`;
/**
 * Narrowest the results column gets beside the grid panel before it wraps under
 * it. The selection card's excerpt reaches 230px into the column. In a narrower
 * column it crosses the card's border, which is only cosmetic, and the pane clips
 * it below 174px (230 minus the 56px between the column and the pane's edge). This
 * stays above that, and low enough that a 1536px window (1920x1080 at 125%) keeps
 * the 96-cell palettes' results beside the grid in English.
 */
const RESULTS_MIN_WIDTH = 190;
/** The selected thing the verdict card describes (sheet slot, grid cell or picked color). */
interface SwatchSelectionContext {
  source: 'slot' | 'grid' | 'picker';
  /** slot and picker sources */
  hex?: string;
  /** picker source only: the picker the color came from (Highlights on the hair chip) */
  category?: FullColorCategory;
  gridRef?: CharaSlotGridRef | null;
  /**
   * slot source only — keeps the sheet's selection ring through a re-render,
   * and names the slot in whatever language is current when the card draws
   */
  slotKey?: CharaSlotId;
}

// ============================================================================
// CharacterTool Component
// ============================================================================

/**
 * Character Tool - v3 Two-Panel Layout
 *
 * Match character customization colors to FFXIV dyes.
 */
export class SwatchTool extends BaseComponent implements PaletteSlotSource {
  readonly paletteSlotMode = 'single' as const;

  private options: SwatchToolOptions;
  private characterColorService: CharacterColorService;
  /** 10A .chara views — each draws the file loaded in CharaSessionService */
  private charaFileCard: CharaFileCard | null = null;
  private charaSheet: CharaSheet | null = null;
  private marketBoardService: MarketBoardService;

  // State
  private subrace: SubRace;
  private gender: Gender;
  private colorCategory: ColorCategory;
  private maxResults: number;
  private selectedColor: CharacterColor | null = null;
  private matchedDyes: CharacterColorMatch[] = [];
  private colors: CharacterColor[] = [];

  /**
   * BUG-093: `loadColors()` is ungated and the hair/skin branches await a
   * DYNAMIC IMPORT, so they resolve much later than the shared sheets. Nine
   * call sites can have one in flight while another starts -- the constructor's
   * hair/skin chunk typically lands LAST and repaints the grid with the
   * previous palette under the new category's heading. Same request-versioning
   * shape MarketBoardService uses.
   */
  private colorsRequestVersion = 0;
  /** True from a loadColors call until its palette is published (or it throws). */
  private colorsLoading = false;
  /**
   * Which sheet (and, for hair and skin, which tribe and gender) this.colors
   * holds. setConfig moves colorCategory before the palette arrives, so the
   * selection card compares the two before drawing an excerpt from it.
   */
  private colorsKey = '';
  private priceData: Map<number, PriceData> = new Map();
  /**
   * The Market Board toggle as this tool last applied it: seeded from
   * MarketBoardService at construction, then set by setMarketConfig. Kept as
   * its own copy on purpose — listenToMarketService's toggle reaction runs
   * before setMarketConfig, and reads the previous value.
   */
  private showPrices: boolean;

  // From ConfigController, seeded in the constructor (BUG-022): display
  // options for v4-result-card, the matching method (5.0: one vocabulary
  // across the suite, ΔE2000 by default) and the dye filters.
  private displayOptions: DisplayOptionsConfig;
  private matchingMethod: MatchingMethod;
  private dyeFiltersConfig: DyeFiltersConfig;

  // Reverse matching state (dye/hex → closest swatch)
  private reverseDyeHex: string | null = null;
  /** The palette dye of the last reverse match; null for a custom color or no match. */
  private reverseDye: Dye | null = null;
  private reverseMatchedSwatches: Array<{
    color: CharacterColor;
    distance: number;
    rank: number; // 1 = closest
  }> = [];

  // DOM References
  private colorGridContainer: HTMLElement | null = null;
  private matchResultsContainer: HTMLElement | null = null;
  /** 10A selection card (verdict sentence + IN-THE-CREATOR excerpt) */
  private selectionCardContainer: HTMLElement | null = null;
  /** 10A SEND TO handoff row (always at the flow's bottom) */
  private handoffContainer: HTMLElement | null = null;
  /** Mono unit tag beside the CLOSEST DYES header */
  private unitTagEl: HTMLElement | null = null;
  private emptyStateContainer: HTMLElement | null = null;
  private shareButton: ShareButton | null = null;
  private reverseResultsContainer: HTMLElement | null = null;
  private reverseSection: HTMLElement | null = null;

  // Layout containers for responsive behavior
  private mainLayout: HTMLElement | null = null;
  private gridPanel: HTMLElement | null = null;
  /** Watches the row, because a side panel moves the results with no window resize. */
  private layoutObserver: ResizeObserver | null = null;
  /** The results last revealed under the grid, until they move beside it. */
  private stackedReveal: HTMLElement | null = null;
  private paletteRailContainer: HTMLElement | null = null;
  private gridTitleEl: HTMLElement | null = null;
  /** What the selection card describes — the last slot pick, grid click or picked color */
  private selectionContext: SwatchSelectionContext | null = null;
  /** Full color mode per chip, for this visit only (beta). */
  private fullColorMode: Partial<Record<FullColorCategory, boolean>> = {};
  private fullColorPanel: FullColorPanel | null = null;
  /** The chip the mounted panel was built for. */
  private fullColorPanelCategory: FullColorCategory | null = null;
  /** Kept across re-renders, so a language switch moves the panel instead of rebuilding it. */
  private fullColorHost: HTMLElement | null = null;
  /** Bumped by every mount and teardown: a lazy import that resolves late mounts nothing. */
  private fullColorToken = 0;
  /** A share link's picked color, CURRENT when its chip's panel mounts (then cleared). */
  private fullColorLink: { category: FullColorCategory; hex: string } | null = null;

  constructor(container: HTMLElement, options: SwatchToolOptions) {
    super(container);
    this.options = options;
    this.characterColorService = new CharacterColorService();
    this.marketBoardService = MarketBoardService.getInstance();
    // REFACTOR-005: read here, not in onMount — a share link's cell is
    // matched (and, with prices on, priced) at the start of onMount.
    this.showPrices = this.marketBoardService.getShowPrices();

    // BUG-001 / BUG-022 (2026-10-04 deep-dive): ConfigController owns the
    // settings, and subscribe() never replays, so this read is the only
    // mount-time source. Nested objects are copied: getConfig can hand back the
    // controller's live object, or the default table itself.
    migrateLegacySwatchSettings();
    const config: Partial<SwatchConfig> = ConfigController.getInstance().getConfig('swatch') ?? {};
    this.colorCategory = isColorCategory(config.colorSheet)
      ? config.colorSheet
      : DEFAULTS.colorCategory;
    this.subrace = toSubRace(config.race) ?? DEFAULTS.subrace;
    this.gender = isGender(config.gender) ? config.gender : DEFAULTS.gender;
    this.maxResults = toMaxResults(config.maxResults) ?? DEFAULTS.matchCount;
    this.matchingMethod = normalizeMatchingMethod(config.matchingMethod);
    this.displayOptions = {
      ...DEFAULT_DISPLAY_OPTIONS,
      ...objectOrEmpty(config.displayOptions),
    };
    this.dyeFiltersConfig = { ...DEFAULT_DYE_FILTERS, ...objectOrEmpty(config.dyeFilters) };
    // A file that finished loading while this tool was closed still decides
    // the hair and skin sheets. The controller pins the swatch config to the
    // file as well, so this normally agrees with the seed above.
    const file = CharaSessionService.getTribeAndGender();
    if (file) {
      this.subrace = file.tribe;
      this.gender = file.gender;
    }

    // Load initial colors (async for race-specific categories like skin/hair)
    void this.loadColors().then(() => {
      if (!this.isDestroyed && this.colorGridContainer) {
        this.updateColorGrid();
      }
    });
  }

  // ============================================================================
  // Lifecycle Methods
  // ============================================================================

  renderContent(): void {
    // REFACTOR-005: the v3 left panel and mobile drawer are gone. In the v4
    // shell the left panel was this same element and was cleared at once, and
    // the drawer was never passed. The .chara views rebuilt here destroy their
    // predecessors in mountChara.
    this.renderRightPanel();
    this.element = this.container;
  }

  bindEvents(): void {
    // Other event bindings are made in the render methods.
    // BUG-103 (2026-10-04 deep-dive): the viewport listener belongs here, not
    // in onMount. update() unbinds every this.on listener and then calls only
    // this, so one added at mount was gone after the first language switch.
    this.on(window, 'resize', this.updateSwatchLayout);

    // Here for the same reason: update() rebuilds the row this watches.
    this.layoutObserver?.disconnect();
    this.layoutObserver = new ResizeObserver(() => this.keepRevealInView());
    if (this.mainLayout) this.layoutObserver.observe(this.mainLayout);
  }

  onMount(): void {
    // Before anything else: the left panel's MarketBoard, which this replaces,
    // was listening from the first render on.
    this.subs.add(this.listenToMarketService());

    // Load state from share URL first (async, runs after colors loaded)
    void this.loadFromShareUrl();

    // Check for incoming dye from cross-tool navigation (e.g., result card context menu)
    this.handleIncomingDye();

    this.subs.add(
      LanguageService.subscribe(() => {
        this.update();
      })
    );

    // Subscribe to config changes from V4 ConfigSidebar
    const configController = ConfigController.getInstance();
    this.subs.add(
      configController.subscribe('swatch', (config) => {
        this.setConfig(config);
      })
    );

    // Subscribe to market config changes
    this.subs.add(
      configController.subscribe('market', (config) => {
        this.setMarketConfig(config);
      })
    );

    // The loaded .chara outlives this tool, so follow it rather than own it.
    this.subs.add(CharaSessionService.subscribe(() => this.onCharaSession()));

    // Set initial layout (bindEvents follows viewport changes)
    this.updateSwatchLayout();

    logger.info('[SwatchTool] Mounted');
  }

  /**
   * REFACTOR-005: the job the v3 left panel's MarketBoard did here. The v4
   * shell cleared that board off the page at once, but it stayed subscribed
   * to MarketBoardService and relayed each server change and Market Board
   * toggle back to this tool. These are the same two reactions, on the
   * service directly. Like the relay they run inside the service's own
   * 'market' subscriber, so before setMarketConfig: `showPrices` there is
   * still the previous toggle.
   */
  private listenToMarketService(): () => void {
    const service = this.marketBoardService;
    const onServerChanged = (): void => {
      if (this.selectedColor || this.pickedHex()) this.findMatchingDyes();
    };
    const onSettingsChanged = (): void => {
      if (this.showPrices && this.matchedDyes.length > 0) {
        void this.fetchPrices(this.matchedDyes.map((m) => m.dye));
      } else {
        this.updateMatchResults();
      }
    };
    service.addEventListener('server-changed', onServerChanged);
    service.addEventListener('settings-changed', onSettingsChanged);
    return () => {
      service.removeEventListener('server-changed', onServerChanged);
      service.removeEventListener('settings-changed', onSettingsChanged);
    };
  }

  destroy(): void {
    // Only the views go: the loaded file stays in CharaSessionService.
    this.destroyChara();
    this.destroyFullColorPanel();

    this.layoutObserver?.disconnect();
    this.layoutObserver = null;
    this.stackedReveal = null;
    this.selectedColor = null;
    this.matchedDyes = [];
    this.colors = [];
    this.priceData.clear();
    this.reverseDyeHex = null;
    this.reverseDye = null;
    this.reverseMatchedSwatches = [];

    super.destroy();
    logger.info('[CharacterTool] Destroyed');
  }

  // ============================================================================
  // V4 Integration
  // ============================================================================

  /**
   * Apply configuration from ConfigController (this is its 'swatch'
   * subscriber) or the v4-layout config-change forward.
   *
   * Apply-only: it never writes the controller (the tool's own picks go
   * through commitConfig), and every field is compared by value, so re-applying
   * what the tool already has is a no-op. That matters: the controller
   * broadcasts the WHOLE config on any change, and the layout forward delivers
   * each sidebar change a second time.
   */
  public setConfig(config: Partial<SwatchConfig>): void {
    if (this.isDestroyed) return;
    let sheetChanged = false;
    let tribeChanged = false;
    let needsRematch = false;
    let needsRedraw = false;

    // Handle race (now receives SubRace values directly like 'Midlander')
    const race = toSubRace(config.race);
    if (race !== null && race !== this.subrace) {
      this.subrace = race;
      tribeChanged = true;
      logger.info(`[SwatchTool] setConfig: race -> ${race}`);
    }

    // Handle gender
    if (isGender(config.gender) && config.gender !== this.gender) {
      this.gender = config.gender;
      tribeChanged = true;
      logger.info(`[SwatchTool] setConfig: gender -> ${config.gender}`);
    }

    // Handle colorSheet (category keys directly, like 'eyeColors')
    if (isColorCategory(config.colorSheet) && config.colorSheet !== this.colorCategory) {
      this.colorCategory = config.colorSheet;
      sheetChanged = true;
      logger.info(`[SwatchTool] setConfig: colorSheet -> ${config.colorSheet}`);
    }

    // Handle maxResults
    const maxResults = toMaxResults(config.maxResults);
    if (maxResults !== null && maxResults !== this.maxResults) {
      this.maxResults = maxResults;
      needsRematch = true;
      logger.info(`[SwatchTool] setConfig: maxResults -> ${maxResults}`);
    }

    // Handle displayOptions (for v4-result-card display settings)
    if (config.displayOptions !== undefined) {
      const next = { ...this.displayOptions, ...config.displayOptions };
      if (JSON.stringify(next) !== JSON.stringify(this.displayOptions)) {
        this.displayOptions = next;
        needsRedraw = true;
        logger.info(`[SwatchTool] setConfig: displayOptions updated`);
      }
    }

    // Handle matchingMethod - re-match colors when algorithm changes
    if (config.matchingMethod !== undefined) {
      const method = normalizeMatchingMethod(config.matchingMethod);
      if (method !== this.matchingMethod) {
        this.matchingMethod = method;
        needsRematch = true;
        logger.info(`[SwatchTool] setConfig: matchingMethod -> ${method}`);
      }
    }

    // Handle dyeFilters changes
    if (config.dyeFilters) {
      const newFilters = { ...this.dyeFiltersConfig, ...config.dyeFilters };
      const filtersChanged = JSON.stringify(newFilters) !== JSON.stringify(this.dyeFiltersConfig);
      if (filtersChanged) {
        this.dyeFiltersConfig = newFilters;
        needsRematch = true;
        logger.info('[SwatchTool] setConfig: dyeFilters updated');
      }
    }

    // A tribe only decides the hair and skin sheets. Elsewhere (a .chara load
    // pins it while you look at the eye sheet) it must not drop the selection.
    const needsReload =
      sheetChanged || (tribeChanged && RACE_SPECIFIC_CATEGORIES.includes(this.colorCategory));

    // The picker only re-reads the skin range for a new clan or gender; its color stays.
    if (tribeChanged) this.fullColorPanel?.setWho(this.subrace, this.gender);
    // A kept skin pick shares its clan and gender, so the link follows them.
    if (tribeChanged && this.selectionContext?.source === 'picker') this.updateShareButton();
    if (sheetChanged) this.destroyFullColorPanel();

    if (needsReload) {
      // BUG-023 (2026-10-04 deep-dive): clear the forward selection NOW, not
      // after the load, so no stale card, share link or SEND TO dye survives
      // the hair/skin chunk's import. A slot pick stays: pickCharaSlot sets it
      // before committing the slot's palette, and the card follows it there.
      // A picked color stays through a clan or gender change: it is no cell.
      if (sheetChanged || !this.isFullColorActive()) {
        if (this.selectionContext?.source !== 'slot') this.selectionContext = null;
        this.clearForwardSelection();
      }
      // updateColorGrid re-runs the reverse match against the new palette.
      // 2026-10-09 merge-day review: a superseded load still resolves here,
      // and may do so first. Only the newest load clears colorsLoading, so
      // paint when it has; otherwise the old palette is drawn under the new
      // sheet's heading until the newest load lands.
      void this.loadColors().then(() => {
        if (!this.isDestroyed && !this.colorsLoading) this.updateColorGrid();
      });
    } else if (needsRematch) {
      // Re-match if maxResults or matchingMethod changed
      if (this.selectedColor || this.pickedHex()) {
        this.findMatchingDyes();
        this.updateShareButton();
      }
      if (this.reverseDyeHex) this.performReverseMatch();
      // BUG-025 (2026-10-04 deep-dive): the selection card's sentence names
      // the closest allowed dye, and so does SEND TO for a slot pick (a grid
      // pick redraws it with its matches). Neither was redrawn, so after a
      // filter change both still named a dye the filter now excludes.
      this.updateSelectionCard();
      if (this.selectionContext?.source === 'slot') this.updateHandoffRow();
    } else if (needsRedraw && this.matchedDyes.length > 0) {
      // Just redraw results if only display options changed
      this.updateMatchResults();
    }
  }

  /**
   * BUG-001 (2026-10-04 deep-dive): a pick made in the tool (palette rail,
   * range toggle, sheet slot). Applied here first, then written to the
   * controller, whose synchronous broadcast then finds nothing to change.
   * Before this, the rail never reached the controller, and the next
   * broadcast put the controller's stale sheet back.
   */
  private commitConfig(partial: Partial<SwatchConfig>): void {
    this.setConfig(partial);
    ConfigController.getInstance().setConfig('swatch', partial);
  }

  /**
   * Apply the market configuration (this is the tool's ConfigController
   * 'market' subscriber). MarketBoardService follows the same config itself,
   * so there is nothing to forward to it.
   */
  public setMarketConfig(config: Partial<MarketConfig>): void {
    // Handle showPrices
    if ('showPrices' in config) {
      const showPrices = config.showPrices as boolean;
      this.showPrices = showPrices;
      logger.info(`[SwatchTool] setMarketConfig: showPrices -> ${showPrices}`);

      // Fetch prices if enabled, or re-render to hide them
      if (showPrices && this.matchedDyes.length > 0) {
        void this.fetchPrices(this.matchedDyes.map((m) => m.dye));
      } else {
        this.updateMatchResults();
      }
    }

    // Handle selectedServer
    if ('selectedServer' in config) {
      const selectedServer = config.selectedServer as string;
      logger.info(`[SwatchTool] setMarketConfig: selectedServer -> ${selectedServer}`);

      // Re-fetch prices with the new server if prices are enabled
      if (this.showPrices && this.matchedDyes.length > 0) {
        this.priceData.clear();
        void this.fetchPrices(this.matchedDyes.map((m) => m.dye));
      }
    }
  }

  // ============================================================================
  // Reverse Matching (Dye/Hex → Closest Swatch)
  // ============================================================================

  /**
   * Handle incoming dye from cross-tool navigation (e.g., result card context menu).
   * Reads a dye ID from localStorage, resolves to a Dye object, calls selectDye(),
   * then clears the storage key (one-shot consumption).
   */
  private handleIncomingDye(): void {
    const dyeId = StorageService.getItem<number>(STORAGE_KEYS.incomingDye);
    if (dyeId == null) return;

    // Clear immediately to prevent re-triggering on next mount
    StorageService.removeItem(STORAGE_KEYS.incomingDye);

    const dye = dyeService.getDyeById(dyeId);
    if (!dye) {
      logger.warn(`[SwatchTool] Incoming dye not found: id=${dyeId}`);
      return;
    }

    // Ensure colors are loaded before performing reverse match
    void this.loadColors().then(() => {
      if (!this.isDestroyed) {
        this.selectDye(dye);
        logger.info(`[SwatchTool] Incoming dye from navigation: "${dye.name}" (id=${dyeId})`);
      }
    });
  }

  /**
   * Handle dye selection from the palette drawer (reverse matching).
   * Finds the closest swatches in the current palette grid.
   */
  public selectDye(dye: Dye): void {
    if (!dye) return;
    // Picking the dye already held changes nothing
    if (findHeldSlot(this.getPaletteSlots(), dye) !== -1) return;
    this.reverseDyeHex = dye.hex;
    this.reverseDye = dye;
    logger.info(`[SwatchTool] Reverse match: dye "${dye.name}" (${dye.hex})`);
    this.performReverseMatch();
    notifyPaletteSlotsChanged(this.container);
    this.revealOutsideGridPick(this.reverseSection);
  }

  /**
   * Handle custom color selection from the palette drawer (reverse matching).
   */
  public selectCustomColor(hex: string): void {
    if (!hex) return;
    this.applyCustomColor(hex);
    this.revealOutsideGridPick(this.reverseSection);
  }

  getPaletteSlots(): PaletteSlot[] {
    return [{ label: '', targetLabel: '', dye: this.reverseDye }];
  }

  /** The match itself. A THIS CHARACTER slot uses this: its own card already shows the answer. */
  private applyCustomColor(hex: string): void {
    this.reverseDyeHex = hex.startsWith('#') ? hex : `#${hex}`;
    this.reverseDye = null;
    logger.info(`[SwatchTool] Reverse match: custom color ${this.reverseDyeHex}`);
    this.performReverseMatch();
    notifyPaletteSlotsChanged(this.container);
  }

  /**
   * A pick made outside the grid can leave its results under the grid in a desktop
   * window, where nothing else on screen would change: a dye from the palette or
   * another tool, or a shared link's cell. Not at 768px and under, where the palette
   * overlays the tool. Called from the picks only: performReverseMatch also re-runs
   * on config changes and palette loads, which must not move the page.
   */
  private revealOutsideGridPick(results: HTMLElement | null): void {
    if (window.innerWidth > 768) this.revealStackedResults(results);
  }

  /**
   * Find the closest swatch colors to the selected dye/hex.
   * Scans all colors in the current palette and ranks by distance.
   */
  private performReverseMatch(): void {
    // 2026-10-09 merge-day review: setConfig moves colorCategory before a hair
    // or skin palette arrives, so this.colors can still be the previous
    // sheet's. Ranking it would name the old sheet's cells as the new sheet's
    // rows; rank nothing until the right palette is in (the load's
    // updateColorGrid runs the match again). In full color (beta) the grid is
    // hidden: nothing is ranked or ringed, and the section shows the dye's hex.
    if (
      !this.reverseDyeHex ||
      this.isFullColorActive() ||
      this.colors.length === 0 ||
      this.colorsKey !== this.currentColorsKey()
    ) {
      this.reverseMatchedSwatches = [];
      this.updateReverseHighlights();
      this.updateReverseResults();
      return;
    }

    // 5.0: the hardcoded top-3 is cut — the result count follows the same
    // maxResults control as the forward side.
    const scored: Array<{ color: CharacterColor; distance: number }> = [];

    for (const color of this.colors) {
      const distance = this.calculateColorDistance(this.reverseDyeHex, color.hex);
      scored.push({ color, distance });
    }
    scored.sort((a, b) => a.distance - b.distance);

    this.reverseMatchedSwatches = scored.slice(0, this.maxResults).map((s, i) => ({
      color: s.color,
      distance: s.distance,
      rank: i + 1,
    }));

    logger.info(
      `[SwatchTool] Reverse match found ${this.reverseMatchedSwatches.length} closest swatches`
    );

    this.updateReverseHighlights();
    this.updateReverseResults();
  }

  /**
   * Calculate color distance using the current matching method.
   * Mirrors CharacterColorService.calculateDistanceWithMethod.
   */
  private calculateColorDistance(hex1: string, hex2: string): number {
    // 5.0: one dispatch suite-wide (dE2000 default lives in core)
    return ColorService.getDistanceForMethod(hex1, hex2, this.matchingMethod);
  }

  /**
   * Ring reverse-matched swatches. One vocabulary: the theme accent at three
   * strengths by rank (the legacy blue second vocabulary was cut in 10A).
   * Still a box-shadow, so it reads as distinct from the forward selection's
   * outline without introducing a colour the palette never uses.
   */
  private updateReverseHighlights(): void {
    if (!this.colorGridContainer) return;

    const reverseMap = new Map(this.reverseMatchedSwatches.map((m) => [m.color.index, m.rank]));
    const accent = (pct: number): string =>
      `color-mix(in srgb, var(--theme-primary) ${pct}%, transparent)`;

    this.colorGridContainer.querySelectorAll('button').forEach((swatch) => {
      const el = swatch as HTMLElement;
      const index = parseInt(el.getAttribute('data-index') || '-1', 10);
      const rank = reverseMap.get(index);

      // Clear previous reverse highlights
      el.style.boxShadow = '';

      if (rank === 1) {
        el.style.boxShadow = `0 0 0 3px ${accent(90)}, 0 0 12px ${accent(50)}`;
        if (index !== this.selectedColor?.index) el.style.zIndex = '9';
      } else if (rank === 2) {
        el.style.boxShadow = `0 0 0 2px ${accent(60)}, 0 0 8px ${accent(30)}`;
        if (index !== this.selectedColor?.index) el.style.zIndex = '8';
      } else if (rank === 3) {
        el.style.boxShadow = `0 0 0 2px ${accent(30)}, 0 0 4px ${accent(15)}`;
        if (index !== this.selectedColor?.index) el.style.zIndex = '7';
      } else if (index !== this.selectedColor?.index) {
        el.style.zIndex = 'auto';
      }
    });
  }

  /**
   * Update reverse match results display.
   * Shows source dye info and matched swatch positions.
   */
  private updateReverseResults(): void {
    if (!this.reverseResultsContainer || !this.reverseSection) return;
    this.clearRedrawnControls(this.reverseResultsContainer);

    const full = this.reverseDyeHex !== null && this.isFullColorActive();
    const title = this.reverseSection.querySelector('.section-title');
    if (title) {
      title.textContent = LanguageService.t(
        full ? 'fullColor.reverseHead' : 'swatch.closestSwatchesHead'
      );
    }
    if ((this.reverseMatchedSwatches.length === 0 && !full) || !this.reverseDyeHex) {
      this.reverseSection.style.display = 'none';
      return;
    }

    this.reverseSection.style.display = 'flex';

    // Source dye card
    const sourceCard = this.createElement('button', {
      attributes: {
        type: 'button',
        'data-palette-slot': '0',
        style: `
          appearance: none;
          -webkit-appearance: none;
          font: inherit;
          text-align: inherit;
          cursor: pointer;
          width: 100%;
          box-sizing: border-box;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          background: var(--theme-card-background, #2a2a2a);
          border: 1px solid var(--theme-border, rgba(255, 255, 255, 0.1));
          border-radius: 8px;
        `,
      },
    });

    const sourceSwatch = this.createElement('div', {
      attributes: {
        style: `
          width: 40px;
          height: 40px;
          border-radius: 6px;
          border: 1px solid var(--theme-border, rgba(255, 255, 255, 0.2));
          background-color: ${this.reverseDyeHex};
          flex-shrink: 0;
        `,
      },
    });
    sourceCard.appendChild(sourceSwatch);

    const sourceInfo = this.createElement('div', {
      attributes: {
        style: `
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        `,
      },
    });
    const sourceName = this.createElement('span', {
      textContent: this.reverseDye
        ? LanguageService.getDyeName(this.reverseDye.itemID) || this.reverseDye.name
        : LanguageService.tInterpolate('common.customColorName', {
            hex: this.reverseDyeHex.toUpperCase(),
          }),
      attributes: {
        style: `
          font-size: 14px;
          font-weight: 600;
          color: var(--theme-text, #e0e0e0);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        `,
      },
    });
    sourceInfo.appendChild(sourceName);
    const sourceHex = this.createElement('span', {
      className: 'number',
      textContent: this.reverseDyeHex.toUpperCase(),
      attributes: {
        style: `
          font-size: 12px;
          color: var(--theme-text-muted, #a0a0a0);
        `,
      },
    });
    sourceInfo.appendChild(sourceHex);
    sourceCard.appendChild(sourceInfo);

    sourceCard.addEventListener('click', () => requestPalette(sourceCard));
    this.reverseResultsContainer.appendChild(sourceCard);

    if (full) {
      this.reverseResultsContainer.appendChild(this.buildFullColorReverse(this.reverseDyeHex));
      return;
    }

    // Matched swatch rows
    for (const match of this.reverseMatchedSwatches) {
      const gridRow = Math.floor(match.color.index / 8) + 1;
      const gridCol = (match.color.index % 8) + 1;

      const row = this.createElement('div', {
        attributes: {
          style: `
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 10px 16px;
            background: var(--theme-card-background, #2a2a2a);
            border: 1px solid var(--theme-border, rgba(255, 255, 255, 0.1));
            border-radius: 8px;
            cursor: pointer;
            transition: background 0.15s;
          `,
        },
      });

      // Hover effect
      row.addEventListener('mouseenter', () => {
        row.style.background = 'var(--theme-card-hover, #333333)';
      });
      row.addEventListener('mouseleave', () => {
        row.style.background = 'var(--theme-card-background, #2a2a2a)';
      });

      // Click to select this swatch for forward matching
      row.addEventListener('click', () => {
        this.selectColor(match.color);
      });

      // Rank badge
      const rankBadge = this.createElement('span', {
        textContent: `#${match.rank}`,
        attributes: {
          style: `
            display: flex;
            align-items: center;
            justify-content: center;
            width: 28px;
            height: 28px;
            border-radius: 50%;
            background: ${
              match.rank === 1
                ? 'color-mix(in srgb, var(--theme-primary) 18%, transparent)'
                : 'var(--theme-background-secondary)'
            };
            color: ${match.rank === 1 ? 'var(--theme-primary)' : 'var(--theme-text-muted, #a0a0a0)'};
            font-size: 11px;
            font-weight: 700;
            flex-shrink: 0;
          `,
        },
      });
      row.appendChild(rankBadge);

      // Color swatch
      const matchSwatch = this.createElement('div', {
        attributes: {
          style: `
            width: 32px;
            height: 32px;
            border-radius: 4px;
            border: 1px solid var(--theme-border, rgba(255, 255, 255, 0.2));
            background-color: ${match.color.hex};
            flex-shrink: 0;
          `,
        },
      });
      row.appendChild(matchSwatch);

      // Info column
      const info = this.createElement('div', {
        attributes: {
          style: `
            display: flex;
            flex-direction: column;
            gap: 2px;
            flex: 1;
            min-width: 0;
          `,
        },
      });

      const posLabel = this.createElement('span', {
        textContent: LanguageService.tInterpolate('swatch.rowColumn', {
          row: gridRow,
          col: gridCol,
        }),
        attributes: {
          style: `
            font-size: 13px;
            font-weight: 500;
            color: var(--theme-text, #e0e0e0);
          `,
        },
      });
      info.appendChild(posLabel);

      const hexLabel = this.createElement('span', {
        className: 'number',
        textContent: match.color.hex.toUpperCase(),
        attributes: {
          style: `
            font-size: 11px;
            color: var(--theme-text-muted, #a0a0a0);
          `,
        },
      });
      info.appendChild(hexLabel);
      row.appendChild(info);

      // Distance badge
      const distBadge = this.createElement('span', {
        className: 'number',
        textContent: `Δ ${match.distance.toFixed(BAND_METHOD_DP[this.matchingMethod])} · ${METHOD_TAGS[this.matchingMethod]}`,
        attributes: {
          style: `
            font-size: 11px;
            color: var(--theme-text-muted, #a0a0a0);
            background: rgba(255, 255, 255, 0.06);
            padding: 4px 8px;
            border-radius: 4px;
            flex-shrink: 0;
          `,
        },
      });
      row.appendChild(distBadge);

      this.reverseResultsContainer.appendChild(row);
    }
  }

  /**
   * Full color (beta): the reverse dye as a value to enter in the creator, with
   * Copy and "Set the picker to this color" in place of ranked cells. For skin,
   * whether it is inside the range (it never blocks the color).
   */
  private buildFullColorReverse(dyeHex: string): HTMLElement {
    const hex = dyeHex.toUpperCase();
    const block = this.createElement('div', {
      attributes: {
        'data-fc-reverse': '',
        style:
          'display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 10px 16px; background: var(--theme-card-background); border: 1px solid var(--theme-border); border-radius: 8px;',
      },
    });
    block.appendChild(
      this.createElement('span', {
        className: 'number',
        textContent: hex,
        attributes: { style: 'font-size: 15px; color: var(--theme-text); margin-right: auto;' },
      })
    );
    const action = (kind: 'copy' | 'set', label: string, run: () => void): void => {
      const btn = this.createElement('button', {
        textContent: label,
        attributes: {
          type: 'button',
          'data-fc-reverse': kind,
          style:
            'font-family: inherit; font-size: 12px; padding: 5px 10px; border-radius: 6px; cursor: pointer; border: 1px solid var(--theme-border); background: transparent; color: var(--theme-text);',
        },
      });
      this.on(btn, 'click', run);
      block.appendChild(btn);
    };
    action('copy', LanguageService.t('fullColor.copy'), () => {
      void navigator.clipboard?.writeText(hex.slice(1)).catch(() => undefined);
    });
    action('set', LanguageService.t('fullColor.reverseSet'), () => {
      const panel = this.fullColorPanel;
      if (!panel) return;
      const { category } = panel.getActive();
      panel.setColor(category, hex);
      this.selectPickedColor(category, hex);
    });
    const inside = this.fullColorPanel?.describeForReverse(hex).insideSkinRange ?? null;
    if (inside !== null) {
      block.appendChild(
        this.createElement('div', {
          textContent: LanguageService.tInterpolate(
            inside ? 'fullColor.reverseInside' : 'fullColor.outsideRange',
            clanGenderParams(this.subrace, this.gender)
          ),
          attributes: {
            style: `width: 100%; font-size: 12px; color: ${inside ? 'var(--theme-text-muted)' : amber()};`,
          },
        })
      );
    }
    return block;
  }

  /**
   * Clear reverse matching state and visuals.
   */
  private clearReverseMatch(): void {
    const hadDye = this.reverseDye !== null;
    this.reverseDye = null;
    this.reverseDyeHex = null;
    this.reverseMatchedSwatches = [];
    this.updateReverseHighlights();
    this.updateReverseResults();
    if (hadDye) notifyPaletteSlotsChanged(this.container);
  }

  // ============================================================================
  // Panel Rendering (V4 Layout)
  // ============================================================================

  private renderRightPanel(): void {
    const right = this.options.rightPanel;
    // update() re-runs this on every language switch: start from empty.
    clearContainer(right);

    // Apply V4-style layout to the panel
    // Use min-height instead of height to allow container to grow with content
    // The shell owns scrolling, so this panel doesn't declare any overflow.
    right.setAttribute(
      'style',
      `
      display: flex;
      flex-direction: column;
      align-items: center;
      width: 100%;
      min-height: 100%;
      height: auto;
      padding: 32px;
      gap: 24px;
      box-sizing: border-box;
    `
    );

    // 10A: the .chara reader sits ABOVE the workspace — the drop zone is an
    // offer, not a replacement; everything below keeps working without it.
    const charaContainer = this.createElement('div', {
      attributes: { style: 'width: 100%; max-width: 1400px;' },
    });
    right.appendChild(charaContainer);

    // Main layout container: Color Grid (LEFT) | Results Area (RIGHT)
    // Use align-items: flex-start so children size to their content, not stretch to fill
    // On mobile, switches to column layout via updateSwatchLayout()
    // flex: 0 0 auto prevents flexbox from constraining height, allowing natural content sizing
    // flex-wrap follows the pane, not the window: the side panels open and close without a resize
    this.mainLayout = this.createElement('div', {
      attributes: {
        style: `
          display: flex;
          flex: 0 0 auto;
          flex-wrap: wrap;
          gap: 24px;
          min-height: 500px;
          justify-content: center;
          align-items: flex-start;
          width: 100%;
          max-width: 1400px;
        `,
      },
    });

    // LEFT: Color Grid Panel (glassmorphism container)
    // height: fit-content ensures panel sizes to contain all swatches (96 or 192)
    // Width and swatch sizes adjusted via updateSwatchLayout() for mobile
    // max-width: the one-line palette rail must never push the panel past the
    // pane, because the row is centered and the excess would hang off the left,
    // where nothing can scroll to it. A pane too narrow for the grid itself
    // scrolls it sideways in here (safe center keeps the start reachable).
    this.gridPanel = this.createElement('div', {
      className: 'glass',
      attributes: {
        style: `
          flex: 0 0 auto;
          box-sizing: border-box;
          width: fit-content;
          max-width: 100%;
          height: fit-content;
          overflow-x: auto;
          overflow-y: hidden;
          background: var(--v4-glass-bg, rgba(30, 30, 30, 0.7));
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid var(--theme-border, rgba(255, 255, 255, 0.1));
          border-radius: 12px;
          padding: 20px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
          display: flex;
          flex-direction: column;
          align-items: center;
          align-items: safe center;
        `,
      },
    });

    // Grid header
    const gridHeader = this.createElement('div', {
      attributes: {
        style: `
          width: 100%;
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
        `,
      },
    });
    this.gridTitleEl = this.createElement('span', {
      className: 'section-title',
      textContent: LanguageService.tInterpolate('swatch.gridTitle', {
        name: this.getCategoryDisplayName(this.colorCategory),
        count: this.colors.length,
      }),
      attributes: {
        style: `
          font-size: 14px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: var(--theme-text-muted, #a0a0a0);
        `,
      },
    });
    gridHeader.appendChild(this.gridTitleEl);
    this.gridPanel.appendChild(gridHeader);

    // 10A: seven palettes, not nine — Dark and Light are one game control
    // with two ranges, so lip/face-paint get a range toggle instead of
    // doubling the list.
    this.paletteRailContainer = this.createElement('div', {
      attributes: { style: 'width: 100%; margin-bottom: 12px;' },
    });
    this.gridPanel.appendChild(this.paletteRailContainer);
    this.renderPaletteRail();

    // Colour grid, 8 columns. Register sizing: 26px on desktop (a dense
    // reference chart you scan, same chip size as the slot cards), 44px on
    // mobile (a touch target). updateSwatchLayout() swaps to the mobile size.
    this.colorGridContainer = this.createElement('div', {
      attributes: {
        style: `
          display: grid;
          grid-template-columns: repeat(8, ${GRID_CELL_DESKTOP}px);
          gap: 4px;
          width: fit-content;
        `,
      },
    });
    this.gridPanel.appendChild(this.colorGridContainer);
    this.mainLayout.appendChild(this.gridPanel);

    // RIGHT: Results Area (wider to accommodate 4 cards per row)
    const resultsArea = this.createElement('div', {
      attributes: {
        style: `
          display: flex;
          flex-direction: column;
          gap: 24px;
          flex: 1;
          min-width: min(100%, ${RESULTS_MIN_WIDTH}px);
        `,
      },
    });

    // Reverse Match Section (shown when a dye is selected from palette drawer)
    this.reverseSection = this.createElement('div', {
      attributes: {
        style: `
          width: 100%;
          display: none;
          flex-direction: column;
          gap: 12px;
        `,
      },
    });

    const reverseHeader = this.createElement('div', {
      className: 'section-header',
      attributes: { style: 'width: 100%;' },
    });
    const reverseTitle = this.createElement('span', {
      className: 'section-title',
      textContent: LanguageService.t('swatch.closestSwatchesHead'),
    });
    reverseHeader.appendChild(reverseTitle);
    this.reverseSection.appendChild(reverseHeader);

    this.reverseResultsContainer = this.createElement('div', {
      attributes: {
        style: `
          display: flex;
          flex-direction: column;
          gap: 8px;
          width: 100%;
        `,
      },
    });
    this.reverseSection.appendChild(this.reverseResultsContainer);
    resultsArea.appendChild(this.reverseSection);

    // 10A selection card: verdict sentence + IN-THE-CREATOR excerpt, one
    // 14px-radius surface card. Hidden until something is selected.
    this.selectionCardContainer = this.createElement('div', {
      attributes: { style: 'width: 100%; display: none;' },
    });
    resultsArea.appendChild(this.selectionCardContainer);

    // Matching Dyes Section
    const matchSection = this.createElement('div', {
      attributes: {
        style: `
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 16px;
        `,
      },
    });

    // 10A header: mono CLOSEST DYES + unit tag right (plus the share button).
    const matchHeader = this.createElement('div', {
      className: 'section-header',
      attributes: {
        style: `
          width: 100%;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
        `,
      },
    });
    const matchTitle = this.createElement('span', {
      textContent: LanguageService.t('swatch.matchesHead'),
      attributes: {
        style: `font-family: ${MONO}; font-size: 9.5px; letter-spacing: 1.2px; text-transform: uppercase; color: var(--theme-text-muted);`,
      },
    });
    matchHeader.appendChild(matchTitle);

    const matchHeaderRight = this.createElement('div', {
      attributes: { style: 'display: flex; align-items: center; gap: 10px; flex-shrink: 0;' },
    });
    // The unit is printed wherever a distance appears — identifiers, never localised.
    this.unitTagEl = this.createElement('span', {
      textContent: METHOD_TAGS[this.matchingMethod],
      attributes: {
        style: `font-family: ${MONO}; font-size: 9px; letter-spacing: 0.6px; white-space: nowrap; color: var(--theme-text-muted);`,
      },
    });
    matchHeaderRight.appendChild(this.unitTagEl);

    // Share button
    this.shareButton = document.createElement('v4-share-button') as ShareButton;
    this.shareButton.tool = 'swatch';
    // Full-text label, matching the other six tools — swatch was the lone
    // icon-only holdout, which read as a different control rather than the
    // same one.
    this.shareButton.disabled = true; // Disabled until a color is selected
    matchHeaderRight.appendChild(this.shareButton);
    matchHeader.appendChild(matchHeaderRight);

    matchSection.appendChild(matchHeader);

    // Match results container — shared results grid (3-up desktop / 2-up mobile)
    this.matchResultsContainer = this.createElement('div', {
      className: 'v5-results-grid',
    });
    matchSection.appendChild(this.matchResultsContainer);
    resultsArea.appendChild(matchSection);

    // Empty state (shown when no color selected)
    // Shared empty-state treatment — see v4-layout.ts for the injected rules.
    this.emptyStateContainer = this.createElement('div', {
      className: 'v5-empty-state',
    });
    // Empty state icon
    const emptyIcon = this.createElement('div', {
      className: 'v5-empty-state-icon',
      attributes: { 'aria-hidden': 'true' },
    });
    emptyIcon.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" opacity="0.3"/>
      <circle cx="12" cy="12" r="3" fill="currentColor" opacity="0.5"/>
    </svg>`;
    this.emptyStateContainer.appendChild(emptyIcon);

    const emptyText = this.createElement('span', {
      className: 'v5-empty-state-text',
      textContent: LanguageService.t('tools.character.noColorSelected'),
    });
    this.emptyStateContainer.appendChild(emptyText);

    // Add empty state to results area (will be shown/hidden by updateMatchResults)
    resultsArea.appendChild(this.emptyStateContainer);

    // 10A: SEND TO handoff row — always at the bottom of the flow.
    this.handoffContainer = this.createElement('div', {
      attributes: { style: 'width: 100%;' },
    });
    resultsArea.appendChild(this.handoffContainer);

    this.mainLayout.appendChild(resultsArea);
    right.appendChild(this.mainLayout);

    this.mountChara(charaContainer);

    // Restore derived matches and Share whenever the surrounding panel is rebuilt.
    this.updateMatchResults();
    this.updateShareButton();
    // Initialize displays
    this.updateSelectionCard();
    this.updateEmptyState();
    this.updateColorGrid();
    this.updateHandoffRow();
  }

  /**
   * 10A: the file card and THIS CHARACTER above the workspace. Both draw the
   * file loaded in CharaSessionService, so a re-render (a language switch)
   * rebuilds them around the same file instead of dropping it. DYES ON THIS
   * GLAMOUR moved to the Glamour Reader (2026-09-27); the card links there.
   */
  private mountChara(charaContainer: HTMLElement): void {
    this.charaFileCard?.destroy();
    this.charaSheet?.destroy();
    const cardContainer = this.createElement('div');
    const sheetContainer = this.createElement('div');
    charaContainer.appendChild(cardContainer);
    charaContainer.appendChild(sheetContainer);

    this.charaFileCard = new CharaFileCard(cardContainer, {
      onSaveCharacter: saveCharacterColors,
      crossLink: {
        label: LanguageService.t('tools.glamour.title'),
        onOpen: () => RouterService.navigateTo('glamour'),
      },
    });
    this.charaFileCard.init();

    const context = this.selectionContext;
    this.charaSheet = new CharaSheet(sheetContainer, {
      onSlotPick: (hex, _label, gridRef, slot) => this.pickCharaSlot(hex, gridRef, slot),
      selectedSlot: context?.source === 'slot' ? (context.slotKey ?? null) : null,
    });
    this.charaSheet.init();
  }

  private destroyChara(): void {
    this.charaFileCard?.destroy();
    this.charaSheet?.destroy();
    this.charaFileCard = null;
    this.charaSheet = null;
  }

  /** A picked THIS CHARACTER slot's label in the current language. */
  private pickedSlotLabel(slotKey: CharaSlotId | undefined): string | null {
    const slot = CharaSessionService.getSession()?.resolved.slots.find((s) => s.slot === slotKey);
    return slot ? charaSlotLabel(slot) : null;
  }

  /** A THIS CHARACTER card was picked: its colour becomes the selection. */
  private pickCharaSlot(hex: string, gridRef: CharaSlotGridRef | null, slot: CharaSlotId): void {
    const target = gridRef
      ? gridRef.variant
        ? `${gridRef.paletteBase}${gridRef.variant === 'light' ? 'Light' : 'Dark'}`
        : gridRef.paletteBase
      : null;
    // A slot is a palette cell: its chip goes back to Palette first. An off-grid
    // slot has no cell, so its chip is the one its slot belongs to, and the
    // shown Hair chip too for Highlights: it shows that picker beside its own.
    const chip = gridRef ? target : (SLOT_FULL_COLOR[slot] ?? null);
    const chips = [chip];
    if (!gridRef && chip === 'highlightColors' && this.colorCategory === 'hairColors') {
      chips.push(this.colorCategory);
    }
    for (const c of chips) {
      if (isColorCategory(c) && isFullColorCategory(c) && this.fullColorMode[c]) {
        this.fullColorMode[c] = false;
        if (c === this.colorCategory) this.destroyFullColorPanel();
      }
    }
    this.selectionContext = { source: 'slot', hex, gridRef, slotKey: slot };
    // BUG-024 (2026-10-04 deep-dive): the slot replaces a grid pick. Its
    // matches, share link and SEND TO dyes used to stay on the old cell.
    this.clearForwardSelection();
    // The selection card's excerpt centres on the slot's cell.
    if (isColorCategory(target) && target !== this.colorCategory) {
      this.commitConfig({ colorSheet: target });
    } else {
      this.updateColorGrid();
    }
    this.applyCustomColor(hex);
  }

  /**
   * A palette chip or the range toggle asks for `target`. 2026-10-09
   * merge-day review: asking for the sheet already shown changes nothing, so
   * it must not drop the slot pick either. setConfig is a value no-op there,
   * nothing redraws, and the card, SEND TO and empty state would keep
   * describing a pick that dropSlotPick had already taken off the sheet.
   */
  private moveToSheet(target: string): void {
    if (target === this.colorCategory) return;
    this.dropSlotPick();
    this.commitConfig({ colorSheet: target });
  }

  /**
   * The workspace stops showing a THIS CHARACTER slot (a palette chip or the
   * range toggle moved it to another sheet). BUG-083 follow-up (2026-10-04
   * Sprint 22 review): the sheet card's ring and aria-pressed go with it, or
   * they keep announcing a pick that is no longer current. selectColor and
   * clearSelection, which replace or drop the context outright, tell the
   * sheet the same way.
   */
  private dropSlotPick(): void {
    if (this.selectionContext?.source === 'slot') this.selectionContext = null;
    this.charaSheet?.setSelectedSlot(null);
  }

  /**
   * A file was loaded or cleared. The card and sheet redraw themselves; this
   * is what the tool derives from the file on top of them.
   */
  private onCharaSession(): void {
    // A slot pick describes the character it came from.
    if (this.selectionContext?.source === 'slot') this.selectionContext = null;
    // The file's tribe and gender arrive through the swatch config, which
    // ConfigController pins to the loaded file. The skin range follows the file now.
    const who = CharaSessionService.getTribeAndGender();
    if (who) this.fullColorPanel?.setWho(who.tribe, who.gender);
    this.updateColorGrid();
  }

  /**
   * Update empty state visibility based on selection
   */
  private updateEmptyState(): void {
    if (!this.emptyStateContainer || !this.matchResultsContainer) return;

    const hasSelection = this.selectedColor !== null || this.pickedHex() !== null;
    const hasResults = this.matchedDyes.length > 0;

    // Show empty state when no color selected OR when selected but no results
    // yet. A sheet-slot pick or a picked color counts as an answer too (the
    // selection card carries it), so it never reads as an empty workspace.
    const answered = this.selectionContext?.source === 'slot' || this.pickedHex() !== null;
    this.emptyStateContainer.style.display =
      (hasSelection && hasResults) || answered ? 'none' : 'flex';

    // Hide match section header when showing empty state
    const matchSection = this.matchResultsContainer.parentElement;
    if (matchSection) {
      const matchHeader = matchSection.querySelector('div:first-child') as HTMLElement;
      if (matchHeader && matchHeader !== this.matchResultsContainer) {
        matchHeader.style.display = hasSelection && hasResults ? 'flex' : 'none';
      }
    }
  }

  /**
   * Update layout based on viewport width.
   * Mobile: vertical stack, 44px touch cells (scrolls sideways if needed).
   * Desktop: horizontal layout, 26px reference cells; the results wrap under
   * the grid where the pane has no room for them beside it.
   */
  private updateSwatchLayout(): void {
    if (!this.mainLayout || !this.gridPanel || !this.colorGridContainer) return;

    const isMobile = window.innerWidth < 768;

    if (isMobile) {
      // Mobile: Stack vertically, responsive swatch sizes
      this.mainLayout.style.flexDirection = 'column';
      this.mainLayout.style.flexWrap = 'nowrap';
      this.mainLayout.style.alignItems = 'center';

      // Register sizing: cells are touch targets on mobile, so 44px is a
      // floor, not a ceiling. Where eight of them plus gaps overrun the
      // viewport the grid scrolls sideways inside its own panel rather than
      // shrinking below the target size.
      const viewportWidth = window.innerWidth;
      const containerPadding = 32; // From right panel padding
      const availableWidth = viewportWidth - containerPadding * 2;
      const clampedSwatchSize = GRID_CELL_MOBILE;

      // Update grid panel width
      this.gridPanel.style.width = '100%';
      this.gridPanel.style.maxWidth = `${availableWidth}px`;
      this.gridPanel.style.paddingInline = '20px';
      this.options.rightPanel.style.paddingInline = '32px';

      // Update grid template
      this.colorGridContainer.style.gridTemplateColumns = `repeat(8, ${clampedSwatchSize}px)`;

      // Update individual swatch sizes
      const swatches = this.colorGridContainer.querySelectorAll('button');
      swatches.forEach((swatch) => {
        (swatch as HTMLElement).style.width = `${clampedSwatchSize}px`;
        (swatch as HTMLElement).style.height = `${clampedSwatchSize}px`;
      });
    } else {
      // Desktop: Horizontal layout, fixed swatch sizes
      this.mainLayout.style.flexDirection = 'row';
      this.mainLayout.style.flexWrap = 'wrap';
      this.mainLayout.style.alignItems = 'flex-start';

      // Size to the content, but never past the pane
      this.gridPanel.style.width = '';
      this.gridPanel.style.maxWidth = '100%';
      this.gridPanel.style.paddingInline = PANEL_PADDING_DESKTOP;
      this.options.rightPanel.style.paddingInline = TOOL_PADDING_DESKTOP;

      // Restore the register's desktop cell size
      this.colorGridContainer.style.gridTemplateColumns = `repeat(8, ${GRID_CELL_DESKTOP}px)`;

      const swatches = this.colorGridContainer.querySelectorAll('button');
      swatches.forEach((swatch) => {
        (swatch as HTMLElement).style.width = `${GRID_CELL_DESKTOP}px`;
        (swatch as HTMLElement).style.height = `${GRID_CELL_DESKTOP}px`;
      });
    }
  }

  /**
   * Update the color grid
   */
  /**
   * Show or remove the Evercold notice above the swatch grid, depending on
   * whether the active category is one the Evercold character creator also
   * offers in a full color mode (eye, hair, highlights, skin). The notice says
   * the palettes stay and a full color mode is added.
   */
  private updateEvercoldNotice(): void {
    const parent = this.colorGridContainer?.parentElement;
    if (!parent) return;

    const existing = parent.querySelector('.evercold-notice');
    const show = EVERCOLD_DEPRECATED_CATEGORIES.includes(this.colorCategory);

    if (show && !existing && this.colorGridContainer) {
      parent.insertBefore(this.createEvercoldNotice(), this.colorGridContainer);
    } else if (!show && existing) {
      existing.remove();
    }
  }

  private createEvercoldNotice(): HTMLElement {
    const notice = this.createElement('div', {
      className: 'evercold-notice',
      attributes: {
        role: 'note',
        style: `
          box-sizing: border-box;
          width: 100%;
          max-width: ${GRID_WIDTH_DESKTOP}px;
          margin-bottom: 12px;
          padding: 10px 14px;
          border-left: 3px solid var(--theme-primary);
          border-radius: 4px;
          background: var(--theme-background-secondary);
          font-size: 0.85rem;
          line-height: 1.5;
          overflow-wrap: anywhere;
        `,
      },
    });

    const title = this.createElement('strong', {
      textContent: LanguageService.t('tools.character.evercoldNoticeTitle'),
      attributes: { style: 'display: block; margin-bottom: 2px; color: var(--theme-text);' },
    });
    const body = this.createElement('span', {
      textContent: LanguageService.t('tools.character.evercoldNotice'),
      attributes: { style: 'color: var(--theme-text-muted);' },
    });

    notice.appendChild(title);
    notice.appendChild(body);
    return notice;
  }

  // ============================================================================
  // Full color mode (beta: FULL_COLOR_MODE)
  // ============================================================================

  private isFullColorActive(): boolean {
    const category = this.colorCategory;
    return (
      FULL_COLOR_MODE && isFullColorCategory(category) && this.fullColorMode[category] === true
    );
  }

  /** The picked color's hex while a picker is the selection, else null. */
  private pickedHex(): string | null {
    const ctx = this.selectionContext;
    return ctx?.source === 'picker' ? (ctx.hex ?? null) : null;
  }

  /**
   * The Palette / Full color switch beside the grid title, on the four chips
   * with a full color mode. Updated in place, so focus stays on it.
   */
  private renderModeSwitch(): void {
    const header = this.gridTitleEl?.parentElement;
    if (!header) return;
    let group = header.querySelector<HTMLElement>('[data-swatch-mode]');
    if (!FULL_COLOR_MODE || !isFullColorCategory(this.colorCategory)) {
      if (group) {
        this.releaseControlListeners(group);
        group.remove();
      }
      return;
    }
    if (!group) {
      const built = this.createElement('div', {
        attributes: {
          'data-swatch-mode': '',
          role: 'radiogroup',
          'aria-label': LanguageService.t('fullColor.modeLabel'),
          style:
            'display: inline-flex; border: 1px solid var(--theme-border); border-radius: 999px; overflow: hidden;',
        },
      });
      for (const mode of ['palette', 'full'] as const) {
        const btn = this.createElement('button', {
          textContent: LanguageService.t(
            mode === 'full' ? 'fullColor.modeFull' : 'fullColor.modePalette'
          ),
          attributes: { type: 'button', role: 'radio', 'data-mode': mode },
        });
        this.on(btn, 'click', () => this.setFullColorMode(mode === 'full'));
        built.appendChild(btn);
      }
      // A radio group: the arrow keys move the choice and the focus with it.
      this.on(built, 'keydown', (event) => {
        if (!event.key.startsWith('Arrow')) return;
        event.preventDefault();
        this.setFullColorMode(!this.isFullColorActive());
        built.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
      });
      header.appendChild(built);
      group = built;
    }
    const full = this.isFullColorActive();
    for (const btn of group.querySelectorAll<HTMLElement>('button')) {
      const on = (btn.dataset.mode === 'full') === full;
      btn.setAttribute('aria-checked', String(on));
      btn.tabIndex = on ? 0 : -1;
      btn.style.cssText = `font-size: 11px; padding: 4px 10px; border: none; cursor: pointer; font-family: inherit; background: ${
        on ? 'color-mix(in srgb, var(--theme-primary) 16%, transparent)' : 'transparent'
      }; color: ${on ? 'var(--theme-primary)' : 'var(--theme-text-muted)'};`;
    }
  }

  /** Palette clears the picked color and restores nothing; Full color picks PREVIOUS. */
  private setFullColorMode(on: boolean): void {
    const category = this.colorCategory;
    if (!FULL_COLOR_MODE || !isFullColorCategory(category) || this.isFullColorActive() === on) {
      return;
    }
    this.fullColorMode[category] = on;
    if (!on) {
      this.destroyFullColorPanel();
      this.clearForwardSelection();
    }
    this.updateColorGrid();
  }

  /**
   * Full color: hide the grid and the Evercold notice, show the panel's host,
   * and mount the panel for this chip unless it is. Palette: the reverse.
   */
  private syncFullColor(full: boolean): void {
    const grid = this.colorGridContainer;
    const parent = grid?.parentElement;
    if (!grid || !parent) return;
    grid.style.display = full ? 'none' : 'grid';
    const notice = parent.querySelector<HTMLElement>('.evercold-notice');
    if (notice) notice.style.display = full ? 'none' : '';
    if (!full) {
      this.destroyFullColorPanel();
      if (this.fullColorHost) this.fullColorHost.style.display = 'none';
      return;
    }
    if (!this.fullColorHost) {
      this.fullColorHost = this.createElement('div', {
        attributes: { 'data-full-color-host': '' },
      });
    }
    if (this.fullColorHost.parentElement !== parent) parent.insertBefore(this.fullColorHost, grid);
    this.fullColorHost.style.display = '';
    const category = this.colorCategory as FullColorCategory;
    if (this.fullColorPanel && this.fullColorPanelCategory === category) return;
    // PREVIOUS reads this chip's palette: the redraw after its load mounts the panel.
    if (this.colorsKey !== this.currentColorsKey()) return;
    this.destroyFullColorPanel();
    void this.mountFullColor(category);
  }

  private async mountFullColor(category: FullColorCategory): Promise<void> {
    const token = ++this.fullColorToken;
    // PREVIOUS is the color held when the switch was made, not when the chunk lands.
    const previous = this.fullColorPrevious(category);
    // FULL_COLOR_MODE alone is folded too late: a production build dropped this
    // import() but still emitted the picker chunk. The define, read here, is
    // false at transform time there, so the chunk is never built. Vitest has no
    // define, and the mocked FULL_COLOR_MODE decides.
    if (FULL_COLOR_MODE && (typeof __APP_ENV__ === 'undefined' || __APP_ENV__ === 'beta')) {
      try {
        const mod = await import('./swatch-full-color');
        const host = this.fullColorHost;
        if (token !== this.fullColorToken || this.isDestroyed || !host) return;
        // A share link's color goes to the mount that lands for its chip. A
        // superseded mount leaves it; clearForwardSelection drops it.
        const linked = this.fullColorLink?.category === category ? this.fullColorLink.hex : null;
        if (linked) this.fullColorLink = null;
        this.fullColorPanelCategory = category;
        this.fullColorPanel = mod.mountFullColorPanel(host, {
          category,
          previous,
          subrace: this.subrace,
          gender: this.gender,
          onSelect: (picked, hex) => this.selectPickedColor(picked, hex),
        });
        // Mounting selected PREVIOUS; a link's color replaces it in the same task,
        // so the picker, the matches and the card all end on the link's color.
        if (linked) {
          this.fullColorPanel.setColor(category, linked);
          this.selectPickedColor(category, linked);
        }
        // The panel selected PREVIOUS before it was assigned: redraw what reads its skin range.
        this.updateSelectionCard();
        if (this.reverseDyeHex) this.updateReverseResults();
      } catch {
        // A fixed message; the chip goes back to its palette rather than an empty panel.
        logger.warn('[SwatchTool] Full color panel failed to load');
        if (token === this.fullColorToken) {
          this.fullColorMode[category] = false;
          this.updateColorGrid();
        }
      }
    }
  }

  /** Also bumps the token, so an import still in flight mounts nothing. */
  private destroyFullColorPanel(): void {
    this.fullColorToken++;
    this.fullColorPanel?.destroy();
    this.fullColorPanel = null;
    this.fullColorPanelCategory = null;
  }

  /**
   * PREVIOUS per picker the chip shows: the selected cell or picked slot when
   * it belongs to that picker, else the first color of its palette. The hair
   * chip also shows Highlights, whose palette is shared and always at hand.
   */
  private fullColorPrevious(
    category: FullColorCategory
  ): Partial<Record<FullColorCategory, string>> {
    const ctx = this.selectionContext;
    const held = (picker: FullColorCategory): string | undefined =>
      picker === category && this.selectedColor
        ? this.selectedColor.hex
        : ctx?.source === 'slot' && ctx.slotKey && SLOT_FULL_COLOR[ctx.slotKey] === picker
          ? ctx.hex
          : undefined;
    const previous: Partial<Record<FullColorCategory, string>> = {};
    previous[category] = held(category) ?? this.colors[0]?.hex;
    if (category === 'hairColors') {
      previous.highlightColors =
        held('highlightColors') ?? this.characterColorService.getHighlightColors()[0]?.hex;
    }
    return previous;
  }

  /** A picker committed or became active: its color is the selection now. */
  private selectPickedColor(category: FullColorCategory, hex: string): void {
    this.selectionContext = { source: 'picker', hex, category };
    this.selectedColor = null;
    this.charaSheet?.setSelectedSlot(null);
    this.updateSwatchSelection();
    this.findMatchingDyes();
    this.updateSelectionCard();
    this.updateEmptyState();
    this.updateShareButton();
  }

  /** Partial redraws release their controls without disturbing the rest of the tool. */
  private releaseControlListeners(root: HTMLElement): void {
    for (const [key, { target, event, handler }] of this.listeners) {
      if (!(target instanceof HTMLElement) || !root.contains(target)) continue;
      target.removeEventListener(event, handler);
      this.listeners.delete(key);
    }
  }

  private clearRedrawnControls(container: HTMLElement): void {
    this.releaseControlListeners(container);
    clearContainer(container);
  }

  /**
   * 10A palette rail: seven palettes with a Dark/Light range toggle for the
   * two split ones. Chips write the swatch colorSheet config (commitConfig);
   * the sidebar has no sheet control since 10A, but shows CLAN & GENDER only
   * while that config names a hair or skin sheet.
   */
  private renderPaletteRail(): void {
    if (!this.paletteRailContainer) return;
    this.clearRedrawnControls(this.paletteRailContainer);

    const PALETTES: Array<{ base: string; labelKey: string; split: boolean }> = [
      { base: 'eyeColors', labelKey: 'swatch.palEye', split: false },
      { base: 'hairColors', labelKey: 'swatch.palHair', split: false },
      { base: 'highlightColors', labelKey: 'swatch.palHighlight', split: false },
      { base: 'skinColors', labelKey: 'swatch.palSkin', split: false },
      { base: 'tattooColors', labelKey: 'swatch.palTattoo', split: false },
      { base: 'lipColors', labelKey: 'swatch.palLip', split: true },
      { base: 'facePaintColors', labelKey: 'swatch.palFacepaint', split: true },
    ];

    const current = this.colorCategory as string;
    const currentBase = current.replace(/(Dark|Light)$/, '');
    const currentRange = current.endsWith('Light') ? 'Light' : 'Dark';

    const rail = this.createElement('div', {
      attributes: { style: 'display: flex; gap: 6px; flex-wrap: wrap; align-items: center;' },
    });

    for (const palette of PALETTES) {
      const active = currentBase === palette.base;
      const chip = this.createElement('button', {
        textContent: LanguageService.t(palette.labelKey),
        attributes: {
          type: 'button',
          style: `font-size: 12px; padding: 5px 11px; border-radius: 999px; cursor: pointer; border: 1px solid ${
            active ? 'var(--theme-primary)' : 'transparent'
          }; background: ${
            active
              ? 'color-mix(in srgb, var(--theme-primary) 14%, transparent)'
              : 'var(--theme-background-secondary)'
          }; color: ${active ? 'var(--theme-primary)' : 'var(--theme-text-muted)'};`,
        },
      }) as HTMLButtonElement;
      this.on(chip, 'click', () => {
        const target = palette.split ? `${palette.base}${currentRange}` : palette.base;
        this.moveToSheet(target);
      });
      rail.appendChild(chip);
    }

    // Range toggle — only the split palettes have a Light variant.
    const activePalette = PALETTES.find((p) => p.base === currentBase);
    if (activePalette?.split) {
      const toggle = this.createElement('div', {
        attributes: {
          style:
            'display: inline-flex; border: 1px solid var(--theme-border); border-radius: 999px; overflow: hidden; margin-left: 4px;',
        },
      });
      for (const range of ['Dark', 'Light'] as const) {
        const on = currentRange === range;
        const btn = this.createElement('button', {
          textContent: LanguageService.t(
            range === 'Dark' ? 'swatch.rangeDark' : 'swatch.rangeLight'
          ),
          attributes: {
            type: 'button',
            style: `font-size: 11px; padding: 4px 10px; border: none; cursor: pointer; background: ${
              on ? 'color-mix(in srgb, var(--theme-primary) 16%, transparent)' : 'transparent'
            }; color: ${on ? 'var(--theme-primary)' : 'var(--theme-text-muted)'};`,
          },
        }) as HTMLButtonElement;
        this.on(btn, 'click', () => this.moveToSheet(`${currentBase}${range}`));
        toggle.appendChild(btn);
      }
      rail.appendChild(toggle);
    }

    this.paletteRailContainer.appendChild(rail);
  }

  /**
   * Pins for the current palette from the loaded .chara: sheetIndex → badge.
   * Co-located slots merge into one badge (1·2) — 84% of files put both
   * eyes on one cell, and a naive pin map would overwrite one of them.
   */
  private currentPalettePins(): Map<number, string> {
    const pins = new Map<number, string>();
    const resolved = CharaSessionService.getSession()?.resolved;
    if (!resolved) return pins;

    const current = this.colorCategory as string;
    const currentBase = current.replace(/(Dark|Light)$/, '');
    const currentVariant = current.endsWith('Light')
      ? 'light'
      : current.endsWith('Dark')
        ? 'dark'
        : null;

    const baseOf = (slot: string): string | null =>
      slot === 'leftEye' || slot === 'rightEye'
        ? 'eyeColors'
        : slot === 'hair'
          ? 'hairColors'
          : slot === 'highlights'
            ? 'highlightColors'
            : slot === 'skin'
              ? 'skinColors'
              : slot === 'limbal'
                ? 'tattooColors'
                : slot === 'lip'
                  ? 'lipColors'
                  : slot === 'facePaint'
                    ? 'facePaintColors'
                    : null;

    let pinNumber = 0;
    for (const slot of resolved.slots) {
      // A pin marks a creator cell the file resolves to (D3): a palette or off-grid slot with a
      // creator entry that the file does not switch off. Unknown activation is still index
      // evidence, so it pins (it never links: its sheet card is not pickable). A switched-off
      // slot, or hair with no clan, keeps a sheetIndex in the projection but is never pinned.
      if (slot.sheetIndex === null || !hasValidGridCoordinate(slot)) continue;
      if (slot.interpretation !== 'palette' && slot.interpretation !== 'offGrid') continue;
      if (slot.active === false) continue;
      pinNumber++;
      if (baseOf(slot.slot) !== currentBase) continue;
      if (currentVariant && slot.variant && slot.variant !== currentVariant) continue;
      const existing = pins.get(slot.sheetIndex);
      pins.set(slot.sheetIndex, existing ? `${existing}·${pinNumber}` : String(pinNumber));
    }
    return pins;
  }

  // In full color mode (beta) the picker panel takes this grid's place, and the
  // grid is built but hidden; a picked color has no R·C address or count.
  // TODO(evercold-picker): the palettes of the creator's new color steps, and
  // release gating. See docs/research/2026-12-04-evercold-color-picker/README.md
  private updateColorGrid(): void {
    this.renderPaletteRail();
    const fullColor = this.isFullColorActive();
    // Title tracks the palette — it went stale on category change before.
    if (this.gridTitleEl) {
      const name = this.getCategoryDisplayName(this.colorCategory);
      this.gridTitleEl.textContent = fullColor
        ? name
        : LanguageService.tInterpolate('swatch.gridTitle', { name, count: this.colors.length });
    }
    this.renderModeSwitch();
    if (!this.colorGridContainer) return;
    this.updateEvercoldNotice();
    this.syncFullColor(fullColor);
    clearContainer(this.colorGridContainer);

    // Update the header label with category name and color count
    const gridHeader = this.colorGridContainer.previousElementSibling as HTMLElement;
    if (gridHeader) {
      const titleSpan = gridHeader.querySelector('.section-title');
      if (titleSpan) {
        titleSpan.textContent = LanguageService.tInterpolate('swatch.gridTitle', {
          name: this.getCategoryDisplayName(this.colorCategory),
          count: this.colors.length,
        });
      }
    }

    // 10A: pins from the loaded file (merged when co-located — both eyes on
    // one cell is the normal case). The grid itself stays full — the slow
    // path — while the five-row excerpt lives on the selection card.
    const pins = this.currentPalettePins();

    for (let sheetIndex = 0; sheetIndex < this.colors.length; sheetIndex++) {
      const color = this.colors[sheetIndex];
      const cellRow = Math.floor(sheetIndex / 8);
      // R/C grid address: an identifier by decision (2026-08-20 i18n audit).
      const address = `R${cellRow + 1}·C${(sheetIndex % 8) + 1}`;

      const swatch = this.createElement('button', {
        className:
          'cursor-pointer transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-1',
        attributes: {
          style: `
            position: relative;
            width: ${GRID_CELL_DESKTOP}px;
            height: ${GRID_CELL_DESKTOP}px;
            background-color: ${color.hex};
            border: 1px solid var(--theme-border);
            border-radius: 4px;
            scroll-margin: 8px;
          `,
          title: `${address} · ${color.hex}`,
          'data-index': String(color.index),
          'aria-label': `${address}: ${color.hex}`,
        },
      });

      const pinLabel = pins.get(sheetIndex);
      if (pinLabel) {
        swatch.appendChild(
          this.createElement('span', {
            textContent: pinLabel,
            attributes: {
              style:
                'position: absolute; top: -5px; right: -5px; font-family: var(--font-mono); font-size: 8px; line-height: 1; padding: 2px 4px; border-radius: 4px; background: var(--theme-primary); color: #fff; pointer-events: none;',
            },
          })
        );
      }

      swatch.addEventListener('click', (event) => {
        // A pick can start the grid moving, so a double-click's second click could
        // land on a different cell.
        if (event.detail > 1) return;
        this.selectColor(color);
      });

      this.colorGridContainer.appendChild(swatch);
    }

    // The cells are new, so re-apply the selected cell's outline. Without it
    // a share link's cell lost its outline whenever the constructor's own
    // palette load landed after the link had selected it. A cell picked from
    // the previous sheet while this one loaded is not on this sheet: drop it
    // rather than outline whichever cell shares its index.
    const selected = this.selectedColor;
    if (selected) {
      if (this.colors.find((c) => c.index === selected.index)?.hex === selected.hex) {
        this.updateSwatchSelection();
      } else {
        this.clearForwardSelection();
      }
    }
    // Apply responsive sizing to newly created swatches
    this.updateSwatchLayout();
    // Re-run reverse match against potentially new palette, then highlight
    if (this.reverseDyeHex) {
      this.performReverseMatch();
    }
    // The selection card's excerpt reads this.colors, and the handoff chips
    // and empty state follow the selection — refresh them with the grid.
    this.updateSelectionCard();
    this.updateHandoffRow();
    this.updateEmptyState();
  }

  /**
   * The slot's palette must be the one on screen for the excerpt to be true —
   * a sidebar category switch can leave a slot context pointing elsewhere.
   */
  private gridRefMatchesCategory(ref: CharaSlotGridRef): boolean {
    const target = ref.variant
      ? `${ref.paletteBase}${ref.variant === 'light' ? 'Light' : 'Dark'}`
      : ref.paletteBase;
    return target === (this.colorCategory as string);
  }

  /**
   * Closest pool dye to a bare colour under the current matching method,
   * among the dyes the filters allow. BUG-025 (2026-10-04 deep-dive): it
   * ignored the filters, so a slot's verdict sentence and SEND TO could name
   * a dye the user had excluded.
   */
  private closestDyeTo(hex: string): { dye: Dye; distance: number } | null {
    let best: { dye: Dye; distance: number } | null = null;
    for (const dye of dyeService.getAllDyes()) {
      if (isDyeExcluded(this.dyeFiltersConfig, dye)) continue;
      const distance = this.calculateColorDistance(hex, dye.hex);
      if (!best || distance < best.distance) best = { dye, distance };
    }
    return best;
  }

  /**
   * 10A selection card — the plain reading the sheet was built to write:
   * accent-soft slot tag + mono address, the verdict sentence naming the
   * closest dye, and the IN-THE-CREATOR five-row excerpt around the selected
   * cell. One 14px-radius surface card; replaces the v4 technical-info card
   * (Row/Column title, HEX/RGB/HSV/LAB rows, copy button).
   */
  private updateSelectionCard(): void {
    const container = this.selectionCardContainer;
    if (!container) return;
    this.clearRedrawnControls(container);

    const ctx = this.selectionContext;
    let tag = '';
    let addr = '';
    let subjectHex: string | null = null;
    let anchor: number | null = null;
    let offGrid = false;
    // Translated now, not at pick time: a language switch redraws this card.
    const slotLabel = ctx?.source === 'slot' && ctx.hex ? this.pickedSlotLabel(ctx.slotKey) : null;
    // Full color (beta): a picked color has no R·C address and no excerpt.
    const picked = ctx?.source === 'picker' ? ctx : null;

    if (ctx?.source === 'slot' && ctx.hex && slotLabel) {
      subjectHex = ctx.hex;
      tag = slotLabel.toUpperCase();
      if (ctx.gridRef) {
        const row = Math.floor(ctx.gridRef.sheetIndex / 8) + 1;
        const col = (ctx.gridRef.sheetIndex % 8) + 1;
        addr =
          ctx.gridRef.variant === 'light'
            ? `R${row}·C${col} · ${LanguageService.t('swatch.rangeLight')}`
            : `R${row}·C${col}`;
        if (this.gridRefMatchesCategory(ctx.gridRef)) {
          anchor = ctx.gridRef.sheetIndex;
        }
      } else {
        // An arbitrary colour has no address — OFF GRID, never a fake one.
        offGrid = true;
        addr = LanguageService.t('swatch.offGrid');
      }
    } else if (picked?.hex) {
      subjectHex = picked.hex;
      tag = LanguageService.t('fullColor.tag').toUpperCase();
      addr = this.getCategoryDisplayName(picked.category ?? this.colorCategory);
    } else if (this.selectedColor) {
      subjectHex = this.selectedColor.hex;
      anchor = this.selectedColor.index;
      tag = LanguageService.tInterpolate('swatch.cellTag', {
        palette: this.getCategoryDisplayName(this.colorCategory).toUpperCase(),
        index: this.selectedColor.index,
      });
      addr = `R${Math.floor(this.selectedColor.index / 8) + 1}·C${(this.selectedColor.index % 8) + 1}`;
    }

    if (!subjectHex) {
      container.style.display = 'none';
      return;
    }
    container.style.display = 'block';

    // Closest dye for the sentence: the top forward match where one exists,
    // otherwise computed against the dye pool with the current method.
    let bestName: string | null = null;
    let bestDelta: string | null = null;
    if (ctx?.source !== 'slot' && !picked && this.matchedDyes.length > 0) {
      const top = this.matchedDyes[0];
      bestName = LanguageService.getDyeName(top.dye.itemID) || top.dye.name;
      bestDelta = top.distance.toFixed(BAND_METHOD_DP[this.matchingMethod]);
    } else {
      const best = this.closestDyeTo(subjectHex);
      if (best) {
        bestName = LanguageService.getDyeName(best.dye.itemID) || best.dye.name;
        bestDelta = best.distance.toFixed(BAND_METHOD_DP[this.matchingMethod]);
      }
    }

    const palette = this.getCategoryDisplayName(this.colorCategory);
    let sentence: string;
    if (picked) {
      const hsb = hexToHsb(subjectHex);
      sentence = LanguageService.tInterpolate('fullColor.selSentence', {
        hex: subjectHex.toUpperCase(),
        h: hsb.h,
        s: hsb.s,
        b: hsb.b,
        rgb: hexToRgbText(subjectHex),
      });
    } else if (offGrid && slotLabel) {
      sentence =
        bestName && bestDelta
          ? LanguageService.tInterpolate('swatch.selSentenceOffGrid', {
              subject: slotLabel,
              dye: bestName,
              delta: bestDelta,
            })
          : `${slotLabel} · ${subjectHex.toUpperCase()}`;
    } else if (slotLabel) {
      sentence =
        bestName && bestDelta
          ? LanguageService.tInterpolate('swatch.selSentence', {
              subject: slotLabel,
              palette,
              addr,
              dye: bestName,
              delta: bestDelta,
            })
          : `${slotLabel} · ${palette} ${addr}`;
    } else {
      sentence =
        bestName && bestDelta
          ? LanguageService.tInterpolate('swatch.selSentenceCell', {
              palette,
              addr,
              dye: bestName,
              delta: bestDelta,
            })
          : `${palette} ${addr}`;
    }

    const note = picked
      ? bestName && bestDelta
        ? `${bestName} · Δ ${bestDelta}`
        : ''
      : offGrid
        ? `${subjectHex.toUpperCase()} · ${LanguageService.t('swatch.offGridNote')}`
        : subjectHex.toUpperCase();

    const card = this.createElement('div', {
      attributes: {
        style:
          'padding: 12px 13px; border-radius: 14px; background: var(--theme-card-background); border: 1px solid var(--theme-border); box-sizing: border-box; width: 100%;',
      },
    });
    const inner = this.createElement('div', {
      attributes: {
        style:
          'display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; flex-wrap: wrap;',
      },
    });

    // Left column: tag + address, sentence, note.
    const left = this.createElement('div', {
      attributes: {
        style: 'flex: 1; min-width: 180px; display: flex; flex-direction: column; gap: 6px;',
      },
    });
    const tagRow = this.createElement('div', {
      attributes: { style: 'display: flex; align-items: center; gap: 7px; flex-wrap: wrap;' },
    });
    tagRow.appendChild(
      this.createElement('span', {
        textContent: tag,
        attributes: {
          style: `font-family: ${MONO}; font-size: 8.5px; letter-spacing: 1px; padding: 3px 7px; border-radius: 5px; background: color-mix(in srgb, var(--theme-primary) 14%, transparent); color: var(--theme-primary); white-space: nowrap;`,
        },
      })
    );
    tagRow.appendChild(
      this.createElement('span', {
        textContent: addr,
        attributes: {
          style: `font-family: ${MONO}; font-size: 9.5px; letter-spacing: 0.5px; color: ${
            offGrid ? '#F4BF4F' : 'var(--theme-text-muted)'
          }; white-space: nowrap;`,
        },
      })
    );
    tagRow.appendChild(
      this.createElement('span', {
        textContent: METHOD_TAGS[this.matchingMethod],
        attributes: {
          style: `font-family: ${MONO}; font-size: 9.5px; color: var(--theme-text-muted); white-space: nowrap;`,
        },
      })
    );
    left.appendChild(tagRow);
    left.appendChild(
      this.createElement('div', {
        textContent: sentence,
        attributes: {
          style: `font-family: ${SANS}; font-weight: 600; font-size: 17px; line-height: 1.25; color: var(--theme-text);`,
        },
      })
    );
    left.appendChild(
      this.createElement('div', {
        textContent: note,
        attributes: {
          style: 'font-size: 11px; line-height: 1.5; color: var(--theme-text-muted);',
        },
      })
    );
    // The skin range note, as under the picker (the panel holds the range).
    if (
      picked?.category === 'skinColors' &&
      this.fullColorPanel?.describeForReverse(subjectHex).insideSkinRange === false
    ) {
      left.appendChild(
        this.createElement('div', {
          textContent: LanguageService.tInterpolate(
            'fullColor.outsideRange',
            clanGenderParams(this.subrace, this.gender)
          ),
          attributes: { style: `font-size: 12px; line-height: 1.35; color: ${amber()};` },
        })
      );
    }
    inner.appendChild(left);

    // Right column: IN THE CREATOR excerpt (only where an address exists).
    // 2026-10-09 merge-day review: not while this.colors is another sheet's
    // palette (a hair or skin load pending); updateColorGrid redraws the card
    // once the right one is in.
    if (anchor !== null && this.colors.length > 0 && this.colorsKey === this.currentColorsKey()) {
      const right = this.createElement('div', {
        attributes: {
          style: 'flex-shrink: 0; display: flex; flex-direction: column; gap: 5px;',
        },
      });
      right.appendChild(
        this.createElement('span', {
          textContent: LanguageService.t('swatch.inGrid'),
          attributes: {
            style: `font-family: ${MONO}; font-size: 8.5px; letter-spacing: 1px; color: var(--theme-text-muted);`,
          },
        })
      );
      right.appendChild(this.buildSelectionExcerpt(anchor));
      inner.appendChild(right);
    }

    card.appendChild(inner);
    container.appendChild(card);
  }

  /**
   * Five-row × 8-col excerpt of 22px cells around the anchor — enough to
   * count to the cell in the creator, none of the wall. Row numbers left,
   * column numbers top; the selected row/col labels take the accent; the
   * selected cell is ringed. Reuses the sheet-index anchor machinery.
   */
  private buildSelectionExcerpt(anchor: number): HTMLElement {
    const totalRows = Math.ceil(this.colors.length / 8);
    const anchorRow = Math.floor(anchor / 8);
    const anchorCol = anchor % 8;
    const rowCount = Math.min(5, totalRows);
    const rowStart = Math.max(0, Math.min(anchorRow - 2, totalRows - rowCount));

    const grid = this.createElement('div', {
      attributes: {
        style:
          'display: grid; grid-template-columns: 16px repeat(8, 22px); gap: 3px; align-items: center; justify-items: center;',
      },
    });
    grid.appendChild(this.createElement('span'));
    for (let col = 0; col < 8; col++) {
      grid.appendChild(
        this.createElement('span', {
          textContent: String(col + 1),
          attributes: {
            style: `font-family: ${MONO}; font-size: 8.5px; color: ${
              col === anchorCol ? 'var(--theme-primary)' : 'var(--theme-text-muted)'
            };`,
          },
        })
      );
    }
    for (let row = rowStart; row < rowStart + rowCount; row++) {
      grid.appendChild(
        this.createElement('span', {
          textContent: String(row + 1),
          attributes: {
            style: `font-family: ${MONO}; font-size: 9px; justify-self: end; padding-right: 2px; color: ${
              row === anchorRow ? 'var(--theme-primary)' : 'var(--theme-text-muted)'
            };`,
          },
        })
      );
      for (let col = 0; col < 8; col++) {
        const sheetIndex = row * 8 + col;
        const color = this.colors[sheetIndex];
        if (!color) {
          grid.appendChild(
            this.createElement('span', { attributes: { style: 'width: 22px; height: 22px;' } })
          );
          continue;
        }
        const hit = sheetIndex === anchor;
        const cell = this.createElement('button', {
          attributes: {
            type: 'button',
            title: `R${row + 1}·C${col + 1} · ${color.hex}`,
            style: `width: 22px; height: 22px; padding: 0; border-radius: 5px; cursor: pointer; background: ${color.hex}; border: 1px solid ${
              hit ? 'var(--theme-primary)' : 'var(--theme-border)'
            }; box-shadow: ${
              hit ? '0 0 0 2px var(--theme-primary)' : 'inset 0 0 0 1px rgba(127, 127, 127, 0.22)'
            };`,
          },
        }) as HTMLButtonElement;
        this.on(cell, 'click', () => this.selectColor(color));
        grid.appendChild(cell);
      }
    }
    return grid;
  }

  /**
   * SEND TO targets on the 5.0 stainID share grammar — mirrors the handoff
   * row preset-detail builds (harmony ?dye=&harmony=, comparison and
   * accessibility ?dyes=, gradient ?start=&end=). `params` is null while
   * there is nothing to carry.
   */
  private handoffTargets(
    ids: number[]
  ): Array<{ icon: string; label: string; tool: ToolId; params: Record<string, string> | null }> {
    const first = ids.length > 0 ? String(ids[0]) : null;
    const list = ids.slice(0, 4).join(',');
    return [
      {
        icon: ICON_TOOL_HARMONY,
        label: LanguageService.t('tools.harmony.title'),
        tool: 'harmony',
        params: first ? { dye: first, harmony: 'complementary' } : null,
      },
      {
        icon: ICON_TOOL_COMPARISON,
        label: LanguageService.t('tools.comparison.title'),
        tool: 'comparison',
        params: first ? { dyes: list } : null,
      },
      {
        icon: ICON_TOOL_GRADIENT,
        label: LanguageService.t('tools.gradient.title'),
        tool: 'gradient',
        params:
          ids.length >= 2 ? { start: String(ids[0]), end: String(ids[1]) } : first ? {} : null,
      },
      {
        icon: ICON_TOOL_ACCESSIBILITY,
        label: LanguageService.t('tools.accessibility.title'),
        tool: 'accessibility',
        params: first ? { dyes: list } : null,
      },
    ];
  }

  /**
   * 10A SEND TO row — always present at the flow's bottom so the page never
   * dead-ends. Chips carry the matched dyes' stainIDs and dim until there
   * is a selection to carry.
   */
  private updateHandoffRow(): void {
    const container = this.handoffContainer;
    if (!container) return;
    this.clearRedrawnControls(container);

    container.appendChild(
      this.createElement('div', {
        textContent: LanguageService.t('swatch.sendTo'),
        attributes: {
          style: `font-family: ${MONO}; font-size: 8.5px; letter-spacing: 1px; color: var(--theme-text-muted); margin-bottom: 7px;`,
        },
      })
    );

    const row = this.createElement('div', {
      attributes: { style: 'display: flex; align-items: center; gap: 7px; flex-wrap: wrap;' },
    });
    let ids = this.matchedDyes
      .map((match) => match.dye.stainID)
      .filter((id): id is number => typeof id === 'number');
    // A sheet-slot pick is a selection too — carry its closest dye when the
    // forward matcher has nothing (reverse mode fills the grid, not results).
    if (ids.length === 0 && this.selectionContext?.source === 'slot' && this.selectionContext.hex) {
      const best = this.closestDyeTo(this.selectionContext.hex);
      if (best && typeof best.dye.stainID === 'number') ids = [best.dye.stainID];
    }

    for (const target of this.handoffTargets(ids)) {
      const params = target.params;
      const enabled = params !== null;
      const chip = this.createElement('button', {
        attributes: {
          type: 'button',
          style: `display: flex; align-items: center; gap: 7px; height: 38px; padding: 0 12px; border-radius: 9px; border: 1px solid var(--theme-border); background: var(--theme-card-background); color: var(--theme-text); font-size: 12px; font-weight: 600; font-family: inherit; cursor: ${
            enabled ? 'pointer' : 'not-allowed'
          }; opacity: ${enabled ? '1' : '0.45'};`,
        },
      }) as HTMLButtonElement;
      chip.disabled = !enabled;
      const glyph = this.createElement('span', {
        attributes: {
          style:
            'display: block; width: 15px; height: 15px; flex-shrink: 0; color: var(--theme-text-muted);',
        },
      });
      glyph.innerHTML = target.icon || '';
      chip.appendChild(glyph);
      chip.appendChild(this.createElement('span', { textContent: target.label }));
      // BUG-104 (2026-10-04 deep-dive): in-app navigation. A full page load
      // (location.assign) dropped the loaded .chara, which lives in memory only.
      if (params) {
        this.on(chip, 'click', () => RouterService.navigateTo(target.tool, params));
      }
      row.appendChild(chip);
    }
    container.appendChild(row);
  }

  /**
   * Update match results display using v4-result-card components
   */
  private updateMatchResults(): void {
    if (!this.matchResultsContainer) return;
    clearContainer(this.matchResultsContainer);

    // Update empty state visibility
    this.updateEmptyState();

    // The unit is printed wherever a distance appears; the handoff chips
    // carry the current matches' stainIDs.
    if (this.unitTagEl) this.unitTagEl.textContent = METHOD_TAGS[this.matchingMethod];
    this.updateHandoffRow();

    if (this.matchedDyes.length === 0) {
      return;
    }

    for (const match of this.matchedDyes) {
      // Create v4-result-card element
      const card = document.createElement('v4-result-card') as HTMLElement;
      card.setAttribute('compact', '');
      card.setAttribute('show-actions', 'true');
      // Make primary button open context menu (same as the ... button)
      card.setAttribute('primary-opens-menu', 'true');
      card.setAttribute('primary-action-label', LanguageService.t('swatch.exploreDye'));

      // Get price data for this dye
      const priceDataForDye = this.priceData.get(match.dye.itemID);

      // Set data property (ResultCardData interface)
      const cardData: ResultCardData = {
        dye: match.dye,
        originalColor: this.selectedColor?.hex || this.pickedHex() || match.dye.hex,
        matchedColor: match.dye.hex,
        deltaE: match.distance,
        matchingMethod: this.matchingMethod,
        // Resolve worldId to actual world name
        marketServer: this.marketBoardService.getWorldNameForPrice(priceDataForDye),
        price: priceDataForDye?.currentMinPrice,
      };
      (card as unknown as { data: ResultCardData }).data = cardData;

      // Set display options from tool state
      (card as unknown as { showHex: boolean }).showHex = this.displayOptions.showHex;
      (card as unknown as { showRgb: boolean }).showRgb = this.displayOptions.showRgb;
      (card as unknown as { showHsv: boolean }).showHsv = this.displayOptions.showHsv;
      (card as unknown as { showLab: boolean }).showLab = this.displayOptions.showLab;
      (card as unknown as { showCmyk: boolean }).showCmyk = this.displayOptions.showCmyk;
      (card as unknown as { showDeltaE: boolean }).showDeltaE = this.displayOptions.showDeltaE;
      (card as unknown as { showHue: boolean }).showHue = this.displayOptions.showHue ?? true;
      (card as unknown as { showStain: boolean }).showStain = this.displayOptions.showStain ?? true;
      (card as unknown as { showConsolidation: boolean }).showConsolidation =
        this.displayOptions.showSpectrum ?? true;
      // BUG-086 sibling (2026-10-04 Sprint 22 review): the service fetches
      // nothing while the global Market Board toggle is off (its default), so
      // the tool's own Price option alone drew "Market —" forever.
      (card as unknown as { showPrice: boolean }).showPrice =
        this.displayOptions.showPrice && this.marketBoardService.getShowPrices();
      (card as unknown as { showAcquisition: boolean }).showAcquisition =
        this.displayOptions.showAcquisition;

      this.matchResultsContainer.appendChild(card);
    }
  }

  // ============================================================================
  // Data Loading & Matching
  // ============================================================================

  private currentColorsKey(): string {
    return RACE_SPECIFIC_CATEGORIES.includes(this.colorCategory)
      ? `${this.colorCategory}|${this.subrace}|${this.gender}`
      : this.colorCategory;
  }

  /**
   * Load colors based on current category/race/gender
   */
  private async loadColors(): Promise<void> {
    const version = ++this.colorsRequestVersion;
    const category = this.colorCategory;
    let next: CharacterColor[] = [];
    this.colorsLoading = true;

    if (RACE_SPECIFIC_CATEGORIES.includes(category)) {
      try {
        if (category === 'hairColors') {
          next = await this.characterColorService.getHairColors(this.subrace, this.gender);
        } else if (category === 'skinColors') {
          next = await this.characterColorService.getSkinColors(this.subrace, this.gender);
        }
      } catch (error) {
        // A failed chunk import must not leave the tool waiting on a palette
        // that is not coming (only the newest load owns the flag).
        if (version === this.colorsRequestVersion) this.colorsLoading = false;
        throw error;
      }
    } else {
      // Shared colors
      switch (category) {
        case 'eyeColors':
          next = this.characterColorService.getEyeColors();
          break;
        case 'highlightColors':
          next = this.characterColorService.getHighlightColors();
          break;
        case 'lipColorsDark':
          next = this.characterColorService.getLipColorsDark();
          break;
        case 'lipColorsLight':
          next = this.characterColorService.getLipColorsLight();
          break;
        case 'tattooColors':
          next = this.characterColorService.getTattooColors();
          break;
        case 'facePaintColorsDark':
          next = this.characterColorService.getFacePaintColorsDark();
          break;
        case 'facePaintColorsLight':
          next = this.characterColorService.getFacePaintColorsLight();
          break;
      }
    }

    // BUG-093: a newer load started while this one was awaiting its chunk.
    // Publishing now would paint the previous palette under the new heading.
    if (version !== this.colorsRequestVersion) {
      logger.info(
        `[CharacterTool] Discarding stale colors for ${category} (v${version}, current v${this.colorsRequestVersion})`
      );
      return;
    }

    this.colors = next;
    this.colorsKey = this.currentColorsKey();
    this.colorsLoading = false;
    logger.info(`[CharacterTool] Loaded ${this.colors.length} colors for ${category}`);
  }

  /**
   * Select a color and find matching dyes
   *
   * This takes a sheet cell. A color from the full color picker (beta) has no
   * sheet index and comes in through selectPickedColor instead.
   * TODO(evercold-picker): `.chara` picked colors (a file's value from the
   * retail full color mode) have no way in yet. See
   * docs/research/2026-12-04-evercold-color-picker/README.md
   */
  private selectColor(color: CharacterColor): void {
    this.selectedColor = color;
    this.selectionContext = { source: 'grid' };
    this.charaSheet?.setSelectedSlot(null);

    // Highlight selected swatch
    this.updateSwatchSelection();
    this.findMatchingDyes();
    this.updateSelectionCard();
    this.updateShareButton();

    this.revealStackedResults(this.selectionCardContainer);
  }

  /**
   * Where results sit under the grid (on mobile, or in a narrow pane), scroll to
   * them so user can see them. A phone gives them the whole screen. A desktop
   * window brings them just into view, which moves nothing if they already are and
   * keeps rows of the grid on screen for the next pick. Results beside the grid stay
   * put, even where a long column reaches past a short grid's bottom.
   *
   * A pick by keyboard leaves focus on the cell, so that stays on screen, with as much
   * of the results as fits below it. Those two scrolls are instant, as a second smooth
   * one would start from where the first hadn't got to yet.
   */
  private revealStackedResults(results: HTMLElement | null): void {
    if (!results) return;
    // Small delay to allow DOM updates before scrolling
    this.safeTimeout(() => {
      if (!this.isUnderGrid(results)) {
        this.stackedReveal = null;
        return;
      }
      this.stackedReveal = results;
      const focused = this.colorGridContainer?.querySelector('button:focus-visible');
      const smooth = !focused && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      results.scrollIntoView({
        behavior: smooth ? 'smooth' : 'auto',
        block: window.innerWidth < 768 ? 'start' : 'nearest',
      });
      focused?.scrollIntoView({ block: 'nearest' });
    }, 100);
  }

  private isUnderGrid(results: HTMLElement): boolean {
    if (!this.gridPanel) return false;
    const box = results.getBoundingClientRect();
    const grid = this.gridPanel.getBoundingClientRect();
    return box.top > grid.bottom && box.left < grid.right;
  }

  /**
   * Closing a side panel can move results that were just revealed under the grid up
   * beside it. The scroll position doesn't follow them, which leaves them above the
   * pane with nothing to say where they went.
   */
  private keepRevealInView(): void {
    const results = this.stackedReveal;
    if (!results || this.isUnderGrid(results)) return;
    this.stackedReveal = null;
    results.scrollIntoView({ block: 'nearest' });
  }

  /**
   * Update swatch selection highlighting
   */
  private updateSwatchSelection(): void {
    if (!this.colorGridContainer) return;

    const swatches = this.colorGridContainer.querySelectorAll('button');
    swatches.forEach((swatch) => {
      const index = parseInt(swatch.getAttribute('data-index') || '-1', 10);
      if (index === this.selectedColor?.index) {
        swatch.style.outline = '3px solid var(--theme-primary)';
        swatch.style.outlineOffset = '2px';
        swatch.style.zIndex = '10';
      } else {
        swatch.style.outline = 'none';
        swatch.style.outlineOffset = '0';
        swatch.style.zIndex = 'auto';
      }
    });
  }

  /**
   * Find dyes matching the selected color
   */
  private findMatchingDyes(): void {
    // A picked color (beta) has no cell: its index -1 lives only in this match
    // request and is never stored where the grid, card or share link read it.
    const picked = this.selectedColor ? null : this.pickedHex();
    const color: CharacterColor | null =
      this.selectedColor ??
      (picked ? { index: -1, hex: picked, rgb: ColorService.hexToRgb(picked) } : null);
    if (!color) {
      this.matchedDyes = [];
      this.updateMatchResults();
      return;
    }

    // With filters active, rank the whole pool, then filter and trim. BUG-025
    // (2026-10-04 deep-dive): core keeps only the top `count`, and a
    // top-(maxResults×3) request was mostly excluded dyes whenever a strong
    // filter was on (85 of the 125 dyes are Dye Vendor dyes), so fewer than
    // maxResults cards survived.
    const filtered = hasActiveFilters(this.dyeFiltersConfig);
    const requestCount = filtered ? dyeService.getAllDyes().length : this.maxResults;

    let matches = this.characterColorService.findClosestDyes(color, dyeService, {
      count: requestCount,
      matchingMethod: this.matchingMethod,
    });

    // Apply dye filters
    if (filtered) {
      matches = matches.filter((m) => !isDyeExcluded(this.dyeFiltersConfig, m.dye));
      matches = matches.slice(0, this.maxResults);
    }

    this.matchedDyes = matches;

    logger.info(`[CharacterTool] Found ${this.matchedDyes.length} matching dyes`);
    this.updateMatchResults();

    // Fetch prices if enabled
    if (this.showPrices && this.matchedDyes.length > 0) {
      void this.fetchPrices(this.matchedDyes.map((m) => m.dye));
    }
  }

  /**
   * Fetch prices for matched dyes
   */
  private async fetchPrices(dyes: Dye[]): Promise<void> {
    // REFACTOR-005: this went through the left panel's MarketBoard, which only
    // delegates to the service, and stopped once destroy() had dropped it.
    if (this.isDestroyed) return;

    try {
      const prices = await this.marketBoardService.fetchPricesForDyes(dyes);
      prices.forEach((data, itemId) => {
        this.priceData.set(itemId, data);
      });
      this.updateMatchResults();
    } catch {
      // A fixed message: the error's text (a URL, a server reply) never reaches the log.
      logger.warn('[CharacterTool] Error fetching prices');
    }
  }

  /**
   * Clear the current selection
   */
  private clearSelection(): void {
    this.selectionContext = null;
    this.charaSheet?.setSelectedSlot(null);
    this.clearForwardSelection();
  }

  /**
   * Drop the grid cell and everything drawn from it: its outline, the
   * CLOSEST DYES cards (updateMatchResults also redraws the empty state, the
   * unit tag and SEND TO), the share link and the selection card. A picked
   * color goes with them; a slot context is left to the caller.
   */
  private clearForwardSelection(): void {
    if (this.selectionContext?.source === 'picker') this.selectionContext = null;
    // A share link's color not yet shown goes too (a chip change, Palette, a slot pick).
    this.fullColorLink = null;
    this.selectedColor = null;
    this.matchedDyes = [];
    this.updateSwatchSelection();
    this.updateMatchResults();
    this.updateShareButton();
    this.updateSelectionCard();
  }

  /**
   * Clear all selections and return to empty state.
   * Called when "Clear All Dyes" button is clicked in Color Palette.
   * Public wrapper for clearSelection() to match other tools' interface.
   */
  public clearDyes(): void {
    this.clearSelection();
    this.clearReverseMatch();
    // Full color (beta): the picker still shows a color, so it stays the selection.
    if (this.isFullColorActive() && this.fullColorPanel) {
      const active = this.fullColorPanel.getActive();
      this.selectPickedColor(active.category, active.hex);
    }
    logger.info('[SwatchTool] All selections cleared');
  }

  // ============================================================================
  // Share Functionality
  // ============================================================================

  /**
   * Get parameters for generating a share URL
   * Includes color sheet info so recipients see the correct palette
   *
   * A picked color (full color, beta) has no cell: it is shared as its chip
   * and hex with no `i`, plus race and gender for skin only, and the link is
   * built on beta (updateShareButton).
   * TODO(evercold-picker): the OG worker's wording for a picked color (it
   * describes the link as a plain color match), the production origin once full
   * color is released, and `.chara` picked colors. See
   * docs/research/2026-12-04-evercold-color-picker/README.md
   */
  private getShareParams(): Record<string, unknown> {
    const picked = this.sharedPick();
    if (picked) {
      const params: Record<string, unknown> = {
        slot: picked.category,
        hex: picked.hex.replace('#', '').toUpperCase(),
        algo: this.matchingMethod,
        limit: this.maxResults,
      };
      // The skin range note reads the clan and gender; the other pickers have no range.
      if (picked.category === 'skinColors') {
        params.race = this.subrace;
        params.gender = this.gender;
      }
      return params;
    }

    if (!this.selectedColor) return {};

    // Confirmed grammar: slot + i. A character swatch is identified by its
    // cell address, not its hex — two cells can carry the same colour, and
    // a hex lookup silently misses when the sheet reloads under a different
    // tribe/gender. `i` is the index the R·C address is derived from.
    const params: Record<string, unknown> = {
      slot: this.colorCategory,
      i: this.selectedColor.index,
      algo: this.matchingMethod,
      limit: this.maxResults,
    };

    // For race-specific sheets (hair, skin), include race/gender info
    if (RACE_SPECIFIC_CATEGORIES.includes(this.colorCategory)) {
      params.race = this.subrace;
      params.gender = this.gender;
    }

    return params;
  }

  /**
   * Update share button state based on current selection
   */
  private updateShareButton(): void {
    if (this.shareButton) {
      const picked = this.sharedPick() !== null;
      this.shareButton.shareParams = this.getShareParams();
      // Full color exists on beta only, so its link opens beta; every other stays on production.
      this.shareButton.shareOrigin = picked ? 'beta' : 'production';
      this.shareButton.disabled = !this.selectedColor && !picked;
    }
  }

  /** The picked color a link would carry: a picker selection, never beside a cell. */
  private sharedPick(): { category: FullColorCategory; hex: string } | null {
    const ctx = this.selectionContext;
    if (!FULL_COLOR_MODE || this.selectedColor || ctx?.source !== 'picker') return null;
    return ctx.category && ctx.hex ? { category: ctx.category, hex: ctx.hex } : null;
  }

  /**
   * Load tool state from share URL parameters
   * Handles: color, sheet, race, gender, algo, limit
   *
   * BUG-019 (2026-10-04 deep-dive): the link's settings used to reach only
   * the tool, so the controller's next broadcast reverted them. Each one is
   * now validated (a malformed link changes nothing), applied here, then
   * written to the controller once, before the first await. This runs ahead
   * of the tool's own subscription, so that write reaches only the sidebar.
   */
  private async loadFromShareUrl(): Promise<void> {
    const parsed = ShareService.getShareParamsFromCurrentUrl();
    if (!parsed || parsed.tool !== 'swatch') return;

    // Use generic params since we have extended params beyond SwatchShareParams
    const params = parsed.params as Record<string, string | number | boolean | string[] | number[]>;
    let hasChanges = false;
    let needsReload = false;
    const shared: Partial<SwatchConfig> = {};

    // Load the slot (colour sheet) — FIRST, before the colours load.
    // `sheet` is the pre-5.0 alias for the same value; both are accepted.
    const slotParam = params.slot ?? params.sheet;
    if (isColorCategory(slotParam)) {
      shared.colorSheet = slotParam;
      if (slotParam !== this.colorCategory) {
        this.colorCategory = slotParam;
        needsReload = true;
        hasChanges = true;
        logger.info(`[SwatchTool] Switched to color sheet: ${slotParam}`);
      }
    }

    // Full color (beta): `slot` on a skin, eye, hair or highlights sheet with a
    // valid `hex` and no `i` is a picked color. Every other link reads as before.
    // `color` is the legacy alias read below too; og-worker writes it into a
    // cell-less swatch link's og:url, so a link copied from a card carries it.
    let fullColorLink: { category: FullColorCategory; hex: string } | null = null;
    // Set only when checked here, so a malformed hex is reported once.
    let linkHex: string | null | undefined;
    const linkSlot = params.slot;
    const linkHexRaw = params.hex ?? params.color;
    if (
      FULL_COLOR_MODE &&
      params.i === undefined &&
      linkHexRaw !== undefined &&
      isColorCategory(linkSlot) &&
      isFullColorCategory(linkSlot)
    ) {
      linkHex = ShareService.parseSharedHex(linkHexRaw);
      if (linkHex) fullColorLink = { category: linkSlot, hex: linkHex.toUpperCase() };
    }

    // For race-specific sheets, load race and gender. A loaded .chara file
    // owns them (the sidebar locks them, the controller pins them), so a
    // link's tribe is neither applied nor persisted under one.
    if (
      RACE_SPECIFIC_CATEGORIES.includes(this.colorCategory) &&
      !CharaSessionService.getTribeAndGender()
    ) {
      const race = toSubRace(params.race);
      if (race) {
        shared.race = race;
        if (race !== this.subrace) {
          this.subrace = race;
          needsReload = true;
          hasChanges = true;
        }
      }

      if (isGender(params.gender)) {
        shared.gender = params.gender;
        if (params.gender !== this.gender) {
          this.gender = params.gender;
          needsReload = true;
          hasChanges = true;
        }
      }
    }

    // Matching algorithm. One vocabulary, six methods — a legacy spelling
    // migrates, but an unknown one is ignored rather than normalized to the
    // default over the method the user saved.
    if (isKnownMatchingMethod(params.algo)) {
      const method = normalizeMatchingMethod(params.algo);
      shared.matchingMethod = method;
      if (method !== this.matchingMethod) {
        this.matchingMethod = method;
        hasChanges = true;
      }
    }

    // Max results, clamped to the sidebar's 1-6 (links once allowed up to 20)
    const limit = toMaxResults(params.limit);
    if (limit !== null) {
      shared.maxResults = limit;
      if (limit !== this.maxResults) {
        this.maxResults = limit;
        hasChanges = true;
      }
    }

    if (Object.keys(shared).length > 0) {
      ConfigController.getInstance().setConfig('swatch', shared);
    }

    // Reload colors if sheet/race/gender changed
    if (needsReload) {
      await this.loadColors();
    }

    // Load the cell by index — the confirmed grammar's identity handle.
    const indexRaw = params.i;
    const sharedIndex =
      typeof indexRaw === 'number'
        ? indexRaw
        : typeof indexRaw === 'string' && /^\d+$/.test(indexRaw)
          ? Number(indexRaw)
          : null;
    if (sharedIndex !== null) {
      if (this.colors.length === 0) {
        await this.loadColors();
      }
      const cell = this.colors.find((c) => c.index === sharedIndex);
      if (cell) {
        this.selectedColor = cell;
        this.selectionContext = { source: 'grid' };
        hasChanges = true;
        logger.info(`[SwatchTool] Loaded cell ${sharedIndex} from share URL`);
      } else {
        logger.warn(
          `[SwatchTool] Shared cell ${sharedIndex} is outside the ${this.colorCategory} sheet`
        );
      }
    }

    // Legacy hex links (pre-slot+i) still resolve by colour match
    if (!fullColorLink && sharedIndex === null && linkHexRaw !== undefined) {
      // Normalize hex color (add # prefix if missing). A hex the full color
      // check above already rejected (and reported) is not parsed twice.
      const hexColor = linkHex === undefined ? ShareService.parseSharedHex(linkHexRaw) : linkHex;
      if (!hexColor) return;

      // Ensure colors are loaded before searching
      if (this.colors.length === 0) {
        await this.loadColors();
      }

      // Find matching CharacterColor by hex in the current color sheet
      const matchingColor = this.colors.find((c) => c.hex.toLowerCase() === hexColor.toLowerCase());

      if (matchingColor) {
        // Found the color - select it
        this.selectedColor = matchingColor;
        this.selectionContext = { source: 'grid' };
        hasChanges = true;
        logger.info(`[SwatchTool] Loaded color from share URL: ${hexColor}`);
      } else {
        // Color not found - log warning with helpful info
        logger.warn(
          `[SwatchTool] Shared color ${hexColor} not found in color sheet (${this.colorCategory})`
        );
      }
    }

    // The chip opens in Full color; its mount makes the link's color CURRENT and selects it.
    if (fullColorLink && !this.isDestroyed) {
      this.fullColorMode[fullColorLink.category] = true;
      this.fullColorLink = fullColorLink;
      hasChanges = true;
      logger.info('[SwatchTool] Loaded a full color selection from share URL');
    }

    if (hasChanges) {
      // Update UI to reflect loaded state
      this.updateColorGrid();
      this.updateSwatchSelection();
      this.updateShareButton();
      if (this.selectedColor) this.revealOutsideGridPick(this.selectionCardContainer);

      // Find matching dyes if a color was selected
      if (this.selectedColor) {
        this.findMatchingDyes();
      }
      this.updateSelectionCard();
    }
  }

  // ============================================================================
  // Helpers
  // ============================================================================

  /**
   * Get localized category display name
   */
  private getCategoryDisplayName(category: ColorCategory): string {
    const labels: Record<ColorCategory, string> = {
      eyeColors: LanguageService.t('tools.character.eyeColors'),
      hairColors: LanguageService.t('tools.character.hairColors'),
      skinColors: LanguageService.t('tools.character.skinColors'),
      highlightColors: LanguageService.t('tools.character.highlightColors'),
      lipColorsDark: LanguageService.t('tools.character.lipColorsDark'),
      lipColorsLight: LanguageService.t('tools.character.lipColorsLight'),
      tattooColors: LanguageService.t('tools.character.tattooColors'),
      facePaintColorsDark: LanguageService.t('tools.character.facePaintDark'),
      facePaintColorsLight: LanguageService.t('tools.character.facePaintLight'),
    };
    return labels[category];
  }
}
