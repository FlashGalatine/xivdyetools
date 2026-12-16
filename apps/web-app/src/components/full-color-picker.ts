/**
 * FullColorPicker - the beta full color mode's picker: a hue ring around a
 * saturation/brightness square, H S B sliders with a PREVIOUS tick, a hex
 * field with copy and paste, and PREVIOUS / CURRENT chips.
 *
 * Hand-built DOM with inline styles (the tools render inside the layout
 * shell's shadow root, so no global stylesheet reaches here). H is a whole
 * number 0 to 359, S and B 0 to 100. A typed or pasted hex is kept exactly
 * (`exactHex`) until the ring, the square or a slider moves. The hue is held
 * separately so a grey (S 0 or B 0) never resets it.
 */
import { LanguageService } from '@services/index';
import { ICON_CLIPBOARD } from '@shared/ui-icons';
import { hexToHsb, hexToRgbText, hsbToHex, parseHexInput, type Hsb } from '@shared/full-color/hsb';
import type { SkinLimits } from '@shared/full-color/skin-color-limits';

export interface FullColorPickerOptions {
  /** Already localized, e.g. "Skin Color". */
  title: string;
  /** PREVIOUS; fixed for the picker's life. */
  previousHex: string;
  /** CURRENT at mount. */
  initialHex: string;
  /** Dashed box and inside/outside state. */
  limits?: SkinLimits | null;
  /** Pointer up, slider change, valid hex, paste. */
  onCommit: (hex: string) => void;
  /** Any interaction; the panel uses it for "active". */
  onFocus?: () => void;
}

