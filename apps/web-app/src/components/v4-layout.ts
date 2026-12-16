/**
 * XIV Dye Tools v4.0 - V4 Layout Entry Point
 *
 * Initializes the V4LayoutShell with RouterService integration.
 * Handles tool lazy-loading and navigation with the new glassmorphism UI.
 *
 * This module mirrors v3-layout.ts but uses the V4 component architecture:
 * - V4LayoutShell (header + tool banner + sidebar + content)
 * - Tools rendered inside the shell's content slot
 *
 * @module components/v4-layout
 */

import type { ToolId } from '@services/router-service';
import { LanguageService, StorageService, ModalService, RouterService } from '@services/index';
import { TutorialService, type TutorialTool } from '@services/tutorial-service';
import { TelemetryService, type ToolEntry } from '@services/telemetry-service';
import { ShareService } from '@services/share-service';
import { ToastService } from '@services/toast-service';
import { logger } from '@shared/logger';
import { clearContainer } from '@shared/utils';
import { STORAGE_PREFIX } from '@shared/constants';
import { makeCustomDye } from '@shared/custom-dye';
import { localizedDyeName } from '@shared/dye-name';
import type { Dye } from '@xivdyetools/types';
import type { BaseComponent } from './base-component';
import {
  PALETTE_SLOTS_CHANGED,
  isPaletteSlotHost,
  isPaletteSlotSource,
  normalizeTarget,
  resolvePick,
} from './palette-slots';
import type { V4LayoutShell } from './v4/v4-layout-shell';
import { ModalContainer } from './modal-container';
import { ToastContainer } from './toast-container';
import { showThemeModal } from './v4/theme-modal';
import { showLanguageModal } from './v4/language-modal';
import { showAboutModal } from './about-modal';
import { showChangelogModal } from './changelog-modal';
import { showAdvancedOptionsPanel } from './advanced-options-panel';
import { WelcomeModal } from './welcome-modal';
// Rules that must reach tool content inside the shell's shadow root. The same
// file is @imported by styles/tailwind.css for the light-DOM (modal) mounts of
// the same components — one source, two scopes (2026-08-16 audit, DEAD-020).
import toolContentCss from '@/styles/tool-content.css?inline';

// Import V4 layout shell (registers custom element)
import '@components/v4/v4-layout-shell';

// Track active tool instance for cleanup
let activeTool: BaseComponent | null = null;
let layoutElement: V4LayoutShell | null = null;

// BUG-040 (2026-07-18 audit): monotonically increasing navigation sequence —
// a loadToolContent invocation that discovers it was superseded after an
// await must not instantiate its tool (orphaned instance with live
// subscriptions) or clobber the newer navigation's DOM.
let navigationSeq = 0;

// BUG-078: pending first-visit tutorial prompt timer (cleared on navigation)
let tutorialPromptTimer: ReturnType<typeof setTimeout> | null = null;
let modalContainer: ModalContainer | null = null;
let toastContainer: ToastContainer | null = null;

// Telemetry: only the tool the app booted into can be an 'initial' or 'share'
// entry; every later navigation is 'nav' (spec §1). Captured once in
// initializeV4Layout before the first loadToolContent call, then consumed
// (set back to null) at the top of that first loadToolContent — before any
// await, so a superseded or failed boot load cannot leak it onto the next one.
let bootEntry: ToolEntry | null = null;
// The tool whose view is currently being timed (set once its load completed).
// Re-navigating to it is a remount, not a new view.
let mountedToolId: ToolId | null = null;

// True while the layout itself is changing the tool's slots for a palette
// pick. The tool's palette-slots-changed from that change must not clear the
// target: the shell drops it once the pick is routed.
let routingPick = false;

// The entry under the phone panel and the URL after a tool consumes share parameters.
let panelEntry: { base: string; current: string; closing: boolean } | undefined;

// ============================================================================
// Palette Slot Routing
// ============================================================================

/** Hand the active tool's slots, mode and density to the shell's palette. */
function syncPaletteSlots(): void {
  if (panelEntry && history.state?.mobilePanel) panelEntry.current = location.href;
  if (!layoutElement) return;
  const tool = activeTool;
  if (isPaletteSlotSource(tool)) {
    layoutElement.paletteSlotMode = tool.paletteSlotMode;
    layoutElement.paletteSlots = tool.getPaletteSlots();
  } else {
    layoutElement.paletteSlotMode = null;
    layoutElement.paletteSlots = [];
  }
  layoutElement.paletteSlotsDense = isPaletteSlotHost(tool) && tool.paletteSlotsDense === true;
}

