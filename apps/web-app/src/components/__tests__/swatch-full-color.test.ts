/**
 * Swatch full color panel: which pickers show, PREVIOUS selection at mount, the active
 * hair picker, and the skin range note. Colors are committed through the hex field.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { LanguageService } from '@services/index';
import { hsbToHex } from '@shared/full-color/hsb';
import {
  mountFullColorPanel,
  type FullColorCategory,
  type FullColorPanel,
} from '../swatch-full-color';

const PREVIOUS = {
  skinColors: '#BD957B',
  eyeColors: '#3A5F8A',
  hairColors: '#4A3A2A',
  highlightColors: '#C8A060',
};

let container: HTMLElement;
let onSelect: ReturnType<typeof vi.fn<(category: FullColorCategory, hex: string) => void>>;
let panel: FullColorPanel;

function mount(
  category: FullColorCategory,
  subrace: 'Midlander' | 'Highlander' = 'Midlander',
  gender: 'Male' | 'Female' = 'Male'
): FullColorPanel {
  panel = mountFullColorPanel(container, {
    category,
    previous: PREVIOUS,
    subrace,
    gender,
    onSelect,
  });
  return panel;
}

function pickerRoots(): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('[data-full-color-picker]'));
}

function pickerFor(category: FullColorCategory): HTMLElement {
  const root = container.querySelector<HTMLElement>(
    `[data-fc-picker="${category}"] [data-full-color-picker]`
  );
  if (!root) throw new Error(`missing picker ${category}`);
  return root;
}

/** Commit a hex through a picker's hex field, as typing it and pressing Enter does. */
function commitHex(category: FullColorCategory, hex: string): void {
  const field = pickerFor(category).querySelector<HTMLInputElement>('[data-fc="hex"]');
  if (!field) throw new Error('missing hex field');
  field.value = hex.replace('#', '');
  field.dispatchEvent(new Event('change', { bubbles: true }));
}

function noteEl(): HTMLElement | null {
  return container.querySelector<HTMLElement>('[data-fc-note]');
}

function noteVisible(): boolean {
  const n = noteEl();
  return n !== null && n.style.display !== 'none' && (n.textContent ?? '') !== '';
}

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  onSelect = vi.fn();
});

afterEach(() => {
  panel?.destroy();
  container.remove();
});

describe('mountFullColorPanel', () => {
  it('mounts one picker for skin, eye and highlights, two for hair', () => {
    for (const category of ['skinColors', 'eyeColors', 'highlightColors'] as const) {
      mount(category);
      expect(pickerRoots()).toHaveLength(1);
      panel.destroy();
    }
    mount('hairColors');
    expect(pickerRoots()).toHaveLength(2);
    const titles = pickerRoots().map((r) => r.firstElementChild?.nextElementSibling?.textContent);
    expect(titles).toEqual(['Hair', 'Highlights']);
  });

  it('selects PREVIOUS at mount', () => {
    mount('eyeColors');
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('eyeColors', PREVIOUS.eyeColors);
    expect(panel.getActive()).toEqual({ category: 'eyeColors', hex: PREVIOUS.eyeColors });
  });

  it('makes the last touched hair picker active', () => {
    mount('hairColors');
    expect(panel.getActive().category).toBe('hairColors');
    onSelect.mockClear();

    pickerFor('highlightColors').dispatchEvent(new Event('pointerdown', { bubbles: true }));

    expect(panel.getActive()).toEqual({
      category: 'highlightColors',
      hex: PREVIOUS.highlightColors,
    });
    expect(pickerFor('highlightColors').style.outline).toContain('var(--theme-primary)');
    expect(pickerFor('hairColors').style.outline).toBe('');
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('highlightColors', PREVIOUS.highlightColors);
  });

  it('shows the range note only for a skin color outside the box', () => {
    mount('skinColors', 'Midlander', 'Male');
    expect(noteVisible()).toBe(false);

    commitHex('skinColors', hsbToHex({ h: 20, s: 58, b: 60 }));
    expect(noteVisible()).toBe(true);
    expect(noteEl()?.getAttribute('role')).toBe('status');
    expect(noteEl()?.textContent).toContain('Midlander');
    expect(noteEl()?.textContent).toContain('Male');
    expect(noteEl()?.textContent).toContain('Evercold');

    commitHex('skinColors', hsbToHex({ h: 20, s: 30, b: 60 }));
    expect(noteVisible()).toBe(false);

    panel.destroy();
    mount('eyeColors');
    commitHex('eyeColors', hsbToHex({ h: 20, s: 100, b: 100 }));
    expect(noteEl()).toBeNull();
    expect(container.querySelector('[data-fc="limit-box"]')).toBeNull();
  });

  it('setWho moves the box and the note without re-selecting', () => {
    mount('skinColors', 'Midlander', 'Female');
    const inside = hsbToHex({ h: 20, s: 40, b: 92 }); // inside Midlander Female (B max 93)
    commitHex('skinColors', inside);
    expect(noteVisible()).toBe(false);
    onSelect.mockClear();

    panel.setWho('Midlander', 'Male'); // B max 90
    expect(noteVisible()).toBe(true);
    expect(panel.getActive().hex.toLowerCase()).toBe(inside.toLowerCase());
    expect(onSelect).not.toHaveBeenCalled();

    panel.setWho('Midlander', 'Female');
    expect(noteVisible()).toBe(false);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('describeForReverse reports range only for skin', () => {
    mount('skinColors', 'Midlander', 'Male');
    expect(panel.describeForReverse(hsbToHex({ h: 20, s: 58, b: 60 }))).toMatchObject({
      insideSkinRange: false,
    });
    expect(panel.describeForReverse(hsbToHex({ h: 20, s: 30, b: 60 }))).toMatchObject({
      insideSkinRange: true,
    });
    panel.destroy();
    mount('eyeColors');
    expect(panel.describeForReverse('#112233')).toEqual({ hex: '#112233', insideSkinRange: null });
  });

  it('rebuilds on a language change without re-selecting', async () => {
    mount('hairColors');
    pickerFor('highlightColors').dispatchEvent(new Event('pointerdown', { bubbles: true }));
    commitHex('highlightColors', '#123456');
    onSelect.mockClear();

    try {
      await LanguageService.setLocale('de');

      expect(onSelect).not.toHaveBeenCalled();
      expect(pickerRoots()).toHaveLength(2);
      expect(panel.getActive().category).toBe('highlightColors');
      expect(panel.getActive().hex.toUpperCase()).toBe('#123456');
      expect(pickerFor('highlightColors').style.outline).toContain('var(--theme-primary)');
      const previous = pickerFor('highlightColors').querySelector('[data-fc="previous"]');
      expect(previous?.getAttribute('data-hex')).toBe(PREVIOUS.highlightColors);
      expect(pickerRoots()[0].textContent).not.toContain('Hair');
    } finally {
      await LanguageService.setLocale('en');
    }
  });

  it('destroy removes every picker', () => {
    mount('hairColors');
    panel.destroy();
    expect(pickerRoots()).toHaveLength(0);
    expect(container.childElementCount).toBe(0);
  });

  it('stops listening to language changes after destroy', async () => {
    mount('hairColors');
    panel.destroy();
    try {
      await LanguageService.setLocale('de');
      expect(container.childElementCount).toBe(0);
    } finally {
      await LanguageService.setLocale('en');
    }
  });
});
