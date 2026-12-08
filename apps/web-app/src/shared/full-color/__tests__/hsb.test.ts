import { describe, it, expect } from 'vitest';
import { hexToHsb, hsbToHex, parseHexInput, hexToRgbText } from '../hsb';

describe('hexToHsb / hsbToHex', () => {
  it('converts to whole-number HSB', () => {
    expect(hexToHsb('#7B7DBD')).toEqual({ h: 238, s: 35, b: 74 });
    expect(hexToHsb('#808080')).toEqual({ h: 0, s: 0, b: 50 });
    expect(hexToHsb('#000000')).toEqual({ h: 0, s: 0, b: 0 });
  });

  it('converts back to uppercase hex', () => {
    expect(hsbToHex({ h: 238, s: 35, b: 74 })).toBe('#7B7DBD');
    expect(hsbToHex({ h: 0, s: 100, b: 100 })).toBe('#FF0000');
    expect(hsbToHex({ h: 31, s: 100, b: 100 })).toBe('#FF8400');
  });
});

describe('hexToHsb rounding', () => {
  it('rounds once from the exact RGB, not from the already-rounded core result', () => {
    // exact S 0.4975 -> 0
    expect(hexToHsb('#C9C8C8')).toEqual({ h: 0, s: 0, b: 79 });
    // exact H 239.496 -> 239
    expect(hexToHsb('#000177').h).toBe(239);
  });

  it('wraps hue 360 to 0', () => {
    // exact H 359.76 rounds to 360
    expect(hexToHsb('#FF0001').h).toBe(0);
  });

  it("matches the benchmark's Snow White readout and nudge result", () => {
    expect(hexToHsb('#E4DFD0')).toEqual({ h: 45, s: 9, b: 89 });
    expect(hsbToHex({ h: 45, s: 9, b: 89 })).toBe('#E3DECF');
  });
});

describe('hexToHsb exact halves', () => {
  it('rounds an exact .5 up, not down on float error', () => {
    expect(hexToHsb('#001801').h).toBe(123); // exact 122.5
    expect(hexToHsb('#281711').s).toBe(58); // exact 57.5
  });
});

/** Nearest integer to n/m, ties up, found by cross-multiplication (no division). */
function nearest(n: number, m: number, max: number): number {
  for (let k = 0; k <= max; k++) {
    // k is right when n/m < k + 0.5, i.e. 2n < (2k + 1) m
    if (2 * n < (2 * k + 1) * m) return k;
  }
  return max;
}

function referenceHsb(rgb: number): { h: number; s: number; b: number } {
  const r = (rgb >> 16) & 255;
  const g = (rgb >> 8) & 255;
  const b = rgb & 255;
  const hi = Math.max(r, g, b);
  const lo = Math.min(r, g, b);
  const d = hi - lo;
  const s = hi === 0 ? 0 : nearest(100 * d, hi, 100);
  const v = nearest(100 * hi, 255, 100);
  if (s === 0 || v === 0) return { h: 0, s, b: v };
  // Exact hue x d, by walking the six sectors of the color wheel.
  const sector = hi === r ? (g >= b ? 0 : 5) : hi === g ? 2 : 4;
  const edge = hi === r ? (g >= b ? g - b : b - g) : hi === g ? b - r : r - g;
  const from = sector * 60 * d;
  const degrees = hi === r && g < b ? 360 * d - 60 * edge : from + 60 * edge;
  return { h: nearest(degrees, d, 360) % 360, s, b: v };
}

describe('hexToHsb against an integer reference', () => {
  it('agrees on a deterministic sample of 5,000+ colors', () => {
    const toHex = (n: number): string => '#' + n.toString(16).padStart(6, '0');
    let checked = 0;
    for (let n = 0; n <= 0xffffff; n += 3000) {
      expect(hexToHsb(toHex(n))).toEqual(referenceHsb(n));
      checked++;
    }
    expect(checked).toBeGreaterThanOrEqual(5000);
  });
});

describe('parseHexInput', () => {
  it('accepts 6 digits, optional #, 3-digit shorthand and surrounding space', () => {
    expect(parseHexInput(' 7b7dbd ')).toBe('#7B7DBD');
    expect(parseHexInput('#abc')).toBe('#AABBCC');
  });

  it('rejects anything else', () => {
    for (const bad of ['', '#12', 'zzzzzz', '#7b7dbd0', '7b 7dbd']) {
      expect(parseHexInput(bad)).toBeNull();
    }
  });
});

describe('hexToRgbText', () => {
  it('formats channels', () => {
    expect(hexToRgbText('#7B7DBD')).toBe('123, 125, 189');
  });
});
