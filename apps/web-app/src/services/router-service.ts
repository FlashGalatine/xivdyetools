/**
 * XIV Dye Tools v3.0.0 - Router Service
 *
 * Lightweight History API router for the v3 two-panel layout.
 * Provides clean URLs, browser back/forward support, and deep linking.
 *
 * @module services/router-service
 */

import { logger } from '@shared/logger';
import { APP_NAME } from '@shared/constants';
import { LanguageService } from './language-service';

// ============================================================================
// Types
// ============================================================================

/**
 * V4 Tool IDs
 * Changes from v3:
 * - 'matcher' → 'extractor' (Palette Extractor)
 * - 'mixer' → 'gradient' (Gradient Builder - old mixer functionality)
 * - 'character' → 'swatch' (Swatch Matcher)
 * - NEW: 'mixer' (Dye Mixer - completely new tool)
 */
export type ToolId =
  | 'harmony'
  | 'extractor' // Was 'matcher' in v3
  | 'accessibility'
  | 'comparison'
  | 'gradient' // Was 'mixer' in v3 (Gradient Builder)
  | 'presets'
  | 'budget'
  | 'swatch' // Was 'character' in v3
  | 'mixer' // NEW - Dye Mixer tool
  | 'glamour'; // Glamour Reader, the tenth tool (2026-09-27)

export interface RouteDefinition {
  id: ToolId;
  path: string;
  /**
   * Locale key for the route's display title (HC-SYS-006). The tool
   * namespaces predate the v4 id rename, so two ids do not match their key:
   * `extractor` → `tools.matcher.*` and `swatch` → `tools.character.*`.
   */
  titleKey: string;
}

export interface RouteState {
  toolId: ToolId;
  params: URLSearchParams;
  /**
   * Set only by a popstate whose resolved tool equals the already-mounted
   * tool; the layout uses it to skip a remount, other subscribers should
   * still re-read the URL (e.g. a same-tool `?dye=` change on Back/Forward).
   * `undefined`/`false` on every other notification (navigateTo, replaceRoute,
   * or a cross-tool popstate).
   */
  sameTool?: boolean;
}

type RouteChangeListener = (state: RouteState) => void;

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_TOOL: ToolId = 'harmony';

/**
 * V4 Route definitions mapping tool IDs to URL paths
 * Updated tool names and paths for v4 UI migration
 */
export const ROUTES: RouteDefinition[] = [
  { id: 'harmony', path: '/harmony', titleKey: 'tools.harmony.title' },
  { id: 'extractor', path: '/extractor', titleKey: 'tools.matcher.title' },
  { id: 'accessibility', path: '/accessibility', titleKey: 'tools.accessibility.title' },
  { id: 'comparison', path: '/comparison', titleKey: 'tools.comparison.title' },
  { id: 'gradient', path: '/gradient', titleKey: 'tools.gradient.title' },
  { id: 'presets', path: '/presets', titleKey: 'tools.presets.title' },
  { id: 'budget', path: '/budget', titleKey: 'tools.budget.title' },
  { id: 'swatch', path: '/swatch', titleKey: 'tools.character.title' },
  { id: 'mixer', path: '/mixer', titleKey: 'tools.mixer.title' }, // NEW tool
  { id: 'glamour', path: '/glamour', titleKey: 'tools.glamour.title' },
];

/**
 * Legacy route redirects for backward compatibility
 * Maps old v3 paths to new v4 tool IDs
 * Note: /mixer is NOT redirected - it's now a new tool
 */
const LEGACY_ROUTE_REDIRECTS: Record<string, ToolId> = {
  '/matcher': 'extractor',
  '/character': 'swatch',
  // /mixer stays at /mixer but is now the NEW Dye Mixer
  // Old mixer functionality moved to /gradient
};

/**
 * Query parameters to preserve across navigation
 * - dc: Data Center selection
 * - dye: Selected dye
 * - ui: UI preference (e.g., compact mode)
 */
const PRESERVED_PARAMS = ['dc', 'dye', 'ui'];

// ============================================================================
// Router Service
// ============================================================================

/**
 * Router service for History API navigation
 *
 * Usage:
 * ```typescript
 * // Initialize on app load
 * RouterService.initialize();
 *
 * // Navigate to a tool
 * RouterService.navigateTo('matcher');
 *
 * // Navigate with preserved params. Dye params carry a stainID, never a name —
 * // the receivers resolve them through ShareService (BUG-018).
 * RouterService.navigateTo('harmony', { dye: '2' });
 *
 * // Subscribe to route changes
 * RouterService.subscribe((state) => {
 *   loadTool(state.toolId);
 * });
 *
 * // Get current route
 * const { toolId, params } = RouterService.getCurrentRoute();
 * ```
 */
export class RouterService {
  private static listeners: Set<RouteChangeListener> = new Set();
  private static initialized = false;
  private static dismissOverlay?: (event: PopStateEvent) => boolean;
  private static currentToolId: ToolId = DEFAULT_TOOL;

