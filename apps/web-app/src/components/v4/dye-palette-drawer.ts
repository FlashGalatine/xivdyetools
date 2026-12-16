/**
 * XIV Dye Tools v4.0 - Dye Palette Drawer Component
 *
 * 320px right-side drawer containing dye selection palette.
 * Features favorites, search, filter chips, and swatch grid.
 * Emits dye-selected events for context-aware tool integration.
 *
 * @module components/v4/dye-palette-drawer
 */

import { html, css, CSSResultGroup, TemplateResult, nothing, type PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { classMap } from 'lit/directives/class-map.js';
import { BaseLitComponent } from './base-lit-component';
import { mobileLayout, paletteSheet, drawerSwipe } from './mobile-layout';
import { DyeService, type Dye } from '@services/dye-service-wrapper';
import { filterDyesBySpectra, ALL_SPECTRA } from '@shared/spectrum-filter-utils';
import { dyeNameMatches } from '@shared/dye-name';
import type { SpectrumKey } from '@shared/spectrum-filter-utils';
import { CollectionService } from '@services/collection-service';
import { ToastService } from '@services/toast-service';
import { logger } from '@shared/logger';
import { ICON_DICE, ICON_BROOM, ICON_CLOSE } from '@shared/ui-icons';
import { LanguageService } from '@services/index';
import type { ToolId } from '@services/router-service';
import { DYE_CATEGORIES } from '@xivdyetools/core';
import { findHeldSlot, type PaletteSlot, type PaletteSlotMode } from '@components/palette-slots';

/**
 * Filter types for dye categories
 */
type DyeFilter = 'all' | 'metallic' | 'pastel' | 'dark' | 'vibrant';

/**
 * Consolidation spectrum chips (multi-select). Labels come from colorPalette.* keys.
 */
const SPECTRUM_FILTERS: { key: SpectrumKey; labelKey: string }[] = [
  { key: 'A', labelKey: 'colorPalette.spectrumStandard' },
  { key: 'B', labelKey: 'colorPalette.spectrumWide1' },
  { key: 'C', labelKey: 'colorPalette.spectrumWide2' },
  { key: 'unconsolidated', labelKey: 'colorPalette.spectrumUnconsolidated' },
];

/**
 * What a dye tooltip needs above its swatch beyond its own height: the 6px gap,
 * plus what the swatch's 1.1 hover scale adds to the gap and the tooltip.
 *
 * How the tooltips stay whole, noted here because comments in the styles below
 * ship in the layout chunk, which sits at its budget:
 * - A hidden tooltip still counts as scrollable overflow. Centered on an outer
 *   column, a long name ran past the drawer: a sideways scrollbar at rest, and a
 *   cut-off name on hover. The outer columns of the five grow inward from their
 *   swatch's edge instead.
 * - `.tooltip-below` is set by placeSwatchTooltip when the panel's top edge would
 *   cut a tooltip off.
 * - `.swatch:hover` ranks above the favorite stars (20): the tooltip lives in its
 *   stacking context, and the stars of the row it opens over would paint across it.
 * - The Favorites section doesn't clip, so a tooltip can overhang it. Its header
 *   follows the section's corners by itself instead.
 */
const SWATCH_TOOLTIP_CLEARANCE_PX = 12;

/**
 * V4 Dye Palette Drawer - Right-side color selection panel
 *
 * @fires dye-selected - When a dye swatch is clicked or random dye is selected
 *   - detail: { dye: Dye, random?: true } — `random` is set only for the dice
 *     button, so consumers (telemetry) can tell a deliberate pick from a random one
 * @fires drawer-toggle - When close button is clicked
 * @fires clear-all-dyes - When clear all button is clicked, signals tool to reset
 * @fires slot-target-change - When a slot chip is clicked
 *   - detail: { index: number | null } — null when the chip was already the target
 *
 * @example
 * ```html
 * <dye-palette-drawer
 *   .isOpen=${true}
 *   @dye-selected=${this.handleDyeSelected}
 *   @drawer-toggle=${this.handleToggle}
 *   @clear-all-dyes=${this.handleClearDyes}
 * ></dye-palette-drawer>
 * ```
 */
@customElement('dye-palette-drawer')
export class DyePaletteDrawer extends BaseLitComponent {
  /**
   * Whether the drawer is open/visible.
   * Defaults to false; parent component controls via is-open attribute.
   */
  @property({ type: Boolean, reflect: true, attribute: 'is-open' })
  isOpen = false;

  /**
   * Currently active tool ID - used to conditionally show Custom Color section
   */
  @property({ type: String, attribute: 'active-tool' })
  activeTool: ToolId = 'harmony';

  @property({ type: Boolean })
  mobile = false;

  @property({ attribute: false })
  recentDyes: Dye[] = [];

  @state() private recentOnly = false;
  @state() private filtersExpanded = false;

  /** The active tool's dye slots; a swatch whose dye one of them holds is marked. */
  @property({ attribute: false })
  slots: PaletteSlot[] = [];

  /** 'multi' adds the slot strip and the target line; null for tools without slots. */
  @property({ attribute: false })
  slotMode: PaletteSlotMode | null = null;

  /** Index of the slot the next pick fills, or null. */
  @property({ attribute: false })
  slotTarget: number | null = null;

  /**
   * Tools that support the Custom Color feature
   */
  private static readonly TOOLS_WITH_CUSTOM_COLOR: ToolId[] = [
    'harmony',
    'gradient',
    'mixer',
    'swatch',
    'accessibility',
    'comparison',
    'budget',
  ];

  /**
   * Check if custom color section should be shown for current tool
   */
  private get shouldShowCustomColor(): boolean {
    return DyePaletteDrawer.TOOLS_WITH_CUSTOM_COLOR.includes(this.activeTool);
  }

  /**
   * Tools whose consolidation-spectrum filter defaults to "unconsolidated only".
   * Budget belongs here because consolidated dyes share three market itemIDs
   * post-Patch 7.5 and can't be priced individually on the market board.
   */
  private static readonly TOOLS_DEFAULT_UNCONSOLIDATED: ToolId[] = ['budget'];

  /** Spectra to show on (re)entering a tool. */
  private defaultSpectraForTool(tool: ToolId): SpectrumKey[] {
    return DyePaletteDrawer.TOOLS_DEFAULT_UNCONSOLIDATED.includes(tool)
      ? ['unconsolidated']
      : [...ALL_SPECTRA];
  }

  // =========================================================================
  // Internal State
  // =========================================================================

  @state() private searchQuery = '';
  @state() private activeFilter: DyeFilter = 'all';
  @state() private selectedSpectra: Set<SpectrumKey> = new Set(ALL_SPECTRA);
  @state() private favoriteDyes: Dye[] = [];
  @state() private favoriteIds: Set<number> = new Set();
  @state() private allDyes: Dye[] = [];
  @state() private filteredDyes: Dye[] = [];
  @state() private favoritesExpanded = true;
  @state() private customColorHex = '#FF5500';
  @state() private customColorExpanded = true;

  private unsubscribeFavorites: (() => void) | null = null;
  private languageUnsubscribe: (() => void) | null = null;

  private readonly swipe = drawerSwipe('palette', () => this.handleClose());

  // Slot marks (issue 422), noted here because CSS comments ship: a held dye
  // gets a two-layer ring (a background-color gap, then --ring) that reads on
  // any dye color, and a check badge bottom-left, as the star owns top-right.
  static override styles: CSSResultGroup = [
    BaseLitComponent.baseStyles,
    css`
      :host {
        display: block;
        width: var(--v4-drawer-width, 320px);
        height: 100%;
        flex-shrink: 0;
      }

      :host(:not([is-open])) {
        display: none;
      }

      .drawer {
        display: flex;
        flex-direction: column;
        height: 100%;
        background: var(--v4-glass-bg, rgba(30, 30, 30, 0.7));
        backdrop-filter: var(--v4-glass-blur, blur(12px));
        -webkit-backdrop-filter: var(--v4-glass-blur, blur(12px));
        border-left: 1px solid var(--v4-glass-border, rgba(255, 255, 255, 0.1));
      }

      /* Header */
      .drawer-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px;
        border-bottom: 1px solid var(--v4-border-subtle, rgba(255, 255, 255, 0.1));
      }

      .drawer-title {
        font-family: var(--font-display);
        font-weight: 600;
        font-size: 14px;
        text-transform: uppercase;
        letter-spacing: 1px;
        color: var(--theme-text, #e0e0e0);
      }

      .drawer-heading {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }

      .drawer-target-line {
        font-size: 12px;
        color: var(--theme-primary);
      }

      .close-btn {
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid var(--v4-border-subtle, rgba(255, 255, 255, 0.15));
        color: var(--theme-text, #e0e0e0);
        cursor: pointer;
        padding: 6px;
        border-radius: 6px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition:
          color 0.2s,
          background 0.2s,
          border-color 0.2s,
          transform 0.15s;
      }

      .close-btn svg {
        width: 16px;
        height: 16px;
      }

      .close-btn:hover {
        color: #ff6b6b;
        background: rgba(255, 107, 107, 0.15);
        border-color: rgba(255, 107, 107, 0.3);
        transform: scale(1.05);
      }

      .close-btn:active {
        transform: scale(0.95);
      }

      /* Header Actions Container */
      .header-actions {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      /* Action Buttons (Random, Clear) */
      .action-btn {
        background: none;
        border: none;
        color: var(--v4-text-secondary, #a0a0a0);
        cursor: pointer;
        padding: 6px;
        border-radius: 6px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition:
          color 0.2s,
          background 0.2s,
          transform 0.15s;
      }

      .action-btn:hover {
        color: var(--theme-primary);
        background: color-mix(in srgb, var(--theme-primary) 10%, transparent);
        transform: scale(1.05);
      }

      .action-btn:active {
        transform: scale(0.95);
      }

      .action-btn svg {
        width: 18px;
        height: 18px;
      }

      .action-btn.random-btn:hover {
        color: var(--theme-primary);
      }

      .action-btn.clear-btn:hover {
        color: #ff6b6b;
        background: rgba(255, 107, 107, 0.1);
      }

      /* Drawer Content */
      .drawer-content {
        flex: 1;
        overflow-y: auto;
        padding: 16px 16px calc(16px + env(safe-area-inset-bottom));
        scrollbar-width: thin;
      }

      .drawer-content::-webkit-scrollbar {
        width: 6px;
      }

      .drawer-content::-webkit-scrollbar-track {
        background: transparent;
      }

      .drawer-content::-webkit-scrollbar-thumb {
        background: var(--theme-border, rgba(255, 255, 255, 0.2));
        border-radius: 3px;
      }

      .slot-strip,
      .slot-chip {
        display: flex;
        gap: 6px;
      }

      .slot-strip {
        margin-bottom: 16px;
      }

      .slot-chip {
        flex: 1 1 0;
        min-width: 0;
        height: 34px;
        align-items: center;
        padding: 0 8px;
        border: 1px solid var(--theme-border);
        border-radius: 8px;
        background: transparent;
        color: var(--theme-text-muted);
        font-family: var(--font-mono);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }

      .slot-chip.is-target {
        border-color: var(--theme-primary);
        color: var(--theme-primary);
      }

      .slot-chip:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      .slot-chip-swatch {
        width: 18px;
        height: 18px;
        flex-shrink: 0;
        border-radius: 5px;
      }

      .slot-chip-swatch.empty {
        border: 1px dashed var(--theme-border);
      }

      .slot-chip-label {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      /* Search Box */
      .search-box {
        position: relative;
        margin-bottom: 16px;
      }

      .search-input {
        width: 100%;
        padding: 10px 12px 10px 36px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid var(--v4-border-subtle, rgba(255, 255, 255, 0.1));
        border-radius: 8px;
        color: var(--theme-text, #e0e0e0);
        font-size: 14px;
        outline: none;
        transition:
          border-color 0.2s,
          background 0.2s;
      }

      .search-input::placeholder {
        color: var(--v4-text-secondary, #a0a0a0);
      }

      .search-input:focus {
        border-color: var(--theme-primary);
        background: rgba(255, 255, 255, 0.08);
      }

      .search-icon {
        position: absolute;
        left: 12px;
        top: 50%;
        transform: translateY(-50%);
        width: 16px;
        height: 16px;
        color: var(--v4-text-secondary, #a0a0a0);
        pointer-events: none;
      }

      /* Filter Chips */
      .filter-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 16px;
      }

      .filter-chip {
        padding: 6px 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid var(--v4-border-subtle, rgba(255, 255, 255, 0.1));
        border-radius: 16px;
        color: var(--v4-text-secondary, #a0a0a0);
        font-size: 12px;
        cursor: pointer;
        transition: all 0.2s;
      }

      .filter-chip:hover {
        background: rgba(255, 255, 255, 0.1);
        color: var(--theme-text, #e0e0e0);
      }

      .filter-chip.active {
        background: var(--theme-primary);
        border-color: var(--theme-primary);
        color: var(--theme-text-on-primary);
      }

      /* Consolidation spectrum filter */
      .spectrum-filter {
        margin-bottom: 16px;
      }

      .spectrum-label {
        display: block;
        margin-bottom: 6px;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--v4-text-secondary, #a0a0a0);
      }

      .spectrum-bar {
        margin-bottom: 0;
      }

      /* Favorites Section */
      .favorites-section {
        margin-bottom: 16px;
        border: 1px solid var(--v4-border-subtle, rgba(255, 255, 255, 0.1));
        border-radius: 8px;
      }

      .favorites-section .section-header {
        border-radius: 7px;
      }

      .favorites-section .section-header[aria-expanded='true'] {
        border-bottom-left-radius: 0;
        border-bottom-right-radius: 0;
      }

      /* A <button> since BUG-028 (2026-10-04 deep-dive); the resets keep it
         looking like the full-width row it was as a <div>. */
      .section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        margin: 0;
        padding: 10px 12px;
        border: none;
        background: rgba(255, 255, 255, 0.03);
        font: inherit;
        color: inherit;
        text-align: left;
        cursor: pointer;
        user-select: none;
      }

      .section-header:hover {
        background: rgba(255, 255, 255, 0.06);
      }

      .section-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-family: var(--font-display);
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: var(--v4-text-secondary, #a0a0a0);
      }

      .favorites-icon {
        width: 14px;
        height: 14px;
        color: var(--theme-primary);
      }

      .chevron {
        width: 16px;
        height: 16px;
        color: var(--v4-text-secondary, #a0a0a0);
        transition: transform 0.2s;
      }

      .chevron.collapsed {
        transform: rotate(-90deg);
      }

      .favorites-content {
        padding: 12px;
        display: none;
      }

      .favorites-content.expanded {
        display: block;
      }

      .favorites-empty {
        font-size: 12px;
        color: var(--v4-text-secondary, #a0a0a0);
        text-align: center;
        padding: 8px;
        font-style: italic;
      }

      /* Swatch Grid */
      .swatch-grid {
        display: grid;
        grid-template-columns: repeat(5, 1fr);
        gap: 6px;
      }

      .swatch {
        aspect-ratio: 1;
        border-radius: 6px;
        cursor: pointer;
        border: 2px solid transparent;
        transition:
          transform 0.15s,
          border-color 0.15s,
          box-shadow 0.15s;
        position: relative;
      }

      .swatch:hover {
        transform: scale(1.1);
        z-index: 21;
        border-color: rgba(255, 255, 255, 0.5);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
      }

      .swatch:active {
        transform: scale(1.05);
      }

      .swatch[title]::after {
        content: attr(title);
        position: absolute;
        bottom: calc(100% + 6px);
        left: 50%;
        transform: translateX(-50%);
        padding: 4px 8px;
        background: rgba(0, 0, 0, 0.9);
        border-radius: 4px;
        font-size: 11px;
        color: #fff;
        white-space: nowrap;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.15s;
        z-index: 100;
      }

      .swatch:hover[title]::after {
        opacity: 1;
      }

      .swatch:nth-child(5n + 1)[title]::after {
        left: 0;
        transform: none;
      }

      .swatch:nth-child(5n)[title]::after {
        left: auto;
        right: 0;
        transform: none;
      }

      .swatch.tooltip-below[title]::after {
        top: calc(100% + 6px);
        bottom: auto;
      }

      /* The pick control (BUG-028): transparent, and over the swatch's border
         as well, since the whole swatch was the click target as a <div>. */
      .swatch-pick {
        position: absolute;
        inset: -2px;
        margin: 0;
        padding: 0;
        border: none;
        border-radius: inherit;
        background: transparent;
        font: inherit;
        cursor: pointer;
      }

      .swatch.in-use {
        --ring: var(--theme-text);
        box-shadow:
          0 0 0 2px var(--theme-background),
          0 0 0 4px var(--ring);
      }

      .swatch.is-target {
        --ring: var(--theme-primary);
      }

      .swatch-mark {
        position: absolute;
        left: -5px;
        bottom: -5px;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        border: 1.5px solid var(--ring);
        background: var(--theme-background);
        color: var(--ring);
        display: flex;
        align-items: center;
        justify-content: center;
        pointer-events: none;
      }

      .is-target .swatch-mark {
        background: var(--ring);
        color: var(--theme-text-header);
      }

      .swatch-mark svg {
        width: 10px;
        height: 10px;
        fill: none;
        stroke: currentColor;
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
      }

      @media (prefers-reduced-motion: no-preference) {
        .swatch.just-picked {
          animation: swatch-pulse 300ms ease-out;
        }

        @keyframes swatch-pulse {
          50% {
            transform: scale(1.15);
          }
        }
      }

      /* Favorite Star Button */
      .swatch-favorite-btn {
        position: absolute;
        top: 2px;
        right: 2px;
        width: 18px;
        height: 18px;
        padding: 2px;
        border: none;
        border-radius: 50%;
        background: rgba(0, 0, 0, 0.5);
        color: var(--v4-text-secondary, #a0a0a0);
        cursor: pointer;
        opacity: 0;
        transform: scale(0.8);
        transition:
          opacity 0.15s,
          transform 0.15s,
          color 0.15s,
          background 0.15s;
        z-index: 20;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .swatch:hover .swatch-favorite-btn {
        opacity: 1;
        transform: scale(1);
      }

      .swatch-favorite-btn:hover {
        background: rgba(0, 0, 0, 0.7);
        color: var(--theme-primary);
      }

      .swatch-favorite-btn.is-favorite {
        opacity: 1;
        color: var(--theme-primary);
      }

      .swatch-favorite-btn.is-favorite:hover {
        color: #ff6b6b;
      }

      .swatch-favorite-btn svg {
        width: 12px;
        height: 12px;
      }

      /* BUG-028: keyboard focus shows the star as hover does — on the pick
         button (the star follows it) or on the star itself, which was a focus
         ring on an invisible button. Keyboard focus only: a mouse click
         focuses the pick button too, and must not leave the star lit. */
      .swatch-pick:focus-visible ~ .swatch-favorite-btn,
      .swatch-favorite-btn:focus-visible {
        opacity: 1;
        transform: scale(1);
      }

      /* A touch screen never hovers, so there the star is always shown */
      @media (hover: none) {
        .swatch-favorite-btn {
          opacity: 1;
          transform: scale(1);
        }
      }

      /* Always show star in favorites section for easy removal */
      .favorites-content .swatch-favorite-btn {
        opacity: 1;
        transform: scale(1);
        background: rgba(0, 0, 0, 0.6);
        color: var(--theme-primary);
      }

      .favorites-content .swatch-favorite-btn:hover {
        background: rgba(220, 53, 69, 0.8);
        color: white;
      }

      /* Category Sections */
      .category-section {
        margin-bottom: 16px;
      }

      .category-label {
        font-family: var(--font-display);
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: var(--v4-text-secondary, #a0a0a0);
        margin-bottom: 8px;
        padding-bottom: 4px;
        border-bottom: 1px solid var(--v4-border-subtle, rgba(255, 255, 255, 0.05));
      }

      /* No Results */
      .no-results {
        text-align: center;
        padding: 24px 16px;
        color: var(--v4-text-secondary, #a0a0a0);
        font-size: 13px;
      }

      .no-results-icon {
        width: 32px;
        height: 32px;
        margin: 0 auto 12px;
        opacity: 0.5;
      }

      /* Custom Color Section */
      .custom-color-section {
        margin-bottom: 16px;
        border: 1px solid var(--v4-border-subtle, rgba(255, 255, 255, 0.1));
        border-radius: 8px;
        overflow: hidden;
      }

      .custom-color-content {
        padding: 12px;
        display: none;
      }

      .custom-color-content.expanded {
        display: block;
      }

      .custom-color-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 12px;
      }

      .custom-color-preview {
        width: 40px;
        height: 40px;
        border-radius: 6px;
        border: 2px solid var(--v4-border-subtle, rgba(255, 255, 255, 0.2));
        flex-shrink: 0;
      }

      .custom-color-inputs {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .custom-hex-input {
        width: 100%;
        padding: 8px 10px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid var(--v4-border-subtle, rgba(255, 255, 255, 0.1));
        border-radius: 6px;
        color: var(--theme-text, #e0e0e0);
        font-family: 'JetBrains Mono', monospace;
        font-size: 13px;
        outline: none;
        transition:
          border-color 0.2s,
          background 0.2s;
      }

      .custom-hex-input:focus {
        border-color: var(--theme-primary);
        background: rgba(255, 255, 255, 0.08);
      }

      .custom-hex-input.invalid {
        border-color: #ff6b6b;
      }

      .custom-color-picker {
        width: 100%;
        height: 32px;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        background: transparent;
      }

      .custom-color-picker::-webkit-color-swatch-wrapper {
        padding: 0;
      }

      .custom-color-picker::-webkit-color-swatch {
        border: 1px solid var(--v4-border-subtle, rgba(255, 255, 255, 0.2));
        border-radius: 6px;
      }

      .custom-apply-btn {
        width: 100%;
        padding: 10px 16px;
        background: var(--theme-primary);
        color: var(--theme-text-on-primary);
        border: none;
        border-radius: 6px;
        font-family: var(--font-display);
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition:
          background 0.2s,
          transform 0.15s,
          opacity 0.2s;
      }

      .custom-apply-btn:hover:not(:disabled) {
        background: var(--theme-primary-hover);
        transform: scale(1.02);
      }

      .custom-apply-btn:active:not(:disabled) {
        transform: scale(0.98);
      }

      .palette-tools {
        display: contents;
      }

      @media ${mobileLayout} {
        @media (min-width: 520px) and (max-height: 500px) {
          :host {
            width: min(95vw, 640px);
          }

          .drawer-content {
            display: flex;
            gap: 12px;
            scroll-padding-top: 0;
          }

          .palette-tools {
            display: block;
            flex: 0 0 46%;
            position: sticky;
            top: 0;
            max-height: 100%;
            min-width: 0;
            overflow-y: auto;
            overscroll-behavior: contain;
          }

          .palette-results {
            flex: 1;
            min-width: 0;
            padding-top: 10px;
          }

          .slot-chip {
            padding-inline: 4px;
          }
        }

        .drawer-header {
          touch-action: pinch-zoom;
          user-select: none;
          padding: 6px 12px;
        }

        .drawer-content {
          padding: 0 12px calc(16px + env(safe-area-inset-bottom));
          overscroll-behavior: contain;
        }

        .picker-controls {
          padding-block: 10px;
          background: var(--theme-background);
        }

        .search-input {
          font-size: 16px;
        }

        .search-box {
          margin-bottom: 0;
        }

        .slot-strip,
        .custom-color-section,
        .favorites-section {
          margin-bottom: 8px;
        }

        .slot-chip,
        .filter-chip {
          min-height: 38px;
        }

        .close-btn,
        .action-btn {
          min-width: 44px;
          min-height: 44px;
        }

        .mobile-actions {
          display: flex;
          gap: 8px;
          margin-bottom: 8px;
        }

        .mobile-actions button {
          flex: 1;
          min-height: 40px;
          border-radius: 8px;
        }

        .recent-toggle:disabled {
          opacity: 0.65;
          cursor: default;
        }

        .swatch-favorite-btn {
          top: -2px;
          right: -2px;
          width: 24px;
          height: 24px;
          opacity: 1;
          transform: none;
        }

        .swatch-favorite-btn svg {
          width: 15px;
          height: 15px;
        }
      }

      @media ${paletteSheet} {
        .drawer {
          border: 1px solid var(--theme-border);
          border-bottom: none;
          border-radius: 18px 18px 0 0;
          overflow: hidden;
        }

        .drawer-header {
          position: relative;
          padding-top: 16px;
        }

        .drawer-header::before {
          content: '';
          position: absolute;
          top: 7px;
          left: calc(50% - 20px);
          width: 40px;
          height: 4px;
          border-radius: 4px;
          background: var(--theme-text-muted);
        }
      }

      @media (max-width: 768px) and (min-height: 480px) and (orientation: portrait) {
        .picker-controls {
          position: sticky;
          top: 0;
          z-index: 22;
        }

        .drawer-content {
          scroll-padding-top: 110px;
        }
      }

      .custom-apply-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    `,
  ];

  // =========================================================================
  // Lifecycle
  // =========================================================================

  connectedCallback(): void {
    super.connectedCallback();
    this.loadDyes();
    this.subscribeToFavorites();
    // Subscribe to language changes to update translated text
    this.languageUnsubscribe = LanguageService.subscribe(() => {
      this.requestUpdate();
    });
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.unsubscribeFavorites) {
      this.unsubscribeFavorites();
      this.unsubscribeFavorites = null;
    }
    this.languageUnsubscribe?.();
    this.languageUnsubscribe = null;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    if (changed.has('activeTool') || changed.has('mobile')) this.recentOnly = false;
    if (changed.has('mobile')) {
      this.customColorExpanded = !this.mobile;
      this.favoritesExpanded = !this.mobile || this.favoriteDyes.length > 0;
      this.filtersExpanded = false;
    }
    // When the active tool changes, reset the spectrum filter to that tool's
    // default (Budget → unconsolidated only; everything else → all spectra).
    if (changed.has('activeTool')) {
      this.selectedSpectra = new Set(this.defaultSpectraForTool(this.activeTool));
      this.applyFilters();
    }
  }

  // =========================================================================
  // Data Loading
  // =========================================================================

  private loadDyes(): void {
    try {
      const dyeService = DyeService.getInstance();
      this.allDyes = dyeService.getAllDyes().filter((d) => d.category !== 'Facewear');
      this.applyFilters();
      logger.debug(`[DyePaletteDrawer] Loaded ${this.allDyes.length} dyes`);
    } catch (error) {
      logger.error('[DyePaletteDrawer] Failed to load dyes:', error);
    }
  }

  private subscribeToFavorites(): void {
    // Load initial favorites
    const favoriteIds = CollectionService.getFavorites();
    this.favoriteIds = new Set(favoriteIds);
    this.updateFavoriteDyes(favoriteIds);

    // Subscribe to changes
    this.unsubscribeFavorites = CollectionService.subscribeFavorites((ids) => {
      this.favoriteIds = new Set(ids);
      this.updateFavoriteDyes(ids);
    });
  }

  private updateFavoriteDyes(favoriteIds: number[]): void {
    const dyeService = DyeService.getInstance();
    this.favoriteDyes = favoriteIds
      .map((id) => dyeService.getByStainId(id))
      .filter((dye): dye is Dye => dye !== null);
  }

  // =========================================================================
  // Filtering
  // =========================================================================

  private applyFilters(): void {
    let dyes = [...this.allDyes];

    // Apply search filter
    if (this.searchQuery.trim()) {
      const query = this.searchQuery.trim();
      dyes = dyes.filter((d) => dyeNameMatches(d, query));
    }

    // Apply category filter
    if (this.activeFilter !== 'all') {
      dyes = this.filterByType(dyes, this.activeFilter);
    }

    // Apply consolidation spectrum filter (short-circuits when all are selected)
    dyes = filterDyesBySpectra(dyes, this.selectedSpectra);

    this.filteredDyes = dyes;
  }

  private filterByType(dyes: Dye[], filter: DyeFilter): Dye[] {
    switch (filter) {
      // BUG-107: read core's derived flags, as "Exclude metallic" does. The
      // English name missed Gunmetal Black and Pearl White, two of the 16
      // dyes in the gloss set that have no "Metallic" in their name.
      case 'metallic':
        return dyes.filter((d) => d.isMetallic);
      case 'pastel':
        return dyes.filter((d) => d.isPastel);
      case 'dark':
        return dyes.filter((d) => d.hsv.v < 40);
      case 'vibrant':
        return dyes.filter((d) => d.hsv.s > 60 && d.hsv.v > 50);
      default:
        return dyes;
    }
  }

  private groupByCategory(dyes: Dye[]): Map<string, Dye[]> {
    const groups = new Map<string, Dye[]>();

    for (const category of DYE_CATEGORIES) {
      const categoryDyes = dyes.filter((d) => d.category === category);
      if (categoryDyes.length > 0) {
        groups.set(category, categoryDyes);
      }
    }

    // Add any remaining categories not in our order
    for (const dye of dyes) {
      if (!DYE_CATEGORIES.includes(dye.category as (typeof DYE_CATEGORIES)[number])) {
        const existing = groups.get(dye.category) || [];
        existing.push(dye);
        groups.set(dye.category, existing);
      }
    }

    return groups;
  }

  // =========================================================================
  // Event Handlers
  // =========================================================================

  private resetScroll(): void {
    this.renderRoot.querySelectorAll('.drawer-content, .palette-tools').forEach((element) => {
      element.scrollTop = 0;
    });
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (this.mobile && this.isOpen && changed.has('isOpen')) this.resetScroll();
  }

  private handleSearchInput(e: Event): void {
    const input = e.target as HTMLInputElement;
    this.searchQuery = input.value;
    if (this.mobile) this.resetScroll();
    this.applyFilters();
  }

  private handleFilterClick(filter: DyeFilter): void {
    this.activeFilter = filter;
    this.applyFilters();
  }

  private handleSpectrumToggle(key: SpectrumKey): void {
    const next = new Set(this.selectedSpectra);
    if (next.has(key)) {
      // Keep at least one spectrum active so the grid never goes empty.
      if (next.size > 1) next.delete(key);
    } else {
      next.add(key);
    }
    this.selectedSpectra = next; // reassign so Lit detects the change
    this.applyFilters();
  }

  private handleToggleFavorites(): void {
    this.favoritesExpanded = !this.favoritesExpanded;
  }

  private handleDyeClick(dye: Dye, e?: Event): void {
    const swatch = (e?.currentTarget as Element | null)?.closest<HTMLElement>('.swatch');
    if (swatch) this.pulseSwatch(swatch);
    this.emit('dye-selected', { dye });
    logger.debug(`[DyePaletteDrawer] Dye selected: ${dye.name}`);
  }

  /**
   * One pulse where the pick landed. The swatch's classes are bound through
   * classMap, so the re-render that marks the dye leaves this class alone.
   * Under reduced motion nothing would ever end it, so it is never added; a
   * pick that closes the palette (display: none) cancels it instead of ending it.
   */
  private pulseSwatch(swatch: HTMLElement): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (swatch.classList.contains('just-picked')) return;
    swatch.classList.add('just-picked');
    const done = new AbortController();
    const finish = (): void => {
      swatch.classList.remove('just-picked');
      done.abort();
    };
    swatch.addEventListener('animationend', finish, { signal: done.signal });
    swatch.addEventListener('animationcancel', finish, { signal: done.signal });
  }

  private handleClose(): void {
    this.emit('drawer-toggle');
  }

  /** Focus the close button: the shell moves focus into a palette a slot tap opened. */
  focusClose(): void {
    this.renderRoot.querySelector<HTMLButtonElement>('.close-btn')?.focus();
  }

  /** A chip targets its slot; the target chip clears the target. */
  private handleSlotChipClick(index: number): void {
    this.emit('slot-target-change', { index: this.slotTarget === index ? null : index });
  }

  private handleSwatchHover(e: MouseEvent): void {
    const swatch = (e.target as Element).closest<HTMLElement>('.swatch');
    if (swatch) this.placeSwatchTooltip(swatch);
  }

  /** A swatch can also reach the panel's top edge under a still pointer. */
  private handleDrawerScroll(): void {
    const swatch = this.renderRoot.querySelector<HTMLElement>('.swatch:hover');
    if (swatch) this.placeSwatchTooltip(swatch);
  }

  /**
   * A dye tooltip opens above its swatch, where the top edge of the scrolled
   * panel would cut it off, so near that edge it opens below instead. Measured
   * from the swatch's center, which its hover scale doesn't move.
   */
  private placeSwatchTooltip(swatch: HTMLElement): void {
    const scroller = swatch.closest('.drawer-content');
    if (!scroller) return;

    const { top, height } = swatch.getBoundingClientRect();
    const room = top + height / 2 - scroller.getBoundingClientRect().top;
    const tooltipHeight = parseFloat(getComputedStyle(swatch, '::after').height);
    const needed = swatch.offsetHeight / 2 + tooltipHeight + SWATCH_TOOLTIP_CLEARANCE_PX;
    swatch.classList.toggle('tooltip-below', room < needed);
  }

  /**
   * Select a random dye from all available dyes.
   * Emits dye-selected with the randomly chosen dye.
   */
  private handleRandomDye(): void {
    // A held dye picked untargeted would be removed, so multi-input tools
    // roll only among the dyes they do not hold.
    const pool =
      this.slotMode === 'multi'
        ? this.allDyes.filter((d) => findHeldSlot(this.slots, d) === -1)
        : this.allDyes;
    if (pool.length === 0) {
      ToastService.warning(LanguageService.t('colorPalette.noDyesAvailable'));
      return;
    }

    const randomIndex = Math.floor(Math.random() * pool.length);
    const randomDye = pool[randomIndex];

    // `random: true` lets the layout exclude this from dye-popularity telemetry
    this.emit('dye-selected', { dye: randomDye, random: true });
  }

  /**
   * Clear all dye selections for the active tool.
   * Emits clear-all-dyes event for parent to handle.
   */
  private handleClearDyes(): void {
    this.emit('clear-all-dyes');
    logger.debug('[DyePaletteDrawer] Clear all dyes requested');
  }

  /**
   * Toggle favorite status for a dye.
   * Prevents event bubbling to avoid triggering dye selection.
   */
  private handleFavoriteToggle(e: Event, dye: Dye): void {
    e.stopPropagation();
    e.preventDefault();

    const wasFavorite = this.favoriteIds.has(dye.stainID ?? 0);
    const result = CollectionService.toggleFavorite(dye.stainID ?? 0);

    if (!result && !wasFavorite) {
      // Failed to add - likely at limit
      const maxFavorites = CollectionService.getMaxFavorites();
      ToastService.warning(
        LanguageService.tInterpolate('collections.favoritesFull', { max: String(maxFavorites) })
      );
    } else {
      logger.debug(
        `[DyePaletteDrawer] ${wasFavorite ? 'Removed' : 'Added'} ${dye.name} ${wasFavorite ? 'from' : 'to'} favorites`
      );
    }
  }

  /**
   * Check if a dye is currently favorited
   */
  private isFavorite(dyeId: number): boolean {
    return this.favoriteIds.has(dyeId);
  }

  // =========================================================================
  // Custom Color Handlers
  // =========================================================================

  /**
   * Toggle custom color section expanded state
   */
  private handleToggleCustomColor(): void {
    this.customColorExpanded = !this.customColorExpanded;
  }

  /**
   * Handle hex input changes with validation
   */
  private handleCustomHexInput(e: Event): void {
    const input = e.target as HTMLInputElement;
    let value = input.value.trim().toUpperCase();

    // Auto-prepend # if missing
    if (value && !value.startsWith('#')) {
      value = '#' + value;
    }

    this.customColorHex = value;
  }

  /**
   * Handle color picker input - sync to hex
   */
  private handleCustomColorPicker(e: Event): void {
    const input = e.target as HTMLInputElement;
    this.customColorHex = input.value.toUpperCase();
  }

  /**
   * Validate if the current hex color is valid
   */
  private isValidHex(): boolean {
    return /^#[0-9A-Fa-f]{6}$|^#[0-9A-Fa-f]{3}$/.test(this.customColorHex);
  }

  /**
   * Apply the custom color - emit event for tool to handle
   */
  private handleApplyCustomColor(): void {
    if (!this.isValidHex()) {
      ToastService.warning(LanguageService.t('colorPalette.invalidHexCode'));
      return;
    }

    // Normalize 3-char hex to 6-char
    let hex = this.customColorHex.toUpperCase();
    if (hex.length === 4) {
      hex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
    }

    this.emit('custom-color-selected', { hex });
    logger.debug(`[DyePaletteDrawer] Custom color applied: ${hex}`);
    ToastService.info(LanguageService.t('colorPalette.customColorApplied'));
  }

  // =========================================================================
  // Render
  // =========================================================================

  protected override render(): TemplateResult {
    const groupedDyes = this.groupByCategory(this.filteredDyes);
    const targetSlot = this.slotTarget === null ? undefined : this.slots[this.slotTarget];
    // The target line is always rendered, empty (no height) without a target:
    // a live region inserted together with its first text is often not announced,
    // so it is never display: none.

    return html`
      <aside class="drawer">
        <div
          class="drawer-header"
          @touchstart=${this.swipe}
          @touchmove=${this.swipe}
          @touchend=${this.swipe}
          @touchcancel=${this.swipe}
        >
          <div class="drawer-heading">
            <span class="drawer-title">${LanguageService.t('colorPalette.title')}</span>
            <span class="drawer-target-line" aria-live="polite"
              >${targetSlot?.targetLabel ?? nothing}</span
            >
          </div>
          <div class="header-actions">
            <button
              class="action-btn random-btn"
              @click=${this.handleRandomDye}
              title="${LanguageService.t('aria.selectRandomDye')}"
              aria-label="${LanguageService.t('aria.selectRandomDye')}"
            >
              ${unsafeHTML(ICON_DICE)}
            </button>
            <button
              class="action-btn clear-btn"
              @click=${this.handleClearDyes}
              title="${LanguageService.t('aria.clearAllDyes')}"
              aria-label="${LanguageService.t('aria.clearAllDyes')}"
            >
              ${unsafeHTML(ICON_BROOM)}
            </button>
            <button
              class="close-btn"
              @click=${this.handleClose}
              title="${LanguageService.t('aria.closePalette')}"
              aria-label="${LanguageService.t('aria.closePalette')}"
            >
              ${unsafeHTML(ICON_CLOSE)}
            </button>
          </div>
        </div>

        <div
          class="drawer-content"
          @mouseover=${this.handleSwatchHover}
          @scroll=${this.handleDrawerScroll}
        >
          <div class="palette-tools">
            <div class="picker-controls">
              ${this.slotMode === 'multi' ? this.renderSlotStrip() : nothing} ${this.renderSearch()}
            </div>
            ${this.mobile ? this.renderMobileActions() : nothing}
            ${!this.mobile || this.filtersExpanded ? html`<div id="palette-filters">${this.renderFilters()} ${this.renderSpectrumFilters()}</div>` : nothing}
            ${
              this.recentOnly
                ? nothing
                : html`${this.shouldShowCustomColor ? this.renderCustomColor() : nothing}
                  ${this.renderFavorites()}`
            }
          </div>
          <div class="palette-results">
            ${this.recentOnly ? this.renderRecent() : this.renderDyeGrid(groupedDyes)}
          </div>
        </div>
      </aside>
    `;
  }

  private renderRecent(): TemplateResult {
    const recent = this.recentDyes.filter((dye) => this.filteredDyes.some((d) => d.id === dye.id));
    if (!recent.length) return this.renderDyeGrid(new Map());
    return html`<div class="swatch-grid recent-grid">
      ${recent.map((dye) => this.renderSwatch(dye))}
    </div>`;
  }

  private renderMobileActions(): TemplateResult {
    const filtered =
      this.activeFilter !== 'all' || this.selectedSpectra.size !== ALL_SPECTRA.length;
    return html`
      <div class="mobile-actions">
        <button
          type="button"
          class="mobile-filters-toggle filter-chip ${filtered ? 'active' : ''}"
          aria-expanded=${String(this.filtersExpanded)}
          @click=${() => {
            this.filtersExpanded = !this.filtersExpanded;
          }}
        >
          ${LanguageService.t('colorPalette.filters')}
          <span aria-hidden="true">${this.filtersExpanded ? '▴' : '▾'}</span>
        </button>
        <button
          type="button"
          class="recent-toggle filter-chip ${this.recentOnly ? 'active' : ''}"
          aria-pressed=${String(this.recentOnly)}
          ?disabled=${!this.recentDyes.length}
          @click=${() => {
            this.recentOnly = !this.recentOnly;
          }}
        >
          ${LanguageService.tInterpolate('colorPalette.recentWithCount', { count: this.recentDyes.length })}
        </button>
      </div>
    `;
  }

  private renderSearch(): TemplateResult {
    return html`
      <div class="search-box">
        <svg
          class="search-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
        <input
          type="text"
          class="search-input"
          placeholder=${LanguageService.t('colorPalette.searchPlaceholder')}
          .value=${this.searchQuery}
          @input=${this.handleSearchInput}
        />
      </div>
    `;
  }

  private renderFilters(): TemplateResult {
    const filters: { id: DyeFilter; labelKey: string }[] = [
      { id: 'all', labelKey: 'colorPalette.all' },
      { id: 'metallic', labelKey: 'colorPalette.metallic' },
      { id: 'pastel', labelKey: 'colorPalette.pastel' },
      { id: 'dark', labelKey: 'colorPalette.dark' },
      { id: 'vibrant', labelKey: 'colorPalette.vibrant' },
    ];

    return html`
      <div class="filter-bar">
        ${filters.map(
          (f) => html`
            <button
              class="filter-chip ${this.activeFilter === f.id ? 'active' : ''}"
              aria-pressed=${String(this.activeFilter === f.id)}
              @click=${() => this.handleFilterClick(f.id)}
            >
              ${LanguageService.t(f.labelKey)}
            </button>
          `
        )}
      </div>
    `;
  }

  /**
   * Render the consolidation-spectrum filter chips (multi-select).
   */
  private renderSpectrumFilters(): TemplateResult {
    return html`
      <div class="spectrum-filter">
        <span class="spectrum-label">${LanguageService.t('colorPalette.spectrumFilterLabel')}</span>
        <div class="filter-bar spectrum-bar">
          ${SPECTRUM_FILTERS.map(
            (s) => html`
              <button
                class="filter-chip ${this.selectedSpectra.has(s.key) ? 'active' : ''}"
                aria-pressed=${this.selectedSpectra.has(s.key)}
                @click=${() => this.handleSpectrumToggle(s.key)}
              >
                ${LanguageService.t(s.labelKey)}
              </button>
            `
          )}
        </div>
      </div>
    `;
  }

  /**
   * Render the custom color input section
   */
  private renderCustomColor(): TemplateResult {
    const isValid = this.isValidHex();
    // Normalize hex for color picker (needs 6-char format)
    let pickerValue = this.customColorHex;
    if (pickerValue.length === 4) {
      pickerValue =
        '#' +
        pickerValue[1] +
        pickerValue[1] +
        pickerValue[2] +
        pickerValue[2] +
        pickerValue[3] +
        pickerValue[3];
    }
    if (!isValid) {
      pickerValue = '#FF5500'; // Default fallback
    }

    return html`
      <div class="custom-color-section">
        <button
          type="button"
          class="section-header"
          aria-expanded=${this.customColorExpanded ? 'true' : 'false'}
          @click=${this.handleToggleCustomColor}
        >
          <span class="section-title">
            <svg class="favorites-icon" viewBox="0 0 24 24" fill="currentColor">
              <path
                d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8zm-5.5 9c-.83 0-1.5-.67-1.5-1.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12zm3-4C8.67 8 8 7.33 8 6.5S8.67 5 9.5 5s1.5.67 1.5 1.5S10.33 8 9.5 8zm5 0c-.83 0-1.5-.67-1.5-1.5S13.67 5 14.5 5s1.5.67 1.5 1.5S15.33 8 14.5 8zm3 4c-.83 0-1.5-.67-1.5-1.5S16.67 9 17.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"
              />
            </svg>
            ${LanguageService.t('colorPalette.customColor')}
          </span>
          <svg
            class="chevron ${this.customColorExpanded ? '' : 'collapsed'}"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        <div class="custom-color-content ${this.customColorExpanded ? 'expanded' : ''}">
          <div class="custom-color-row">
            <div
              class="custom-color-preview"
              style="background-color: ${isValid ? this.customColorHex : '#FF5500'}"
            ></div>
            <div class="custom-color-inputs">
              <input
                type="text"
                class="custom-hex-input ${isValid ? '' : 'invalid'}"
                placeholder=${LanguageService.t('colorPalette.enterHexCode')}
                .value=${this.customColorHex}
                @input=${this.handleCustomHexInput}
                maxlength="7"
              />
              <input
                type="color"
                class="custom-color-picker"
                .value=${pickerValue}
                @input=${this.handleCustomColorPicker}
              />
            </div>
          </div>
          <button
            class="custom-apply-btn"
            ?disabled=${!isValid}
            @click=${this.handleApplyCustomColor}
          >
            ${LanguageService.t('colorPalette.applyCustomColor')}
          </button>
        </div>
      </div>
    `;
  }

  /**
   * Get localized dye name, falling back to English name
   */
  private getLocalizedDyeName(dye: Dye): string {
    return LanguageService.getDyeName(dye.id) || dye.name;
  }

  /**
   * Render a single dye swatch with favorite star button
   */
  private renderSwatch(dye: Dye): TemplateResult {
    const isFav = this.isFavorite(dye.stainID ?? 0);
    const localizedName = this.getLocalizedDyeName(dye);
    const held = findHeldSlot(this.slots, dye);
    const multi = this.slotMode === 'multi';
    let pickLabel = localizedName;
    if (held !== -1) {
      pickLabel = multi
        ? LanguageService.tInterpolate('colorPalette.swatchInSlot', {
            name: localizedName,
            slot: this.slots[held].label,
          })
        : LanguageService.tInterpolate('colorPalette.swatchInUse', { name: localizedName });
    }

    // BUG-028 (2026-10-04 deep-dive): the swatch was a click-only <div>, so
    // Tab skipped every dye. The pick is a native button (Enter and Space for
    // free) beside the star rather than around it: a button inside a button
    // is invalid HTML, and the parser would split them apart.
    return html`
      <div
        class="swatch ${classMap({
          'in-use': held !== -1,
          'is-target': held !== -1 && held === this.slotTarget,
        })}"
        style="background-color: ${dye.hex}"
        title="${localizedName}"
      >
        <button
          class="swatch-pick"
          type="button"
          aria-label="${pickLabel}"
          aria-pressed=${multi ? String(held !== -1) : nothing}
          @click=${(e: Event) => this.handleDyeClick(dye, e)}
        ></button>
        ${
          held !== -1
            ? html`<span class="swatch-mark" aria-hidden="true">
                <svg viewBox="0 0 12 12">
                  <path d="M2.5 6.5l2.5 2.5 4.5-5" />
                </svg>
              </span>`
            : nothing
        }
        <button
          class="swatch-favorite-btn ${isFav ? 'is-favorite' : ''}"
          type="button"
          title="${
            isFav
              ? LanguageService.t('aria.removeFromFavorites')
              : LanguageService.t('aria.addToFavorites')
          }"
          aria-label="${
            isFav
              ? LanguageService.tInterpolate('aria.removeFromFavoritesNamed', {
                  name: localizedName,
                })
              : LanguageService.tInterpolate('aria.addToFavoritesNamed', { name: localizedName })
          }"
          @click=${(e: Event) => this.handleFavoriteToggle(e, dye)}
        >
          ${
            isFav
              ? html`<svg viewBox="0 0 20 20" fill="currentColor">
                  <path
                    d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"
                  />
                </svg>`
              : html`<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path
                    d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"
                  />
                </svg>`
          }
        </button>
      </div>
    `;
  }

  /** One chip per slot of a multi-input tool: what each holds, and which is the target. */
  private renderSlotStrip(): TemplateResult {
    return html`
      <div
        class="slot-strip"
        role="group"
        aria-label=${LanguageService.t('colorPalette.slotStripLabel')}
      >
        ${this.slots.map((slot, index) => {
          const isTarget = index === this.slotTarget;
          return html`
            <button
              class="slot-chip ${classMap({ 'is-target': isTarget })}"
              type="button"
              aria-pressed=${isTarget ? 'true' : 'false'}
              aria-label=${
                slot.dye
                  ? LanguageService.tInterpolate('colorPalette.slotChipFilled', {
                      slot: slot.label,
                      name: this.getLocalizedDyeName(slot.dye),
                    })
                  : LanguageService.tInterpolate('colorPalette.slotChipEmpty', {
                      slot: slot.label,
                    })
              }
              ?disabled=${slot.disabled === true}
              @click=${() => this.handleSlotChipClick(index)}
            >
              <span
                class="slot-chip-swatch ${slot.dye ? '' : 'empty'}"
                style=${slot.dye ? `background-color: ${slot.dye.hex}` : nothing}
              ></span>
              <span class="slot-chip-label">${slot.label}</span>
            </button>
          `;
        })}
      </div>
    `;
  }

  private renderFavorites(): TemplateResult {
    return html`
      <div class="favorites-section">
        <button
          type="button"
          class="section-header"
          aria-expanded=${this.favoritesExpanded ? 'true' : 'false'}
          @click=${this.handleToggleFavorites}
        >
          <span class="section-title">
            <svg class="favorites-icon" viewBox="0 0 24 24" fill="currentColor">
              <path
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
              />
            </svg>
            ${LanguageService.tInterpolate('colorPalette.favoritesWithCount', {
              count: this.favoriteDyes.length,
            })}
          </span>
          <svg
            class="chevron ${this.favoritesExpanded ? '' : 'collapsed'}"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        <div class="favorites-content ${this.favoritesExpanded ? 'expanded' : ''}">
          ${
            this.favoriteDyes.length > 0
              ? html`
                  <div class="swatch-grid">
                    ${this.favoriteDyes.map((dye) => this.renderSwatch(dye))}
                  </div>
                `
              : html`
                  <div class="favorites-empty">
                    ${LanguageService.t('collections.favoritesEmptyHint')}
                  </div>
                `
          }
        </div>
      </div>
    `;
  }

  private renderDyeGrid(groupedDyes: Map<string, Dye[]>): TemplateResult {
    if (groupedDyes.size === 0) {
      return html`
        <div class="no-results">
          <svg
            class="no-results-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
            <path d="M8 8l6 6M14 8l-6 6" />
          </svg>
          <p>${LanguageService.t('colorPalette.noDyesFound')}</p>
        </div>
      `;
    }

    return html`
      ${Array.from(groupedDyes.entries()).map(
        ([category, dyes]) => html`
          <div class="category-section">
            <div class="category-label">${LanguageService.getCategory(category)}</div>
            <div class="swatch-grid">${dyes.map((dye) => this.renderSwatch(dye))}</div>
          </div>
        `
      )}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'dye-palette-drawer': DyePaletteDrawer;
  }
}
