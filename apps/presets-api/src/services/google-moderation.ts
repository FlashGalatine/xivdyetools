import type { Env, PresetModerationResult } from '../types.js';
import type { ModerationServiceLogger } from './moderation-service.js';
import { GOOGLE_MODERATION_TIMEOUT_MS, reserveGoogleModeration } from './google-moderation-budget.js';

const ENDPOINT = 'https://language.googleapis.com/v1/documents:annotateText';
const LANGUAGES = new Set(['en', 'de', 'fr', 'ja', 'ko', 'zh', 'zh-CN', 'zh-Hans']);
const SIGNALS = new Set(['Toxic', 'Derogatory', 'Insult', 'Profanity']);
const REVIEW_PRIORITY_THRESHOLD = 0.10;

function hold(exhausted = false): PresetModerationResult {
  return {
    passed: false,
    method: exhausted ? 'google_budget_exhausted' : 'google_unavailable',
    flaggedField: 'content',
    flaggedReason: exhausted
      ? 'Moderation budget exhausted — queued for manual review'
      : 'Moderation unavailable — queued for manual review',
  };
}

// The response contains only moderation categories and language. Bound the
// actual bytes even when the server omits Content-Length.
async function readResult(response: Response): Promise<unknown> {
  const reader: ReadableStreamDefaultReader<Uint8Array> | undefined = response.body?.getReader();
  if (!reader) return null;
  const bytes = new Uint8Array(32 * 1024);
  let offset = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return JSON.parse(new TextDecoder().decode(bytes.subarray(0, offset)));
    if (value.length > bytes.length - offset) {
      void reader.cancel().catch(() => undefined);
      return null;
    }
    bytes.set(value, offset);
    offset += value.length;
  }
}

function verdict(result: unknown): PresetModerationResult {
  if (!result || typeof result !== 'object' ||
      !('language' in result) || typeof result.language !== 'string' || !LANGUAGES.has(result.language) ||
      !('moderationCategories' in result) || !Array.isArray(result.moderationCategories)) {
    return hold();
  }
  const scores: Record<string, number> = {};
  const categories: unknown[] = result.moderationCategories;
  for (const category of categories) {
    if (!category || typeof category !== 'object' || !('name' in category) || typeof category.name !== 'string') {
      return hold();
    }
    const { name } = category;
    if (!SIGNALS.has(name)) continue;
    const confidence = 'confidence' in category ? category.confidence : undefined;
    if (Object.hasOwn(scores, name) || typeof confidence !== 'number' ||
        !Number.isFinite(confidence) || confidence < 0 || confidence > 1) {
      return hold();
    }
    scores[name] = confidence;
  }
  if (Object.keys(scores).length !== SIGNALS.size) return hold();
  if (Object.values(scores).some(score => score >= REVIEW_PRIORITY_THRESHOLD)) {
    return {
      passed: false, method: 'google', reviewPriority: 'high', scores, flaggedField: 'content',
      flaggedReason: 'Google moderation prioritized content for review',
    };
  }
  return { passed: false, method: 'google', reviewPriority: 'normal', scores };
}

/** One provider, one feature and at most one outbound attempt per reservation. */
export async function checkWithGoogle(
  text: string,
  env: Env,
  logger?: ModerationServiceLogger
): Promise<PresetModerationResult> {
  const key = env.GOOGLE_MODERATION_API_KEY?.trim();
  if (!key) return hold();

  const signal = AbortSignal.timeout(GOOGLE_MODERATION_TIMEOUT_MS);
  try {
    // If D1 stalls, the caller can queue the preset. A late commit may consume
    // capacity, but cannot resume this request or start a fetch.
    const deadline = new Promise<never>((_, reject) => {
      signal.addEventListener('abort', () => reject(new Error('Google moderation timeout')), { once: true });
    });
    const reservation = await Promise.race([reserveGoogleModeration(env.DB, text), deadline]);
    if (reservation === 'exhausted') return hold(true);
    if (reservation === 'warning') logger?.warn?.('Google moderation reached 40,000 units in 32 days');
    signal.throwIfAborted();
    const response = await Promise.race([deadline, fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        document: { type: 'PLAIN_TEXT', content: text },
        features: { moderateText: true },
      }),
      redirect: 'manual',
      signal,
    })]);
    if (!response.ok) {
      void response.body?.cancel().catch(() => undefined);
      logger?.error('Google moderation request failed', undefined, { status: response.status });
      return hold();
    }
    const result = await Promise.race([deadline, readResult(response)]);
    signal.throwIfAborted();
    return verdict(result);
  } catch {
    // Provider errors may quote submitted text, and database errors can include SQL.
    logger?.error('Google moderation unavailable');
    return hold();
  }
}