const ICON_COPY = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
</svg>`;

/** The only fixed colors: the hue spectrum, and the S/B gradients built from the hue. */
const HUE_SPECTRUM = 'linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)';
const HUE_RING = 'conic-gradient(from 0deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)';
const RING_MASK = 'radial-gradient(circle, transparent 0 78px, #000 79px 95px, transparent 96px)';
/** Inner radius of the ring as a share of its outer radius (presses inside it are ignored). */
const RING_INNER = 79 / 95;

const SIZE = 190;
const SQUARE = 108;

type Channel = 'h' | 's' | 'b';

const CHANNEL_MAX: Record<Channel, number> = { h: 359, s: 100, b: 100 };

const THUMB_STYLE = `
[data-full-color-picker] input[type=range] { -webkit-appearance: none; appearance: none; background: transparent; margin: 0; width: 100%; height: 14px; cursor: pointer; }
[data-full-color-picker] input[type=range]::-webkit-slider-runnable-track { background: transparent; height: 10px; }
[data-full-color-picker] input[type=range]::-moz-range-track { background: transparent; height: 10px; }
[data-full-color-picker] input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; margin-top: -2px; border-radius: 50%; border: 2px solid var(--theme-text); background: transparent; box-shadow: 0 0 0 1px var(--theme-background); }
[data-full-color-picker] input[type=range]::-moz-range-thumb { width: 10px; height: 10px; border-radius: 50%; border: 2px solid var(--theme-text); background: transparent; box-shadow: 0 0 0 1px var(--theme-background); }
[data-full-color-picker] input[type=range]:focus-visible, [data-full-color-picker] [role=slider]:focus-visible { outline: 2px solid var(--theme-primary); outline-offset: 2px; }
`;

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  css: string,
  attrs: Record<string, string> = {}
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.style.cssText = css;
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

export class FullColorPicker {
  private readonly container: HTMLElement;
  private readonly options: FullColorPickerOptions;
  private readonly previousHsb: Hsb;
  private hsb: Hsb;
  private exactHex: string | null = null;
  private limits: SkinLimits | null;

  private root!: HTMLElement;
  private ring!: HTMLElement;
  private ringMark!: HTMLElement;
  private square!: HTMLElement;
  private squareDot!: HTMLElement;
  private limitBox: HTMLElement | null = null;
  private hexField!: HTMLInputElement;
  private hexError!: HTMLElement;
  private currentChip!: HTMLElement;
  private currentSwatch!: HTMLElement;
  private currentRgb!: HTMLElement;
  private sliders = {} as Record<Channel, HTMLInputElement>;
  private tracks = {} as Record<Channel, HTMLElement>;
  private readouts = {} as Record<Channel, HTMLElement>;
  private drag: 'ring' | 'square' | null = null;
  private pasteRequest = 0;

  constructor(container: HTMLElement, options: FullColorPickerOptions) {
    this.container = container;
    this.options = options;
    this.limits = options.limits ?? null;
    this.previousHsb = hexToHsb(options.previousHex);
    this.hsb = hexToHsb(options.initialHex);
    this.exactHex = parseHexInput(options.initialHex);
    this.build();
    this.renderLimitBox();
    this.refresh();
  }

  getHex(): string {
    return this.exactHex ?? hsbToHex(this.hsb);
  }

  /** Set the color from outside; never calls onCommit. */
  setHex(hex: string): void {
    const parsed = parseHexInput(hex);
    if (!parsed) return;
    this.cancelPendingPaste();
    this.adopt(parsed);
    this.refresh();
  }

  setLimits(limits: SkinLimits | null): void {
    this.limits = limits;
    this.renderLimitBox();
  }

  setActive(active: boolean): void {
    this.root.style.outline = active ? '2px solid var(--theme-primary)' : '';
  }

  isOutsideLimits(): boolean {
    const l = this.limits;
    if (!l) return false;
    const { s, b } = this.hsb;
    return s < l.sMin || s > l.sMax || b < l.bMin || b > l.bMax;
  }

  destroy(): void {
    this.cancelPendingPaste();
    this.container.replaceChildren();
  }

  /** A newer edit, selection, or different active picker supersedes the pending read. */
  cancelPendingPaste(): void {
    this.pasteRequest++;
  }

  // ---- state ----

  /** Take a hex as the exact color; a grey keeps the held hue. */
  private adopt(hex: string): void {
    const next = hexToHsb(hex);
    this.hsb = next.s === 0 || next.b === 0 ? { ...next, h: this.hsb.h } : next;
    this.exactHex = hex;
  }

  private apply(patch: Partial<Hsb>): void {
    this.cancelPendingPaste();
    this.hsb = {
      h: clamp(Math.round(patch.h ?? this.hsb.h), 0, 359),
      s: clamp(Math.round(patch.s ?? this.hsb.s), 0, 100),
      b: clamp(Math.round(patch.b ?? this.hsb.b), 0, 100),
    };
    this.exactHex = null;
    this.refresh();
  }

  private commit(): void {
    this.options.onCommit(this.getHex());
  }

  private touched(): void {
    this.options.onFocus?.();
  }

  // ---- build ----

  private build(): void {
    const t = (key: string): string => LanguageService.t(key);
    const root = el(
      'div',
      'width:300px;max-width:100%;box-sizing:border-box;padding:16px;border-radius:12px;' +
        'background:var(--theme-card-background);border:1px solid var(--theme-border);' +
        'color:var(--theme-text);font-family:var(--font-body);font-size:13px;',
      { 'data-full-color-picker': '' }
    );
    this.root = root;
    const style = document.createElement('style');
    style.textContent = THUMB_STYLE;
    root.appendChild(style);
    root.appendChild(el('div', 'font-weight:600;font-size:14px;margin-bottom:12px;')).textContent =
      this.options.title;

    root.appendChild(this.buildWheel(t));
    for (const channel of ['h', 's', 'b'] as const)
      root.appendChild(this.buildSliderRow(channel, t));
    root.appendChild(this.buildHexRow(t));
    root.appendChild(this.buildChips(t));

    const touch = (): void => this.touched();
    root.addEventListener('pointerdown', touch);
    root.addEventListener('focusin', touch);

    this.container.replaceChildren(root);
  }

  private buildWheel(t: (key: string) => string): HTMLElement {
    const wrap = el(
      'div',
      `position:relative;width:${SIZE}px;height:${SIZE}px;max-width:100%;margin:0 auto 14px;`
    );
    this.ring = el(
      'div',
      `position:absolute;inset:0;border-radius:50%;background:${HUE_RING};touch-action:none;` +
        `-webkit-mask:${RING_MASK};mask:${RING_MASK};cursor:pointer;`,
      {
        'data-fc': 'ring',
        role: 'slider',
        tabindex: '0',
        'aria-label': t('fullColor.hue'),
        'aria-valuemin': '0',
        'aria-valuemax': '359',
      }
    );
    this.ringMark = el(
      'div',
      'position:absolute;left:50%;top:50%;width:6px;height:20px;margin:-10px 0 0 -3px;' +
        'border:2px solid var(--theme-text);border-radius:3px;pointer-events:none;' +
        'box-shadow:0 0 0 1px var(--theme-background);'
    );
    const inset = (SIZE - SQUARE) / 2;
    this.square = el(
      'div',
      `position:absolute;left:${inset}px;top:${inset}px;width:${SQUARE}px;height:${SQUARE}px;` +
        'touch-action:none;cursor:crosshair;',
      {
        'data-fc': 'square',
        role: 'slider',
        tabindex: '0',
        'aria-label': `${t('fullColor.saturation')} / ${t('fullColor.brightness')}`,
      }
    );
    this.squareDot = el(
      'div',
      'position:absolute;width:10px;height:10px;margin:0 0 -5px -5px;border-radius:50%;' +
        'border:2px solid #fff;box-shadow:0 0 0 1px #000a;pointer-events:none;'
    );
    this.square.appendChild(this.squareDot);
    wrap.append(this.ring, this.ringMark, this.square);

    this.wirePointer(this.ring, 'ring');
    this.wirePointer(this.square, 'square');
    this.ring.addEventListener('keydown', (e) => this.onRingKey(e));
    this.square.addEventListener('keydown', (e) => this.onSquareKey(e));
    return wrap;
  }

  private buildSliderRow(channel: Channel, t: (key: string) => string): HTMLElement {
    const names = { h: 'fullColor.hue', s: 'fullColor.saturation', b: 'fullColor.brightness' };
    const label = t(names[channel]);
    const row = el(
      'div',
      'display:grid;grid-template-columns:16px 1fr 34px;align-items:center;gap:8px;margin:12px 0 8px;'
    );
    const letter = el('span', 'color:var(--theme-text-muted);');
    letter.textContent = label.charAt(0).toUpperCase();
    letter.setAttribute('aria-hidden', 'true');

    const wrap = el('div', 'position:relative;height:14px;');
    const track = el(
      'div',
      'position:absolute;left:0;right:0;top:2px;height:10px;border-radius:6px;pointer-events:none;'
    );
    this.tracks[channel] = track;
    const input = el('input', 'position:relative;', {
      type: 'range',
      min: '0',
      max: String(CHANNEL_MAX[channel]),
      step: '1',
      'data-fc': channel,
      'aria-label': label,
    });
    const tick = el(
      'span',
      'position:absolute;top:-6px;width:1px;height:6px;background:var(--theme-text-muted);' +
        'pointer-events:none;transform:translateX(-0.5px);',
      { title: t('fullColor.previous'), 'data-fc': `tick-${channel}` }
    );
    tick.style.left = `${(this.previousHsb[channel] / CHANNEL_MAX[channel]) * 100}%`;
    wrap.append(track, input, tick);

    const readout = el('span', 'text-align:right;', {});
    readout.className = 'number';
    this.sliders[channel] = input;
    this.readouts[channel] = readout;

    input.addEventListener('input', () => this.onSlider(channel, false));
    input.addEventListener('change', () => this.onSlider(channel, true));
    row.append(letter, wrap, readout);
    return row;
  }

  private buildHexRow(t: (key: string) => string): HTMLElement {
    const wrap = el('div', 'margin:14px 0 12px;');
    const row = el('div', 'display:flex;align-items:center;gap:6px;');
    const hash = el('span', 'color:var(--theme-text-muted);');
    hash.textContent = '#';
    hash.className = 'number';
    this.hexField = el(
      'input',
      'width:92px;padding:4px 8px;border-radius:4px;box-sizing:border-box;' +
        'background:var(--theme-background-secondary);color:var(--theme-text);' +
        'border:1px solid var(--theme-border);font-family:var(--font-mono);font-size:13px;',
      {
        type: 'text',
        'data-fc': 'hex',
        'aria-label': t('fullColor.hexLabel'),
        autocomplete: 'off',
        spellcheck: 'false',
      }
    );
    const button = (kind: 'copy' | 'paste', icon: string): HTMLButtonElement => {
      const b = el(
        'button',
        'width:26px;height:26px;padding:4px;display:grid;place-items:center;border-radius:6px;cursor:pointer;' +
          'background:transparent;color:var(--theme-text-muted);border:1px solid var(--theme-border);',
        {
          type: 'button',
          'data-fc': kind,
          'aria-label': t(`fullColor.${kind}`),
          title: t(`fullColor.${kind}`),
        }
      );
      b.innerHTML = icon; // static SVG constant, no user content
      return b;
    };
    const copy = button('copy', ICON_COPY);
    const paste = button('paste', ICON_CLIPBOARD);
    this.hexError = el(
      'div',
      'margin-top:4px;font-size:11px;color:var(--theme-text-muted);display:none;',
      {
        role: 'alert',
        'data-fc': 'hex-error',
      }
    );
    this.hexError.textContent = t('fullColor.hexInvalid');

    this.hexField.addEventListener('input', () => {
      this.cancelPendingPaste();
      if (parseHexInput(this.hexField.value) !== null) this.setInvalid(false);
    });
    this.hexField.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.commitTypedHex();
    });
    this.hexField.addEventListener('change', () => this.commitTypedHex());
    copy.addEventListener('click', () => {
      void navigator.clipboard?.writeText(this.getHex().replace(/^#/, '')).catch(() => undefined);
    });
    paste.addEventListener('click', () => void this.pasteFromClipboard());

    row.append(hash, this.hexField, copy, paste);
    wrap.append(row, this.hexError);
    return wrap;
  }

  private buildChips(t: (key: string) => string): HTMLElement {
    const grid = el(
      'div',
      'display:grid;grid-template-columns:34px 1fr;gap:0 10px;font-size:10px;line-height:1.25;'
    );
    const swatches = el('div', '');
    const prevSwatch = el(
      'i',
      'display:block;height:24px;border-radius:3px;border:1px solid var(--theme-border);'
    );
    prevSwatch.style.background = this.options.previousHex;
    this.currentSwatch = el(
      'i',
      'display:block;height:24px;border-radius:3px;border:1px solid var(--theme-border);'
    );
    swatches.append(prevSwatch, this.currentSwatch);

    const labels = el('div', '');
    const chip = (
      kind: 'previous' | 'current',
      hex: string
    ): { chip: HTMLElement; rgb: HTMLElement } => {
      const box = el('div', 'height:24px;', { 'data-fc': kind, 'data-hex': hex });
      const head = el('b', 'display:block;letter-spacing:0.08em;');
      head.textContent = t(`fullColor.${kind}`);
      const hexText = el('span', 'color:var(--theme-text-muted);');
      hexText.className = 'number';
      hexText.textContent = hex;
      const rgb = el('span', 'color:var(--theme-text-muted);margin-left:8px;');
      rgb.className = 'number';
      rgb.textContent = LanguageService.tInterpolate('fullColor.rgb', { rgb: hexToRgbText(hex) });
      box.append(head, hexText, rgb);
      return { chip: box, rgb };
    };
    const prev = chip('previous', this.options.previousHex);
    const cur = chip('current', this.options.initialHex);
    this.currentChip = cur.chip;
    this.currentRgb = cur.rgb;
    labels.append(prev.chip, cur.chip);
    grid.append(swatches, labels);
    return grid;
  }

  // ---- input handling ----

  private onSlider(channel: Channel, commit: boolean): void {
    this.apply({ [channel]: Number(this.sliders[channel].value) });
    if (commit) this.commit();
  }

  private onRingKey(e: KeyboardEvent): void {
    const step =
      e.key === 'ArrowRight' || e.key === 'ArrowUp'
        ? 1
        : e.key === 'ArrowLeft' || e.key === 'ArrowDown'
          ? -1
          : 0;
    if (step === 0) return;
    e.preventDefault();
    this.apply({ h: (this.hsb.h + step + 360) % 360 });
    this.commit();
  }

  private onSquareKey(e: KeyboardEvent): void {
    const moves: Record<string, Partial<Record<'s' | 'b', number>>> = {
      ArrowRight: { s: 1 },
      ArrowLeft: { s: -1 },
      ArrowUp: { b: 1 },
      ArrowDown: { b: -1 },
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    this.apply({ s: this.hsb.s + (move.s ?? 0), b: this.hsb.b + (move.b ?? 0) });
    this.commit();
  }

  private wirePointer(target: HTMLElement, kind: 'ring' | 'square'): void {
    target.addEventListener('pointerdown', (e: PointerEvent) => {
      if (kind === 'ring' && !this.onRing(e)) return;
      this.drag = kind;
      if (typeof target.setPointerCapture === 'function') {
        try {
          target.setPointerCapture(e.pointerId);
        } catch {
          // A synthetic or already-released pointer cannot be captured; the drag still works.
        }
      }
      this.pointTo(kind, e);
    });
    target.addEventListener('pointermove', (e: PointerEvent) => {
      if (this.drag === kind) this.pointTo(kind, e);
    });
    const end = (e: PointerEvent): void => {
      if (this.drag !== kind) return;
      this.drag = null;
      this.pointTo(kind, e);
      this.commit();
    };
    target.addEventListener('pointerup', end);
    target.addEventListener('pointercancel', () => {
      this.drag = null;
    });
  }

  /** True when the press is on the ring itself, not in its hole. */
  private onRing(e: PointerEvent): boolean {
    const r = this.ring.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    return Math.hypot(dx, dy) >= (r.width / 2) * RING_INNER;
  }

  private pointTo(kind: 'ring' | 'square', e: PointerEvent): void {
    if (kind === 'ring') {
      const r = this.ring.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const degrees = (Math.atan2(dx, -dy) * 180) / Math.PI;
      this.apply({ h: Math.round((degrees + 360) % 360) % 360 });
    } else {
      const r = this.square.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      this.apply({
        s: ((e.clientX - r.left) / r.width) * 100,
        b: 100 - ((e.clientY - r.top) / r.height) * 100,
      });
    }
  }

  private commitTypedHex(): void {
    const parsed = parseHexInput(this.hexField.value);
    if (parsed === null) {
      this.setInvalid(true);
      return;
    }
    this.setInvalid(false);
    this.cancelPendingPaste();
    if (parsed === this.exactHex) return; // Enter then blur must not commit twice
    this.adopt(parsed);
    this.refresh();
    this.commit();
  }

  private async pasteFromClipboard(): Promise<void> {
    const request = ++this.pasteRequest;
    let text: string;
    try {
      text = (await navigator.clipboard?.readText()) ?? '';
    } catch {
      return; // denied or unsupported: nothing pasted
    }
    if (request !== this.pasteRequest) return;
    const parsed = parseHexInput(text);
    if (parsed === null) return;
    this.adopt(parsed);
    this.refresh();
    this.commit();
  }

  private setInvalid(invalid: boolean): void {
    if (invalid) this.hexField.setAttribute('aria-invalid', 'true');
    else this.hexField.removeAttribute('aria-invalid');
    this.hexError.style.display = invalid ? 'block' : 'none';
  }

  // ---- view ----

  private renderLimitBox(): void {
    this.limitBox?.remove();
    this.limitBox = null;
    const l = this.limits;
    if (!l) return;
    const box = el(
      'div',
      'position:absolute;pointer-events:none;border:1.5px dashed #fff;box-shadow:0 0 0 1px #0007;' +
        'box-sizing:border-box;',
      { 'data-fc': 'limit-box' }
    );
    box.style.left = `${l.sMin}%`;
    box.style.width = `${l.sMax - l.sMin}%`;
    box.style.bottom = `${l.bMin}%`;
    box.style.height = `${l.bMax - l.bMin}%`;
    this.square.insertBefore(box, this.squareDot);
    this.limitBox = box;
  }

  private refresh(): void {
    const { h, s, b } = this.hsb;
    const hex = this.getHex();
    const pureHue = `hsl(${h},100%,50%)`;

    this.square.style.background = `linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,${pureHue})`;
    this.squareDot.style.left = `${s}%`;
    this.squareDot.style.bottom = `${b}%`;
    this.ringMark.style.transform = `rotate(${h}deg) translateY(-${(SIZE / 2) * (87 / 95)}px)`;

    this.ring.setAttribute('aria-valuenow', String(h));
    this.ring.setAttribute('aria-valuetext', String(h));
    this.square.setAttribute(
      'aria-valuetext',
      `${LanguageService.t('fullColor.saturation')} ${s}, ${LanguageService.t('fullColor.brightness')} ${b}`
    );

    this.tracks.h.style.background = HUE_SPECTRUM;
    this.tracks.s.style.background = `linear-gradient(to right,${hsbToHex({ h, s: 0, b: 100 })},${hsbToHex({ h, s: 100, b: 100 })})`;
    this.tracks.b.style.background = `linear-gradient(to right,#000,${hsbToHex({ h, s, b: 100 })})`;
    for (const channel of ['h', 's', 'b'] as const) {
      this.sliders[channel].value = String(this.hsb[channel]);
      this.readouts[channel].textContent = String(this.hsb[channel]);
    }

    this.hexField.value = hex.replace(/^#/, '');
    this.setInvalid(false);
    this.currentChip.dataset.hex = hex;
    this.currentSwatch.style.background = hex;
    const hexText = this.currentChip.querySelector('span');
    if (hexText) hexText.textContent = hex;
    this.currentRgb.textContent = LanguageService.tInterpolate('fullColor.rgb', {
      rgb: hexToRgbText(hex),
    });
  }
}
