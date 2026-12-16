/**
 * /swatch handler — attachment download hardening (FINDING-033) and the
 * public parse-error embed (FINDING-019), 2026-08-21 security audit.
 *
 * The attachment URL comes from Discord's signed `resolved.attachments`, so
 * the host allowlist, timeout, no-redirect and post-download cap are
 * defence-in-depth against a lying `size`, a slow CDN or a future change
 * that lets a non-Discord URL reach the handler. The parse-error path is
 * a PUBLIC edit of the deferred message. The current facade returns fixed
 * refusals; a hostile injected error still tests adapter defense in depth.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { escapeDiscordMarkdown } from '@xivdyetools/bot-logic';
import { handleSwatchCommand } from './swatch.js';
import { startCommandTrace } from '../../services/command-trace.js';
import { renderSvgToPng } from '../../services/svg/renderer.js';
import type { Env, DiscordInteraction, InteractionResponseBody } from '../../types/env.js';

vi.mock('../../services/svg/renderer.js', () => ({
  renderSvgToPng: vi.fn().mockResolvedValue(new Uint8Array([1])),
}));

const mockSafeEdit = vi.fn().mockResolvedValue(true);
vi.mock('../../utils/discord-api.js', () => ({
  safeEditOriginalResponse: (...args: unknown[]) => mockSafeEdit(...args),
}));

const mockExecuteSwatch = vi.fn();
vi.mock('@xivdyetools/bot-logic', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@xivdyetools/bot-logic')>();
  return {
    ...actual,
    executeSwatch: (...args: unknown[]) => mockExecuteSwatch(...args),
  };
});

const CDN_URL = 'https://cdn.discordapp.com/attachments/1/2/char.chara?ex=1&is=2&hm=3';
const CAP = 8_192;
const PREFS_KEY = 'prefs:v1:user-1';
const LEGACY_LOCALE_KEY = 'i18n:user:user-1';
const LEGACY_WORLD_KEY = 'budget:world:v1:user-1';

function preferenceStore(entries: Record<string, string | undefined> = { [PREFS_KEY]: '{}' }) {
  return {
    get: vi.fn(async (key: string) => entries[key] ?? null),
    put: vi.fn().mockResolvedValue(undefined),
    delete: vi.fn().mockResolvedValue(undefined),
  };
}

function makeInteraction(url: string, size = 2048, filename = 'char.chara'): DiscordInteraction {
  return {
    id: 'int-1',
    application_id: 'app-1',
    type: 2,
    token: 'token-1',
    locale: 'en-US',
    member: { user: { id: 'user-1' } },
    data: {
      name: 'swatch',
      options: [{ name: 'file', type: 11, value: 'att-1' }],
      resolved: {
        attachments: {
          'att-1': {
            id: 'att-1',
            filename,
            size,
            url,
            proxy_url: url,
            content_type: 'application/json',
          },
        },
      },
    },
  } as unknown as DiscordInteraction;
}

/** A body of exactly `bytes` bytes, streamed in 64 KiB chunks (no Content-Length). */
function streamOf(bytes: number): ReadableStream<Uint8Array> {
  const chunk = new Uint8Array(64 * 1024).fill(0x61);
  let sent = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent >= bytes) {
        controller.close();
        return;
      }
      const n = Math.min(chunk.byteLength, bytes - sent);
      controller.enqueue(chunk.subarray(0, n));
      sent += n;
    },
  });
}

