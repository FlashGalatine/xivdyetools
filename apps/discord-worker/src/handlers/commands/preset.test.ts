/**
 * Tests for /preset command handler
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { handlePresetCommand } from './preset.js';
import type { DiscordInteraction, Env, InteractionResponseBody } from '../../types/env.js';

// ---------------------------------------------------------------------------
// Mock Dyes
// ---------------------------------------------------------------------------
// stainID deliberately differs from `id` / `itemID`: the API payload must carry
// the stainID (5.0 presets are stainID-keyed), and a test that used the same
// number for all three could not tell which one the handler sent.
const dyeRed = { id: 1, name: 'Rolanberry Red', hex: '#FF0000', category: 'General', itemID: 1001, stainID: 11 };
const dyeBlue = { id: 2, name: 'Ceruleum Blue', hex: '#0000FF', category: 'General', itemID: 1002, stainID: 12 };
const dyeGreen = {
  id: 3,
  name: 'Celeste Green',
  hex: '#00FF00',
  category: 'General',
  itemID: 1003,
  stainID: 13,
};
// Three more distinct stains, so a six-dye submission need not repeat one —
// presets-api 2.5.0 refuses a repeated dye (BUG-010), and so does the bot now.
const dyeWhite = { id: 4, name: 'Snow White', hex: '#FFFFFF', category: 'General', itemID: 1004, stainID: 14 };
const dyeBlack = { id: 5, name: 'Soot Black', hex: '#000000', category: 'General', itemID: 1005, stainID: 15 };
const dyeYellow = { id: 6, name: 'Canary Yellow', hex: '#FFFF00', category: 'General', itemID: 1006, stainID: 16 };
const ALL_MOCK_DYES = [dyeRed, dyeBlue, dyeGreen, dyeWhite, dyeBlack, dyeYellow];

// ---------------------------------------------------------------------------
// Mock Presets
// ---------------------------------------------------------------------------
// FINDING-020 (2026-08-21 audit): presets-api IDs are UUID v4; the handler
// only sends a UUID as a path segment — anything else is treated as a name.
const PRESET_ID = '12345678-1234-4123-8123-123456789abc';
const mockPreset = {
  id: PRESET_ID,
  name: 'Test Preset',
  description: 'A test preset',
  category_id: 'glamour',
  dyes: [1, 2, 3],
  tags: ['test', 'glamour'],
  author_discord_id: 'user-1',
  author_name: 'tester',
  vote_count: 10,
  status: 'approved',
  is_curated: false,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------
vi.mock('@xivdyetools/core', () => {
  class MockDyeService {
    searchByName(query: string) {
      const lowerQuery = query.toLowerCase();
      if (lowerQuery.includes('red')) return [dyeRed];
      if (lowerQuery.includes('blue')) return [dyeBlue];
      if (lowerQuery.includes('green')) return [dyeGreen];
      if (lowerQuery.includes('white')) return [dyeWhite];
      if (lowerQuery.includes('black')) return [dyeBlack];
      if (lowerQuery.includes('yellow')) return [dyeYellow];
      return [];
    }
    getDyeById(id: number) {
      if (id === 1) return dyeRed;
      if (id === 2) return dyeBlue;
      if (id === 3) return dyeGreen;
      return null;
    }
    // 5.0 presets are stainID-keyed; sendPresetEmbed resolves through this.
    // The 1–3 shortcut keeps the older fixtures (`dyes: [1, 2, 3]`) drawing;
    // the stainID lookup is what the repeated-dye message names a dye by.
    getByStainId(id: number) {
      return this.getDyeById(id) ?? ALL_MOCK_DYES.find((d) => d.stainID === id) ?? null;
    }
  }

  return {
    DyeService: MockDyeService,
    dyeDatabase: [],
    // `commands/schemas.ts` builds COLOR_WHEEL_CHOICES at module scope from
    // this list (Task 11), so it must exist on the mock or importing the
    // schema — pulled in transitively via `services/command-trace.ts` —
    // throws before any test runs.
    COLOR_WHEEL_IDS: ['rgb', 'ryb', 'munsell', 'oklch-hue', 'oklch-lightness'],
    isColorWheelId: (value: unknown) =>
      ['rgb', 'ryb', 'munsell', 'oklch-hue', 'oklch-lightness'].includes(value as string),
  };
});

vi.mock('../../services/emoji.js', () => ({
  getDyeEmoji: (id: number) => (id ? '🎨' : undefined),
}));
vi.mock('../../services/i18n.js', () => ({
  initializeLocale: vi.fn().mockResolvedValue(undefined),
  getLocalizedDyeName: (_id: number, name: string) => `${name}-localized`,
}));

const mockEditOriginalResponse = vi.fn().mockResolvedValue(undefined);
const mockSendMessage = vi.fn().mockResolvedValue({ ok: true, status: 200, text: async () => '' });
vi.mock('../../utils/discord-api.js', () => ({
  editOriginalResponse: (...args: unknown[]) => mockEditOriginalResponse(...args),
  safeEditOriginalResponse: (...args: unknown[]) => mockEditOriginalResponse(...args),
  sendMessage: (...args: unknown[]) => mockSendMessage(...args),
}));

const mockRenderSvgToPng = vi.fn().mockResolvedValue(new Uint8Array([0x89, 0x50, 0x4e, 0x47]));
vi.mock('../../services/svg/renderer.js', () => ({
  renderSvgToPng: (...args: unknown[]) => mockRenderSvgToPng(...args),
}));

// FINDING-019: spy on the swatch generator (real implementation) so the tests
// can prove the card still receives RAW preset text — the SVG layer escapes
// for XML itself, and markdown backslashes would otherwise render in the PNG.
const mockGeneratePresetSwatch = vi.fn();
vi.mock('@xivdyetools/svg', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@xivdyetools/svg')>();
  return {
    ...actual,
    generatePresetSwatch: (...args: Parameters<typeof actual.generatePresetSwatch>) => {
      mockGeneratePresetSwatch(...args);
      return actual.generatePresetSwatch(...args);
    },
  };
});

// Preset API Mocks
const mockIsApiEnabled = vi.fn().mockReturnValue(true);
const mockGetPresets = vi.fn().mockResolvedValue({ presets: [mockPreset], total: 1 });
const mockGetPreset = vi.fn().mockResolvedValue(mockPreset);
const mockGetMyPreset = vi.fn().mockResolvedValue(mockPreset);
const mockGetMyPresets = vi.fn().mockResolvedValue([]);
const mockGetPresetBatch = vi.fn();
const mockGetPresetByName = vi.fn().mockResolvedValue(null);
const mockGetRandomPreset = vi.fn().mockResolvedValue(mockPreset);
const mockSubmitPreset = vi
  .fn()
  .mockResolvedValue({ preset: mockPreset, moderation_status: 'approved' });
const mockHasVoted = vi.fn().mockResolvedValue(false);
const mockVoteForPreset = vi.fn().mockResolvedValue({ new_vote_count: 11 });
const mockRemoveVote = vi.fn().mockResolvedValue({ new_vote_count: 9 });
const mockIsModerator = vi.fn().mockReturnValue(false);
const mockEditPreset = vi
  .fn()
  .mockResolvedValue({ success: true, preset: mockPreset, moderation_status: 'approved' });

vi.mock('../../services/preset-api.js', () => ({
  isApiEnabled: (...args: unknown[]) => mockIsApiEnabled(...args),
  getPresets: (...args: unknown[]) => mockGetPresets(...args),
  getPreset: (...args: unknown[]) => mockGetPreset(...args),
  getMyPreset: (...args: unknown[]) => mockGetMyPreset(...args),
  getMyPresets: (...args: unknown[]) => mockGetMyPresets(...args),
  getPresetBatch: (...args: unknown[]) => mockGetPresetBatch(...args),
  getPresetByName: (...args: unknown[]) => mockGetPresetByName(...args),
  getRandomPreset: (...args: unknown[]) => mockGetRandomPreset(...args),
  submitPreset: (...args: unknown[]) => mockSubmitPreset(...args),
  hasVoted: (...args: unknown[]) => mockHasVoted(...args),
  voteForPreset: (...args: unknown[]) => mockVoteForPreset(...args),
  removeVote: (...args: unknown[]) => mockRemoveVote(...args),
  isModerator: (...args: unknown[]) => mockIsModerator(...args),
  editPreset: (...args: unknown[]) => mockEditPreset(...args),
}));

// ---------------------------------------------------------------------------
// Translator helper
// ---------------------------------------------------------------------------
const translator = {
  t: (key: string, vars?: Record<string, unknown>) => {
    const map: Record<string, string> = {
      'common.error': 'Error',
      'common.unknownError': 'Something went wrong.',
      'preset.favorite.listTitle': 'Your Favorites',
      'preset.favorite.listTitleCount': 'Favorites ({n}/{max})',
      'preset.favorite.empty': 'You have no saved presets.',
      'preset.favorite.allRemoved': 'None of your saved presets are currently available. Your favorites have been kept.',
      'preset.favorite.lookupFailed': 'We could not load your favorites. Please try again later.',
      'preset.favorite.unavailableSummary': 'Unavailable saved presets: {count}.',
      'preset.favorite.truncated': 'Available presets omitted to fit this message: {count}.',
      'common.footer': 'Footer',
      'errors.missingInput': 'Missing input',
      'preset.title': 'Community Presets',
      'preset.randomTitle': 'Random Preset',
      'preset.apiDisabled': 'Preset API is disabled',
      'preset.noneInCategory': 'No presets in this category',
      'preset.notFound': 'Preset not found',
      'preset.notEnoughDyes': 'At least 3 dyes required',
      'preset.invalidDye': 'Invalid dye name',
      'preset.repeatedDye': 'Repeated dye: {dye}',
      'preset.submitted': 'Preset Submitted',
      'preset.submittedApproved': 'Your preset has been approved!',
      'preset.submittedPending': 'Your preset is pending review',
      'preset.duplicateExists': 'Duplicate Exists',
      'preset.duplicateVoted': 'Vote added to existing preset',
      'preset.voteAdded': 'Vote Added',
      'preset.voteRemoved': 'Vote Removed',
      'preset.currentVotes': `Current votes: ${String(vars?.count ?? 0)}`,
      'preset.useShowTip': 'Use /preset show to view details',
      // F-05c (2026-08-20 i18n audit) — the strings the tests below assert on
      'preset.invalidStructure': 'Invalid command structure',
      'preset.none': 'No presets found.',
      'preset.loadFailed': 'Failed to load presets.',
      'preset.loadOneFailed': 'Failed to load preset.',
      'preset.loadRandomFailed': 'Failed to load random preset.',
      'preset.edit.notOwner': 'You can only edit your own presets.',
      'preset.edit.invalidDye': 'Invalid dye: {name}',
      'preset.edit.dyeGap': 'Fill in `dye{position}` before adding dyes to later slots.',
      'preset.edit.dyeCount': 'Preset must have 3-6 dyes.',
      'preset.edit.updatedPending': 'Preset Updated - Pending Review',
      'preset.edit.updated': 'Preset Updated',
      'errors.unknownSubcommand': 'Unknown subcommand: {name}',
      'preset.edit.noFields': 'Please provide at least one field to update.',
      'preset.edit.duplicateTitle': 'Duplicate Dye Combination',
      'preset.edit.duplicateIntro': 'This dye combination already exists in another preset:',
      'preset.edit.duplicateHint': 'Please use a different dye combination.',
      'preset.edit.revisionConflict': 'This preset changed while you were editing it. Run the command again to retry.',
      'preset.editFailed': 'Failed to edit preset.',
      'preset.voteFailed': 'Failed to process vote.',
      // FINDING-019 sanitisation assertions need the author/tag labels resolved
      'preset.byAuthor': 'by {author}',
      'preset.cardVotes_one': `${String(vars?.count ?? 0)} vote`,
      'preset.cardVotes_other': `${String(vars?.count ?? 0)} votes`,
      'preset.author': 'Author',
      'preset.tags': 'Tags',
      'preset.colors': 'Colors',
    };
    return (map[key] ?? key).replace(/\{(\w+)\}/g, (m, k: string) => String(vars?.[k] ?? m));
  },
  // Mirrors the real Translator.tc(): try `key_one` / `key_other` first, fall
  // back to the bare key. The card's votes line goes through this (FONT-002).
  tc(key: string, count: number, vars?: Record<string, string | number>): string {
    const suffixed = `${key}_${count === 1 ? 'one' : 'other'}`;
    const merged = { count, ...(vars ?? {}) };
    const viaSuffix = this.t(suffixed, merged);
    return viaSuffix === suffixed ? this.t(key, merged) : viaSuffix;
  },
  getLocale: () => 'en',
};

vi.mock('../../services/bot-i18n.js', () => ({
  createUserTranslator: vi.fn(async () => translator),
  createTranslator: vi.fn(() => translator),
}));

// ---------------------------------------------------------------------------
// Test data
// ---------------------------------------------------------------------------
const baseInteraction: DiscordInteraction = {
  id: 'interaction-1',
  application_id: 'app-id',
  type: 2,
  token: 'test-token',
  data: {
    name: 'preset',
    options: [],
  },
  locale: 'en-US',
  member: { user: { id: 'user-1', username: 'tester', global_name: 'Tester' } },
};

const env = {
  KV: {} as KVNamespace,
  DISCORD_PUBLIC_KEY: 'pk',
  DISCORD_TOKEN: 'token',
  DISCORD_CLIENT_ID: 'client-id',
  PRESETS_API_URL: 'https://api.example.com',
} as Env;

const ctx: ExecutionContext = {
  waitUntil: vi.fn((promise: Promise<unknown>) => {
    promise.catch(() => {});
  }),
  passThroughOnException: vi.fn(),
} as unknown as ExecutionContext;

/**
 * Wait until every promise the handler handed to `ctx.waitUntil` has settled.
 * An absence assertion ("nothing was posted") made before the deferred work
 * finishes passes without checking anything.
 */
