/**
 * Moderation Service
 * Multi-language profanity filtering with local lists and one external scorer
 *
 * ARCHITECTURE: Uses lazy initialization with dependency injection for testability.
 * Production code uses the default profanity lists, while tests can inject custom patterns.
 */

import type { Env, ModerationResult, PresetModerationResult } from '../types.js';
import { profanityLists } from '../data/profanity/index.js';
import { checkWithGoogle } from './google-moderation.js';
import { metadataModerationEnabled, presetModerationInput } from './preset-moderation-input.js';

/**
 * FINDING-011 (2026-08-29 security audit): minimal logger interface for this
 * module — mirrors preset-service.ts's PresetServiceLogger shape so callers
 * without a request-scoped logger (tests, this module's own defaults) keep
 * getting `console` behaviour via the `(logger ?? console)` fallback used
 * throughout this file.
 */
export interface ModerationServiceLogger {
  error(message: string, ...args: unknown[]): void;
  warn?(message: string): void;
}

// ============================================
// LOCAL PROFANITY FILTER
// ============================================

/**
 * Escape special regex characters
 */
export function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Compiled profanity data structure
 * Uses a single combined regex for efficiency and ReDoS protection
 */
interface CompiledProfanity {
  // Set for O(1) substring lookup (fast path)
  wordSet: Set<string>;
  // Combined regex with all ASCII-ish words for word boundary matching
  // Using a single regex with alternation is safer than many individual patterns
  combinedPattern: RegExp | null;
  // BUG-002 (2026-07-18 audit): \b is defined via \w = [A-Za-z0-9_], so word
  // boundaries never exist next to CJK characters — entries from the ja/ko/zh
  // lists could never match through the \b-anchored pattern. Words containing
  // characters outside [\w\s'-] are matched boundary-less instead (CJK scripts
  // don't delimit words with spaces, so substring matching is correct there).
  cjkPattern: RegExp | null;
}

/**
 * Compile profanity word lists into optimized data structures
 * SECURITY: Uses a single combined regex to avoid ReDoS risks from many patterns
 * PERFORMANCE: Includes a Set for fast substring pre-filtering
 */