describe('/swatch attachment handling', () => {
  let env: Env;
  let ctx: ExecutionContext;
  let pending: Promise<unknown>[];

  const settle = () => Promise.all(pending);
  const lastEditEmbed = (): { description?: string } => {
    const call = mockSafeEdit.mock.calls.at(-1) as unknown[];
    return (call[2] as { embeds: Array<{ description?: string }> }).embeds[0];
  };

  beforeEach(() => {
    vi.clearAllMocks();
    pending = [];
    env = {
      DISCORD_PUBLIC_KEY: 'k',
      DISCORD_TOKEN: 't',
      DISCORD_CLIENT_ID: 'app-1',
      KV: preferenceStore() as unknown as KVNamespace,
    } as unknown as Env;
    ctx = {
      waitUntil: vi.fn((p: Promise<unknown>) => {
        pending.push(p);
      }),
      passThroughOnException: vi.fn(),
    } as unknown as ExecutionContext;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{"SkinColor":1}')),
    );
    mockExecuteSwatch.mockResolvedValue({
      ok: true,
      svgString: '<svg/>',
      embed: { title: 't', description: 'd', color: 0 },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('preferences before acknowledgment', () => {
    it.each([
      {
        name: 'stored language',
        entries: { [PREFS_KEY]: '{"language":"ja","theme":"light"}' },
        keys: [PREFS_KEY],
        locale: 'ja',
        theme: 'light',
      },
      {
        name: 'missing language',
        entries: { [PREFS_KEY]: '{"theme":"dark"}' },
        keys: [PREFS_KEY, PREFS_KEY, LEGACY_LOCALE_KEY],
        locale: 'fr',
        theme: 'dark',
      },
      {
        name: 'invalid stored language with legacy language',
        entries: { [PREFS_KEY]: '{"language":"invalid","theme":"light"}', [LEGACY_LOCALE_KEY]: 'de' },
        keys: [PREFS_KEY, PREFS_KEY, LEGACY_LOCALE_KEY],
        locale: 'de',
        theme: 'light',
      },
      {
        name: 'legacy-only language',
        entries: { [LEGACY_LOCALE_KEY]: 'ko' },
        keys: [PREFS_KEY, LEGACY_LOCALE_KEY, LEGACY_WORLD_KEY],
        locale: 'ko',
        theme: undefined,
      },
      {
        name: 'no stored preferences',
        entries: {},
        keys: [PREFS_KEY, LEGACY_LOCALE_KEY, LEGACY_WORLD_KEY, PREFS_KEY, LEGACY_LOCALE_KEY],
        locale: 'fr',
        theme: undefined,
      },
    ])('passes the locale and theme for $name', async ({ entries, keys, locale, theme }) => {
      const kv = preferenceStore(entries);
      env.KV = kv as unknown as KVNamespace;

      const res = await handleSwatchCommand({ ...makeInteraction(CDN_URL), locale: 'fr' }, env, ctx);

      expect(kv.get.mock.calls.map(([key]) => key).sort()).toEqual([...keys].sort());
      expect(((await res.json()) as InteractionResponseBody).type).toBe(5);
      await settle();
      expect(mockExecuteSwatch).toHaveBeenCalledWith(expect.objectContaining({ locale }));
      expect(mockExecuteSwatch.mock.calls[0][0].theme).toBe(theme);
    });

    it.each([
      { discordLocale: 'zh-TW', locale: 'zh' },
      { discordLocale: 'es-ES', locale: 'en' },
    ])('uses $locale without any KV reads when there is no user ID', async ({ discordLocale, locale }) => {
      const kv = preferenceStore();
      env.KV = kv as unknown as KVNamespace;
      const interaction = { ...makeInteraction(CDN_URL), member: undefined, locale: discordLocale };

      const res = await handleSwatchCommand(interaction, env, ctx);

      expect(kv.get).not.toHaveBeenCalled();
      expect(((await res.json()) as InteractionResponseBody).type).toBe(5);
      await settle();
      expect(mockExecuteSwatch).toHaveBeenCalledWith(expect.objectContaining({ locale }));
      expect(mockExecuteSwatch.mock.calls[0][0]).not.toHaveProperty('theme');
    });
  });

  describe('host allowlist (FINDING-033)', () => {
    it('refuses an attachment that is not on a Discord CDN host before deferring', async () => {
      const res = await handleSwatchCommand(
        makeInteraction('https://evil.example/char.chara'),
        env,
        ctx,
      );
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.type).toBe(4);
      expect(body.data!.flags).toBe(64);
      expect(fetch).not.toHaveBeenCalled();
      expect(ctx.waitUntil).not.toHaveBeenCalled();
    });

    it('refuses a plain-http Discord URL and a look-alike host', async () => {
      for (const url of [
        'http://cdn.discordapp.com/attachments/1/2/char.chara',
        'https://cdn.discordapp.com.evil.example/attachments/1/2/char.chara',
        'not a url',
      ]) {
        const res = await handleSwatchCommand(makeInteraction(url), env, ctx);
        const body = (await res.json()) as InteractionResponseBody;
        expect(body.type).toBe(4);
        expect(body.data!.flags).toBe(64);
      }
      expect(fetch).not.toHaveBeenCalled();
    });

    it.each([
      'https://cdn.discordapp.com/attachments/1/2/char.chara',
      'https://media.discordapp.net/attachments/1/2/char.chara',
    ])('accepts %s and defers', async (url) => {
      const res = await handleSwatchCommand(makeInteraction(url), env, ctx);
      expect(((await res.json()) as InteractionResponseBody).type).toBe(5);

      await settle();
      expect(fetch).toHaveBeenCalledWith(url, expect.anything());
      expect(mockExecuteSwatch).toHaveBeenCalled();
    });
  });

  describe('download limits (FINDING-033)', () => {
    it('fetches with a timeout signal and never follows redirects', async () => {
      await handleSwatchCommand(makeInteraction(CDN_URL), env, ctx);
      await settle();

      expect(fetch).toHaveBeenCalledWith(
        CDN_URL,
        // `manual`, not `error` — workerd rejects `error` outright (2026-08-29)
        expect.objectContaining({ redirect: 'manual', signal: expect.any(AbortSignal) }),
      );
    });

    it('rejects a response whose Content-Length exceeds the cap without reading it', async () => {
      vi.mocked(fetch).mockResolvedValue(
        new Response(streamOf(10), { headers: { 'content-length': String(2 * CAP) } }),
      );

      await handleSwatchCommand(makeInteraction(CDN_URL), env, ctx);
      await settle();

      expect(mockExecuteSwatch).not.toHaveBeenCalled();
      expect(lastEditEmbed().description).toContain('it is larger than 8 KB');
    });

    it('rejects a body that turns out larger than the cap even when Discord reported a small size', async () => {
      vi.mocked(fetch).mockResolvedValue(new Response(streamOf(CAP + 1)));

      await handleSwatchCommand(makeInteraction(CDN_URL, 512), env, ctx);
      await settle();

      expect(mockExecuteSwatch).not.toHaveBeenCalled();
      expect(lastEditEmbed().description).toContain('it is larger than 8 KB');
    });

    it('hands the downloaded bytes to executeSwatch when it is within the cap', async () => {
      await handleSwatchCommand(makeInteraction(CDN_URL), env, ctx);
      await settle();

      expect(mockExecuteSwatch).toHaveBeenCalledWith(
        expect.objectContaining({ fileBytes: new TextEncoder().encode('{"SkinColor":1}') }),
      );
      // The attachment filename must never reach the renderer — players name
      // exports "Firstname Lastname.chara" (chara-name privacy, bot-logic 3.0.0).
      expect(mockExecuteSwatch.mock.calls[0][0]).not.toHaveProperty('fileName');
    });

    it('refuses a .pose by name before deferring, without downloading it (FINDING-003)', async () => {
      const res = await handleSwatchCommand(makeInteraction(CDN_URL, 2048, 'look.pose'), env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.type).toBe(4);
      expect(body.data!.flags).toBe(64);
      expect(body.data!.content).toBe('Could not read the file — it must be a .chara file');
      expect(fetch).not.toHaveBeenCalled();
      expect(mockExecuteSwatch).not.toHaveBeenCalled();
    });

    it('still refuses an attachment Discord itself reports as over the cap', async () => {
      const res = await handleSwatchCommand(makeInteraction(CDN_URL, CAP + 1), env, ctx);
      const body = (await res.json()) as InteractionResponseBody;

      expect(body.type).toBe(4);
      expect(body.data!.flags).toBe(64);
      expect(fetch).not.toHaveBeenCalled();
    });
  });

  describe('public parse-error embed (FINDING-019)', () => {
    it('sanitises an injected hostile error before the public edit', async () => {
      const hostile = '[Free gil, click](https://phish.example) @everyone **now**';
      mockExecuteSwatch.mockResolvedValue({
        ok: false,
        error: 'parse',
        errorMessage: `Could not read the file — .chara field SkinColor: unrecognised value "${hostile}"`,
      });

      await handleSwatchCommand(makeInteraction(CDN_URL), env, ctx);
      await settle();

      const description = lastEditEmbed().description!;
      expect(description).not.toContain('[Free gil, click](https://phish.example)');
      expect(description).toContain(escapeDiscordMarkdown('[Free gil, click](https://phish.example)'));
      expect(description).not.toContain('@everyone');
      expect(description).not.toContain('**now**');
      expect(description).toContain('SkinColor');
    });
  });

  describe('outcome classification (Tier A)', () => {
    const traced = () => {
      const interaction = makeInteraction(CDN_URL);
      const trace = startCommandTrace(interaction, {
        command: 'swatch', subcommand: '', userId: 'user-1', locale: 'en',
      });
      return { interaction, trace };
    };

    it('an attachment the CDN refuses (non-2xx) is image_input', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => new Response('gone', { status: 403 })));
      const { interaction, trace } = traced();
      await handleSwatchCommand(interaction, env, ctx);
      await settle();
      expect(trace.outcome).toBe('image_input');
      expect(mockExecuteSwatch).not.toHaveBeenCalled();
    });

    it('a network failure while downloading is unknown — neither the renderer nor the file', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Network connection lost'); }));
      const { interaction, trace } = traced();
      await handleSwatchCommand(interaction, env, ctx);
      await settle();
      expect(trace.outcome).toBe('unknown');
    });

    it.each([
      ['PARSE_FAILED', 'image_input'],
      ['GENERATION_FAILED', 'render'],
    ] as const)('executeSwatch %s → %s', async (error, expected) => {
      mockExecuteSwatch.mockResolvedValue({ ok: false, error, errorMessage: 'nope' });
      const { interaction, trace } = traced();
      await handleSwatchCommand(interaction, env, ctx);
      await settle();
      expect(trace.outcome).toBe(expected);
    });

    it('a slot that is simply absent from the file is answered like validation and stays ok', async () => {
      mockExecuteSwatch.mockResolvedValue({ ok: false, error: 'SLOT_MISSING', errorMessage: 'no such slot' });
      const { interaction, trace } = traced();
      await handleSwatchCommand(interaction, env, ctx);
      await settle();
      expect(trace.outcome).toBeNull();
    });

    it('a failed PNG render is render', async () => {
      vi.mocked(renderSvgToPng).mockRejectedValueOnce(new Error('resvg exploded'));
      const { interaction, trace } = traced();
      await handleSwatchCommand(interaction, env, ctx);
      await settle();
      expect(trace.outcome).toBe('render');
    });
  });
});