  /**
   * Initialize the router service
   * Sets up popstate listener and handles initial route
   */
  static initialize(dismissOverlay?: (event: PopStateEvent) => boolean): void {
    if (dismissOverlay) this.dismissOverlay = dismissOverlay;
    if (this.initialized) return;

    // Set initialized FIRST to prevent recursion when handleInitialRoute calls replaceRoute
    this.initialized = true;

    // Listen for browser back/forward
    window.addEventListener('popstate', this.handlePopState);

    // Handle initial route
    this.handleInitialRoute();

    logger.info(`[RouterService] Initialized at route: ${this.currentToolId}`);
  }

  /**
   * The router's own default tool. Consumers that need "somewhere deliberate"
   * to land (Welcome's Get started, the tour prompt) call this instead of
   * naming a tool — the default lives here and only here.
   */
  static getDefaultTool(): ToolId {
    return DEFAULT_TOOL;
  }

  /**
   * Navigate to a tool
   * @param toolId - The tool to navigate to
   * @param additionalParams - Additional query parameters to add
   * @param options.subPath - An optional single route segment under the tool path
   */
  static navigateTo(
    toolId: ToolId,
    additionalParams?: Record<string, string>,
    options?: { subPath?: string }
  ): void {
    if (!this.initialized) this.initialize();

    // Build the new URL
    const route = this.getRouteForTool(toolId);
    if (!route) {
      logger.warn(`[RouterService] Unknown tool ID: ${toolId}`);
      return;
    }

    // Preserve existing params and add new ones
    const currentParams = new URLSearchParams(window.location.search);
    const newParams = new URLSearchParams();

    // Copy preserved params
    PRESERVED_PARAMS.forEach((key) => {
      const value = currentParams.get(key);
      if (value) newParams.set(key, value);
    });

    // Add additional params
    if (additionalParams) {
      Object.entries(additionalParams).forEach(([key, value]) => {
        newParams.set(key, value);
      });
    }

    // Build URL
    const queryString = newParams.toString();
    const path = options?.subPath
      ? `${route.path}/${encodeURIComponent(options.subPath)}`
      : route.path;
    const url = path + (queryString ? `?${queryString}` : '');

    const documentTitle = this.composeDocumentTitle(route);

    // Update browser history
    // Reuse a transient drawer entry when a shortcut navigates directly
    // to another tool. Back still reaches the prior tool.
    if (history.state?.mobilePanel) history.replaceState({ toolId }, documentTitle, url);
    else history.pushState({ toolId }, documentTitle, url);

    // Update document title
    document.title = documentTitle;

    // Update internal state and notify listeners
    this.currentToolId = toolId;
    this.notifyListeners();

    logger.info(`[RouterService] Navigated to: ${url}`);
  }

  /**
   * Replace current route without adding history entry
   * Useful for redirects
   */
  static replaceRoute(toolId: ToolId, additionalParams?: Record<string, string>): void {
    if (!this.initialized) this.initialize();

    const route = this.getRouteForTool(toolId);
    if (!route) return;

    const currentParams = new URLSearchParams(window.location.search);
    const newParams = new URLSearchParams();

    PRESERVED_PARAMS.forEach((key) => {
      const value = currentParams.get(key);
      if (value) newParams.set(key, value);
    });

    if (additionalParams) {
      Object.entries(additionalParams).forEach(([key, value]) => {
        newParams.set(key, value);
      });
    }

    const queryString = newParams.toString();
    const url = route.path + (queryString ? `?${queryString}` : '');

    const documentTitle = this.composeDocumentTitle(route);
    history.replaceState({ toolId }, documentTitle, url);
    document.title = documentTitle;

    this.currentToolId = toolId;
    this.notifyListeners();
  }

  /**
   * Get the current route state
   */
  static getCurrentRoute(): RouteState {
    if (!this.initialized) this.initialize();

    return {
      toolId: this.currentToolId,
      params: new URLSearchParams(window.location.search),
    };
  }

  /**
   * Get the current tool ID
   */
  static getCurrentToolId(): ToolId {
    if (!this.initialized) this.initialize();
    return this.currentToolId;
  }