/** Run a tool call made on the palette's behalf (see routingPick). */
function routed<T>(call: () => T): T {
  routingPick = true;
  try {
    return call();
  } finally {
    routingPick = false;
  }
}

/** Route untargeted picks, honoring explicit rejections from tools that report them. */
function addDyeToTool(dye: Dye): boolean {
  if (activeTool && 'selectDye' in activeTool) {
    const tool = activeTool as BaseComponent & { selectDye: (dye: Dye) => boolean | void };
    return routed(() => tool.selectDye(dye)) !== false;
  }
  if (activeTool && 'addDye' in activeTool) {
    // Fallback for tools that use addDye instead of selectDye
    const tool = activeTool as BaseComponent & { addDye: (dye: Dye) => boolean | void };
    return routed(() => tool.addDye(dye)) !== false;
  }
  logger.debug(
    `[V4 Layout] Tool ${RouterService.getCurrentToolId()} does not support dye selection`
  );
  return false;
}

// ============================================================================
// Tutorial Integration
// ============================================================================

/**
 * Mapping from router tool IDs to tutorial tool IDs
 * Note: Router uses different IDs than tutorials for some tools
 */
const TOOL_TO_TUTORIAL: Partial<Record<ToolId, TutorialTool>> = {
  harmony: 'harmony',
  extractor: 'matcher', // Router uses 'extractor', tutorial uses 'matcher'
  comparison: 'comparison',
  gradient: 'mixer', // Router uses 'gradient', tutorial uses 'mixer'
  accessibility: 'accessibility',
};

/**
 * Get storage key for tracking if a tool's tutorial has been offered
 */
function getTutorialOfferedKey(tool: TutorialTool): string {
  return `${STORAGE_PREFIX}_tutorial_offered_${tool}`;
}

/**
 * Check if tutorial has been offered for this tool
 */
function isTutorialOffered(tool: TutorialTool): boolean {
  return StorageService.getItem<boolean>(getTutorialOfferedKey(tool), false) ?? false;
}

/**
 * Mark tutorial as offered for this tool
 */
function markTutorialOffered(tool: TutorialTool): void {
  StorageService.setItem(getTutorialOfferedKey(tool), true);
}

/**
 * Prompt user to take tutorial on first visit to a tool
 * Only prompts once per tool, respects completion status
 */
function promptTutorialIfFirstVisit(tool: TutorialTool): void {
  // Skip if welcome modal hasn't been dismissed yet (user is brand new)
  if (WelcomeModal.shouldShow()) {
    return;
  }

  // Skip if tutorial already completed
  if (TutorialService.isCompleted(tool)) {
    return;
  }

  // Skip if tutorial already offered for this tool
  if (isTutorialOffered(tool)) {
    return;
  }

  // Skip if another modal is open
  if (ModalService.hasOpenModals()) {
    return;
  }

  // Skip if a tutorial is currently active
  if (TutorialService.getState().isActive) {
    return;
  }

  // BUG-078 (2026-07-18 audit): managed timer, cleared on navigation; the
  // route is re-validated and the one-time offer is only burned when the
  // prompt actually fires — a raw uncancelled timer could pop the previous
  // tool's tutorial over the current tool and permanently consume its offer.
  if (tutorialPromptTimer !== null) {
    clearTimeout(tutorialPromptTimer);
  }

  // Small delay to let tool render completely before showing tutorial prompt
  tutorialPromptTimer = setTimeout(() => {
    tutorialPromptTimer = null;
    // Route changed during the delay — this prompt belongs to the old tool
    if (TOOL_TO_TUTORIAL[RouterService.getCurrentToolId()] !== tool) {
      return;
    }
    markTutorialOffered(tool);
    TutorialService.promptStart(tool);
  }, 800);
}

// ============================================================================
// Layout Initialization
// ============================================================================

/**
 * A mobile panel owns one same-URL history entry. Back pops it, while a pick,
 * Escape or docking the panel consumes it explicitly. Suppress only the
 * matching traversal so tools do not treat dismissal as a new deep link.
 * The shell and these listeners live for the lifetime of the app.
 */
