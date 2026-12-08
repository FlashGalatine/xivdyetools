/**
 * /swatch Command Handler (Adapter) — 5.0 character-file frame.
 *
 * The 4.x index/grid subcommands are replaced by a required `file:`
 * attachment (.chara). This worker DOES receive the file — it downloads the
 * attachment (size-capped), passes its bytes to bot-logic's executeSwatch
 * (the xivcharakit-backed facade: key presence not TypeName, gamma on the floats, flag
 * gating, never Base64Image), and posts the rendered card. A file that fails
 * to parse is embed text in the reader's language, never a frame (since
 * HC-002 it no longer carries the parser's English reason).
 *
 * FINDING-033 (2026-08-21 security audit): the download is hardened the way
 * image-worker hardens `/extractor image` — the guards live in
 * `utils/chara-attachment.ts`, shared with `/glamour`. The current facade
 * returns fixed library refusals; bot-logic does not relay legacy parser
 * messages or raw field values. Replies still pass through the shared embed
 * sanitiser before the PUBLIC edit (FINDING-019, defense in depth).
 *
 * `color:` (a typed hex, the nearest-dye sheet) is published on the beta bot
 * only, and this handler reads it only when `ENVIRONMENT` is not
 * `production`. So the `file:` attachment is required on production — a
 * `color` there (a stale client or a hand-built interaction) is ignored and
 * gets the missing-file reply — and optional beside `color:` on the beta bot.
 * There, a color with no file skips the download; a file and a color run the
 * file path, and bot-logic notes the color was ignored; neither is the
 * ephemeral `errors.swatchNeedsInput` reply.
 *
 * @module handlers/commands/swatch
 */

import type { ExtendedLogger } from '@xivdyetools/logger';
import { deferredResponse, errorEmbed, ephemeralResponse } from '../../utils/response.js';
import { safeEditOriginalResponse } from '../../utils/discord-api.js';
import { checkCharaAttachment, downloadCharaAttachment } from '../../utils/chara-attachment.js';
import { renderSvgToPng } from '../../services/svg/renderer.js';
import { createTranslator, createUserTranslator } from '../../services/bot-i18n.js';
import { discordLocaleToLocaleCode, type LocaleCode } from '../../services/i18n.js';
import {
  executeSwatch,
  sanitizeEmbedText,
  type SwatchInput,
  type SwatchSlotOption,
} from '@xivdyetools/bot-logic';
import { getUserPreferences } from '../../services/preferences.js';
import { markCommandOutcome, classifyError } from '../../services/command-trace.js';
import type { Env, DiscordInteraction } from '../../types/env.js';

/** Cap on the sanitised parse-error text that goes into the public embed. */
const MAX_ERROR_TEXT = 1024;

const SLOT_VALUES: readonly SwatchSlotOption[] = [
  'skin',
  'hair',
  'highlights',
  'eyes',
  'lip',
  'facepaint',
  'limbal',
];

export async function handleSwatchCommand(
  interaction: DiscordInteraction,
  env: Env,
  ctx: ExecutionContext,
  logger?: ExtendedLogger
): Promise<Response> {
  const userId = interaction.member?.user?.id ?? interaction.user?.id;
  const t = userId
    ? await createUserTranslator(env.KV, userId, interaction.locale, logger)
    : createTranslator(discordLocaleToLocaleCode(interaction.locale ?? 'en') ?? 'en');
  const theme = userId ? (await getUserPreferences(env.KV, userId)).theme : undefined;

  const options = interaction.data?.options || [];
  const orderRaw = options.find((opt) => opt.name === 'order')?.value as string | undefined;
  const slotRaw = options.find((opt) => opt.name === 'slot')?.value as string | undefined;

  // `color:` exists on the beta bot only; production never reads it. An absent
  // option stays `undefined` — bot-logic reads any string, '' included, as a
  // color given.
  const fullColor = env.ENVIRONMENT !== 'production';
  const colorValue = fullColor ? options.find((opt) => opt.name === 'color')?.value : undefined;
  const colorRaw = typeof colorValue === 'string' ? colorValue : undefined;
  const hasFile = options.some((opt) => opt.name === 'file');

  // Decided before the attachment checks: with no file, a beta color goes
  // straight to the sheet and a beta call with neither gets its own reply.
  // Production with no file falls through to today's missing-file reply.
  let fileUrl: string | null = null;
  if (!hasFile && colorRaw === undefined && fullColor) {
    return ephemeralResponse(t.t('errors.swatchNeedsInput'));
  }
  if (hasFile || colorRaw === undefined) {
    const attachment = checkCharaAttachment(interaction, t);
    if (!attachment.ok) {
      return ephemeralResponse(attachment.message);
    }
    fileUrl = attachment.url;
  }

  const input: SwatchInput = {
    locale: t.getLocale(),
    logger,
  };
  if (theme) input.theme = theme;
  if (orderRaw === 'hardest' || orderRaw === 'slots') input.order = orderRaw;
  if (slotRaw && (SLOT_VALUES as readonly string[]).includes(slotRaw)) {
    input.slot = slotRaw as SwatchSlotOption;
  }
  // Beside a file, bot-logic ignores the color and says so in the embed.
  if (colorRaw !== undefined) input.color = colorRaw;

  const deferResponse = deferredResponse();
  ctx.waitUntil(processSwatchCommand(interaction, env, fileUrl, input, logger));
  return deferResponse;
}