/**
 * Byte input (xivcharakit integration, Task 6). The capped read decodes
 * non-fatally, so invalid UTF-8 used to become U+FFFD and parse; the handler
 * now hands bot-logic the capped bytes themselves, which the library reader
 * refuses as INVALID_UTF8. Every attachment guard above is unchanged.
 */
describe('/swatch attachment bytes', () => {
  let env: Env;
  let ctx: ExecutionContext;
  let pending: Promise<unknown>[];

  const settle = () => Promise.all(pending);
  const lastEditEmbed = (): { description?: string } => {
    const call = mockSafeEdit.mock.calls.at(-1) as unknown[];
    return (call[2] as { embeds: Array<{ description?: string }> }).embeds[0];
  };

  /** A valid character document whose Nickname value is one lone 0xFF byte. */
  const invalidUtf8 = (): Uint8Array => {
    const head = new TextEncoder().encode('{"Tribe":"Midlander","Gender":"Feminine","HairTone":10,"Nickname":"');
    const tail = new TextEncoder().encode('"}');
    const out = new Uint8Array(head.byteLength + 1 + tail.byteLength);
    out.set(head, 0);
    out[head.byteLength] = 0xff;
    out.set(tail, head.byteLength + 1);
    return out;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    pending = [];
    env = {
      DISCORD_PUBLIC_KEY: 'k',
      DISCORD_TOKEN: 't',
      DISCORD_CLIENT_ID: 'app-1',
      KV: preferenceStore() as unknown as KVNamespace,
    } as unknown as Env;
    ctx = {
      waitUntil: vi.fn((p: Promise<unknown>) => {
        pending.push(p);
      }),
      passThroughOnException: vi.fn(),
    } as unknown as ExecutionContext;
    mockExecuteSwatch.mockResolvedValue({
      ok: true,
      svgString: '<svg/>',
      embed: { title: 't', description: 'd', color: 0 },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('hands executeSwatch the attachment bytes as received, not a re-encoded string', async () => {
    const bytes = invalidUtf8();
    vi.stubGlobal('fetch', vi.fn(async () => new Response(bytes.slice())));

    await handleSwatchCommand(makeInteraction(CDN_URL), env, ctx);
    await settle();

    expect(mockExecuteSwatch).toHaveBeenCalledTimes(1);
    const input = mockExecuteSwatch.mock.calls[0][0] as { fileBytes?: unknown };
    expect(input.fileBytes).toBeInstanceOf(Uint8Array);
    expect(Array.from(input.fileBytes as Uint8Array)).toEqual(Array.from(bytes));
    expect(input).not.toHaveProperty('fileName');
  });

  it('hands over an attachment of exactly 8,192 bytes whole', async () => {
    const text = '{"Tribe":"Midlander","Gender":"Feminine","HairTone":10}'.padEnd(CAP);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(text)));

    await handleSwatchCommand(makeInteraction(CDN_URL, CAP), env, ctx);
    await settle();

    const input = mockExecuteSwatch.mock.calls[0][0] as { fileBytes?: Uint8Array };
    expect(input.fileBytes?.byteLength).toBe(CAP);
  });

  it('answers an invalid UTF-8 attachment with the localized parse-failure reply', async () => {
    const actual = await vi.importActual<typeof import('@xivdyetools/bot-logic')>('@xivdyetools/bot-logic');
    mockExecuteSwatch.mockImplementationOnce(actual.executeSwatch);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(invalidUtf8())));
    const interaction = makeInteraction(CDN_URL);
    const trace = startCommandTrace(interaction, {
      command: 'swatch', subcommand: '', userId: 'user-1', locale: 'en',
    });

    await handleSwatchCommand(interaction, env, ctx);
    await settle();

    expect(lastEditEmbed().description).toBe(
      'Could not read the file — it is not a .chara file the bot can read',
    );
    expect(renderSvgToPng).not.toHaveBeenCalled();
    // an unreadable file is the user's input, not our renderer
    expect(trace.outcome).toBe('image_input');
  });
});

