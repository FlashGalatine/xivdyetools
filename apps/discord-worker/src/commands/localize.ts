/**
 * Slash-command localization (2026-08-20 i18n audit, F-03; extended by
 * I18N-001/I18N-002, 2026-09-19 i18n audit).
 *
 * Discord renders the command picker, option tooltips and choice dropdowns
 * from `description_localizations` / `name_localizations` on the registered
 * schema — the runtime Translator never reaches that surface. Until 5.0.x the
 * bot registered 17 commands / 152 descriptions / 166 choice labels in
 * English only, even for users with `/preferences set language:ja`; through
 * 5.5.x only the 17 top-level command descriptions were localized — every
 * subcommand, group and option tooltip (134 of 151 `description:` fields in
 * `schemas.ts`) stayed English in every locale (I18N-001).
 *
 * `localizeCommands()` deep-copies the schema and attaches, per Discord locale:
 *   - `description_localizations` on every command, subcommand, group and
 *     option, recursively, from `commands.<name>.description` /
 *     `commands.<name>.options.<path>.description` (bot-logic locale files —
 *     the key path mirrors the schema's own option nesting, e.g.
 *     `commands.dye.options.search.options.query.description`);
 *   - `name_localizations` on choice lists whose values already have
 *     localized labels elsewhere in the suite (preferences reset keys,
 *     gender / theme values, harmony types, vision lenses, dye categories,
 *     manual topics), and on the beta-only /swatch color option.
 *
 * A locale is only attached when the key resolves (the Translator returns the
 * raw key on a miss, which must never be registered) and the value fits
 * Discord's 100-character limit. Discord wants both `zh-CN` and `zh-TW`; the
 * bot ships one `zh`, so both map to it. English needs no entry — the base
 * `description` / `name` IS the English.
 *
 * Discord also caps a single command at 8,000 characters: name + description +
 * every option name/description/choice name/value, where a localized field
 * counts ONCE at its longest localization — not once per locale (I18N-001).
 * `commandCharCount()` computes that total so `localize.test.ts` can assert
 * every localized command stays under it.
 *
 * The runtime never imports this module; only `scripts/register-commands.ts`
 * (run by CI on merge) does, after `initializeLocale()` for every locale so
 * the category lookups resolve.
 */

import { createTranslator, type LocaleCode, type Translator } from '@xivdyetools/bot-logic/i18n';
import {
  getLocalizedCategory,
  getLocalizedHarmonyType,
  getLocalizedVisionType,
  getLocalizedDyeName,
  dyeService,
} from '@xivdyetools/bot-logic';
import { QUICK_PICKS } from '../services/budget/quick-picks.js';
import type { HarmonyTypeKey, VisionType } from '@xivdyetools/types';

/** Discord locale tag → bot locale. en-US / en-GB need no entry (base text is English). */
export const DISCORD_LOCALE_MAP: ReadonlyArray<readonly [discord: string, locale: LocaleCode]> = [
  ['ja', 'ja'],
  ['de', 'de'],
  ['fr', 'fr'],
  ['ko', 'ko'],
  ['zh-CN', 'zh'],
  ['zh-TW', 'zh'],
];

/** The bot locales the map above draws from (for `initializeLocale`). */
export const LOCALE_CODES: readonly LocaleCode[] = ['ja', 'de', 'fr', 'ko', 'zh'];

/** Discord's limit for command/option descriptions and choice names. */
const MAX_LEN = 100;

/** Display labels for the beta /swatch option. Its wire name remains `color`. */
const SWATCH_COLOR_OPTION_NAMES: Record<LocaleCode, string> = {
  en: 'color',
  ja: 'カラー',
  de: 'farbe',
  fr: 'couleur',
  ko: '색상',
  zh: '颜色',
};

type Localizations = Record<string, string>;

interface Choice {
  name: string;
  value: string | number;
  name_localizations?: Localizations;
}

interface Option {
  name: string;
  description: string;
  type: number;
  choices?: ReadonlyArray<Choice>;
  options?: ReadonlyArray<Option>;
  description_localizations?: Localizations;
  name_localizations?: Localizations;
  [key: string]: unknown;
}

interface Command {
  name: string;
  description: string;
  options?: ReadonlyArray<Option>;
  description_localizations?: Localizations;
  [key: string]: unknown;
}

const translators = new Map<LocaleCode, Translator>();
function tFor(locale: LocaleCode): Translator {
  let t = translators.get(locale);
  if (!t) {
    t = createTranslator(locale);
    translators.set(locale, t);
  }
  return t;
}

/**
 * Build a localizations map from a resolver. A locale is skipped when the
 * resolver returns nothing, returns the key itself (Translator miss), or the
 * text is over Discord's limit.
 */
