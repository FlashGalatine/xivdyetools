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