/**
 * `color:` (a typed hex) — published on the beta bot only. The handler reads
 * it only when `ENVIRONMENT` is not `production`, so a stale client or a
 * hand-built interaction on the live bot gets today's missing-file reply.
 */
describe('/swatch color: (beta only)', () => {
  let ctx: ExecutionContext;
  let pending: Promise<unknown>[];

  const settle = () => Promise.all(pending);
  const envFor = (ENVIRONMENT: 'development' | 'production'): Env =>
    ({
      DISCORD_PUBLIC_KEY: 'k',
      DISCORD_TOKEN: 't',
      DISCORD_CLIENT_ID: 'app-1',
      KV: {} as KVNamespace,
      ENVIRONMENT,
    }) as unknown as Env;
  const beta = () => envFor('development');
  const production = () => envFor('production');

  /** A /swatch interaction with exactly these options and no attachment. */
  const withOptions = (options: Array<{ name: string; type: number; value: string }>): DiscordInteraction =>
    ({
      id: 'int-1',
      application_id: 'app-1',
      type: 2,
      token: 'token-1',
      locale: 'en-US',
      member: { user: { id: 'user-1' } },
      data: { name: 'swatch', options },
    }) as unknown as DiscordInteraction;
  const colorOpt = (value: string) => ({ name: 'color', type: 3, value });
  /** The file interaction from above, plus a color option. */
  const fileAndColor = (value: string): DiscordInteraction => {
    const interaction = makeInteraction(CDN_URL);
    interaction.data!.options!.push(colorOpt(value) as never);
    return interaction;
  };
  const traced = (interaction: DiscordInteraction) =>
    startCommandTrace(interaction, { command: 'swatch', subcommand: '', userId: 'user-1', locale: 'en' });
  const lastEdit = () => {
    const call = mockSafeEdit.mock.calls.at(-1) as unknown[];
    return call[2] as {
      embeds: Array<{ description?: string; image?: { url: string } }>;
      file?: { name: string };
    };
  };
  const swatchInput = () => mockExecuteSwatch.mock.calls[0][0] as Record<string, unknown>;

  beforeEach(() => {
    vi.clearAllMocks();
    pending = [];
    ctx = {
      waitUntil: vi.fn((p: Promise<unknown>) => {
        pending.push(p);
      }),
      passThroughOnException: vi.fn(),
    } as unknown as ExecutionContext;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{"SkinColor":1}')),
    );
    mockExecuteSwatch.mockResolvedValue({
      ok: true,
      svgString: '<svg/>',
      embed: { title: 't', description: 'd', color: 0 },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('beta: color with no file defers, downloads nothing and posts the sheet', async () => {
    const res = await handleSwatchCommand(withOptions([colorOpt('#7B7DBD')]), beta(), ctx);
    expect(((await res.json()) as InteractionResponseBody).type).toBe(5);

    await settle();
    expect(fetch).not.toHaveBeenCalled();
    expect(mockExecuteSwatch).toHaveBeenCalledTimes(1);
    expect(swatchInput().color).toBe('#7B7DBD');
    expect(swatchInput()).not.toHaveProperty('fileBytes');
    const edit = lastEdit();
    expect(edit.file?.name).toBe('swatch.png');
    expect(edit.embeds[0].image?.url).toBe('attachment://swatch.png');
  });

  it('beta: an invalid color posts the sanitised error and marks no outcome', async () => {
    const actual = await vi.importActual<typeof import('@xivdyetools/bot-logic')>('@xivdyetools/bot-logic');
    mockExecuteSwatch.mockImplementationOnce(actual.executeSwatch);
    const interaction = withOptions([colorOpt('@everyone [x](http://y)')]);
    const trace = traced(interaction);

    await handleSwatchCommand(interaction, beta(), ctx);
    await settle();

    const description = lastEdit().embeds[0].description!;
    // the user's text stays inert: no live mention, no masked link
    expect(description).not.toContain('@everyone');
    expect(description).not.toContain('[x](http://y)');
    expect(description).toContain(escapeDiscordMarkdown('[x](http://y)'));
    // the example stays a code span: its backticks are not escaped
    expect(description).toContain('`#7B7DBD`');
    expect(description).not.toContain('\\`');
    expect(renderSvgToPng).not.toHaveBeenCalled();
    expect(trace.outcome).toBeNull();
  });

  it('beta: an empty or whitespace-only color with no file counts as a color given', async () => {
    for (const value of ['', '   ']) {
      vi.clearAllMocks();
      const res = await handleSwatchCommand(withOptions([colorOpt(value)]), beta(), ctx);
      expect(((await res.json()) as InteractionResponseBody).type).toBe(5);
      await settle();
      expect(swatchInput().color).toBe(value);
    }
  });

  it('beta: neither file nor color is the needs-input reply', async () => {
    for (const options of [[], [{ name: 'order', type: 3, value: 'hardest' }]]) {
      const res = await handleSwatchCommand(withOptions(options), beta(), ctx);
      const body = (await res.json()) as InteractionResponseBody;
      expect(body.type).toBe(4);
      expect(body.data!.flags).toBe(64);
      expect(body.data!.content).toBe('Attach a .chara file or give a color.');
    }
    expect(ctx.waitUntil).not.toHaveBeenCalled();
    expect(mockExecuteSwatch).not.toHaveBeenCalled();
  });

  it('beta: file and color runs the file path and passes the color through', async () => {
    await handleSwatchCommand(fileAndColor('#7B7DBD'), beta(), ctx);
    await settle();

    expect(fetch).toHaveBeenCalledWith(CDN_URL, expect.anything());
    expect(swatchInput().fileBytes).toBeInstanceOf(Uint8Array);
    expect(swatchInput().color).toBe('#7B7DBD');
  });

  it('beta: a file with no color option passes no color at all (never an empty string)', async () => {
    await handleSwatchCommand(makeInteraction(CDN_URL), beta(), ctx);
    await settle();

    expect(swatchInput().fileBytes).toBeInstanceOf(Uint8Array);
    expect(swatchInput()).not.toHaveProperty('color');
  });

  it('beta: a failed render on the color path is render', async () => {
    vi.mocked(renderSvgToPng).mockRejectedValueOnce(new Error('resvg exploded'));
    const interaction = withOptions([colorOpt('#7B7DBD')]);
    const trace = traced(interaction);

    await handleSwatchCommand(interaction, beta(), ctx);
    await settle();

    expect(trace.outcome).toBe('render');
  });

  it('production: color with no file gets exactly the missing-file reply', async () => {
    const withColor = await handleSwatchCommand(withOptions([colorOpt('#7B7DBD')]), production(), ctx);
    const withNothing = await handleSwatchCommand(withOptions([]), production(), ctx);
    const body = (await withColor.json()) as InteractionResponseBody;

    expect(body).toEqual(await withNothing.json());
    expect(body.type).toBe(4);
    expect(body.data!.flags).toBe(64);
    expect(body.data!.content).toBe('Please provide a color (hex code or dye name).');
    expect(ctx.waitUntil).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(mockExecuteSwatch).not.toHaveBeenCalled();
  });

  it('production: file and color never passes color to executeSwatch', async () => {
    await handleSwatchCommand(fileAndColor('#7B7DBD'), production(), ctx);
    await settle();

    expect(fetch).toHaveBeenCalledWith(CDN_URL, expect.anything());
    expect(swatchInput().fileBytes).toBeInstanceOf(Uint8Array);
    expect(swatchInput()).not.toHaveProperty('color');
  });
});