export function compileProfanityPatterns(
  wordLists: Record<string, readonly string[]>
): CompiledProfanity {
  const allWords: string[] = [];

  for (const [, words] of Object.entries(wordLists)) {
    for (const word of words) {
      allWords.push(word.toLowerCase());
    }
  }

  // Create word set for fast substring lookup
  const wordSet = new Set(allWords);

  // BUG-002: split words by script — \b-anchored matching only works for
  // words made of \w characters; everything else matches boundary-less
  const asciiWords = allWords.filter((w) => /^[\w\s'-]+$/.test(w));
  const cjkWords = allWords.filter((w) => !/^[\w\s'-]+$/.test(w));

  // Create combined regexes using alternation
  // This is safer than individual patterns as it's a single, predictable regex
  // (all words are escaped, and the flat alternation cannot backtrack catastrophically)
  let combinedPattern: RegExp | null = null;
  if (asciiWords.length > 0) {
    combinedPattern = new RegExp(`\\b(${asciiWords.map(escapeRegex).join('|')})\\b`, 'i');
  }

  let cjkPattern: RegExp | null = null;
  if (cjkWords.length > 0) {
    cjkPattern = new RegExp(cjkWords.map(escapeRegex).join('|'), 'i');
  }

  return { wordSet, combinedPattern, cjkPattern };
}

/**
 * Lazily initialized profanity data
 * PERFORMANCE: Compiled once on first use, cached for subsequent requests
 */
let _compiledProfanity: CompiledProfanity | null = null;

/**
 * Get compiled profanity data (lazy initialization)
 * Uses production profanity lists by default
 */
function getCompiledProfanity(): CompiledProfanity {
  if (_compiledProfanity === null) {
    _compiledProfanity = compileProfanityPatterns(profanityLists);
  }
  return _compiledProfanity;
}

/**
 * Reset compiled profanity data - FOR TESTING ONLY
 * Allows tests to inject custom patterns via setTestPatterns()
 *
 * @testonly test-isolation hook — clears the memoized compiled-profanity
 * singleton so a suite that injected custom patterns via the sibling
 * pattern-setter function below cannot leak them into the next suite's
 * `getCompiledProfanity()` call.
 */
export function _resetPatternsForTesting(): void {
  _compiledProfanity = null;
}

/**
 * Set custom profanity data - FOR TESTING ONLY
 * Allows tests to inject patterns that will trigger the filter
 *
 * @testonly test-isolation hook — overwrites the memoized compiled-profanity
 * singleton with caller-supplied patterns so a test can trigger the filter
 * deterministically without depending on the real word lists.
 */
export function _setTestPatterns(patterns: RegExp[]): void {
  // Convert legacy pattern array to new structure for backward compatibility
  const words: string[] = [];
  for (const pattern of patterns) {
    // Extract word from pattern like /\bword\b/i
    const match = pattern.source.match(/\\b\(?([\w|]+)\)?\\b/);
    if (match) {
      words.push(...match[1].split('|'));
    }
  }
  _compiledProfanity = {
    wordSet: new Set(words),
    combinedPattern: patterns.length > 0
      ? new RegExp(`\\b(${words.map(escapeRegex).join('|')})\\b`, 'i')
      : null,
    cjkPattern: null,
  };
}

/**
 * Check text against local profanity word lists
 * Uses a single combined regex pattern for efficiency and ReDoS protection
 *
 * SECURITY: The combined regex approach prevents ReDoS by:
 * 1. Using a single predictable pattern instead of many small patterns
 * 2. All words are escaped to prevent special character injection
 * 3. Word boundary matching (\b) is simple and doesn't cause backtracking
 *
 * @param name - The preset name to check
 * @param description - The preset description to check
 * @returns ModerationResult if flagged, null if clean
 */
export function checkLocalFilter(
  name: string,
  description: string
): ModerationResult | null {
  const profanity = getCompiledProfanity();
  const textToCheck = `${name} ${description}`.toLowerCase();
  const nameLower = name.toLowerCase();

  // BUG-002: two matchers — \b-anchored for ASCII words, boundary-less for CJK
  const patterns = [profanity.combinedPattern, profanity.cjkPattern];
  for (const pattern of patterns) {
    if (pattern && pattern.test(textToCheck)) {
      // Determine which field was flagged by testing name specifically
      const flaggedField = pattern.test(nameLower) ? 'name' : 'description';
      return {
        passed: false,
        flaggedField,
        flaggedReason: 'Contains prohibited content',
        method: 'local',
      };
    }
  }

  return null;
}

// ============================================
// PERSPECTIVE API INTEGRATION
// ============================================

interface PerspectiveResponse {
  attributeScores: {
    TOXICITY?: { summaryScore: { value: number } };
    SEVERE_TOXICITY?: { summaryScore: { value: number } };
    IDENTITY_ATTACK?: { summaryScore: { value: number } };
    INSULT?: { summaryScore: { value: number } };
    PROFANITY?: { summaryScore: { value: number } };
  };
}

/**
 * ⚠️ SUNSET 2026-12-31 — Google is shutting the Perspective API down
 * (https://www.perspectiveapi.com/). See DEPRECATIONS.md.
 *
 * This matters *before* the date because of FINDING-005's fail-closed rule
 * below: with a key configured and the service unable to answer, every
 * submission resolves to `moderationUnavailable()` (`passed: false`) and goes
 * to the moderator queue. Correct for an outage, wrong for a permanent
 * shutdown — from 2027-01-01 it would queue everything, silently.
 *
 * With no replacement selected, removing the key sends locally clean text
 * to manual review. Delete the `PERSPECTIVE_API_KEY`
 * production secret on or before 2026-12-31.
 */
const PERSPECTIVE_ENDPOINT = 'https://commentanalyzer.googleapis.com/v1alpha1/comments:analyze';

/**
 * FINDING-005: the verdict for "the moderation service could not answer".
 *
 * Not a flag — nothing was found — and emphatically not a pass: callers treat
 * it exactly as they treat flagged content, which puts the text in front of a
 * moderator instead of publishing it unchecked.
 */
function moderationUnavailable(): PresetModerationResult {
  return {
    passed: false,
    flaggedField: 'content',
    flaggedReason: 'Moderation service unavailable — queued for manual review',
    method: 'perspective_unavailable',
  };
}

/**
 * Check text using Google Perspective API.
 *
 * Returns `null` only when no key is configured (dev / tests); `moderateContent`
 * then reports a clean local pass as `unscored` (FINDING-019). When a key IS configured, every call resolves to
 * either a real verdict or `moderationUnavailable()` — FINDING-005: a
 * configured moderation service that cannot answer must not read as an
 * all-clear.
 */
async function checkWithPerspective(
  text: string,
  env: Env,
  logger?: ModerationServiceLogger
): Promise<PresetModerationResult | null> {
  if (!env.PERSPECTIVE_API_KEY) {
    return null; // Skip if not configured
  }

  try {
    // PRESETS-HIGH-001: 5 second timeout to prevent submission hangs. A trip
    // is now a moderator queue entry, not a free pass (FINDING-005).
    const response = await fetch(PERSPECTIVE_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // FINDING-006: the key is a credential. In the query string it lands in
        // every proxy, CDN and access log between here and Google.
        'x-goog-api-key': env.PERSPECTIVE_API_KEY,
      },
      body: JSON.stringify({
        comment: { text },
        requestedAttributes: {
          TOXICITY: {},
          SEVERE_TOXICITY: {},
          IDENTITY_ATTACK: {},
          INSULT: {},
          PROFANITY: {},
        },
        // FINDING-006: `text` is a user-typed preset name + description.
        // Without this, Perspective may retain it for research.
        doNotStore: true,
      }),
      signal: AbortSignal.timeout(5000), // 5 second timeout
    });

    if (!response.ok) {
      // Includes 429: Perspective's default quota is ~1 QPS, so this is the
      // ordinary back-pressure case, not an exotic outage. FINDING-011: the
      // status only — the upstream body is never logged (it's an opaque
      // Google error payload we don't control the shape or contents of).
      (logger ?? console).error('Perspective API error', undefined, { status: response.status });
      return moderationUnavailable();
    }

    const result: PerspectiveResponse = await response.json();

    // A 200 whose body is not the shape we asked for is no verdict either.
    // FINDING-011: logged and returned directly now that a logger is in
    // scope — previously thrown purely so the `catch` below could log it.
    if (!result?.attributeScores || typeof result.attributeScores !== 'object') {
      (logger ?? console).error('Perspective API error: response carried no attributeScores');
      return moderationUnavailable();
    }

    const scores: Record<string, number> = {
      toxicity: result.attributeScores.TOXICITY?.summaryScore?.value || 0,
      severeToxicity: result.attributeScores.SEVERE_TOXICITY?.summaryScore?.value || 0,
      identityAttack: result.attributeScores.IDENTITY_ATTACK?.summaryScore?.value || 0,
      insult: result.attributeScores.INSULT?.summaryScore?.value || 0,
      profanity: result.attributeScores.PROFANITY?.summaryScore?.value || 0,
    };

    // Threshold for flagging (0.7 = 70% confidence)
    const threshold = 0.7;

    // Check each score against threshold
    for (const [key, value] of Object.entries(scores)) {
      if (value >= threshold) {
        return {
          passed: false,
          flaggedField: 'content',
          flaggedReason: `High ${key} score detected (${Math.round(value * 100)}%)`,
          method: 'perspective',
          scores,
        };
      }
    }

    // All scores below threshold
    return {
      passed: true,
      method: 'perspective',
      scores,
    };
  } catch (error) {
    // The 5 s AbortSignal lands here too.
    (logger ?? console).error('Perspective API error', error);
    return moderationUnavailable();
  }
}

// ============================================
// MAIN MODERATION FUNCTION
// ============================================

/**
 * Apply the local filter, then the selected scorer. Only legacy Perspective can
 * return a publication pass. The Google path prioritizes a human decision.
 *
 * FINDING-005: Perspective has three outcomes with a key configured —
 * passed, flagged, and `method: 'perspective_unavailable'` (also `passed:
 * false`), which means "nobody has judged this yet". Callers must treat the
 * third exactly as they treat the second. Without a key nothing has judged the
 * text beyond the local list, so a local pass comes back as `method:
 * 'unscored'` with `passed: false` (FINDING-019).
 */
export async function moderateContent(
  name: string,
  description: string,
  env: Env,
  logger?: ModerationServiceLogger,
  metadata?: { tags: string[]; example_link?: string | null }
): Promise<PresetModerationResult> {
  // Preserve the existing opt-in metadata check locally and for Perspective.
  // Google receives exactly the name and description validated in the study.
  const localDescription = metadata && metadataModerationEnabled(env)
    ? presetModerationInput({ name, description, tags: metadata.tags, example_link: metadata.example_link }).description
    : description;
  const localResult = checkLocalFilter(name, localDescription);
  if (localResult && !localResult.passed) {
    return env.GOOGLE_MODERATION_ENABLED === 'true'
      ? { ...localResult, reviewPriority: 'high' }
      : localResult;
  }

  // The Google path owns its failure handling. Falling back here would send
  // held text to a second provider and could approve it despite the limit.
  if (env.GOOGLE_MODERATION_ENABLED === 'true') {
    return checkWithGoogle(`${name} ${description}`, env, logger);
  }

  // 2. Perspective API (optional, catches evasion/context)
  const perspectiveResult = await checkWithPerspective(
    `${name} ${localDescription}`,
    env,
    logger
  );

  // Covers both a real toxicity verdict and "the service could not answer".
  if (perspectiveResult && !perspectiveResult.passed) {
    return perspectiveResult;
  }

  // FINDING-019: no scorer configured. The local list still flags (above), but
  // it holds no profanity or slurs, so "it did not match" is not a verdict.
  // Queue the text for a moderator instead of auto-approving it. Production
  // has the key, so it never takes this branch.
  if (!perspectiveResult) {
    return {
      passed: false,
      flaggedField: 'content',
      flaggedReason: 'No external moderation scorer configured — queued for manual review',
      method: 'unscored',
    };
  }

  // All checks passed
  return {
    passed: true,
    method: 'all',
    scores: perspectiveResult.scores,
  };
}