function bindMobilePanels(shell: V4LayoutShell): void {
  shell.addEventListener('mobile-panel-change', ((event: CustomEvent) => {
    const panel = event.detail.panel;
    if (panel) {
      if (!history.state?.mobilePanel) {
        // A pick can consume a share parameter before a reload. Keep the URL
        // of the entry beneath the panel so Back can still recognize it.
        history.pushState(
          {
            ...history.state,
            toolId: shell.activeTool,
            mobilePanel: panel,
            mobilePanelBase: location.href,
          },
          ''
        );
      }
      panelEntry = {
        base: history.state.mobilePanelBase ?? location.href,
        current: location.href,
        closing: false,
      };
    } else if (panelEntry && history.state?.mobilePanel) {
      panelEntry.current = location.href;
      panelEntry.closing = true;
      history.back();
    } else {
      panelEntry = undefined;
    }
  }) as EventListener);

  window.addEventListener('keydown', (event) => {
    if (
      event.key === 'Escape' &&
      !event.defaultPrevented &&
      !ModalService.hasOpenModals() &&
      shell.dismissMobilePanel()
    ) {
      event.preventDefault();
    }
  });
}

// Reload and Forward both restore a browsing panel, never a replacement target.
function restorePanelFromHistory(shell: V4LayoutShell): boolean {
  const state = history.state;
  if (!state?.mobilePanel) return false;
  if (state.toolId === shell.activeTool && shell.restoreMobilePanel(state.mobilePanel)) return true;

  // The tool or viewport may no longer support this overlay. Preserve the
  // route and any tool-specific state without navigating away on startup.
  const route = { ...state };
  delete route.mobilePanel;
  delete route.mobilePanelBase;
  history.replaceState(route, '');
  return false;
}

// Run before any route subscriber can reapply a consumed share parameter.
// Window-level popstate listeners alone do not guarantee that ordering.
function handlePanelTraversal(event: PopStateEvent): boolean {
  const entry = panelEntry;
  panelEntry = undefined;
  if (!layoutElement) return false;
  if (event.state?.mobilePanel) return restorePanelFromHistory(layoutElement);
  // After a Back/Forward cycle the underlying URL may already be clean.
  if (!entry || (entry.base !== location.href && entry.current !== location.href)) return false;
  if (entry.current !== location.href) history.replaceState(event.state, '', entry.current);
  if (!entry.closing) layoutElement.dismissMobilePanel();
  return true;
}

/**
 * Initialize the v4 layout
 */
