/**
 * Swatch Matcher full color panel (beta): one picker for skin, eye and highlights,
 * Hair and Highlights side by side for hair, plus the skin range note.
 *
 * This is the lazy chunk, so it imports only the picker, the two shared full-color
 * modules and small helpers; swatch-tool.ts imports it, never the reverse.
 * The skin range only informs: no color is ever blocked or altered by it.
 */
import { LanguageService } from '@services/index';
import { amber, clanGenderParams } from '@components/chara-ui';
import { FullColorPicker } from '@components/full-color-picker';
import { hexToHsb } from '@shared/full-color/hsb';
import {
  isInsideSkinLimits,
  skinLimitsFor,
  type SkinLimits,
} from '@shared/full-color/skin-color-limits';
import type { Gender, SubRace } from '@xivdyetools/types';

export type FullColorCategory = 'skinColors' | 'eyeColors' | 'hairColors' | 'highlightColors';

export interface FullColorPanelOptions {
  /** The active chip. */
  category: FullColorCategory;
  /** PREVIOUS hex per picker shown. */
  previous: Partial<Record<FullColorCategory, string>>;
  subrace: SubRace;
  gender: Gender;
  onSelect: (category: FullColorCategory, hex: string) => void;
}

export interface FullColorPanel {
  /** Updates the skin box and the note only. */
  setWho(subrace: SubRace, gender: Gender): void;
  /** Sets a picker's color; never calls onSelect. */
  setColor(category: FullColorCategory, hex: string): void;
  getActive(): { category: FullColorCategory; hex: string };
  describeForReverse(hex: string): { hex: string; insideSkinRange: boolean | null };
  destroy(): void;
}

const TITLE_KEYS: Record<FullColorCategory, string> = {
  skinColors: 'swatch.palSkin',
  eyeColors: 'swatch.palEye',
  hairColors: 'swatch.palHair',
  highlightColors: 'swatch.palHighlight',
};

/** The category's own picker group; hair shows Hair first, then Highlights. */
function shownFor(category: FullColorCategory): FullColorCategory[] {
  return category === 'hairColors' ? ['hairColors', 'highlightColors'] : [category];
}

const FALLBACK_HEX = '#000000';

export function mountFullColorPanel(
  container: HTMLElement,
  options: FullColorPanelOptions
): FullColorPanel {
  const shown = shownFor(options.category);
  const previous: Partial<Record<FullColorCategory, string>> = { ...options.previous };
  const currents: Partial<Record<FullColorCategory, string>> = {};
  for (const cat of shown) currents[cat] = previous[cat] ?? FALLBACK_HEX;

  let subrace = options.subrace;
  let gender = options.gender;
  let active: FullColorCategory = options.category;
  let pickers = new Map<FullColorCategory, FullColorPicker>();
  let note: HTMLElement | null = null;

  const limitsFor = (cat: FullColorCategory): SkinLimits | null =>
    cat === 'skinColors' ? skinLimitsFor(subrace, gender) : null;

  const setActive = (cat: FullColorCategory): void => {
    if (active !== cat) pickers.get(active)?.cancelPendingPaste();
    active = cat;
    for (const [c, p] of pickers) p.setActive(shown.length > 1 && c === cat);
  };

  const renderNote = (): void => {
    if (!note) return;
    const picker = pickers.get('skinColors');
    const outside = picker?.isOutsideLimits() ?? false;
    note.style.display = outside ? 'block' : 'none';
    if (!outside) return;
    note.replaceChildren();
    const line = document.createElement('div');
    line.style.cssText = `color:${amber()};`;
    line.textContent = LanguageService.tInterpolate(
      'fullColor.outsideRange',
      clanGenderParams(subrace, gender)
    );
    const source = document.createElement('div');
    source.style.cssText = 'color:var(--theme-text-muted);margin-top:2px;';
    source.textContent = LanguageService.t('fullColor.rangeSource');
    note.append(line, source);
  };

  const build = (): void => {
    for (const picker of pickers.values()) picker.destroy();
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start;';
    row.setAttribute('data-full-color-panel', '');
    const next = new Map<FullColorCategory, FullColorPicker>();
    for (const cat of shown) {
      const slot = document.createElement('div');
      slot.setAttribute('data-fc-picker', cat);
      row.appendChild(slot);
      const picker = new FullColorPicker(slot, {
        title: LanguageService.t(TITLE_KEYS[cat]),
        previousHex: previous[cat] ?? FALLBACK_HEX,
        initialHex: currents[cat] ?? FALLBACK_HEX,
        limits: limitsFor(cat),
        onCommit: (hex) => {
          if (active !== cat || pickers.get(cat) !== picker) return;
          currents[cat] = hex;
          renderNote();
          options.onSelect(cat, hex);
        },
        onFocus: () => {
          if (active === cat || pickers.get(cat) !== picker) return;
          setActive(cat);
          options.onSelect(cat, picker.getHex());
        },
      });
      next.set(cat, picker);
    }
    pickers = next;

    note = null;
    const children: HTMLElement[] = [row];
    if (shown.includes('skinColors')) {
      note = document.createElement('div');
      note.setAttribute('role', 'status');
      note.setAttribute('data-fc-note', '');
      note.style.cssText =
        'margin-top:10px;max-width:300px;font-size:12px;line-height:1.35;font-family:var(--font-body);';
      children.push(note);
    }
    container.replaceChildren(...children);
    setActive(active);
    renderNote();
  };

  build();

  // The picker reads its labels once: rebuild on a language change, keeping every color.
  const unsubscribe = LanguageService.subscribe(() => {
    for (const [cat, picker] of pickers) currents[cat] = picker.getHex();
    build();
  });

  options.onSelect(active, currents[active] ?? FALLBACK_HEX);

  return {
    setWho(nextSubrace, nextGender) {
      subrace = nextSubrace;
      gender = nextGender;
      pickers.get('skinColors')?.setLimits(skinLimitsFor(subrace, gender));
      renderNote();
    },
    setColor(category, hex) {
      const picker = pickers.get(category);
      if (!picker) return;
      picker.setHex(hex);
      currents[category] = picker.getHex();
      renderNote();
    },
    getActive() {
      return { category: active, hex: pickers.get(active)?.getHex() ?? FALLBACK_HEX };
    },
    describeForReverse(hex) {
      if (active !== 'skinColors') return { hex, insideSkinRange: null };
      return {
        hex,
        insideSkinRange: isInsideSkinLimits(hexToHsb(hex), skinLimitsFor(subrace, gender)),
      };
    },
    destroy() {
      unsubscribe();
      for (const picker of pickers.values()) picker.destroy();
      pickers = new Map();
      note = null;
      container.replaceChildren();
    },
  };
}
