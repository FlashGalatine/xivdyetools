/**
 * Whole-number HSB helpers for the beta full color picker.
 *
 * H is 0 to 359 and S and B are 0 to 100, matching the game's picker, which
 * only accepts whole numbers. The math is core's; this module only rounds.
 */
import { ColorService } from '@xivdyetools/core';

export interface Hsb {
  h: number;
  s: number;
  b: number;
}

/** Hex to whole-number HSB. H is 0 when S or B is 0 (no hue to speak of). */
export function hexToHsb(hex: string): Hsb {
  const { r, g, b } = ColorService.hexToRgb(hex);
  const hsv = ColorService.rgbToHsv(r, g, b);
  const s = Math.round(hsv.s);
  const v = Math.round(hsv.v);
  // Hue 360 is the same color as 0; the picker's hue range stops at 359.
  const h = s === 0 || v === 0 ? 0 : Math.round(hsv.h) % 360;
  return { h, s, b: v };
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