export async function initializeV4Layout(container: HTMLElement): Promise<void> {
  // Initialize router
  RouterService.initialize(handlePanelTraversal);

  // Get config controller instance

  const initialTool = RouterService.getCurrentToolId();
  logger.info(`[V4 Layout] Initializing with tool: ${initialTool}`);

  // Create V4LayoutShell element
  layoutElement = document.createElement('v4-layout-shell') as V4LayoutShell;
  layoutElement.setAttribute('active-tool', initialTool);
  container.appendChild(layoutElement);
  bindMobilePanels(layoutElement);

  // Listen for tool changes from ToolBanner
  layoutElement.addEventListener('tool-change', ((e: CustomEvent<{ toolId: ToolId }>) => {
    const { toolId } = e.detail;
    RouterService.navigateTo(toolId);
  }) as EventListener);

  // Listen for config changes from ConfigSidebar
  layoutElement.addEventListener('config-change', ((
    e: CustomEvent<{ tool: string; key: string; value: unknown }>
  ) => {
    const { tool, key, value } = e.detail;
    logger.debug(`[V4 Layout] Config change: ${tool}.${key} = ${value}`);

    // Notify active tool if it has setConfig method
    // Pass the full context (tool, key, value) so tools can handle
    // both tool-specific config and shared market config
    if (activeTool && 'setConfig' in activeTool) {
      (
        activeTool as BaseComponent & { setConfig: (config: Record<string, unknown>) => void }
      ).setConfig({ _tool: tool, [key]: value });
    }
  }) as EventListener);

  // Listen for dye selections from the Color Palette drawer. Route by the
  // detail's target: the shell clears its own target only after this runs.
  layoutElement.addEventListener('dye-selected', ((
    e: CustomEvent<{ dye: Dye; random?: boolean; target?: number | null }>
  ) => {
    const { dye, random, target } = e.detail;
    logger.debug(`[V4 Layout] Dye selected from palette: ${dye.name}`);

    let consumed: boolean;
    const tool = activeTool;
    if (isPaletteSlotHost(tool)) {
      const slots = tool.getPaletteSlots();
      const action = resolvePick({
        mode: tool.paletteSlotMode,
        slots,
        // The shell normalized the target against slots it read earlier: check it again
        target: normalizeTarget(slots, target ?? null, false),
        dye,
        random,
      });
      switch (action.kind) {
        case 'place':
          routed(() => tool.placeDyeAt(action.index, dye));
          consumed = true;
          break;
        case 'remove':
          routed(() => tool.removeDyeAt(action.index));
          consumed = false;
          break;
        case 'add':
          consumed = addDyeToTool(dye);
          break;
        case 'none':
          consumed = false;
          break;
      }
    } else {
      consumed = addDyeToTool(dye);
    }
    syncPaletteSlots();

    if (!consumed) return;
    // Record only accepted palette picks. Untargeted removal and a full
    // Comparison are handled above. Custom colors use a separate event.
    if (layoutElement) {
      const recent = layoutElement.recentDyes ?? [];
      layoutElement.recentDyes = [dye, ...recent.filter((d) => d.id !== dye.id)].slice(0, 5);
    }
    if (random) {
      ToastService.info(
        LanguageService.tInterpolate('colorPalette.randomDyeSelected', {
          name: localizedDyeName(dye),
        })
      );
    } else if (typeof dye.stainID === 'number') {
      TelemetryService.trackDyePick(dye.stainID, 'drawer');
    }
  }) as EventListener);

  // Listen for clear all dyes request from the Color Palette drawer
  layoutElement.addEventListener('clear-all-dyes', (() => {
    logger.debug('[V4 Layout] Clear all dyes requested');

    // Route clear request to active tool if it has clearDyes or clearSelection method
    if (activeTool && 'clearDyes' in activeTool) {
      const tool = activeTool as BaseComponent & { clearDyes: () => void };
      routed(() => tool.clearDyes());
    } else if (activeTool && 'clearSelection' in activeTool) {
      // Fallback for tools that use clearSelection instead of clearDyes
      const tool = activeTool as BaseComponent & { clearSelection: () => void };
      routed(() => tool.clearSelection());
    } else {
      logger.debug(
        `[V4 Layout] Tool ${RouterService.getCurrentToolId()} does not support clearing dyes`
      );
    }
    syncPaletteSlots();
  }) as EventListener);

  // Listen for custom color selections from the Color Palette drawer
  layoutElement.addEventListener('custom-color-selected', ((
    e: CustomEvent<{ hex: string; target?: number | null }>
  ) => {
    const { hex, target } = e.detail;
    logger.debug(`[V4 Layout] Custom color selected: ${hex}`);

    const tool = activeTool;
    const slotIndex = isPaletteSlotHost(tool)
      ? normalizeTarget(tool.getPaletteSlots(), target ?? null, false)
      : null;
    if (isPaletteSlotHost(tool) && slotIndex !== null) {
      routed(() => tool.placeDyeAt(slotIndex, makeCustomDye(hex)));
    } else if (activeTool && 'selectCustomColor' in activeTool) {
      // Route custom color to active tool if it has selectCustomColor method
      const custom = activeTool as BaseComponent & { selectCustomColor: (hex: string) => void };
      routed(() => custom.selectCustomColor(hex));
    } else {
      logger.debug(
        `[V4 Layout] Tool ${RouterService.getCurrentToolId()} does not support custom color selection`
      );
    }
    syncPaletteSlots();
  }) as EventListener);

  // The shell's target moved (a slot tap, the strip, or a pick used it up):
  // the tool draws the accent border on that slot
  layoutElement.addEventListener('palette-target-change', ((
    e: CustomEvent<{ index: number | null }>
  ) => {
    if (isPaletteSlotHost(activeTool)) {
      activeTool.setPaletteTarget(e.detail.index);
    }
  }) as EventListener);

  // The tool's slots changed. Outside a routed pick (its own Remove button, a
  // share-link load) the target may point at the wrong slot now, so drop it.
  layoutElement.addEventListener(PALETTE_SLOTS_CHANGED, () => {
    if (!routingPick) {
      layoutElement?.clearPaletteTarget();
    }
    syncPaletteSlots();
  });

  // Listen for "What's New" (changelog) button click from header
  layoutElement.addEventListener('changelog-click', (() => {
    logger.debug('[V4 Layout] Changelog button clicked');
    void showChangelogModal();
  }) as EventListener);

  // Listen for theme button click from header
  layoutElement.addEventListener('theme-click', (() => {
    logger.debug('[V4 Layout] Theme button clicked');
    showThemeModal();
  }) as EventListener);

  // Listen for about button click from header
  layoutElement.addEventListener('about-click', (() => {
    logger.debug('[V4 Layout] About button clicked');
    showAboutModal();
  }) as EventListener);

  // Listen for the advanced-options gear click from header. The panel
  // dispatches its data events (settings-reset, clear-all-dyes, ...) on
  // layoutElement so the listeners below keep working unchanged.
  layoutElement.addEventListener('advanced-click', (() => {
    logger.debug('[V4 Layout] Advanced options button clicked');
    showAdvancedOptionsPanel(layoutElement ?? undefined);
  }) as EventListener);

  // Listen for language button click from header
  layoutElement.addEventListener('language-click', (() => {
    logger.debug('[V4 Layout] Language button clicked');
    showLanguageModal();
  }) as EventListener);

  // Initialize modal container for v4 layout
  // Create modal root if it doesn't exist
  let modalRoot = document.getElementById('modal-root');
  if (!modalRoot) {
    modalRoot = document.createElement('div');
    modalRoot.id = 'modal-root';
    document.body.appendChild(modalRoot);
  }
  modalContainer = new ModalContainer(modalRoot);
  modalContainer.init();

  // Initialize toast container for v4 layout
  // Create toast root if it doesn't exist
  let toastRoot = document.getElementById('toast-root');
  if (!toastRoot) {
    toastRoot = document.createElement('div');
    toastRoot.id = 'toast-root';
    document.body.appendChild(toastRoot);
  }
  toastContainer = new ToastContainer(toastRoot);
  toastContainer.init();

  // Subscribe to route changes (browser back/forward)
  RouterService.subscribe((state) => {
    logger.info(`[V4 Layout] Route changed to: ${state.toolId}`);
    if (layoutElement) {
      // Navigation can replace the panel entry with a detail in the same tool
      // (e.g. a duplicate preset). No tool change will close Options there,
      // and the next Back must reach the list, not just dismiss the panel.
      if (panelEntry && !history.state?.mobilePanel) {
        panelEntry = undefined;
        if (layoutElement.activeTool === state.toolId) layoutElement.dismissMobilePanel();
      }
      layoutElement.setAttribute('active-tool', state.toolId);
    }
    // BUG-005: a same-tool popstate (Back from a preset detail to the
    // preset list, or Back across a same-tool `navigateTo` like Harmony's
    // "Inspect Dye in → Harmony") must not remount the active tool — that
    // would lose its tab/search/scroll state for a transition the tool
    // itself already handles. But we still want every OTHER subscriber
    // (e.g. harmony-tool's own popstate handler re-reading `?dye=`) to see
    // the notification, so the skip lives here rather than in
    // RouterService — see RouteState.sameTool.
    if (state.sameTool) {
      return;
    }
    void loadToolContent(state.toolId);
  });

  // Subscribe to language changes for re-rendering
  // Held for the app's lifetime — the shell is never torn down (destroyV4Layout
  // was removed as dead code, 2026-08-16), so no unsubscribe handle is kept.
  LanguageService.subscribe(() => {
    logger.info('[V4 Layout] Language changed, tool may need refresh');
    // Route titles are locale keys, so the tab title is stale until re-read.
    RouterService.refreshDocumentTitle();
    // Slot labels are locale strings too. Every getPaletteSlots() reads
    // LanguageService at call time, and listeners run only after the new
    // locale is committed, so this needs no wait for the tool's own re-render.
    syncPaletteSlots();
  });

  // Wait for V4LayoutShell to complete its initial Lit render
  // This ensures the shadow DOM is available before we query for content container
  await layoutElement.updateComplete;

  // A reload keeps the history entry but does not fire popstate. Wait for
  // the shell to apply its initial tool and mobile layout before restoring.
  restorePanelFromHistory(layoutElement);

  // Shared rules for every tool's card grid and empty state. Injected once
  // into the shell's shadow root — tool containers only carry the class.
  //
  // This injection is load-bearing, not a convenience: tools render INSIDE
  // V4LayoutShell's shadow DOM, so nothing in styles/globals.css or
  // styles/v4-layout.css reaches them. A rule that must apply to tool content
  // belongs in styles/tool-content.css (loaded here AND page-side) or in an
  // inline style; putting it only in a page stylesheet is a silent no-op
  // (that is how the Harmony empty state ended up drawing its 62px glyph at
  // 437px — the sizing rule never applied).
  if (
    layoutElement.shadowRoot &&
    !layoutElement.shadowRoot.querySelector('#v5-results-grid-style')
  ) {
    const gridStyle = document.createElement('style');
    gridStyle.id = 'v5-results-grid-style';
    gridStyle.textContent = `
      ${toolContentCss}

      /* Results grid — Q4 decision: three cards per row on desktop, two on
         mobile. Flex rather than fixed grid tracks so a partial final row
         centres with the rest; with grid tracks the leftovers hugged the
         left edge while the block itself looked centred. The max-width is
         the 3-up row (3 x 320 + 2 x 12), so wide viewports never reach 4-up. */
      .v5-results-grid {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        align-content: flex-start;
        gap: 12px;
        width: 100%;
        max-width: 984px;
        margin-inline: auto;
      }
      .v5-results-grid > * {
        flex: 0 1 320px;
        max-width: 320px;
        min-width: 0;
      }
      @media (max-width: 768px) {
        .v5-results-grid {
          gap: 8px;
          max-width: none;
        }
        .v5-results-grid > * {
          flex: 1 1 calc(50% - 4px);
          max-width: calc(50% - 4px);
        }
      }

      /* Empty state — one treatment everywhere: the tool glyph dimmed inside
         a shaded, dashed box with the instruction below it. Modelled on the
         Accessibility Checker / Dye Comparison states, which were the two
         that already looked right because they styled themselves inline. */
      .v5-empty-state,
      .empty-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        box-sizing: border-box;
        padding: 60px 40px;
        margin-inline: auto;
        width: 100%;
        max-width: 520px;
        border-radius: 12px;
        border: 1px dashed var(--theme-border, rgba(255, 255, 255, 0.15));
        background: var(--theme-empty-state-background, rgba(0, 0, 0, 0.2));
        color: var(--theme-text-muted);
      }
      .v5-empty-state-icon,
      .empty-state-icon {
        width: 150px;
        height: 150px;
        max-width: 60%;
        margin: 0 0 20px;
        opacity: 0.4;
        color: var(--theme-text-muted);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .v5-empty-state-icon svg,
      .empty-state-icon svg {
        width: 100%;
        height: 100%;
        display: block;
      }
      .v5-empty-state-title,
      .empty-state-title {
        font-size: 1.125rem;
        font-weight: 600;
        color: var(--theme-text);
        margin: 0 0 8px;
      }
      .v5-empty-state-text,
      .empty-state-description {
        font-size: 1rem;
        line-height: 1.5;
        color: var(--theme-text-muted);
        max-width: 400px;
        margin: 0;
      }
      .empty-state-action {
        margin-top: 20px;
      }
    `;
    layoutElement.shadowRoot.appendChild(gridStyle);
  }

  // Telemetry: capture the boot entry BEFORE the first loadToolContent (spec §1).
  mountedToolId = null;
  bootEntry = isShareBoot(initialTool) ? 'share' : 'initial';

  // Load initial tool
  await loadToolContent(initialTool);

  logger.info('[V4 Layout] Initialized successfully');
}

