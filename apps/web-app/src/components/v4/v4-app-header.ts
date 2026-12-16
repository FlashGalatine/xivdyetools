/**
 * XIV Dye Tools 5.0 - Console App Bar
 *
 * The 1A console bar: brand on the left, the tool switcher beside it, and the
 * chrome cluster on the right (What's New · About · locale code · theme ·
 * Advanced gear). Sits on the console ground with a hairline bottom border —
 * never the accent wash.
 *
 * The switcher has two shapes, chosen by viewport (Harmony Tool Directions,
 * 2B + 3A, confirmed 16 Aug):
 *
 * - **Desktop (> 768px) — the 3A rail.** Ten 38px chips in the bar, one
 *   click each. The active chip is accent-filled and shows its short name;
 *   the other nine are icon-only (16px glyph, dim ink) until the pointer or
 *   keyboard focus arrives, when the chip widens and the name unrolls inside
 *   it (max-width 0 → 80px, 190ms). Icon-first is what keeps the wordmark in
 *   the bar: the nine-chip rail rested at ~406px, and the tenth tool cost
 *   37px, not 86.
 * - **Mobile (including short landscape phones)** shows the full tool title beside More actions.
 *   The title opens the tool list. Secondary actions share a labelled popup.
 *   The desktop rail and action buttons stay mounted across rotations.
 *
 * @fires tool-select - When a tool is picked from the rail or the title menu ({ toolId })
 * @fires changelog-click / about-click / language-click / theme-click / advanced-click
 *
 * @module components/v4/v4-app-header
 */