  /**
   * Subscribe to route changes
   * @returns Unsubscribe function
   */
  static subscribe(listener: RouteChangeListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Re-compose `document.title` for the current route in the active locale.
   *
   * Route titles are locale keys resolved at render time, so a language switch
   * leaves the tab title stale until something re-reads them. The layout's
   * locale subscriber calls this (HC-SYS-006).
   */
  static refreshDocumentTitle(): void {
    const route = this.getRouteForTool(this.currentToolId);
    if (route) {
      document.title = this.composeDocumentTitle(route);
    }
  }

  /**
   * Get route definition for a tool
   */
  static getRouteForTool(toolId: ToolId): RouteDefinition | undefined {
    return ROUTES.find((r) => r.id === toolId);
  }

  /**
   * Get tool ID from a URL path
   * Supports both exact matches (/presets) and nested routes (/presets/:id)
   */
  static getToolFromPath(path: string): ToolId | null {
    // First try exact match
    const exactMatch = ROUTES.find((r) => r.path === path || r.path === `/${path}`);
    if (exactMatch) return exactMatch.id;

    // Try prefix match for nested routes (e.g., /presets/community-xxx)
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const prefixMatch = ROUTES.find((r) => normalizedPath.startsWith(r.path + '/'));
    return prefixMatch?.id ?? null;
  }

  /**
   * Get the sub-path after the tool path
   * e.g., /presets/community-xxx returns "community-xxx"
   */
  static getSubPath(): string | null {
    const path = window.location.pathname;
    const toolId = this.getToolFromPath(path);
    if (!toolId) return null;

    const route = this.getRouteForTool(toolId);
    if (!route) return null;

    // Extract the part after the tool path
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    if (normalizedPath.startsWith(route.path + '/')) {
      return normalizedPath.slice(route.path.length + 1); // +1 for the slash
    }

    return null;
  }

  /**
   * Check if a tool ID is valid
   */
  static isValidToolId(id: string): id is ToolId {
    return ROUTES.some((r) => r.id === id);
  }

  /**
   * Clean up the router service
   * Call this on app unmount
   */
  static destroy(): void {
    window.removeEventListener('popstate', this.handlePopState);
    this.listeners.clear();
    this.dismissOverlay = undefined;
    this.initialized = false;
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /** `"<localized tool title> | <app name>"` for a route. */
  private static composeDocumentTitle(route: RouteDefinition): string {
    return `${LanguageService.t(route.titleKey)} | ${APP_NAME}`;
  }

  private static handlePopState = (event: PopStateEvent): void => {
    // Same-document panel history must not replay the tool's deep link.
    if (this.dismissOverlay?.(event)) {
      event.stopImmediatePropagation();
      return;
    }
    const state = event.state as { toolId?: ToolId } | null;

    const resolvedToolId =
      state?.toolId && this.isValidToolId(state.toolId) ? state.toolId : this.parseCurrentPath();

    // BUG-005: a popstate that resolves to the tool already mounted (Back
    // from a preset detail pushes `{ toolId: 'presets', preset }`; popping
    // again lands on the list's own `{ toolId: 'presets' }` entry) must not
    // trigger v4-layout's loadToolContent — that would remount
    // <v4-preset-tool> and lose its tab/search/scroll for a transition the
    // tool itself already handles (see preset-tool.ts's own popstate
    // listener). But a same-tool popstate can still carry a query-only
    // change a subscriber needs to observe (e.g. Harmony's "Inspect Dye in →
    // Harmony" does a same-tool `navigateTo('harmony', { dye })`, and Back
    // must land harmony-tool back on the prior `?dye=`). So we always
    // notify, and pass `sameTool` so the layout — the one listener that
    // must NOT remount — can skip `loadToolContent` on its own while every
    // other subscriber still re-reads the URL.
    const toolChanged = resolvedToolId !== this.currentToolId;
    this.currentToolId = resolvedToolId;

    // Update title
    const route = this.getRouteForTool(this.currentToolId);
    if (route) {
      document.title = this.composeDocumentTitle(route);
    }

    this.notifyListeners(!toolChanged);
    logger.info(`[RouterService] Popstate: ${this.currentToolId}`);
  };

  private static handleInitialRoute(): void {
    const path = window.location.pathname;

    // V4: Check for legacy route redirects FIRST
    const legacyRedirect = LEGACY_ROUTE_REDIRECTS[path];
    if (legacyRedirect) {
      logger.info(`[RouterService] Redirecting legacy route ${path} -> /${legacyRedirect}`);
      this.replaceRoute(legacyRedirect);
      return;
    }

    const toolId = this.parseCurrentPath();

    // If at root or unknown path, redirect to default tool
    if (path === '/' || path === '' || !this.getToolFromPath(path)) {
      this.replaceRoute(DEFAULT_TOOL);
    } else {
      this.currentToolId = toolId;

      // Update title
      const route = this.getRouteForTool(toolId);
      if (route) {
        document.title = this.composeDocumentTitle(route);
      }
    }
  }

  private static parseCurrentPath(): ToolId {
    const path = window.location.pathname;
    const toolId = this.getToolFromPath(path);
    return toolId ?? DEFAULT_TOOL;
  }

  /**
   * @param sameTool - Forwarded onto the notified `RouteState.sameTool`.
   * Only `handlePopState` passes an explicit value; `navigateTo` and
   * `replaceRoute` omit it, so subscribers see it as `undefined` (falsy)
   * on every non-popstate navigation.
   */
  private static notifyListeners(sameTool?: boolean): void {
    const state = this.getCurrentRoute();
    if (sameTool !== undefined) {
      state.sameTool = sameTool;
    }
    this.listeners.forEach((listener) => {
      try {
        listener(state);
      } catch (error) {
        logger.error('[RouterService] Listener error:', error);
      }
    });
  }
}
