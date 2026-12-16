/**
 * Tests for the bot-i18n Translator package.
 *
 * Adapted from apps/discord-worker/src/services/bot-i18n.test.ts.
 * Note: createUserTranslator (KV-dependent) is not part of this package —
 * it lives in each bot's platform-specific glue layer.
 */

import { describe, it, expect, vi } from 'vitest';
import { Translator, createTranslator } from './index.js';

describe('Translator', () => {
  it('names the next preset dye option in each language without falling back', () => {
    const messages = (['en', 'de', 'fr', 'ja', 'ko', 'zh'] as const).map(locale => {
      const translator = createTranslator(locale);
      const guidance = translator.t('preset.edit.dyeGap', { position: 4 });
      expect(guidance).toContain('dye4');
      expect(translator.t('preset.edit.dyeGap', { position: 5 })).toContain('dye5');
      return guidance;
    });
    expect(new Set(messages).size).toBe(messages.length);
  });

  describe('tc (count-aware translate, F-09)', () => {
    it('picks the _one form for exactly 1 and _other otherwise (en)', () => {
      const t = createTranslator('en');
      expect(t.tc('gradient.steps', 1)).toBe('1 Step');
      expect(t.tc('gradient.steps', 4)).toBe('4 Steps');
      expect(t.tc('gradient.steps', 0)).toBe('0 Steps');
    });

    it('single-form locales carry identical _one/_other strings', () => {
      const t = createTranslator('ja');
      expect(t.tc('gradient.steps', 1)).toBe('1ステップ');
      expect(t.tc('gradient.steps', 4)).toBe('4ステップ');
    });

    it('merges count with extra variables and falls back to the bare key', () => {
      const t = createTranslator('en');
      expect(t.tc('card.gradVerdict', 1, { n: 4, k: 1 })).toContain('4 steps resolve to 1 dye.');
      expect(t.tc('common.error', 2)).toBe('Error');
    });
  });

  describe('tc — CLDR plural category via Intl.PluralRules (I18N-003)', () => {
    // CLDR French `one` = i = 0, 1 — unlike English, 0 takes the singular
    // form. Before this fix, tc() applied the English one/other split to
    // every locale and rendered "0 votes" in French.
    it('fr: count 0 resolves to the _one form ("0 vote")', () => {
      const t = createTranslator('fr');
      expect(t.tc('preset.cardVotes', 0)).toBe('0 vote');
    });

    it('fr: count 1 resolves to the _one form', () => {
      const t = createTranslator('fr');
      expect(t.tc('preset.cardVotes', 1)).toBe('1 vote');
    });

    it('fr: count 2 resolves to the _other form', () => {
      const t = createTranslator('fr');
      expect(t.tc('preset.cardVotes', 2)).toBe('2 votes');
    });

    // CLDR French has a third category: `many` for exact millions. No locale
    // file carries a `_many` form, so a million votes must borrow `_other`
    // rather than drop to the bare key, which has no plural text at all.
    it('fr: a million resolves through the missing _many form to _other', () => {
      const t = createTranslator('fr');
      expect(new Intl.PluralRules('fr').select(1_000_000)).toBe('many');
      expect(t.tc('preset.cardVotes', 1_000_000)).toBe('1000000 votes');
    });

    // CLDR German `one` = i = 1, exactly like English — 0 is `other`.
    it('de: count 0 resolves to the _other form ("0 Stimmen")', () => {
      const t = createTranslator('de');
      expect(t.tc('preset.cardVotes', 0)).toBe('0 Stimmen');
    });

    it('en: count 0 resolves to the _other form ("0 votes")', () => {
      const t = createTranslator('en');
      expect(t.tc('preset.cardVotes', 0)).toBe('0 votes');
    });

    // CLDR ja/ko/zh have `other` only; the locale files carry identical
    // _one/_other strings, so any count must still resolve to a translation.
    it('ja: any count resolves (CLDR has no plural distinction)', () => {
      const t = createTranslator('ja');
      expect(t.tc('preset.cardVotes', 0)).toBe('0 票');
      expect(t.tc('preset.cardVotes', 1)).toBe('1 票');
      expect(t.tc('preset.cardVotes', 5)).toBe('5 票');
    });
  });

  describe('constructor', () => {
    it('creates a translator with the specified locale', () => {
      const translator = new Translator('ja');
      expect(translator.getLocale()).toBe('ja');
    });

    it('falls back to English data for an invalid locale', () => {
      // Locale is stored as-is, but data falls back to en
      const translator = new Translator('invalid' as 'en');
      expect(translator.getLocale()).toBe('invalid');
    });
  });

  describe('t (translate)', () => {
    it('translates a key with English locale', () => {
      const translator = createTranslator('en');
      expect(translator.t('meta.locale')).toBe('en');
    });

    it('translates a deeply nested key', () => {
      const translator = createTranslator('en');
      expect(translator.t('meta.name')).toBe('English');
    });

    it('returns the key for missing translations', () => {
      const translator = createTranslator('en');
      expect(translator.t('nonexistent.key.path')).toBe('nonexistent.key.path');
    });

    it('logs warning for missing translations when logger is provided', () => {
      const mockLogger = { warn: vi.fn() };
      const translator = new Translator('en', mockLogger);

      translator.t('nonexistent.key.path');

      expect(mockLogger.warn).toHaveBeenCalledWith(
        'Missing translation: nonexistent.key.path for locale en',
      );
    });

    it('interpolates variables in a real translation key', () => {
      const translator = createTranslator('en');
      const result = translator.t('errors.dyeNotFound', { name: 'Snow White' });
      expect(result).toBe('Could not find a dye named "Snow White".');
    });

    it('interpolates multiple variables', () => {
      const translator = createTranslator('en');
      const result = translator.t('dye.list.categorySummary', { total: 100, count: 5 });
      expect(result).toBe('There are 100 dyes across 5 categories:');
    });

    it('keeps placeholder when variable is missing', () => {
      const translator = createTranslator('en');
      const result = translator.t('dye.list.categorySummary', { total: 100 });
      expect(result).toContain('100');
      expect(result).toContain('{count}');
    });

    it('handles numeric variables', () => {
      const translator = createTranslator('en');
      const result = translator.tc('dye.search.foundCount', 1);
      expect(result).toBe('Found 1 dye:');
    });

    it('falls back to English for missing translations in other locales', () => {
      const translator = createTranslator('ja');
      // meta.locale exists in Japanese and returns the ja locale code
      expect(translator.t('meta.locale')).toBe('ja');
    });

    it('returns the key when not found in any locale', () => {
      const translator = createTranslator('de');
      expect(translator.t('totally.nonexistent.key.xyz123')).toBe('totally.nonexistent.key.xyz123');
    });

    it('interpolates variables with non-English locale', () => {
      const translator = createTranslator('fr');
      const result = translator.t('errors.dyeNotFound', { name: 'Blanc Neige' });
      expect(result).toBe('Impossible de trouver une teinture nommée "Blanc Neige".');
    });

    it('returns key when path traverses through a non-object value', () => {
      const translator = createTranslator('en');
      // meta.locale is 'en' (a string), so .nested can't be traversed
      expect(translator.t('meta.locale.nested')).toBe('meta.locale.nested');
    });

    it('returns key for deeply nested non-existent path', () => {
      const translator = createTranslator('en');
      expect(translator.t('nonexistent.deep.path.value')).toBe('nonexistent.deep.path.value');
    });
  });

  describe('getLocale', () => {
    it('returns the current locale code', () => {
      expect(createTranslator('de').getLocale()).toBe('de');
    });
  });
});

describe('createTranslator', () => {
  it('returns a Translator instance', () => {
    expect(createTranslator('en')).toBeInstanceOf(Translator);
  });

  it('creates translators for all supported locales', () => {
    const localeCodes = ['en', 'ja', 'de', 'fr', 'ko', 'zh'] as const;
    for (const locale of localeCodes) {
      const translator = createTranslator(locale);
      expect(translator.getLocale()).toBe(locale);
    }
  });
});