import { type PropertyValues, html, css, CSSResultGroup, TemplateResult, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { BaseLitComponent } from './base-lit-component';
import { mobileLayout } from './mobile-layout';
import {
  ICON_CONTEXT_MENU,
  ICON_GLOBE,
  ICON_ABOUT,
  ICON_THEME_SUN,
  ICON_THEME_MOON,
  ICON_SCROLL,
  ICON_SETTINGS,
} from '@shared/ui-icons';
import { TOOL_ICONS } from '@shared/tool-icons';
import { LOGO_SPARKLES } from '@shared/app-logo';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { LanguageService } from '@services/index';
import { ThemeService } from '@services/theme-service';
import type { ToolId } from '@services/router-service';

/** Display order + translation key prefixes (matcher/character are the 4.x key names). */
const TOOL_MENU: Array<{ id: ToolId; translationKey: string }> = [
  { id: 'harmony', translationKey: 'tools.harmony' },
  { id: 'extractor', translationKey: 'tools.matcher' },
  { id: 'accessibility', translationKey: 'tools.accessibility' },
  { id: 'comparison', translationKey: 'tools.comparison' },
  { id: 'gradient', translationKey: 'tools.gradient' },
  { id: 'mixer', translationKey: 'tools.mixer' },
  { id: 'presets', translationKey: 'tools.presets' },
  { id: 'budget', translationKey: 'tools.budget' },
  { id: 'swatch', translationKey: 'tools.character' },
  { id: 'glamour', translationKey: 'tools.glamour' },
];

@customElement('v4-app-header')
export class V4AppHeader extends BaseLitComponent {
  /** Currently active tool (drives the title-menu button). */
  @property({ type: String, attribute: 'active-tool' })
  activeTool: ToolId = 'harmony';

  @property({ type: Boolean })
  mobile = false;

  @state()
  private openMenu: 'tools' | 'actions' | null = null;

  private languageUnsubscribe: (() => void) | null = null;
  private themeUnsubscribe: (() => void) | null = null;

  override connectedCallback(): void {
    super.connectedCallback();
    this.languageUnsubscribe = LanguageService.subscribe(() => this.requestUpdate());
    this.themeUnsubscribe = ThemeService.subscribe(() => this.requestUpdate());
    document.addEventListener('keydown', this.handleKeydown);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.languageUnsubscribe?.();
    this.languageUnsubscribe = null;
    this.themeUnsubscribe?.();
    this.themeUnsubscribe = null;
    document.removeEventListener('keydown', this.handleKeydown);
  }

  static override styles: CSSResultGroup = [
    BaseLitComponent.baseStyles,
    css`
      :host {
        display: block;
        height: var(--v4-header-height, 54px);
      }

      .v4-app-header {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        height: 100%;
        padding: 0 16px;
        background-color: var(--theme-background, #0b0b0c);
        color: var(--theme-text, #ececee);
        border-bottom: 1px solid var(--theme-border, rgba(255, 255, 255, 0.12));
      }

      /* Brand + tool menu */
      .v4-header-left {
        display: flex;
        align-items: center;
        gap: 14px;
        flex: 1;
        min-width: 0;
      }

      .v4-header-logo {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
      }

      .v4-header-logo-icon {
        width: 26px;
        height: 26px;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .v4-header-logo-icon svg {
        width: 100%;
        height: 100%;
      }

      .v4-header-logo-text {
        font-family: var(--font-display);
        font-weight: 700;
        font-size: 15px;
        white-space: nowrap;
        user-select: none;
      }

      /* ---- 3A desktop rail: ten icon-first chips ----------------------- */
      .tool-rail {
        /* Desktop only — the media query below turns it on */
        display: none;
        flex: 1;
        min-width: 0;
        align-items: center;
        gap: 3px;
        overflow: hidden;
      }

      .rail-chip {
        flex: 0 0 auto;
        display: flex;
        align-items: center;
        height: 38px;
        padding: 0 9px;
        border-radius: 9px;
        cursor: pointer;
        font-family: inherit;
        background: transparent;
        border: 1px solid transparent;
        color: var(--theme-text-muted, #9c9ca2);
        /* Inactive glyphs keep their accent chip in the accent-text tint */
        --glyph-accent: var(--v4-accent-hover, #ff6257);
        transition:
          background-color var(--v4-transition-fast, 150ms),
          border-color var(--v4-transition-fast, 150ms),
          color var(--v4-transition-fast, 150ms);
      }

      .rail-chip:hover {
        border-color: rgba(var(--v4-accent-rgb, 234, 65, 51), 0.45);
      }

      .rail-chip:focus-visible {
        outline: 2px solid var(--theme-primary, #ea4133);
        outline-offset: 2px;
      }

      .rail-chip.active {
        background: var(--theme-primary, #ea4133);
        border-color: var(--theme-primary, #ea4133);
        color: var(--theme-text-header, #0a0a0a);
        /* On the accent fill the glyph's chip goes to the on-accent ink */
        --glyph-accent: var(--theme-text-header, #0a0a0a);
      }

      .rail-chip .glyph {
        display: block;
        width: 16px;
        height: 16px;
        flex-shrink: 0;
      }

      .rail-chip .glyph svg {
        width: 100%;
        height: 100%;
      }

      /* The name lives in the chip and is clipped shut at rest; hover, focus
         or being the active tool unrolls it (the chips to its right slide). */
      .rail-label {
        max-width: 0;
        margin-left: 0;
        overflow: hidden;
        white-space: nowrap;
        font-family: var(--font-display);
        font-weight: 600;
        font-size: 12px;
        line-height: 1;
        transition:
          max-width 190ms cubic-bezier(0.2, 0.7, 0.2, 1),
          margin-left 190ms cubic-bezier(0.2, 0.7, 0.2, 1);
      }

      .rail-chip.active .rail-label,
      .rail-chip:hover .rail-label,
      .rail-chip:focus-visible .rail-label {
        max-width: 80px;
        margin-left: 6px;
      }

      /* ---- 2B title-menu (mobile) -------------------------------------- */
      .tool-menu-wrap {
        min-width: 0;
      }

      .tool-menu-btn {
        display: flex;
        align-items: center;
        gap: 9px;
        height: 36px;
        padding: 0 12px;
        border-radius: 9px;
        cursor: pointer;
        font-family: inherit;
        background: var(--theme-background-secondary, rgba(255, 255, 255, 0.06));
        border: 1px solid var(--theme-border, rgba(255, 255, 255, 0.12));
        color: inherit;
        min-width: 0;
        max-width: 100%;
      }

      .tool-menu-btn:hover {
        border-color: var(--theme-primary, #ea4133);
      }

      .tool-menu-btn:focus-visible {
        outline: 2px solid var(--theme-primary, #ea4133);
        outline-offset: 2px;
      }

      .tool-menu-btn .glyph {
        display: block;
        width: 18px;
        height: 18px;
        flex-shrink: 0;
        color: var(--theme-primary, #ea4133);
      }

      .tool-menu-btn .glyph svg {
        width: 100%;
        height: 100%;
      }

      .tool-menu-btn .label {
        font-family: var(--font-display);
        font-weight: 600;
        font-size: 13.5px;
        color: var(--theme-text, #ececee);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        min-width: 0;
      }

      .tool-menu-btn .caret {
        font-size: 9px;
        color: var(--theme-text-muted, #9c9ca2);
        flex-shrink: 0;
      }

      /* Backdrop closes the menu */
      .tool-menu-backdrop {
        position: fixed;
        inset: var(--v4-header-height, 54px) 0 0;
        z-index: 101;
        background: transparent;
        border: none;
        padding: 0;
        cursor: default;
      }

      .header-actions,
      .tool-menu {
        position: absolute;
        top: 100%;
        z-index: 102;
        max-height: calc(100dvh - var(--v4-header-height, 54px) - 12px);
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 8px;
        border-radius: 14px;
        background: var(--theme-background-secondary, #141416);
        border: 1px solid var(--theme-border, rgba(255, 255, 255, 0.12));
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
        gap: 4px;
      }

      .tool-menu {
        display: grid;
        left: clamp(10px, calc(100% - 470px), 46px);
        width: min(460px, calc(100% - 20px));
        grid-template-columns: repeat(auto-fit, minmax(min(206px, 100%), 1fr));
      }

      .tool-menu-item {
        display: flex;
        align-items: center;
        gap: 9px;
        min-height: 44px;
        padding: 8px 10px;
        border-radius: 9px;
        cursor: pointer;
        font-family: inherit;
        text-align: left;
        background: transparent;
        border: 1px solid transparent;
        color: inherit;
        min-width: 0;
      }

      .tool-menu-item:hover,
      .tool-menu-item:focus-visible {
        border-color: var(--theme-primary, #ea4133);
        outline: none;
      }

      .tool-menu-item.active {
        background: var(--theme-card-background, rgba(255, 255, 255, 0.05));
        border-color: var(--theme-primary, #ea4133);
      }

      .tool-menu-item .glyph {
        display: block;
        width: 18px;
        height: 18px;
        flex-shrink: 0;
        color: var(--theme-primary, #ea4133);
      }

      .tool-menu-item .glyph svg {
        width: 100%;
        height: 100%;
      }

      .tool-menu-item .text {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 1px;
      }

      .tool-menu-item .name {
        font-size: 14px;
        font-weight: 600;
        color: var(--theme-text, #ececee);
        overflow-wrap: anywhere;
      }

      .tool-menu-item .desc {
        font-size: 12px;
        color: var(--theme-text-muted, #9c9ca2);
        overflow-wrap: anywhere;
      }

      /* Right chrome cluster */
      .v4-header-nav {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }

      .v4-header-nav-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        min-width: 32px;
        height: 32px;
        padding: 0 6px;
        border: 1px solid var(--theme-border, rgba(255, 255, 255, 0.12));
        border-radius: 8px;
        background: var(--theme-background-secondary, rgba(255, 255, 255, 0.06));
        color: var(--theme-text-muted, #9c9ca2);
        cursor: pointer;
        transition:
          color var(--v4-transition-fast, 150ms),
          border-color var(--v4-transition-fast, 150ms);
      }

      .v4-header-nav-btn:hover {
        color: var(--theme-text, #ececee);
        border-color: var(--theme-primary, #ea4133);
      }

      .v4-header-nav-btn:focus-visible {
        outline: 2px solid var(--theme-primary, #ea4133);
        outline-offset: 2px;
      }

      .v4-header-nav-btn:active {
        transform: scale(0.95);
      }

      .v4-header-nav-btn svg {
        width: 18px;
        height: 18px;
        stroke: currentColor;
      }

      .lang-code {
        font-family: var(--font-mono);
        font-size: 11px;
        letter-spacing: 0.5px;
      }

      /* Desktop: the 3A rail replaces the title-menu (same breakpoint as the
         layout shell's isMobile, so the switcher and the sidebar agree). */
      @media (min-width: 769px) {
        .tool-rail {
          display: flex;
        }

        .tool-menu-wrap {
          display: none;
        }
      }

      /* Narrow desktop: the wordmark yields so all ten chips (and an open
         name) fit between the logo and the chrome cluster. Ten chips rest at
         ~445px and need ~509px with a hovered label unrolled, so the language
         button drops its globe here too, as mobile does (spec G2), and at
         769px the rail's gaps close by a pixel each — the last 5px an open
         name needs there. */
      @media (min-width: 769px) and (max-width: 919px) {
        .v4-header-logo-text {
          display: none;
        }

        .tool-rail {
          gap: 2px;
        }

        .lang-globe {
          display: none;
        }
      }

      .header-actions-toggle {
        display: none;
      }

      .header-actions {
        display: contents;
      }

      @media ${mobileLayout} {
        .v4-header-logo-text,
        .tool-rail {
          display: none;
        }

        .v4-app-header {
          gap: 8px;
          padding-inline: 10px;
        }

        .v4-header-left {
          gap: 10px;
        }

        .tool-menu-wrap {
          display: block;
          flex: 1;
          max-width: 460px;
        }

        .tool-menu-btn,
        .header-actions-toggle {
          display: flex;
          height: 44px;
          align-items: center;
          justify-content: center;
          background: var(--theme-background-secondary);
          border: 1px solid var(--theme-border);
          border-radius: 9px;
          color: inherit;
          cursor: pointer;
        }

        .tool-menu-btn {
          width: 100%;
          padding-inline: 10px;
          gap: 8px;
          text-align: left;
        }

        .tool-menu-btn .label {
          flex: 1;
          font-size: 14px;
          line-height: 1.2;
          white-space: normal;
          overflow-wrap: anywhere;
        }

        .tool-menu-btn[aria-expanded='true'],
        .header-actions-toggle[aria-expanded='true'],
        .header-actions-toggle:focus-visible {
          border-color: var(--theme-primary);
          color: var(--theme-primary);
        }

        .header-actions-toggle {
          width: 44px;
        }

        .header-actions-toggle svg {
          width: 22px;
          height: 22px;
        }

        .header-actions {
          display: none;
          right: 10px;
          width: min(300px, calc(100% - 20px));
        }

        .header-actions.open {
          display: grid;
        }

        .v4-header-nav-btn {
          justify-content: flex-start;
          gap: 12px;
          padding: 8px 10px;
          height: auto;
          min-height: 44px;
          background: transparent;
          border-color: transparent;
          color: var(--theme-text);
          text-align: left;
          font: inherit;
          font-size: 14px;
        }

        .v4-header-nav-btn::after {
          content: attr(aria-label);
        }

        .v4-header-nav-btn svg {
          flex-shrink: 0;
          color: var(--theme-primary);
        }

        .lang-code {
          order: 1;
          margin-left: auto;
          color: var(--theme-text-muted);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .v4-header-nav-btn,
        .rail-chip,
        .rail-label {
          transition: none;
        }
        .v4-header-nav-btn:active {
          transform: none;
        }
      }
    `,
  ];

  // Consume Escape only when it closed a header popup (BUG-105).
  private handleKeydown = (e: KeyboardEvent): void => {
    if (!this.openMenu) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      this.closeMenu();
      return;
    }

    if (this.openMenu !== 'tools') return;
    const items = Array.from(
      this.renderRoot.querySelectorAll<HTMLButtonElement>('.tool-menu-item')
    );
    const index = items.findIndex((item) => item === this.shadowRoot?.activeElement);
    if (index < 0) return;
    let next: number;
    switch (e.key) {
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = items.length - 1;
        break;
      case 'ArrowDown':
      case 'ArrowRight':
        next = (index + 1) % items.length;
        break;
      case 'ArrowUp':
      case 'ArrowLeft':
        next = (index + items.length - 1) % items.length;
        break;
      default:
        return;
    }
    e.preventDefault();
    items[next].focus();
  };

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    if (changed.has('mobile') || changed.has('activeTool')) this.openMenu = null;
  }

  private async toggleMenu(menu: 'tools' | 'actions'): Promise<void> {
    if (this.openMenu === menu) {
      this.closeMenu();
      return;
    }
    this.openMenu = menu;
    this.emit('header-menu-open');
    await this.updateComplete;
    if (this.openMenu === menu) {
      const first = menu === 'tools' ? '.tool-menu-item' : '.v4-header-nav-btn';
      this.renderRoot.querySelector<HTMLButtonElement>(first)?.focus();
    }
  }

  private closeMenu(): void {
    if (!this.openMenu) return;
    const trigger = this.openMenu === 'tools' ? '.tool-menu-btn' : '.header-actions-toggle';
    this.openMenu = null;
    this.renderRoot.querySelector<HTMLButtonElement>(trigger)?.focus();
  }

  private handleFocusOut(event: FocusEvent): void {
    if (!this.openMenu || !event.relatedTarget) return;
    const scope = this.openMenu === 'tools' ? '.tool-menu-wrap' : '.v4-header-nav';
    if (!this.renderRoot.querySelector(scope)?.contains(event.relatedTarget as Node)) {
      this.openMenu = null;
    }
  }

  private selectTool(toolId: ToolId): void {
    this.closeMenu();
    if (toolId !== this.activeTool) {
      this.emit('tool-select', { toolId });
    }
  }

  private handleChangelogClick(): void {
    this.closeMenu();
    this.emit('changelog-click');
  }

  private handleAboutClick(): void {
    this.closeMenu();
    this.emit('about-click');
  }

  private handleLanguageClick(): void {
    this.closeMenu();
    this.emit('language-click');
  }

  private handleThemeClick(): void {
    this.closeMenu();
    this.emit('theme-click');
  }

  private handleAdvancedClick(): void {
    this.closeMenu();
    this.emit('advanced-click');
  }

  /**
   * 3A desktop rail. Every chip carries its short name in the DOM; CSS clips
   * it shut on the eight inactive chips and unrolls it on hover/focus, so the
   * accessible name (aria-label + title) is always the full tool title.
   */
  private renderToolRail(): TemplateResult {
    return html`
      <nav class="tool-rail" aria-label="${LanguageService.t('aria.toolSelection')}">
        ${TOOL_MENU.map((tool) => {
          const active = tool.id === this.activeTool;
          const fullName = LanguageService.t(`${tool.translationKey}.title`);
          const shortName = LanguageService.t(`${tool.translationKey}.shortName`);
          return html`
            <button
              class="rail-chip ${active ? 'active' : ''}"
              type="button"
              data-tool=${tool.id}
              title=${fullName}
              aria-label=${fullName}
              aria-current=${active ? 'page' : nothing}
              @click=${(): void => this.selectTool(tool.id)}
            >
              <span class="glyph" aria-hidden="true">${unsafeHTML(TOOL_ICONS[tool.id])}</span>
              <span class="rail-label" aria-hidden="true">${shortName}</span>
            </button>
          `;
        })}
      </nav>
    `;
  }

  private renderToolMenu(): TemplateResult {
    return html`
      <div class="tool-menu" role="menu" aria-label="${LanguageService.t('aria.toolSelection')}">
        ${TOOL_MENU.map((tool) => {
          const name = LanguageService.t(`${tool.translationKey}.title`);
          const desc = LanguageService.t(`${tool.translationKey}.description`);
          return html`
            <button
              class="tool-menu-item ${tool.id === this.activeTool ? 'active' : ''}"
              type="button"
              role="menuitem"
              tabindex="-1"
              aria-current=${tool.id === this.activeTool ? 'page' : nothing}
              data-tool=${tool.id}
              title=${desc}
              @click=${(): void => this.selectTool(tool.id)}
            >
              <span class="glyph" aria-hidden="true">${unsafeHTML(TOOL_ICONS[tool.id])}</span>
              <span class="text">
                <span class="name">${name}</span>
                <span class="desc">${desc}</span>
              </span>
            </button>
          `;
        })}
      </div>
    `;
  }

  protected override render(): TemplateResult {
    const activeDef = TOOL_MENU.find((t) => t.id === this.activeTool) ?? TOOL_MENU[0];
    const activeName = LanguageService.t(`${activeDef.translationKey}.title`);
    const localeCode = LanguageService.getCurrentLocale().toUpperCase();
    const themeIcon = ThemeService.isDarkMode() ? ICON_THEME_MOON : ICON_THEME_SUN;

    return html`
      <header class="v4-app-header" role="banner" @focusout=${this.handleFocusOut}>
        ${
          this.openMenu
            ? html`<button
                type="button"
                class="tool-menu-backdrop"
                aria-hidden="true"
                tabindex="-1"
                @click=${this.closeMenu}
              ></button>`
            : nothing
        }
        <div class="v4-header-left">
          <div class="v4-header-logo">
            <span class="v4-header-logo-icon" aria-hidden="true">${unsafeHTML(LOGO_SPARKLES)}</span>
            <span class="v4-header-logo-text">XIV Dye Tools</span>
          </div>

          ${this.renderToolRail()}

          <div class="tool-menu-wrap">
            <button
              class="tool-menu-btn"
              type="button"
              aria-haspopup="menu"
              aria-expanded=${this.openMenu === 'tools'}
              title="${LanguageService.t('aria.toolSelection')}"
              @click=${() => this.toggleMenu('tools')}
            >
              <span class="glyph" aria-hidden="true"
                >${unsafeHTML(TOOL_ICONS[this.activeTool])}</span
              >
              <span class="label">${activeName}</span>
              <span class="caret" aria-hidden="true">▾</span>
            </button>
            ${this.openMenu === 'tools' ? this.renderToolMenu() : nothing}
          </div>
        </div>

        <nav class="v4-header-nav" aria-label="${LanguageService.t('aria.headerNavigation')}">
          <button
            type="button"
            class="header-actions-toggle"
            aria-controls="header-actions"
            aria-label=${LanguageService.t('aria.moreActions')}
            aria-expanded=${this.openMenu === 'actions'}
            @click=${() => this.toggleMenu('actions')}
          >
            ${unsafeHTML(ICON_CONTEXT_MENU)}
          </button>
          <div
            id="header-actions"
            class="header-actions ${this.openMenu === 'actions' ? 'open' : ''}"
          >
            <button
              class="v4-header-nav-btn"
              type="button"
              title="${LanguageService.t('changelog.title')}"
              aria-label="${LanguageService.t('changelog.title')}"
              @click=${this.handleChangelogClick}
            >
              ${unsafeHTML(ICON_SCROLL)}
            </button>

            <button
              class="v4-header-nav-btn"
              type="button"
              title="${LanguageService.t('header.about')}"
              aria-label="${LanguageService.t('header.about')}"
              @click=${this.handleAboutClick}
            >
              ${unsafeHTML(ICON_ABOUT)}
            </button>

            <button
              class="v4-header-nav-btn"
              type="button"
              title="${LanguageService.t('header.language')}"
              aria-label="${LanguageService.t('header.language')}"
              @click=${this.handleLanguageClick}
            >
              <span class="lang-globe" aria-hidden="true">${unsafeHTML(ICON_GLOBE)}</span>
              <span class="lang-code">${localeCode}</span>
            </button>

            <button
              class="v4-header-nav-btn"
              type="button"
              title="${LanguageService.t('header.theme')}"
              aria-label="${LanguageService.t('header.theme')}"
              @click=${this.handleThemeClick}
            >
              ${unsafeHTML(themeIcon)}
            </button>

            <button
              class="v4-header-nav-btn"
              type="button"
              title="${LanguageService.t('config.advancedSettings')}"
              aria-label="${LanguageService.t('config.advancedSettings')}"
              @click=${this.handleAdvancedClick}
            >
              ${unsafeHTML(ICON_SETTINGS)}
            </button>
          </div>
        </nav>
      </header>
    `;
  }
}

// TypeScript declaration for custom element
declare global {
  interface HTMLElementTagNameMap {
    'v4-app-header': V4AppHeader;
  }
}