async function settleBackgroundWork(): Promise<void> {
  await Promise.allSettled(
    vi.mocked(ctx.waitUntil).mock.calls.map(([p]) => p as Promise<unknown>),
  );
}

function editInteraction(input: string): DiscordInteraction {
  return {
    ...baseInteraction,
    data: {
      ...baseInteraction.data,
      options: [{
        type: 1,
        name: 'edit',
        options: [
          { name: 'preset', value: input },
          { name: 'name', value: 'Updated Name' },
        ],
      }],
    },
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('/preset command', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsApiEnabled.mockReturnValue(true);
    mockGetPreset.mockResolvedValue(mockPreset);
    mockGetMyPreset.mockResolvedValue(mockPreset);
    mockGetMyPresets.mockResolvedValue([]);
    mockGetPresetByName.mockResolvedValue(null);
    mockGetPresets.mockResolvedValue({ presets: [mockPreset], total: 1 });
    mockHasVoted.mockResolvedValue(false);
  });

  describe('API disabled', () => {
    it('returns error when preset API is disabled', async () => {
      mockIsApiEnabled.mockReturnValue(false);

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'list', options: [] }],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.data!.embeds![0].description).toBe('Preset API is disabled');
    });
  });

  describe('invalid subcommand', () => {
    it('returns error for missing subcommand', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.data!.content).toBe('Invalid command structure');
    });

    it('returns error for unknown subcommand', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'unknown', options: [] }],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.data!.content).toContain('Unknown subcommand');
    });
  });

  describe('/preset list', () => {
    it('lists presets successfully', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'list', options: [] }],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.type).toBe(5); // Deferred
      expect(ctx.waitUntil).toHaveBeenCalled();
    });

    it('filters by category', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'list',
              options: [{ name: 'category', value: 'glamour' }],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockGetPresets).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ category: 'glamour' }),
      );
    });

    it('sorts by specified order', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'list',
              options: [{ name: 'sort', value: 'recent' }],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockGetPresets).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ sort: 'recent' }),
      );
    });

    it('shows message when no presets found', async () => {
      mockGetPresets.mockResolvedValueOnce({ presets: [], total: 0 });

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'list', options: [] }],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditOriginalResponse).toHaveBeenCalled();
    });
  });

  describe('/preset show', () => {
    it('returns error when preset name is missing', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'show', options: [] }],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.data!.embeds![0].description).toBe('Missing input');
    });

    it('shows preset details', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'show',
              options: [{ name: 'name', value: PRESET_ID }],
            },
          ],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.type).toBe(5); // Deferred
      expect(ctx.waitUntil).toHaveBeenCalled();
    });

    it('shows error when preset not found', async () => {
      // FINDING-020: 'nonexistent' is not a UUID, so it is resolved as a NAME
      mockGetPresetByName.mockResolvedValueOnce(null);

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'show',
              options: [{ name: 'name', value: 'nonexistent' }],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({ description: 'Preset not found' }),
          ]),
        }),
      );
    });
  });

  describe('/preset random', () => {
    it('gets random preset', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'random', options: [] }],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.type).toBe(5);
      expect(ctx.waitUntil).toHaveBeenCalled();
    });

    it('gets random preset by category', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'random',
              options: [{ name: 'category', value: 'glamour' }],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockGetRandomPreset).toHaveBeenCalledWith(expect.anything(), 'glamour');
    });
  });

  describe('/preset submit', () => {
    it('returns error when required fields are missing', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'submit',
              options: [{ name: 'preset_name', value: 'Test' }],
            },
          ],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.data!.embeds![0].description).toBe('Missing input');
    });

    // presets-api 5.0 accepts 3–6 dyes; two used to pass here and then be
    // rejected by the API.
    it('returns error when fewer than 3 dyes provided', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'submit',
              options: [
                { name: 'preset_name', value: 'Test Preset' },
                { name: 'description', value: 'A test' },
                { name: 'category', value: 'glamour' },
                { name: 'dye1', value: 'Rolanberry Red' },
                { name: 'dye2', value: 'Ceruleum Blue' },
              ],
            },
          ],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.data!.embeds![0].description).toBe('At least 3 dyes required');
      expect(mockSubmitPreset).not.toHaveBeenCalled();
    });

    // 2026-08-29: the payload carried `dye.id` (the legacy item id), which the
    // migrated API rejects as "looks like a legacy item ID". stainIDs now.
    it('submits the dyes as stainIDs, in the order given, up to six', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'submit',
              options: [
                { name: 'preset_name', value: 'Test Preset' },
                { name: 'description', value: 'A test' },
                { name: 'category', value: 'glamour' },
                { name: 'dye1', value: 'Rolanberry Red' },
                { name: 'dye2', value: 'Ceruleum Blue' },
                { name: 'dye3', value: 'Celeste Green' },
                { name: 'dye4', value: 'Snow White' },
                { name: 'dye5', value: 'Soot Black' },
                { name: 'dye6', value: 'Canary Yellow' },
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockSubmitPreset).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ dyes: [11, 12, 13, 14, 15, 16] }),
        expect.anything(),
        expect.anything(),
      );
    });

    // Sprint 8 follow-up: presets-api 2.5.0 answers a repeated dye with a 400,
    // which the bot could only show as the generic "Invalid request". The
    // check runs on the RESOLVED stainIDs — two different spellings of one dye
    // are still one dye — and refuses before the API is called.
    it('refuses a repeated dye before calling the API, naming the dye', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'submit',
              options: [
                { name: 'preset_name', value: 'Test Preset' },
                { name: 'description', value: 'A test' },
                { name: 'category', value: 'glamour' },
                { name: 'dye1', value: 'Rolanberry Red' },
                { name: 'dye2', value: 'Ceruleum Blue' },
                { name: 'dye3', value: 'red' },
              ],
            },
          ],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.data!.flags).toBe(64);
      expect(body.data!.embeds![0].description).toBe('Repeated dye: Rolanberry Red-localized');
      expect(ctx.waitUntil).not.toHaveBeenCalled();
      expect(mockSubmitPreset).not.toHaveBeenCalled();
    });

    it('returns error for invalid dye name', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'submit',
              options: [
                { name: 'preset_name', value: 'Test Preset' },
                { name: 'description', value: 'A test' },
                { name: 'category', value: 'glamour' },
                { name: 'dye1', value: 'Rolanberry Red' },
                { name: 'dye2', value: 'Unknown Dye' },
                { name: 'dye3', value: 'Celeste Green' },
              ],
            },
          ],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.data!.embeds![0].description).toBe('Invalid dye name');
    });

    it('submits preset successfully', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'submit',
              options: [
                { name: 'preset_name', value: 'Test Preset' },
                { name: 'description', value: 'A test' },
                { name: 'category', value: 'glamour' },
                { name: 'dye1', value: 'Rolanberry Red' },
                { name: 'dye2', value: 'Ceruleum Blue' },
                { name: 'dye3', value: 'Celeste Green' },
              ],
            },
          ],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.type).toBe(5);
      expect(ctx.waitUntil).toHaveBeenCalled();
    });

    it('parses tags from comma-separated input', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'submit',
              options: [
                { name: 'preset_name', value: 'Test Preset' },
                { name: 'description', value: 'A test' },
                { name: 'category', value: 'glamour' },
                { name: 'dye1', value: 'Rolanberry Red' },
                { name: 'dye2', value: 'Ceruleum Blue' },
                { name: 'dye3', value: 'Celeste Green' },
                { name: 'tags', value: 'tag1, tag2, tag3' },
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockSubmitPreset).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ tags: ['tag1', 'tag2', 'tag3'] }),
        expect.anything(),
        expect.anything(),
      );
    });
  });

  describe('/preset vote', () => {
    it('returns error when preset ID is missing', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'vote', options: [] }],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.data!.embeds![0].description).toBe('Missing input');
    });

    it('adds vote when not already voted', async () => {
      mockHasVoted.mockResolvedValueOnce(false);

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'vote',
              options: [{ name: 'preset', value: PRESET_ID }],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockVoteForPreset).toHaveBeenCalled();
    });

    it('removes vote when already voted', async () => {
      mockHasVoted.mockResolvedValueOnce(true);

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'vote',
              options: [{ name: 'preset', value: PRESET_ID }],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockRemoveVote).toHaveBeenCalled();
    });
  });

  describe('/preset edit', () => {
    it.each(['pending', 'rejected'])('uses the signed owner detail for a %s selection and defers privately', async (status) => {
      mockGetMyPreset.mockResolvedValueOnce({ ...mockPreset, status });
      mockGetPreset.mockResolvedValue(null);

      const res = await handlePresetCommand(editInteraction(PRESET_ID), env, ctx);
      await settleBackgroundWork();

      expect(await res.json()).toEqual({ type: 5, data: { flags: 64 } });
      expect(mockGetMyPreset).toHaveBeenCalledWith(env, 'user-1', PRESET_ID);
      expect(mockGetPreset).not.toHaveBeenCalled();
      expect(mockEditPreset).toHaveBeenCalledWith(env, PRESET_ID, { name: 'Updated Name' }, 'user-1', 'Tester');
      expect(mockSendMessage).not.toHaveBeenCalled();
    });

    it('does not edit or reveal a foreign unpublished preset returned to a moderator', async () => {
      mockGetMyPreset.mockResolvedValueOnce({
        ...mockPreset,
        name: 'Foreign private preset',
        status: 'pending',
        author_discord_id: 'different-user',
      });

      const moderatorEnv = { ...env, MODERATOR_IDS: 'user-1' };
      await handlePresetCommand(editInteraction(PRESET_ID), moderatorEnv, ctx);
      await settleBackgroundWork();

      expect(mockEditPreset).not.toHaveBeenCalled();
      expect(mockEditOriginalResponse.mock.lastCall?.[2].embeds[0].description).toBe('Preset not found');
    });

    it('prioritizes a case-insensitive exact owned name beyond 25 partial matches', async () => {
      const exactId = '12345678-1234-4123-8123-123456789abd';
      const partialMatches = Array.from({ length: 26 }, (_, i) => ({ ...mockPreset, name: `Test Preset ${i}` }));
      mockGetMyPresets.mockResolvedValueOnce([
        ...partialMatches,
        { ...mockPreset, id: exactId, status: 'rejected' },
      ]);

      await handlePresetCommand(editInteraction('test preset'), env, ctx);
      await settleBackgroundWork();

      expect(mockGetMyPresets).toHaveBeenCalledWith(env, 'user-1');
      expect(mockGetPresetByName).not.toHaveBeenCalled();
      expect(mockEditPreset).toHaveBeenCalledWith(env, exactId, { name: 'Updated Name' }, 'user-1', 'Tester');
    });

    it.each([
      ['DUPLICATE_RESOURCE', '⚠️ Duplicate Dye Combination', 'Please use a different dye combination.'],
      ['CONFLICT', '❌ Error', 'This preset changed while you were editing it. Run the command again to retry.'],
    ])('uses localized copy for a %s without a summary', async (error, title, description) => {
      mockEditPreset.mockResolvedValueOnce({ success: false, error, message: 'Opaque upstream details' });

      await handlePresetCommand(editInteraction(PRESET_ID), env, ctx);
      await settleBackgroundWork();

      expect(mockEditOriginalResponse.mock.lastCall?.[2].embeds).toEqual([
        expect.objectContaining({ title, description }),
      ]);
    });

    it('returns error when preset ID is missing', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'edit', options: [] }],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.data!.embeds![0].description).toBe('Missing input');
    });

    it('returns error when no updates provided', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [{ name: 'preset', value: PRESET_ID }],
            },
          ],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.data!.embeds![0].description).toContain('at least one field');
    });

    it('edits preset successfully', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: PRESET_ID },
                { name: 'name', value: 'Updated Name' },
              ],
            },
          ],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      expect(res).toBeDefined();
      expect(ctx.waitUntil).toHaveBeenCalled();
    });

    it('returns error when preset not found', async () => {
      // FINDING-020: 'nonexistent' is not a UUID, so it is resolved as a NAME
      mockGetMyPresets.mockResolvedValueOnce([]);

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: 'nonexistent' },
                { name: 'name', value: 'Updated Name' },
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              description: 'Preset not found',
            }),
          ]),
        }),
      );
    });

    it('returns error when user does not own the preset', async () => {
      mockGetMyPreset.mockResolvedValueOnce({
        ...mockPreset,
        author_discord_id: 'different-user',
      });

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: PRESET_ID },
                { name: 'name', value: 'Updated Name' },
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              description: 'You can only edit your own presets.',
            }),
          ]),
        }),
      );
    });

    it('edits preset with description only', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: PRESET_ID },
                { name: 'description', value: 'New Description' },
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditPreset).toHaveBeenCalledWith(
        expect.anything(),
        PRESET_ID,
        expect.objectContaining({ description: 'New Description' }),
        expect.anything(),
        expect.anything(),
      );
    });

    it('edits preset with tags', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: PRESET_ID },
                { name: 'tags', value: 'tag1, tag2, tag3' },
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditPreset).toHaveBeenCalledWith(
        expect.anything(),
        PRESET_ID,
        expect.objectContaining({ tags: ['tag1', 'tag2', 'tag3'] }),
        expect.anything(),
        expect.anything(),
      );
    });

    it('edits preset with dye replacement at existing position', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: PRESET_ID },
                { name: 'dye1', value: 'Ceruleum Blue' },
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditPreset).toHaveBeenCalledWith(
        expect.anything(),
        PRESET_ID,
        expect.objectContaining({
          dyes: expect.arrayContaining([12]), // dyeBlue.stainID — never its legacy id (2)
        }),
        expect.anything(),
        expect.anything(),
      );
    });

    it('edits preset with dye addition extending array', async () => {
      mockGetMyPreset.mockResolvedValueOnce({
        ...mockPreset,
        dyes: [1, 2, 3], // three stored stainIDs; the edit adds a fourth
      });

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: PRESET_ID },
                { name: 'dye4', value: 'Celeste Green' }, // Add at position 4
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditPreset).toHaveBeenCalledWith(
        expect.anything(),
        PRESET_ID,
        expect.objectContaining({
          dyes: [1, 2, 3, 13], // Extended with green's stainID
        }),
        expect.anything(),
        expect.anything(),
      );
    });

    it('applies a replacement and contiguous appends in dye slot order', async () => {
      mockGetMyPreset.mockResolvedValueOnce({ ...mockPreset, dyes: [11, 12, 13] });
      const interaction = editInteraction(PRESET_ID);
      interaction.data!.options![0].options!.push(
        { name: 'dye6', type: 3, value: 'Rolanberry Red' },
        { name: 'dye1', type: 3, value: 'Snow White' },
        { name: 'dye5', type: 3, value: 'Soot Black' },
        { name: 'dye4', type: 3, value: 'Canary Yellow' },
      );

      await handlePresetCommand(interaction, env, ctx);
      await settleBackgroundWork();

      expect(mockEditPreset).toHaveBeenCalledWith(
        env, PRESET_ID, { name: 'Updated Name', dyes: [14, 12, 13, 16, 15, 11] }, 'user-1', 'Tester',
      );
    });

    it.each([
      { fillFourth: false, firstMissing: 'dye4' },
      { fillFourth: true, firstMissing: 'dye5' },
    ])('refuses a sparse update and asks for $firstMissing', async ({ fillFourth, firstMissing }) => {
      mockGetMyPreset.mockResolvedValueOnce({ ...mockPreset, dyes: [11, 12, 13] });
      const interaction = editInteraction(PRESET_ID);
      const options = interaction.data!.options![0].options!;
      options.push({ name: 'dye6', type: 3, value: 'Canary Yellow' });
      if (fillFourth) options.push({ name: 'dye4', type: 3, value: 'Snow White' });

      const res = await handlePresetCommand(interaction, env, ctx);
      await settleBackgroundWork();

      expect(await res.json()).toEqual({ type: 5, data: { flags: 64 } });
      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        env.DISCORD_CLIENT_ID,
        interaction.token,
        expect.objectContaining({
          embeds: [expect.objectContaining({
            description: `Fill in \`${firstMissing}\` before adding dyes to later slots.`,
          })],
        }),
      );
      expect(mockEditPreset).not.toHaveBeenCalled();
    });

    it('returns error for invalid dye name in edit', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: PRESET_ID },
                { name: 'dye1', value: 'Nonexistent Dye' },
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              description: expect.stringContaining('Invalid dye'),
            }),
          ]),
        }),
      );
    });

    it('returns error when dye count falls below 3', async () => {
      mockGetMyPreset.mockResolvedValueOnce({
        ...mockPreset,
        dyes: [1, 2], // Only 2 dyes (invalid for the 5.0 API)
      });

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: PRESET_ID },
                { name: 'dye1', value: 'Rolanberry Red' },
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              description: expect.stringContaining('3-6 dyes'),
            }),
          ]),
        }),
      );
    });

    // Sprint 8 follow-up: the check runs on the list AFTER position
    // replacement, so a new dye that collides with a position the user did not
    // touch is caught too — presets-api would answer it with a bare 400.
    it('refuses an edit whose rebuilt dye list repeats a dye, before calling the API', async () => {
      mockGetMyPreset.mockResolvedValueOnce({ ...mockPreset, dyes: [11, 12, 13] });

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: PRESET_ID },
                // position 1 becomes green, which position 3 already holds
                { name: 'dye1', value: 'Celeste Green' },
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await settleBackgroundWork();

      expect(mockEditPreset).not.toHaveBeenCalled();
      const last = mockEditOriginalResponse.mock.calls.at(-1) as unknown[];
      const embed = (last[2] as { embeds: Array<{ description?: string }> }).embeds[0];
      expect(embed.description).toBe('Repeated dye: Celeste Green-localized');
    });

    // getLocalizedDyeName falls back to the English name when the locale's
    // core instance is not loaded yet, so on a cold isolate a ja/de/fr/ko/zh
    // user's repeated-dye error named the dye in English. The edit path runs
    // after the defer, so it loads the user's locale before naming any dye.
    it("loads the user's locale before resolving and naming the edit's dyes", async () => {
      const { initializeLocale } = await import('../../services/i18n.js');
      mockGetMyPreset.mockResolvedValueOnce({ ...mockPreset, dyes: [11, 12, 13] });

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: PRESET_ID },
                { name: 'dye1', value: 'Celeste Green' },
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await settleBackgroundWork();

      expect(initializeLocale).toHaveBeenCalledWith('en');
      // loaded before the answer that names the dye was sent
      expect(vi.mocked(initializeLocale).mock.invocationCallOrder[0]).toBeLessThan(
        mockEditOriginalResponse.mock.invocationCallOrder.at(-1)!,
      );
    });

    it('renders a visible duplicate with an escaped name and author', async () => {
      mockEditPreset.mockResolvedValueOnce({
        success: false,
        error: 'DUPLICATE_RESOURCE',
        duplicate: {
          name: '*Existing Preset*',
          author_name: '_Other Author_',
        },
      });

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: PRESET_ID },
                { name: 'name', value: 'Updated Name' },
              ],
            },
          ],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      await settleBackgroundWork();

      expect(await res.json()).toEqual({ type: 5, data: { flags: 64 } });
      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              title: expect.stringContaining('Duplicate'),
              description: expect.stringContaining('**"\\*Existing Preset\\*"** by \\_Other Author\\_'),
            }),
          ]),
        }),
      );
    });

    it('shows pending status when edit requires moderation', async () => {
      mockEditPreset.mockResolvedValueOnce({
        success: true,
        preset: { ...mockPreset, name: 'Updated Name' },
        moderation_status: 'pending',
      });

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: PRESET_ID },
                { name: 'name', value: 'Updated Name' },
              ],
            },
          ],
        },
      };

      const envWithMod = { ...env, MODERATION_CHANNEL_ID: 'mod-channel' } as Env;
      await handlePresetCommand(interaction, envWithMod, ctx);
      await settleBackgroundWork();

      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              title: expect.stringContaining('Pending Review'),
            }),
          ]),
        }),
      );
      // BUG-004: the moderation post is presets-api's webhook's job
      expect(mockSendMessage).not.toHaveBeenCalled();
    });

    it('shows approved status for immediate edit approval', async () => {
      mockEditPreset.mockResolvedValueOnce({
        success: true,
        preset: { ...mockPreset, name: 'Updated Name' },
        moderation_status: 'approved',
      });

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: PRESET_ID },
                { name: 'name', value: 'Updated Name' },
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              title: expect.stringContaining('Updated'),
            }),
          ]),
        }),
      );
    });

    it('handles API error during edit', async () => {
      mockEditPreset.mockRejectedValueOnce(new Error('API error'));

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: PRESET_ID },
                { name: 'name', value: 'Updated Name' },
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              description: expect.stringContaining('Failed to edit'),
            }),
          ]),
        }),
      );
    });
  });

  // Note: /preset moderate tests removed
  // Moderation commands (moderate, ban_user, unban_user) are now handled
  // by xivdyetools-moderation-worker

  describe('DM context handling', () => {
    it('handles user from DM context (no member)', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        member: undefined,
        user: { id: 'dm-user-1', username: 'dm-tester', global_name: 'DM Tester' },
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'list', options: [] }],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.type).toBe(5);
    });
  });

  describe('/preset list edge cases', () => {
    it('shows default "No presets found" message when no category filter and empty results', async () => {
      mockGetPresets.mockResolvedValueOnce({ presets: [], total: 0 });

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'list', options: [] }], // No category
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              description: 'No presets found.',
            }),
          ]),
        }),
      );
    });

    it('handles API error in list command', async () => {
      mockGetPresets.mockRejectedValueOnce(new Error('API error'));

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'list', options: [] }],
        },
      };

      const { startCommandTrace } = await import('../../services/command-trace.js');
      const trace = startCommandTrace(interaction, { command: 'preset', subcommand: 'list', userId: 'u1', locale: 'en' });

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              description: 'Failed to load presets.',
            }),
          ]),
        }),
      );
      expect(trace.outcome).toBe('unknown');
    });
  });

  describe('/preset random edge cases', () => {
    it('shows "No presets found" without category when no preset available', async () => {
      mockGetRandomPreset.mockResolvedValueOnce(null);

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'random', options: [] }], // No category
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              description: 'No presets found.',
            }),
          ]),
        }),
      );
    });

    it('shows category-specific message when no preset in category', async () => {
      mockGetRandomPreset.mockResolvedValueOnce(null);

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'random',
              options: [{ name: 'category', value: 'glamour' }],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              description: 'No presets in this category',
            }),
          ]),
        }),
      );
    });

    it('handles API error in random command', async () => {
      mockGetRandomPreset.mockRejectedValueOnce(new Error('API error'));

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'random', options: [] }],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              description: 'Failed to load random preset.',
            }),
          ]),
        }),
      );
    });
  });

  describe('/preset submit notifications', () => {
    // BUG-004 (2026-10-04 deep-dive): presets-api's webhook posts every
    // submission — pending ones to the moderation channel with revision-bound
    // buttons, approved ones to the submission log — whatever its source. The
    // bot used to post its own copy on top (legacy button ids that only
    // refresh), so a /preset submit appeared twice. The bot now only answers
    // the user.
    const submitInteraction = (): DiscordInteraction => ({
      ...baseInteraction,
      data: {
        ...baseInteraction.data,
        options: [
          {
            type: 1,
            name: 'submit',
            options: [
              { name: 'preset_name', value: 'Test Preset' },
              { name: 'description', value: 'A test' },
              { name: 'category', value: 'glamour' },
              { name: 'dye1', value: 'Rolanberry Red' },
              { name: 'dye2', value: 'Ceruleum Blue' },
              { name: 'dye3', value: 'Celeste Green' },
            ],
          },
        ],
      },
    });
    const bothChannels = {
      ...env,
      SUBMISSION_LOG_CHANNEL_ID: 'submission-channel',
      MODERATION_CHANNEL_ID: 'moderation-channel',
      MODERATION_BOT_TOKEN: 'mod-token',
    } as Env;
    const lastUserEmbed = () => {
      const call = mockEditOriginalResponse.mock.calls.at(-1) as unknown[];
      return (call[2] as { embeds: Array<{ description?: string }> }).embeds[0];
    };

    it('posts nothing to the submission log for an auto-approved submit, and tells the user it is live', async () => {
      mockSubmitPreset.mockResolvedValueOnce({
        success: true,
        preset: mockPreset,
        moderation_status: 'approved',
      });

      await handlePresetCommand(submitInteraction(), bothChannels, ctx);
      await settleBackgroundWork();

      expect(mockEditOriginalResponse).toHaveBeenCalled();
      expect(lastUserEmbed().description).toBe('Your preset has been approved!');
      expect(mockSendMessage).not.toHaveBeenCalled();
    });

    it('posts nothing to the moderation channel for a pending submit, and tells the user it awaits review', async () => {
      mockSubmitPreset.mockResolvedValueOnce({
        success: true,
        preset: mockPreset,
        moderation_status: 'pending',
      });

      await handlePresetCommand(submitInteraction(), bothChannels, ctx);
      await settleBackgroundWork();

      expect(mockEditOriginalResponse).toHaveBeenCalled();
      expect(lastUserEmbed().description).toBe('Your preset is pending review');
      expect(mockSendMessage).not.toHaveBeenCalled();
    });

    it('handles PresetAPIError in submit command', async () => {
      const { PresetAPIError } = await import('../../types/preset.js');
      mockSubmitPreset.mockRejectedValueOnce(new PresetAPIError(409, 'Preset name already exists'));

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'submit',
              options: [
                { name: 'preset_name', value: 'Test Preset' },
                { name: 'description', value: 'A test' },
                { name: 'category', value: 'glamour' },
                { name: 'dye1', value: 'Rolanberry Red' },
                { name: 'dye2', value: 'Ceruleum Blue' },
                { name: 'dye3', value: 'Celeste Green' },
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      // PresetAPIError uses the message in the embed
      expect(mockEditOriginalResponse).toHaveBeenCalled();
      const call = mockEditOriginalResponse.mock.calls[0];
      expect(call[2].embeds[0].title).toContain('Error');
    });

    it('handles duplicate preset with vote_added', async () => {
      mockSubmitPreset.mockResolvedValueOnce({
        duplicate: {
          id: 'existing-1',
          name: 'Existing Preset',
          author_name: 'Original Author',
          vote_count: 5,
        },
        vote_added: true,
      });

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'submit',
              options: [
                { name: 'preset_name', value: 'Test Preset' },
                { name: 'description', value: 'A test' },
                { name: 'category', value: 'glamour' },
                { name: 'dye1', value: 'Rolanberry Red' },
                { name: 'dye2', value: 'Ceruleum Blue' },
                { name: 'dye3', value: 'Celeste Green' },
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              description: expect.stringContaining('Vote added to existing preset'),
            }),
          ]),
        }),
      );
    });
  });

  describe('/preset show edge cases', () => {
    it('handles API error in show command', async () => {
      mockGetPreset.mockRejectedValueOnce(new Error('API error'));

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'show',
              options: [{ name: 'name', value: PRESET_ID }],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              description: 'Failed to load preset.',
            }),
          ]),
        }),
      );
    });
  });

  describe('/preset vote edge cases', () => {
    it('handles API error in vote command', async () => {
      mockHasVoted.mockResolvedValueOnce(false);
      mockVoteForPreset.mockRejectedValueOnce(new Error('API error'));

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'vote',
              options: [{ name: 'preset', value: PRESET_ID }],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              description: 'Failed to process vote.',
            }),
          ]),
        }),
      );
    });
  });

  describe('/preset edit notifications', () => {
    // BUG-004: a pending edit's moderation post (diff, and Revert when the
    // preset was live) comes from presets-api's webhook, which knows the new
    // content_revision and the revert snapshot. The bot's own copy carried
    // neither, so it is gone; the user still gets the pending confirmation.
    it('posts nothing to the moderation channel for a pending edit', async () => {
      mockGetMyPreset.mockResolvedValueOnce({
        ...mockPreset,
        name: 'Original Name',
        description: 'Original description',
        dyes: [1, 2],
        tags: ['old-tag'],
      });
      mockEditPreset.mockResolvedValueOnce({
        success: true,
        preset: {
          ...mockPreset,
          name: 'New Name',
          description: 'New description',
          dyes: [1, 2, 3],
          tags: ['new-tag'],
        },
        moderation_status: 'pending',
      });

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: PRESET_ID },
                { name: 'name', value: 'New Name' },
                { name: 'description', value: 'New description' },
                { name: 'tags', value: 'new-tag' },
                { name: 'dye3', value: 'Celeste Green' },
              ],
            },
          ],
        },
      };

      const envWithMod = {
        ...env,
        MODERATION_CHANNEL_ID: 'mod-channel',
        MODERATION_BOT_TOKEN: 'mod-token',
      } as Env;
      await handlePresetCommand(interaction, envWithMod, ctx);
      await settleBackgroundWork();

      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: [expect.objectContaining({ title: expect.stringContaining('Pending Review') })],
        }),
      );
      expect(mockSendMessage).not.toHaveBeenCalled();
    });

    it('handles PresetAPIError in edit command', async () => {
      const { PresetAPIError } = await import('../../types/preset.js');
      mockEditPreset.mockRejectedValueOnce(
        new PresetAPIError(403, 'Unauthorized to edit this preset'),
      );

      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: PRESET_ID },
                { name: 'name', value: 'Updated Name' },
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      // The error response uses localized text, not the upstream message.
      expect(mockEditOriginalResponse).toHaveBeenCalled();
      const call = mockEditOriginalResponse.mock.calls[0];
      expect(call[2].embeds[0].title).toContain('Error');
    });
  });

  // Note: /preset moderate approvals tests removed
  // Moderation commands are now handled by xivdyetools-moderation-worker

  describe('user fallback handling', () => {
    it('falls back to username when global_name is not available', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        member: {
          user: {
            id: 'user-1',
            username: 'fallback-username',
            // no global_name
          },
        },
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'list', options: [] }],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      expect(res).toBeDefined();
    });

    it('falls back to DM user username when no global_name', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        member: undefined,
        user: {
          id: 'dm-user-1',
          username: 'dm-fallback-username',
          // no global_name
        },
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'list', options: [] }],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      expect(res).toBeDefined();
    });

    it('uses "Unknown" when no user info available', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        member: undefined,
        user: undefined,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'list', options: [] }],
        },
      };

      const res = await handlePresetCommand(interaction, env, ctx);
      expect(res).toBeDefined();
    });
  });

  // =========================================================================
  // FINDING-019 (2026-08-21 security audit): stored preset text is user
  // content. It must reach every bot-authored embed markdown-escaped,
  // mention-defused and control-stripped, while the swatch CARD keeps the
  // raw text (the SVG layer XML-escapes itself; backslashes would render).
  // =========================================================================
  describe('embed sanitisation (FINDING-019)', () => {
    const hostilePreset = {
      ...mockPreset,
      name: 'Free gil [here](https://phish.example) @everyone',
      description: '**Bold** claim​ ||spoiler||',
      tags: ['nice', '[tag](https://evil.example)'],
      author_name: '<@999> _Mallory_',
    };

    const lastEdit = () => {
      const call = mockEditOriginalResponse.mock.calls.at(-1) as unknown[];
      return (call[2] as { embeds: Array<Record<string, unknown>> }).embeds[0];
    };

    it('/preset show escapes name, description, tags and author in the public embed', async () => {
      mockGetPreset.mockResolvedValueOnce(hostilePreset);
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'show', options: [{ name: 'name', value: PRESET_ID }] }],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      const embed = lastEdit();
      const title = embed.title as string;
      const description = embed.description as string;
      expect(title).not.toContain('[here](https://phish.example)');
      expect(title).toContain('\\[here\\]\\(https://phish.example\\)');
      expect(title).not.toContain('@everyone');
      expect(description).not.toContain('**Bold**');
      expect(description).toContain('\\*\\*Bold\\*\\*');
      expect(description).not.toContain('​');
      expect(description).not.toContain('[tag](https://evil.example)');
      expect(description).toContain('\\[tag\\]\\(https://evil.example\\)');
      const fields = embed.fields as Array<{ name: string; value: string }>;
      const authorField = fields.find((f) => f.name === 'Author');
      expect(authorField).toBeDefined();
      expect(authorField!.value).not.toContain('<@999>');
      expect(authorField!.value).toContain('\\_Mallory\\_');
    });

    /**
     * FINDING-019: the EMBED is markdown-escaped; the CARD must not be. A
     * backslash has no special meaning to resvg, so escaping would draw
     * literal `\[here\]` on the picture, and the SVG layer XML-escapes its own
     * input already.
     *
     * BUG-030 added ONE further transform on this path: codepoints no bundled
     * font can draw are dropped, because they render as tofu boxes. That is a
     * strictly narrower change than escaping — it removes what cannot be drawn
     * and rewrites nothing — so the assertions below name the property
     * (no escaping, payloads intact) rather than pinning byte equality, which
     * would now fail on the fixture's zero-width space alone.
     */
    it('/preset show hands UNESCAPED text to the swatch card generator', async () => {
      mockGetPreset.mockResolvedValueOnce(hostilePreset);
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'show', options: [{ name: 'name', value: PRESET_ID }] }],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      const card = mockGeneratePresetSwatch.mock.calls.at(-1)![0] as {
        name: string;
        description: string;
        // svg 4.0.0 (I18N-011): `authorName` is gone — the caller now passes the
        // finished, localized `authorLine`, which is where the author text lives.
        authorLine: string;
      };

      // Nothing was markdown-escaped: the card is a picture, not a message.
      for (const text of [card.name, card.description, card.authorLine]) {
        expect(text).not.toContain('\\');
      }

      // And the payloads survive verbatim — they are just characters to draw.
      expect(card.name).toBe('Free gil [here](https://phish.example) @everyone');
      // The author text now rides inside the localized line, still unescaped.
      expect(card.authorLine).toContain('<@999> _Mallory_');
      expect(card.description).toContain('**Bold**');
      expect(card.description).toContain('||spoiler||');

      // The glyph filter itself is exercised in font-coverage.filter.test.ts,
      // against the real font files. It cannot be exercised here: the bundled
      // `.ttf` imports are zero-length under vitest, so the coverage set is
      // empty and the filter deliberately fails open.
    });

    it('/preset list escapes preset names and author names', async () => {
      mockGetPresets.mockResolvedValueOnce({ presets: [hostilePreset], total: 1 });
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'list', options: [] }],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      const description = lastEdit().description as string;
      expect(description).not.toContain('[here](https://phish.example)');
      expect(description).toContain('\\[here\\]\\(https://phish.example\\)');
      expect(description).not.toContain('@everyone');
      expect(description).not.toContain('<@999>');
      expect(description).toContain('\\_Mallory\\_');
    });

    // The submission-log embed this test used to inspect is presets-api's
    // webhook's post now (BUG-004; its sanitisation is pinned in
    // index.test.ts). What the bot still renders is the user's confirmation.
    it('the submit confirmation embed is sanitised', async () => {
      mockSubmitPreset.mockResolvedValueOnce({
        success: true,
        preset: hostilePreset,
        moderation_status: 'approved',
      });
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'submit',
              options: [
                { name: 'preset_name', value: 'Test Preset' },
                { name: 'description', value: 'A test' },
                { name: 'category', value: 'glamour' },
                { name: 'dye1', value: 'Rolanberry Red' },
                { name: 'dye2', value: 'Ceruleum Blue' },
                { name: 'dye3', value: 'Celeste Green' },
              ],
            },
          ],
        },
      };
      const envWithLog = { ...env, SUBMISSION_LOG_CHANNEL_ID: 'submission-channel' } as Env;

      await handlePresetCommand(interaction, envWithLog, ctx);
      await settleBackgroundWork();

      expect(mockSendMessage).not.toHaveBeenCalled();
      const confirm = mockEditOriginalResponse.mock.calls.at(-1) as unknown[];
      const confirmEmbed = (confirm[2] as { embeds: Array<Record<string, unknown>> }).embeds[0];
      const nameField = (confirmEmbed.fields as Array<{ name: string; value: string }>)[0];
      expect(nameField.value).not.toContain('[here](https://phish.example)');
      expect(nameField.value).toContain('\\[here\\]\\(https://phish.example\\)');
      expect(nameField.value).not.toContain('@everyone');
    });
  });

  // =========================================================================
  // FINDING-020 (2026-08-21 security audit): only a UUID is ever interpolated
  // into a presets-api path; a free-typed value is a NAME and goes through the
  // search query parameter instead.
  // =========================================================================
  describe('preset ID boundary (FINDING-020)', () => {
    it('/preset show with a free-typed value never sends it as a path segment', async () => {
      mockGetPresetByName.mockResolvedValueOnce(mockPreset);
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            { type: 1, name: 'show', options: [{ name: 'name', value: '../moderation/pending' }] },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockGetPreset).not.toHaveBeenCalled();
      expect(mockGetPresetByName).toHaveBeenCalledWith(expect.anything(), '../moderation/pending');
      // resolved by name → the preset embed went out
      expect(mockEditOriginalResponse).toHaveBeenCalled();
    });

    it('/preset show with a UUID fetches by ID', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'show', options: [{ name: 'name', value: PRESET_ID }] }],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockGetPreset).toHaveBeenCalledWith(expect.anything(), PRESET_ID);
      expect(mockGetPresetByName).not.toHaveBeenCalled();
    });

    it('/preset vote with a non-UUID resolves by name and votes on the resolved ID', async () => {
      mockGetPresetByName.mockResolvedValueOnce(mockPreset);
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [{ type: 1, name: 'vote', options: [{ name: 'preset', value: 'Test Preset' }] }],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockHasVoted).toHaveBeenCalledWith(expect.anything(), PRESET_ID, 'user-1');
      expect(mockVoteForPreset).toHaveBeenCalledWith(expect.anything(), PRESET_ID, 'user-1');
    });

    it('/preset vote with an unresolvable non-UUID reports not found and never calls the vote API', async () => {
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            { type: 1, name: 'vote', options: [{ name: 'preset', value: 'x?status=pending' }] },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockHasVoted).not.toHaveBeenCalled();
      expect(mockVoteForPreset).not.toHaveBeenCalled();
      expect(mockRemoveVote).not.toHaveBeenCalled();
      expect(mockEditOriginalResponse).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({ description: 'Preset not found' }),
          ]),
        }),
      );
    });

    it('/preset edit with a non-UUID resolves by name and edits the resolved ID', async () => {
      mockGetMyPresets.mockResolvedValueOnce([mockPreset]);
      const interaction: DiscordInteraction = {
        ...baseInteraction,
        data: {
          ...baseInteraction.data,
          options: [
            {
              type: 1,
              name: 'edit',
              options: [
                { name: 'preset', value: 'Test Preset' },
                { name: 'description', value: 'Updated description' },
              ],
            },
          ],
        },
      };

      await handlePresetCommand(interaction, env, ctx);
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(mockGetPreset).not.toHaveBeenCalled();
      expect(mockEditPreset).toHaveBeenCalledWith(
        expect.anything(),
        PRESET_ID,
        expect.objectContaining({ description: 'Updated description' }),
        'user-1',
        expect.any(String),
      );
    });
  });
});