/**
 * The deferred work. `fileUrl` is null on the beta color path, which skips
 * the download and goes straight to `executeSwatch`.
 */
async function processSwatchCommand(
  interaction: DiscordInteraction,
  env: Env,
  fileUrl: string | null,
  input: SwatchInput,
  logger?: ExtendedLogger
): Promise<void> {
  const locale: LocaleCode = input.locale;
  const t = createTranslator(locale);

  if (fileUrl !== null) {
    try {
      const file = await downloadCharaAttachment(fileUrl, t);
      if (!file.ok) {
        markCommandOutcome(interaction, 'image_input');
        await safeEditOriginalResponse(env.DISCORD_CLIENT_ID, interaction.token, {
          embeds: [errorEmbed(t.t('common.error'), file.message)],
        });
        return;
      }
      // Preserve malformed UTF-8 for the reader's validation.
      input.fileBytes = file.bytes;
    } catch (error) {
      // Only the CDN fetch and the capped read live in this try: a network
      // failure or timeout here is neither our renderer nor the user's file.
      markCommandOutcome(interaction, classifyError(error, 'unknown'));
      if (logger) logger.error('Swatch download error', error instanceof Error ? error : undefined);
      await safeEditOriginalResponse(env.DISCORD_CLIENT_ID, interaction.token, {
        embeds: [errorEmbed(t.t('common.error'), t.t('errors.generationFailed'))],
      });
      return;
    }
  }

  const result = await executeSwatch(input);

  if (!result.ok) {
    // PARSE_FAILED = the .chara file could not be read (user input);
    // GENERATION_FAILED = the card generator threw. NO_LIVE_SLOTS /
    // SLOT_MISSING / INVALID_COLOR are answered like a validation reply and
    // stay `ok`.
    if (result.error === 'PARSE_FAILED') markCommandOutcome(interaction, 'image_input');
    if (result.error === 'GENERATION_FAILED') markCommandOutcome(interaction, 'render');
    if (logger) logger.warn('Swatch command failed', { error: result.error });
    // FINDING-019: the facade returns fixed library refusals and bot-logic
    // does not relay raw parser values. This edit is public, so sanitise
    // the result as defense in depth — escape markdown /
    // masked links, defuse mentions, strip controls and cap it before it goes out.
    // INVALID_COLOR is the exception: bot-logic already sanitised and capped
    // the echoed input inside a fixed localized sentence, whose backticked
    // `#7B7DBD` example must stay a code span — a second pass would escape it.
    const message =
      result.error === 'INVALID_COLOR'
        ? result.errorMessage
        : sanitizeEmbedText(result.errorMessage, MAX_ERROR_TEXT);
    await safeEditOriginalResponse(env.DISCORD_CLIENT_ID, interaction.token, {
      embeds: [errorEmbed(t.t('common.error'), message)],
    });
    return;
  }

  try {
    const pngBuffer = await renderSvgToPng(result.svgString, { scale: 2, locale });

    await safeEditOriginalResponse(env.DISCORD_CLIENT_ID, interaction.token, {
      embeds: [
        {
          title: result.embed.title,
          description: result.embed.description,
          color: result.embed.color,
          image: { url: 'attachment://swatch.png' },
        },
      ],
      file: { name: 'swatch.png', data: pngBuffer, contentType: 'image/png' },
    });
  } catch (error) {
    markCommandOutcome(interaction, classifyError(error, 'render'));
    if (logger) logger.error('Swatch render error', error instanceof Error ? error : undefined);
    await safeEditOriginalResponse(env.DISCORD_CLIENT_ID, interaction.token, {
      embeds: [errorEmbed(t.t('common.error'), t.t('errors.generationFailed'))],
    });
  }
}