/**
 * Get the content container inside V4LayoutShell's shadow DOM
 */
function getContentContainer(): HTMLElement | null {
  if (!layoutElement) return null;

  // V4LayoutShell uses shadow DOM, so we need to query inside it
  const shadowRoot = layoutElement.shadowRoot;
  if (!shadowRoot) {
    logger.warn('[V4 Layout] No shadow root found on layout element');
    return null;
  }

  // The content scroll container
  const contentScroll = shadowRoot.querySelector('.v4-layout-content-scroll');
  return contentScroll as HTMLElement | null;
}

/**
 * Localized display name for a tool, for user-facing copy that names it.
 * Falls back to the raw id if the route table has no entry (unreachable for a
 * real `ToolId`, but `loadToolContent` must not throw on one).
 */
function toolDisplayName(toolId: ToolId): string {
  const route = RouterService.getRouteForTool(toolId);
  return route ? LanguageService.t(route.titleKey) : toolId;
}

/**
 * Telemetry: did the app boot from a share link? ShareService's `v=` marker
 * (every generated share URL carries it) or a deep link into one preset
 * (`/presets/<id>`, path-based). Preserved params (`?dye=`, `?dc=`, `?ui=`),
 * in-app hand-offs (`?add=`) and reloads of those are NOT shares.
 */
