import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

function labels(locale: string) {
  return JSON.parse(readFileSync(resolve('src/locales', locale + '.json'), 'utf8'));
}

describe('Swatch Matcher guidance', () => {
  it.each(['en', 'ja', 'de', 'fr', 'ko', 'zh'])(
    'names both accepted hex lengths in %s',
    (locale) => {
      expect(labels(locale).fullColor.hexInvalid).toMatch(/3.*6/);
    }
  );

  // Lobby 202 and 236. Compact chips use their own shorter labels.
  it.each([
    ['ko', '머리 색', '피부색'],
    ['zh', '发色', '肤色'],
  ])('uses the character creation sheet headings in %s', (locale, hairColors, skinColors) => {
    expect(labels(locale).tools.character).toMatchObject({ hairColors, skinColors });
  });
});