// Regression breaks: per-ID fanout, swallowed outages, unchecked edits, and
// description truncation that splits escaped names or omits the wrong count.
describe('/preset favorite list batch regressions', () => {
  const otherId = '22345678-1234-4123-8123-123456789abc';
  const missingId = '32345678-1234-4123-8123-123456789abc';
  const interaction = (): DiscordInteraction => ({
    ...baseInteraction,
    data: { ...baseInteraction.data, options: [
      { type: 2, name: 'favorite', options: [{ type: 1, name: 'list' }] },
    ] },
  });
  function favoriteEnv(ids: string[]) {
    const kv = {
      get: vi.fn().mockResolvedValue(JSON.stringify(ids.map((id) => ({ id, name: 'Saved' })))),
      put: vi.fn(), delete: vi.fn(),
    };
    return { kv, bindings: { ...env, KV: kv as unknown as KVNamespace } };
  }
  async function run(ids: string[]) {
    const event = interaction();
    const { startCommandTrace } = await import('../../services/command-trace.js');
    const trace = startCommandTrace(event, {
      command: 'preset', subcommand: 'favorite_list', userId: 'user-1', locale: 'en',
    });
    const { kv, bindings } = favoriteEnv(ids);
    const response = await handlePresetCommand(event, bindings, ctx);
    expect((await response.json() as InteractionResponseBody).type).toBe(5);
    await settleBackgroundWork();
    expect(kv.put).not.toHaveBeenCalled();
    expect(kv.delete).not.toHaveBeenCalled();
    return { trace, event, bindings };
  }
  function description(call = 0): string {
    const payload = mockEditOriginalResponse.mock.calls[call][2] as {
      embeds: Array<{ description: string }>;
    };
    return payload.embeds[0].description;
  }
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsApiEnabled.mockReturnValue(true);
    mockEditOriginalResponse.mockReset().mockResolvedValue(true);
    mockGetPresetBatch.mockReset().mockResolvedValue({ presets: [mockPreset], missing_ids: [] });
  });
  it.each([1, 10, 50])('uses one acting-user batch for %i favorites without fanout', async (count) => {
    const ids = Array.from({ length: count }, (_, i) => `saved-${i}`);
    mockGetPresetBatch.mockResolvedValue({
      presets: ids.map((id) => ({ ...mockPreset, id })), missing_ids: [],
    });
    const { event, bindings } = await run(ids);
    expect(mockGetPresetBatch).toHaveBeenCalledExactlyOnceWith(bindings, ids, 'user-1', {
      requestId: event.id, logger: undefined,
    });
    expect(mockGetPreset).not.toHaveBeenCalled();
  });
  it('keeps found presets in saved order and explains valid missing IDs', async () => {
    mockGetPresetBatch.mockResolvedValue({
      presets: [{ ...mockPreset, name: 'First' }, { ...mockPreset, id: otherId, name: 'Second' }],
      missing_ids: [missingId],
    });
    const { trace } = await run([otherId, missingId, PRESET_ID]);
    expect(description()).toBe('**1.** Second — *glamour*\n**2.** First — *glamour*\nUnavailable saved presets: 1.');
    expect(trace.outcome).toBeNull();
  });
  it.each([401, 404, 429, 503])('reports batch %i as an upstream failure, never removed', async (status) => {
    const { PresetAPIError } = await import('../../types/preset.js');
    mockGetPresetBatch.mockRejectedValue(new PresetAPIError(status, 'Unavailable'));
    const { trace } = await run([PRESET_ID]);
    expect(description()).toBe('We could not load your favorites. Please try again later.');
    expect(trace.outcome).toBe('upstream_presets');
    expect(mockGetPreset).not.toHaveBeenCalled();
    expect(mockEditOriginalResponse).toHaveBeenCalledTimes(1);
  });
  it('shows valid all-missing as unavailable without an outage mark', async () => {
    mockGetPresetBatch.mockResolvedValue({ presets: [], missing_ids: [PRESET_ID] });
    const { trace } = await run([PRESET_ID]);
    expect(description()).toBe('None of your saved presets are currently available. Your favorites have been kept.');
    expect(trace.outcome).toBeNull();
  });
  it('avoids the batch entirely for an empty favorites list', async () => {
    await run([]);
    expect(description()).toBe('You have no saved presets.');
    expect(mockGetPresetBatch).not.toHaveBeenCalled();
  });
  it('budgets complete sanitized Unicode lines and both notices at 4096 UTF-16 units', async () => {
    const ids = Array.from({ length: 50 }, (_, i) => `saved-${i}`);
    mockGetPresetBatch.mockResolvedValue({
      presets: ids.slice(0, 49).map((id) => ({ ...mockPreset, id, name: '_'.repeat(48) + '🎨🎨' })),
      missing_ids: [ids[49]],
    });
    await run(ids);
    const text = description();
    expect(text.length).toBeLessThanOrEqual(4096);
    const lines = text.split('\n');
    const rows = lines.filter((line) => line.startsWith('**'));
    // Each complete row ends with its category; no partial Unicode/escape tail.
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(49);
    for (const row of rows) {
      expect(row).toMatch(/^\*\*\d+\.\*\* (?:\\_){48}🎨🎨 — \*glamour\*$/u);
    }
    expect(lines.at(-2)).toBe('Unavailable saved presets: 1.');
    expect(lines.at(-1)).toBe(`Available presets omitted to fit this message: ${49 - rows.length}.`);
    // Reserving notices must retain the largest fitting prefix, with a correct count.
    const next = `**${rows.length + 1}.** ${'\\_'.repeat(48)}🎨🎨 — *glamour*`;
    expect([...rows, next, lines.at(-2), `Available presets omitted to fit this message: ${48 - rows.length}.`].join('\n').length).toBeGreaterThan(4096);
  });
  it('sanitizes hostile names and category fallbacks before budgeting', async () => {
    mockGetPresetBatch.mockResolvedValue({ presets: [{
      ...mockPreset, name: '[link](evil) @everyone\u202e', category_id: '[fake](evil)',
    }], missing_ids: [] });
    await run([PRESET_ID]);
    expect(description()).toContain('\\[link\\]\\(evil\\) @\u200deveryone');
    expect(description()).toContain('*\\[fake\\]\\(evil\\)*');
    expect(description()).not.toContain('\u202e');
  });
  it.each(['empty', 'missing', 'results', 'error'])('marks failed %s delivery even if one fallback succeeds', async (branch) => {
    if (branch === 'missing') mockGetPresetBatch.mockResolvedValue({ presets: [], missing_ids: [PRESET_ID] });
    if (branch === 'error') mockGetPresetBatch.mockRejectedValue(new Error('network'));
    mockEditOriginalResponse.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const { trace } = await run(branch === 'empty' ? [] : [PRESET_ID]);
    expect(mockEditOriginalResponse).toHaveBeenCalledTimes(2);
    expect(description(1)).toBe('Something went wrong.');
    expect(trace.outcome).toBe(branch === 'error' ? 'upstream_presets' : 'unknown');
    expect(trace.served).toBe(false);
  });
  it('stops after a failed short fallback', async () => {
    mockEditOriginalResponse.mockResolvedValue(false);
    const { trace } = await run([PRESET_ID]);
    expect(mockEditOriginalResponse).toHaveBeenCalledTimes(2);
    expect(trace.outcome).toBe('unknown');
    expect(trace.served).toBe(false);
  });
});