function isShareBoot(toolId: ToolId): boolean {
  return ShareService.isShareUrl() || (toolId === 'presets' && RouterService.getSubPath() !== null);
}

/**
 * Telemetry: a tool load completed. A fresh view starts the dwell clock and
 * emits tool_view; a remount of the tool already showing (Welcome modal's
 * "Get started" re-navigates to the default tool, Presets pushes history
 * entries within itself) records nothing and keeps the clock running.
 */
function completeToolLoad(toolId: ToolId, entry: ToolEntry, remount: boolean): void {
  mountedToolId = toolId;
  if (remount) return;
  TelemetryService.startTool(toolId, entry);
  TelemetryService.track('tool_view', { tool: toolId, entry });
}

/**
 * Load tool content into the V4 layout content area
 */
async function loadToolContent(toolId: ToolId): Promise<void> {
  // BUG-040: rapid navigation overlaps invocations across the dynamic-import
  // awaits; only the latest sequence may instantiate its tool
  const seq = ++navigationSeq;
  const superseded = (): boolean => seq !== navigationSeq;

  // Telemetry: resolve the entry NOW, before the first await — a superseded or
  // failed boot load must not leak 'initial'/'share' onto the next navigation
  const remount = mountedToolId === toolId;
  const entry: ToolEntry = bootEntry ?? 'nav';
  bootEntry = null;

  // BUG-078: a tutorial prompt scheduled by the previous tool must not fire
  // over this one
  if (tutorialPromptTimer !== null) {
    clearTimeout(tutorialPromptTimer);
    tutorialPromptTimer = null;
  }

  const contentContainer = getContentContainer();

  if (!contentContainer) {
    logger.error('[V4 Layout] Content container not found');
    return;
  }

  // Telemetry: close the dwell window of whatever was showing (no-op if nothing
  // was); a remount of the same tool keeps its window open
  if (!remount) {
    TelemetryService.endTool();
    mountedToolId = null;
  }

  // Cleanup previous tool
  if (activeTool) {
    activeTool.destroy();
    activeTool = null;
  }
  // No tool, no slots: covers the paths below that mount nothing on the contract
  syncPaletteSlots();

  // Clear existing content
  clearContainer(contentContainer);

  // Show loading state
  contentContainer.innerHTML = `
    <div class="flex items-center justify-center h-64">
      <div class="text-center">
        <div class="inline-block w-8 h-8 border-2 border-t-transparent rounded-full animate-spin mb-3" style="border-color: var(--theme-primary); border-top-color: transparent;"></div>
        <p style="color: var(--theme-text-muted);">${LanguageService.tInterpolate(
          'common.loadingTool',
          { tool: toolDisplayName(toolId) }
        )}</p>
      </div>
    </div>
  `;

  // Create panel containers for tool
  // V4 tools need left/right panel containers, even though ConfigSidebar is separate
  const toolContainer = document.createElement('div');
  toolContainer.className = 'v4-tool-container';
  toolContainer.style.cssText = 'display: flex; flex-direction: column; min-height: 100%;';

  // For V4, the left panel content goes into ConfigSidebar (handled separately)
  // Tools render their main content directly
  const mainPanel = document.createElement('div');
  mainPanel.className = 'v4-tool-main';
  // The shell owns scrolling at the content edge, outside its padding.
  mainPanel.style.cssText = 'flex: 1;';
  toolContainer.appendChild(mainPanel);

  // Load tool-specific content
  try {
    switch (toolId) {
      case 'harmony': {
        const { HarmonyTool } = await import('@components/harmony-tool');
        if (superseded()) return; // BUG-040: a newer navigation took over
        // In V4, tools render into the main content area
        // The ConfigSidebar handles configuration controls separately
        activeTool = new HarmonyTool(toolContainer, {
          leftPanel: mainPanel, // Tool will use this for non-config content
          rightPanel: mainPanel,
          drawerContent: null, // V4 doesn't use drawer
        });
        activeTool.init();
        logger.info('[V4 Layout] Harmony tool loaded');
        break;
      }
      case 'extractor': {
        const { ExtractorTool } = await import('@components/extractor-tool');
        if (superseded()) return; // BUG-040: a newer navigation took over
        activeTool = new ExtractorTool(toolContainer, {
          leftPanel: mainPanel,
          rightPanel: mainPanel,
          drawerContent: null,
        });
        activeTool.init();
        logger.info('[V4 Layout] Extractor tool loaded');
        break;
      }
      case 'accessibility': {
        const { AccessibilityTool } = await import('@components/accessibility-tool');
        if (superseded()) return; // BUG-040: a newer navigation took over
        activeTool = new AccessibilityTool(toolContainer, {
          leftPanel: mainPanel,
          rightPanel: mainPanel,
          drawerContent: null,
        });
        activeTool.init();
        logger.info('[V4 Layout] Accessibility tool loaded');
        break;
      }
      case 'comparison': {
        const { ComparisonTool } = await import('@components/comparison-tool');
        if (superseded()) return; // BUG-040: a newer navigation took over
        activeTool = new ComparisonTool(toolContainer, {
          leftPanel: mainPanel,
          rightPanel: mainPanel,
          drawerContent: null,
        });
        activeTool.init();
        logger.info('[V4 Layout] Comparison tool loaded');
        break;
      }
      case 'gradient': {
        const { GradientTool } = await import('@components/gradient-tool');
        if (superseded()) return; // BUG-040: a newer navigation took over
        activeTool = new GradientTool(toolContainer, {
          leftPanel: mainPanel,
          rightPanel: mainPanel,
          drawerContent: null,
        });
        activeTool.init();
        logger.info('[V4 Layout] Gradient Builder loaded');
        break;
      }
      case 'mixer': {
        const { MixerTool } = await import('@components/mixer-tool');
        if (superseded()) return; // BUG-040: a newer navigation took over
        activeTool = new MixerTool(toolContainer, {
          leftPanel: mainPanel,
          rightPanel: mainPanel,
          drawerContent: null,
        });
        activeTool.init();
        logger.info('[V4 Layout] Dye Mixer loaded');
        break;
      }
      case 'presets': {
        // Load v4 Lit-based preset tool
        await import('./v4/preset-tool');
        if (superseded()) return; // BUG-040
        clearContainer(contentContainer);
        const presetTool = document.createElement('v4-preset-tool');
        contentContainer.appendChild(presetTool);
        logger.info('[V4 Layout] Presets tool loaded (v4)');
        completeToolLoad(toolId, entry, remount);
        return; // Early return since we handled the container directly
      }
      case 'budget': {
        const { BudgetTool } = await import('@components/budget-tool');
        if (superseded()) return; // BUG-040: a newer navigation took over
        activeTool = new BudgetTool(toolContainer, {
          leftPanel: mainPanel,
          rightPanel: mainPanel,
          drawerContent: null,
        });
        activeTool.init();
        logger.info('[V4 Layout] Budget tool loaded');
        break;
      }
      case 'glamour': {
        const { GlamourTool } = await import('@components/glamour-tool');
        if (superseded()) return; // BUG-040: a newer navigation took over
        activeTool = new GlamourTool(toolContainer);
        activeTool.init();
        logger.info('[V4 Layout] Glamour Reader loaded');
        break;
      }
      case 'swatch': {
        const { SwatchTool } = await import('@components/swatch-tool');
        if (superseded()) return; // BUG-040: a newer navigation took over
        activeTool = new SwatchTool(toolContainer, {
          leftPanel: mainPanel,
          rightPanel: mainPanel,
          drawerContent: null,
        });
        activeTool.init();
        logger.info('[V4 Layout] Swatch Matcher loaded');
        break;
      }
      default:
        renderPlaceholder(contentContainer, toolId);
        return;
    }

    // Clear loading and append tool container
    clearContainer(contentContainer);
    contentContainer.appendChild(toolContainer);
    syncPaletteSlots();
    completeToolLoad(toolId, entry, remount);

    // Check if we should prompt for tutorial on first visit to this tool
    const tutorialTool = TOOL_TO_TUTORIAL[toolId];
    if (tutorialTool) {
      promptTutorialIfFirstVisit(tutorialTool);
    }
  } catch (error) {
    logger.error(`[V4 Layout] Failed to load ${toolId}:`, error);
    // BUG-065: the success path checks `superseded()` after every await, but
    // this catch did not — so a lazy import that rejected LATE (a chunk 404 on
    // a stale deploy, say) tore down whatever tool the user had since navigated
    // to: it blanked the container, nulled `mountedToolId` and ended the newer
    // tool's telemetry view. A load that no longer owns the screen must fail
    // silently, exactly as the success path returns silently.
    if (superseded()) return;
    // Telemetry: nothing is showing — a failed remount ends the view it kept open
    mountedToolId = null;
    TelemetryService.endTool();
    contentContainer.innerHTML = `
      <div class="flex flex-col items-center justify-center text-center" style="min-height: 400px; padding: 3rem 2rem;">
        <svg style="width: 150px; height: 150px; opacity: 0.25; margin-bottom: 1.5rem; color: var(--theme-text);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <p style="font-size: 1.25rem; font-weight: 600; margin-bottom: 0.5rem; color: var(--theme-text);">${LanguageService.t('errors.toolLoadFailed')}</p>
        <p style="font-size: 1rem; opacity: 0.7; color: var(--theme-text);">${LanguageService.t('errors.tryAgainOrRefresh')}</p>
      </div>
    `;
  }
}

/**
 * Render placeholder for unknown tools
 */
function renderPlaceholder(container: HTMLElement, toolId: string): void {
  container.innerHTML = `
    <div class="flex flex-col items-center justify-center text-center" style="min-height: 400px; padding: 3rem 2rem;">
      <svg style="width: 150px; height: 150px; opacity: 0.25; margin-bottom: 1.5rem; color: var(--theme-text);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
      </svg>
      <p style="font-size: 1.25rem; font-weight: 600; margin-bottom: 0.5rem; color: var(--theme-text);">${LanguageService.tInterpolate('common.comingSoonTool', { tool: toolId })}</p>
      <p style="font-size: 1rem; opacity: 0.7; color: var(--theme-text);">${LanguageService.t('common.comingSoon')}</p>
    </div>
  `;
}
