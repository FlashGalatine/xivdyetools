import { describe, it, expect } from 'vitest';
import { RACE_SUBRACES } from '@xivdyetools/types';
import type { Gender } from '@xivdyetools/types';
import { skinLimitsFor, isInsideSkinLimits } from '../skin-color-limits';

describe('skinLimitsFor', () => {
  it('returns the benchmark limits', () => {
    expect(skinLimitsFor('Duskwight', 'Female')).toEqual({ sMin: 1, sMax: 63, bMin: 15, bMax: 97 });
    expect(skinLimitsFor('Highlander', 'Male')).toEqual({ sMin: 5, sMax: 57, bMin: 15, bMax: 84 });
    expect(skinLimitsFor('Xaela', 'Male')).toEqual({ sMin: 1, sMax: 72, bMin: 15, bMax: 89 });
    expect(skinLimitsFor('TheLost', 'Female')).toEqual({ sMin: 0, sMax: 83, bMin: 9, bMax: 100 });
  });

  it('returns a sane record for every clan and gender (32 cases)', () => {
    let n = 0;
    for (const clans of Object.values(RACE_SUBRACES)) {
      for (const clan of clans) {
        for (const gender of ['Male', 'Female'] as Gender[]) {
          const l = skinLimitsFor(clan, gender);
          expect(l.sMin).toBeLessThanOrEqual(l.sMax);
          expect(l.bMin).toBeLessThanOrEqual(l.bMax);
          n++;
        }
      }
    }
    expect(n).toBe(32);
  });
});

describe('isInsideSkinLimits', () => {
  const L = skinLimitsFor('Midlander', 'Male');

  it('has the expected Midlander men limits', () => {
    expect(L).toEqual({ sMin: 5, sMax: 57, bMin: 15, bMax: 90 });
  });

  it('includes both ends and ignores hue', () => {
    expect(isInsideSkinLimits({ h: 200, s: 57, b: 90 }, L)).toBe(true);
    expect(isInsideSkinLimits({ h: 0, s: 5, b: 15 }, L)).toBe(true);
  });

  it('excludes values outside, rounding S and B first', () => {
    expect(isInsideSkinLimits({ h: 200, s: 58, b: 90 }, L)).toBe(false);
    expect(isInsideSkinLimits({ h: 200, s: 30, b: 14 }, L)).toBe(false);
    expect(isInsideSkinLimits({ h: 200, s: 57.4, b: 90.4 }, L)).toBe(true);
    expect(isInsideSkinLimits({ h: 200, s: 57.6, b: 90 }, L)).toBe(false);
  });
});
