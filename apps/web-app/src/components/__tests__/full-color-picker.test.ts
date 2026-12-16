/**
 * FullColorPicker: the beta full color mode's ring, S/B square, H S B sliders and hex field.
 * jsdom has no layout, so pointer tests stub getBoundingClientRect.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { FullColorPicker, type FullColorPickerOptions } from '../full-color-picker';
import { hexToHsb, hsbToHex } from '@shared/full-color/hsb';

const PREVIOUS = '#BD957B';

let container: HTMLElement;
let onCommit: ReturnType<typeof vi.fn<(hex: string) => void>>;
let onFocus: ReturnType<typeof vi.fn<() => void>>;
let picker: FullColorPicker;

function mount(extra: Partial<FullColorPickerOptions> = {}): FullColorPicker {
  picker = new FullColorPicker(container, {
    title: 'Skin Color',
    previousHex: PREVIOUS,
    initialHex: PREVIOUS,
    onCommit,
    onFocus,
    ...extra,
  });
  return picker;
}

function q<T extends HTMLElement = HTMLElement>(selector: string): T {
  const el = container.querySelector<T>(selector);
  if (!el) throw new Error(`missing ${selector}`);
  return el;
}

function slider(which: 'h' | 's' | 'b'): HTMLInputElement {
  return q<HTMLInputElement>(`input[type=range][data-fc="${which}"]`);
}

/** Move a range input the way the browser does: input while dragging, change on release. */
function setSlider(which: 'h' | 's' | 'b', value: number): void {
  const el = slider(which);
  el.value = String(value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function typeHex(raw: string, key: 'Enter' | 'change' = 'Enter'): void {
  const field = q<HTMLInputElement>('input[data-fc="hex"]');
  field.value = raw;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  if (key === 'Enter') {
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  } else {
    field.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

function key(el: HTMLElement, name: string): void {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
}

describe('FullColorPicker', () => {
  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    onCommit = vi.fn<(hex: string) => void>();
    onFocus = vi.fn<() => void>();
  });

  afterEach(() => {
    picker?.destroy();
    container.remove();
    vi.unstubAllGlobals();
  });

  it('shows CURRENT equal to initialHex and never changes PREVIOUS', () => {
    mount();
    expect(q('[data-full-color-picker]')).toBeTruthy();
    expect(q('[data-fc="current"]').dataset.hex).toBe(PREVIOUS);
    expect(q('[data-fc="previous"]').dataset.hex).toBe(PREVIOUS);
    setSlider('s', 20);
    expect(q('[data-fc="previous"]').dataset.hex).toBe(PREVIOUS);
    expect(q('[data-fc="previous"]').textContent).toContain(PREVIOUS);
    expect(q('[data-fc="current"]').dataset.hex).toBe(picker.getHex());
    expect(q('[data-fc="current"]').dataset.hex).not.toBe(PREVIOUS);
  });

  it('commits a whole-number color when a slider changes', () => {
    mount();
    setSlider('h', 238);
    setSlider('s', 35);
    setSlider('b', 74);
    expect(onCommit).toHaveBeenLastCalledWith('#7B7DBD');
    expect(picker.getHex()).toBe('#7B7DBD');
    expect(q<HTMLInputElement>('input[data-fc="hex"]').value).toBe('7B7DBD');
  });

  it('updates the view on slider input but commits only on change', () => {
    mount();
    const el = slider('s');
    el.value = '10';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    expect(onCommit).not.toHaveBeenCalled();
    expect(picker.getHex()).toBe(hsbToHex({ ...hexToHsb(PREVIOUS), s: 10 }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onCommit).toHaveBeenCalledTimes(1);
  });

  it('keeps a typed hex exactly until a slider moves', () => {
    mount();
    typeHex('E4DFD0');
    expect(picker.getHex()).toBe('#E4DFD0');
    expect(onCommit).toHaveBeenLastCalledWith('#E4DFD0');
    const b = hexToHsb('#E4DFD0').b;
    setSlider('b', b + 1);
    setSlider('b', b);
    expect(picker.getHex()).toBe(hsbToHex(hexToHsb('#E4DFD0')));
  });

  it.each(['', '#12', 'zzzzzz', '7b 7dbd'])('rejects the bad hex %j without committing', (bad) => {
    mount();
    typeHex(bad);
    expect(q('input[data-fc="hex"]').getAttribute('aria-invalid')).toBe('true');
    expect(onCommit).not.toHaveBeenCalled();
    expect(picker.getHex()).toBe(PREVIOUS);
    typeHex('E4DFD0');
    expect(q('input[data-fc="hex"]').getAttribute('aria-invalid')).not.toBe('true');
  });

  it.each(['abc', '123456'])('clears the warning for a valid %s hex value', (hex) => {
    mount();
    typeHex('12');
    const error = q('[data-fc="hex-error"]');
    expect(error.style.display).not.toBe('none');
    typeHex(hex);
    expect(error.style.display).toBe('none');
    expect(onCommit).toHaveBeenCalledOnce();
  });

  it('accepts 3-digit shorthand', () => {
    mount();
    typeHex('abc');
    expect(picker.getHex()).toBe('#AABBCC');
    expect(onCommit).toHaveBeenLastCalledWith('#AABBCC');
  });

  it('commits a valid hex when the field loses focus (change)', () => {
    mount();
    typeHex('#102030', 'change');
    expect(onCommit).toHaveBeenLastCalledWith('#102030');
  });

  it('keeps the hue slider where it was for a grey', () => {
    mount();
    setSlider('h', 120);
    setSlider('s', 0);
    expect(slider('h').value).toBe('120');
    setSlider('s', 40);
    picker.setHex('#808080');
    expect(slider('h').value).toBe('120');
    expect(picker.getHex()).toBe('#808080');
    // Dragging saturation back up resumes from the held hue, not red.
    setSlider('s', 50);
    expect(hexToHsb(picker.getHex()).h).toBe(120);
  });

  it('takes the hue from a chromatic setHex', () => {
    mount();
    picker.setHex('#7B7DBD');
    expect(slider('h').value).toBe('238');
    expect(slider('s').value).toBe('35');
    expect(slider('b').value).toBe('74');
  });

  it('draws the limit box only with limits and reports outside', () => {
    mount({ limits: { sMin: 5, sMax: 57, bMin: 15, bMax: 90 } });
    const box = q('[data-fc="limit-box"]');
    expect(box.style.left).toBe('5%');
    expect(box.style.width).toBe('52%');
    expect(box.style.bottom).toBe('15%');
    expect(box.style.height).toBe('75%');
    setSlider('s', 57);
    expect(picker.isOutsideLimits()).toBe(false);
    setSlider('s', 58);
    expect(picker.isOutsideLimits()).toBe(true);
    picker.setLimits(null);
    expect(container.querySelector('[data-fc="limit-box"]')).toBeNull();
    expect(picker.isOutsideLimits()).toBe(false);
    picker.setLimits({ sMin: 0, sMax: 100, bMin: 0, bMax: 100 });
    expect(container.querySelector('[data-fc="limit-box"]')).not.toBeNull();
  });

  it('is never outside without limits', () => {
    mount();
    expect(container.querySelector('[data-fc="limit-box"]')).toBeNull();
    expect(picker.isOutsideLimits()).toBe(false);
  });

  it('steps with arrow keys on the square and the ring', () => {
    mount();
    const start = hexToHsb(PREVIOUS);
    const square = q('[data-fc="square"]');
    key(square, 'ArrowRight');
    expect(slider('s').value).toBe(String(start.s + 1));
    expect(onCommit).toHaveBeenCalledTimes(1);
    key(square, 'ArrowUp');
    expect(slider('b').value).toBe(String(start.b + 1));
    key(square, 'ArrowLeft');
    key(square, 'ArrowDown');
    expect(slider('s').value).toBe(String(start.s));
    expect(slider('b').value).toBe(String(start.b));
    expect(onCommit).toHaveBeenCalledTimes(4);

    const ring = q('[data-fc="ring"]');
    setSlider('h', 359);
    onCommit.mockClear();
    key(ring, 'ArrowRight');
    expect(slider('h').value).toBe('0');
    key(ring, 'ArrowLeft');
    expect(slider('h').value).toBe('359');
    expect(onCommit).toHaveBeenCalledTimes(2);
  });

  it('moves the square and ring by pointer, committing only on pointer up', () => {
    mount();
    const square = q('[data-fc="square"]');
    const ring = q('[data-fc="ring"]');
    const rect = {
      left: 0,
      top: 0,
      width: 100,
      height: 100,
      right: 100,
      bottom: 100,
      x: 0,
      y: 0,
    } as DOMRect;
    square.getBoundingClientRect = () => rect;
    ring.getBoundingClientRect = () =>
      ({ ...rect, width: 200, height: 200, right: 200, bottom: 200 }) as DOMRect;
    square.setPointerCapture = vi.fn();
    const ev = (type: string, x: number, y: number): PointerEvent => {
      const e = new MouseEvent(type, {
        clientX: x,
        clientY: y,
        bubbles: true,
      }) as unknown as PointerEvent;
      Object.defineProperty(e, 'pointerId', { value: 1 });
      return e;
    };
    square.dispatchEvent(ev('pointerdown', 30, 20));
    expect(slider('s').value).toBe('30');
    expect(slider('b').value).toBe('80');
    square.dispatchEvent(ev('pointermove', 60, 50));
    expect(slider('s').value).toBe('60');
    expect(slider('b').value).toBe('50');
    expect(onCommit).not.toHaveBeenCalled();
    square.dispatchEvent(ev('pointerup', 60, 50));
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit).toHaveBeenLastCalledWith(picker.getHex());

    // Ring: the right-hand edge of the ring is 90 degrees.
    ring.dispatchEvent(ev('pointerdown', 190, 100));
    expect(slider('h').value).toBe('90');
    ring.dispatchEvent(ev('pointerup', 190, 100));
    expect(onCommit).toHaveBeenCalledTimes(2);
    // A press in the hole of the ring does nothing.
    ring.dispatchEvent(ev('pointerdown', 100, 100));
    ring.dispatchEvent(ev('pointerup', 100, 100));
    expect(slider('h').value).toBe('90');
    expect(onCommit).toHaveBeenCalledTimes(2);
  });

  it('names every control', () => {
    mount();
    for (const which of ['h', 's', 'b'] as const) {
      expect(slider(which).getAttribute('aria-label')).toBeTruthy();
    }
    expect(slider('h').getAttribute('aria-label')).toBe('Hue');
    expect(slider('s').getAttribute('aria-label')).toBe('Saturation');
    expect(slider('b').getAttribute('aria-label')).toBe('Brightness');
    expect(q('input[data-fc="hex"]').getAttribute('aria-label')).toBe('Hex code');
    expect(q('button[data-fc="copy"]').getAttribute('aria-label')).toBe('Copy hex code');
    expect(q('button[data-fc="paste"]').getAttribute('aria-label')).toBe('Paste hex code');
    for (const sel of ['[data-fc="ring"]', '[data-fc="square"]']) {
      const el = q(sel);
      expect(el.getAttribute('role')).toBe('slider');
      expect(el.getAttribute('aria-label')).toBeTruthy();
      expect(el.getAttribute('aria-valuetext')).toBeTruthy();
    }
    setSlider('s', 12);
    expect(q('[data-fc="square"]').getAttribute('aria-valuetext')).toContain('12');
  });

  it('copies the hex without the hash', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText, readText: vi.fn() } });
    mount();
    q('button[data-fc="copy"]').click();
    expect(writeText).toHaveBeenCalledWith('BD957B');
  });

  it('pastes a valid hex and ignores a rejected or invalid clipboard', async () => {
    const readText = vi.fn().mockResolvedValue(' #7b7dbd ');
    vi.stubGlobal('navigator', { clipboard: { readText, writeText: vi.fn() } });
    mount();
    q('button[data-fc="paste"]').click();
    await vi.waitFor(() => expect(onCommit).toHaveBeenCalledWith('#7B7DBD'));
    expect(picker.getHex()).toBe('#7B7DBD');

    onCommit.mockClear();
    readText.mockRejectedValueOnce(new Error('denied'));
    q('button[data-fc="paste"]').click();
    await Promise.resolve();
    await Promise.resolve();
    readText.mockResolvedValueOnce('not a color');
    q('button[data-fc="paste"]').click();
    await Promise.resolve();
    await Promise.resolve();
    expect(onCommit).not.toHaveBeenCalled();
    expect(picker.getHex()).toBe('#7B7DBD');
  });

  it('does nothing on paste when the clipboard is unavailable', () => {
    vi.stubGlobal('navigator', {});
    mount();
    expect(() => q('button[data-fc="paste"]').click()).not.toThrow();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('keeps an unfinished hex edit when an earlier clipboard read resolves', async () => {
    let resolveClipboard!: (text: string) => void;
    const clipboardText = new Promise<string>((resolve) => {
      resolveClipboard = resolve;
    });
    const readText = vi.fn(() => clipboardText);
    vi.stubGlobal('navigator', { clipboard: { readText } });
    mount();
    q('button[data-fc="paste"]').click();
    expect(readText).toHaveBeenCalledOnce();

    const field = q<HTMLInputElement>('input[data-fc="hex"]');
    field.value = '12';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    resolveClipboard('7B7DBD');
    await clipboardText;

    expect(field.value).toBe('12');
    expect(picker.getHex()).toBe(PREVIOUS);
    expect(onCommit).not.toHaveBeenCalled();

    typeHex('123456');
    expect(onCommit).toHaveBeenCalledExactlyOnceWith('#123456');
  });

  it('reports interaction through onFocus and rings the active picker', () => {
    mount();
    const root = q('[data-full-color-picker]');
    expect(root.style.outline).toBe('');
    root.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(onFocus).toHaveBeenCalled();
    picker.setActive(true);
    expect(root.style.outline).toContain('--theme-primary');
    picker.setActive(false);
    expect(root.style.outline).toBe('');
  });

  it('shows RGB for both chips', () => {
    mount();
    expect(q('[data-fc="previous"]').textContent).toContain('189, 149, 123');
    expect(q('[data-fc="current"]').textContent).toContain('189, 149, 123');
  });

  it('setHex does not call onCommit; destroy empties the container', () => {
    mount();
    picker.setHex('#112233');
    expect(picker.getHex()).toBe('#112233');
    expect(q('[data-fc="current"]').dataset.hex).toBe('#112233');
    expect(onCommit).not.toHaveBeenCalled();
    picker.destroy();
    expect(container.childElementCount).toBe(0);
  });
});
