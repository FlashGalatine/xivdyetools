/**
 * Whole-number HSB helpers for the beta full color picker.
 *
 * H is 0 to 359 and S and B are 0 to 100, matching the game's picker, which
 * only accepts whole numbers. The hex-to-HSB math is done here on the exact RGB integers, with integer
 * half-up rounding so an exact .5 never falls to float error; core supplies
 * the hex parsing and the HSB-to-RGB conversion.
 */
import { ColorService } from '@xivdyetools/core';

export interface Hsb {
  h: number;
  s: number;
  b: number;
}

/** Round the fraction n/m half up using integers only (n >= 0, m > 0). */
function roundDiv(n: number, m: number): number {
  return Math.floor((2 * n + m) / (2 * m));
}

/**
 * Hex to whole-number HSB, rounded once (half up) from the exact RGB. Core's
 * rgbToHsv already rounds to 2 decimals, so rounding its result again would
 * disagree with the game for about 0.4% of colors. Integer arithmetic keeps an
 * exact .5 from landing just under the halfway point. H is 0 when S or B is 0.
 */
export function hexToHsb(hex: string): Hsb {
  const { r, g, b } = ColorService.hexToRgb(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const s = max === 0 ? 0 : roundDiv(100 * d, max);
  const v = roundDiv(100 * max, 255);
  if (s === 0 || v === 0) return { h: 0, s, b: v };
  // Hue in degrees, times d, so the whole thing stays an integer.
  let num: number;
  if (max === r) num = 60 * (g - b) + (g < b ? 360 * d : 0);
  else if (max === g) num = 60 * (b - r) + 120 * d;
  else num = 60 * (r - g) + 240 * d;
  // Hue 360 is the same color as 0; the picker's hue range stops at 359.
  return { h: roundDiv(num, d) % 360, s, b: v };
}

/** HSB to `#RRGGBB`, uppercase. */
export function hsbToHex(hsb: Hsb): string {
  const { r, g, b } = ColorService.hsvToRgb(hsb.h, hsb.s, hsb.b);
  const part = (n: number): string => Math.round(n).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase();
}

/**
 * Parse what a person typed or pasted into the hex field: optional `#`,
 * 6 digits or 3-digit shorthand, surrounding space ignored.
 * Returns `#RRGGBB` uppercase, or null when it is not a color.
 */
export function parseHexInput(raw: string): string | null {
  const text = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(text)) return `#${text.toUpperCase()}`;
  if (/^[0-9a-fA-F]{3}$/.test(text)) {
    const [r, g, b] = text;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return null;
}

/** `#7B7DBD` to `"123, 125, 189"`. */
export function hexToRgbText(hex: string): string {
  const { r, g, b } = ColorService.hexToRgb(hex);
  return `${r}, ${g}, ${b}`;
}