function buildLocalizations(
  resolve: (t: Translator, locale: LocaleCode) => string | undefined,
  key?: string,
): Localizations | undefined {
  const out: Localizations = {};
  for (const [discord, locale] of DISCORD_LOCALE_MAP) {
    const value = resolve(tFor(locale), locale);
    if (!value || value === key || value.length > MAX_LEN) continue;
    out[discord] = value;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/** `t.t(key)` guarded against the raw-key miss. */
function keyed(key: string): Localizations | undefined {
  return buildLocalizations((t) => t.t(key), key);
}

const snakeToCamel = (s: string): string => s.replace(/[-_]([a-z0-9])/g, (_, c: string) => c.toUpperCase());

/** Option values whose preference key is not the plain camelCase of the value. */
const PREF_KEY_ALIASES: Record<string, string> = { show_deltae: 'showDeltaE' };

/**
 * Choice-name localizer per (command, option). Returns the localizations for
 * one choice value, or undefined when that list is intentionally not
 * localized (matching-method tags, language endonyms, preset categories…).
 */
function choiceLocalizations(command: string, option: string, value: string, name: string): Localizations | undefined {
  if ((command === 'swatch' && option === 'order') || (command === 'preset' && option === 'sort')) {
    const key = `commands.${command}.choices.${option}.${value}`;
    const emoji = name.match(/^(\P{Letter}+) /u)?.[1];
    return buildLocalizations((t) => {
      const label = t.t(key);
      return label === key ? undefined : emoji ? `${emoji} ${label}` : label;
    });
  }
  if (command === 'swatch' && option === 'slot') {
    const key = `card.swatchSlotName.${value}`;
    const emoji = name.match(/^(\P{Letter}+) /u)?.[1];
    return buildLocalizations((t) => {
      const label = t.t(key);
      return label === key ? undefined : emoji ? `${emoji} ${label}` : label;
    });
  }
  if (command === 'preferences' && option === 'key') {
    return keyed(`preferences.keys.${PREF_KEY_ALIASES[value] ?? snakeToCamel(value)}`);
  }
  if (command === 'preferences' && option === 'gender') {
    return keyed(`preferences.values.${value}`);
  }
  if (command === 'preferences' && option === 'theme') {
    const emoji = value === 'light' ? '☀️' : '🌙';
    const key = value === 'light' ? 'preferences.values.themeLight' : 'preferences.values.themeDark';
    return buildLocalizations((t) => {
      const v = t.t(key);
      return v === key ? undefined : `${emoji} ${v}`;
    });
  }
  if (command === 'harmony' && option === 'type') {
    // TERM-001: core owns the harmony vocabulary — the same names web-app and
    // og-worker render. This list used to come from bot-logic's own
    // `harmony.*` keys, so Discord's picker disagreed with the web app.
    const key = snakeToCamel(value) as HarmonyTypeKey;
    return buildLocalizations((_t, locale) => {
      const v = getLocalizedHarmonyType(key, locale);
      return v === key ? undefined : v;
    });
  }
  if ((command === 'accessibility' || command === 'a11y') && option === 'vision') {
    // `all` is a bot-only choice with no core counterpart; the lenses come from
    // core (TERM-001).
    if (value === 'all') return keyed('accessibility.allLenses');
    const key = value as VisionType;
    return buildLocalizations((_t, locale) => {
      const v = getLocalizedVisionType(key, locale);
      return v === key ? undefined : v;
    });
  }
  if (command === 'budget' && option === 'preset') {
    // I18N-006: these 22 choices are DYE NAMES, and core has all 125 localized —
    // they were the last English-only choice list of any size, and it grew 5 → 22
    // when 4.1.1 swapped the metallic/pastel picks for the Cosmic dyes. The
    // emoji prefix is kept; Discord renders it, it is never drawn by resvg.
    const pick = QUICK_PICKS.find((p) => p.id === value);
    if (!pick) return undefined;
    const dye = dyeService.getByStainId(pick.targetDyeId);
    if (!dye) return undefined;
    return buildLocalizations((_t, locale) => {
      const name = getLocalizedDyeName(dye.itemID, dye.name, locale);
      return name === dye.name ? undefined : `${pick.emoji} ${name}`;
    });
  }
  if (command === 'dye' && option === 'category') {
    // Core locale `categories` (Reds → 赤系 / Rot / …) — needs initializeLocale()
    return buildLocalizations((_t, locale) => {
      const v = getLocalizedCategory(value, locale);
      return v === value ? undefined : v;
    });
  }
  if (command === 'manual' && option === 'topic') {
    // I18N-002: five of the six topics have a short localized name at
    // `manual5.topics.<camelCase>.name` (the same names the /manual embed
    // itself renders). `match_image` renders from a separate `matchImageHelp.*`
    // section with no short "name" of its own — manual.ts's own TOPIC_KEYS
    // mirrors this split — so it falls back to `matchImageHelp.title`, the
    // closest short label, which fits Discord's 100-char cap.
    if (value === 'match_image') return keyed('matchImageHelp.title');
    return keyed(`manual5.topics.${snakeToCamel(value)}.name`);
  }
  return undefined;
}

/**
 * Recursively attach `description_localizations` (from the key path mirroring
 * the schema's own option nesting) and supported `name_localizations` to
 * options and choices, including those under subcommands and groups.
 *
 * @param keyPrefix the locale key prefix for THIS option's own description —
 *   `commands.<cmd>.options` at the top level, `<parent>.options` one level
 *   deeper for every nested option/subcommand.
 */
function localizeOption(command: string, keyPrefix: string, option: Option): Option {
  const out: Option = { ...option };
  const desc = keyed(`${keyPrefix}.${option.name}.description`);
  if (desc) out.description_localizations = desc;
  if (keyPrefix === 'commands.swatch.options' && option.name === 'color') {
    out.name_localizations = buildLocalizations((_t, locale) => SWATCH_COLOR_OPTION_NAMES[locale]);
  }
  if (option.choices) {
    out.choices = option.choices.map((c) => {
      const loc = typeof c.value === 'string' ? choiceLocalizations(command, option.name, c.value, c.name) : undefined;
      return loc ? { ...c, name_localizations: loc } : { ...c };
    });
  }
  if (option.options) {
    const childPrefix = `${keyPrefix}.${option.name}.options`;
    out.options = option.options.map((o) => localizeOption(command, childPrefix, o));
  }
  return out;
}

/**
 * Deep-copy the command schema with Discord localizations attached.
 * Pure: the input array is never mutated.
 */
export function localizeCommands<T extends readonly Command[]>(commands: T): Command[] {
  return commands.map((cmd) => {
    const out: Command = { ...cmd };
    const desc = keyed(`commands.${cmd.name}.description`);
    if (desc) out.description_localizations = desc;
    if (cmd.options) {
      const prefix = `commands.${cmd.name}.options`;
      out.options = cmd.options.map((o) => localizeOption(cmd.name, prefix, o));
    }
    return out;
  });
}

// ============================================================================
// Discord's 8,000-character per-command payload cap (I18N-001)
// ============================================================================

const strLen = (s?: string): number => s?.length ?? 0;

/**
 * What ONE field costs against the cap: the longest of its default value and
 * its localizations. Discord's rule, verbatim: "When localization fields are
 * present, only the longest localization for each field (including the default
 * value) is counted towards the size limit." Summing every locale — this
 * function's first draft — put `/preferences` at 9,909 and looked like a
 * blocker; counted Discord's way it is a fraction of that.
 */
const fieldLen = (base?: string, loc?: Localizations): number =>
  Object.values(loc ?? {}).reduce((max, v) => Math.max(max, v.length), strLen(base));

function optionCharCount(o: Option): number {
  let total = fieldLen(o.name, o.name_localizations) + fieldLen(o.description, o.description_localizations);
  for (const c of o.choices ?? []) {
    total += fieldLen(c.name, c.name_localizations) + String(c.value).length;
  }
  for (const sub of o.options ?? []) total += optionCharCount(sub);
  return total;
}

/**
 * Discord's per-command character budget (8,000): name + description + every
 * option name / description / choice name / choice value, each field counted
 * once at its longest localization. `register-commands.ts` has no dry-run
 * against this cap, so `localize.test.ts` asserts it here instead.
 * https://docs.discord.com/developers/interactions/application-commands
 */
export function commandCharCount(cmd: Command): number {
  let total = strLen(cmd.name) + fieldLen(cmd.description, cmd.description_localizations);
  for (const o of cmd.options ?? []) total += optionCharCount(o);
  return total;
}

/** Count attached localizations (for the register script's summary line). */
export function countLocalizations(commands: readonly Command[]): {
  descriptions: number;
  choiceNames: number;
} {
  let descriptions = 0;
  let choiceNames = 0;
  const walk = (opts?: ReadonlyArray<Option>): void => {
    for (const o of opts ?? []) {
      if (o.description_localizations) descriptions++;
      for (const c of o.choices ?? []) if (c.name_localizations) choiceNames++;
      walk(o.options);
    }
  };
  for (const c of commands) {
    if (c.description_localizations) descriptions++;
    walk(c.options);
  }
  return { descriptions, choiceNames };
}
