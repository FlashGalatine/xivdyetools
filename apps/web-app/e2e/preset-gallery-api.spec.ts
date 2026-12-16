/**
 * Community preset gallery, against a stubbed presets-api.
 *
 * Four of the modules `vitest.config.ts` drops from the unit-coverage
 * denominator are on this one path — `community-preset-service`,
 * `hybrid-preset-service`, `v4/preset-tool` and `v4/preset-detail` — and
 * TESTING.md's stated reason for excluding them is that they "make real HTTP
 * requests". The existing `preset-browser.spec.ts` runs with no network at
 * all, so the tool renders its offline state and none of that code executes:
 * across a full `chromium-coverage` pass, `preset-detail` reached 2 of its 22
 * functions.
 *
 * `page.route()` gives the honest middle ground — the real service code, the
 * real fetch stack, the real cache and render path, with a deterministic
 * payload. That is coverage the unit suite cannot buy and the offline E2E run
 * was never going to reach.
 */
import { test, expect } from './fixtures/coverage';
import type { Page } from './fixtures/coverage';
import {
  waitForAppReady,
  seedStartupStorage,
  gotoTool,
  openOptionsPanel,
} from './fixtures/navigation';
import type { CommunityPreset, PresetListResponse } from '@xivdyetools/types';

// --- fixture payloads -------------------------------------------------------

/*
 * Typed as the real `CommunityPreset` rather than a hand-rolled shape. The
 * first version of this file declared its own interface, which let the fixture
 * drift from the contract in three ways at once — `category_id: 'seasonal'`
 * (not a PresetCategory; the real member is 'seasons') and a list envelope
 * missing the required `has_more`. A stub production cannot produce is worth
 * less than no stub, because it proves the app tolerates something it will
 * never receive.
 */
type StubPreset = CommunityPreset;

function preset(over: Partial<StubPreset> & { id: string; name: string }): StubPreset {
  return {
    description: 'A stubbed community preset.',
    category_id: 'aesthetics',
    secondary_categories: [],
    dyes: [2, 3, 4],
    tags: ['test'],
    author_discord_id: '1',
    author_name: 'Test Author',
    vote_count: 0,
    status: 'approved',
    is_curated: false,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    preview_image_status: 'none',
    ...over,
  };
}

const PRESETS: StubPreset[] = [
  preset({
    id: 'aaaaaaaa-0000-4000-8000-000000000001',
    name: 'Midnight Ceruleum',
    description: 'Deep blues for a stormy glamour.',
    category_id: 'aesthetics',
    dyes: [2, 3, 4],
    author_name: 'Nyx',
    vote_count: 42,
    tags: ['blue', 'dark'],
  }),
  preset({
    id: 'aaaaaaaa-0000-4000-8000-000000000002',
    name: 'Sunbleached Linen',
    description: 'Warm neutrals for a summer fit.',
    category_id: 'seasons',
    dyes: [5, 6, 7, 8],
    author_name: 'Sol',
    vote_count: 17,
    tags: ['warm'],
  }),
  preset({
    id: 'aaaaaaaa-0000-4000-8000-000000000003',
    name: 'Curated Ironworks',
    description: 'An official palette.',
    category_id: 'jobs',
    dyes: [9, 10],
    author_discord_id: null,
    author_name: null,
    is_curated: true,
    vote_count: 99,
  }),
];

/**
 * Stand the presets-api up in front of the browser. Installed before
 * `page.goto` so the tool's very first request is already served.
 */
async function stubPresetsApi(page: Page, presets: StubPreset[] = PRESETS): Promise<void> {
  await page.route('**/health', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '{"status":"ok"}' })
  );

  // Single preset by id.
  await page.route('**/api/v1/presets/*', (route) => {
    const id = new URL(route.request().url()).pathname.split('/').pop();
    const found = presets.find((p) => p.id === id);
    return route.fulfill({
      status: found ? 200 : 404,
      contentType: 'application/json',
      body: JSON.stringify(found ?? { error: 'not found' }),
    });
  });

  await page.route('**/api/v1/presets?**', (route) => {
    const url = new URL(route.request().url());
    const category = url.searchParams.get('category');
    const search = url.searchParams.get('search');
    let list = presets;
    if (category && category !== 'all') list = list.filter((p) => p.category_id === category);
    if (search) list = list.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        presets: list,
        total: list.length,
        page: 1,
        limit: 50,
        has_more: false,
      } satisfies PresetListResponse),
    });
  });

  await page.route('**/api/v1/presets', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        presets,
        total: presets.length,
        page: 1,
        limit: 50,
        has_more: false,
      } satisfies PresetListResponse),
    })
  );
}

async function openGallery(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1440, height: 900 });
  await seedStartupStorage(page);
  await page.goto('/');
  await waitForAppReady(page);
  await gotoTool(page, 'presets');
}

const cards = (page: Page) => page.locator('v4-preset-card');

test('updates an active official search and the offline Saved shelf when the language changes', async ({
  page,
}) => {
  await page.route('**/health', (route) => route.fulfill({ status: 503 }));
  await openGallery(page);
  await page
    .getByRole('button', { name: /^Official\b/ })
    .first()
    .click();
  const summer = cards(page).filter({ has: page.locator('.preset-name', { hasText: /^Summer$/ }) });
  await summer.getByRole('button', { name: 'Save', exact: true }).click();
  const search = page.locator('.search-input');
  await search.fill('eau profonde du port');
  await expect(cards(page)).toHaveCount(0);

  await page.getByRole('button', { name: 'Language', exact: true }).click();
  await page.locator('.language-modal-content [data-locale="fr"]').click();
  await page.keyboard.press('Escape');

  await expect(search).toHaveValue('eau profonde du port');
  await expect(cards(page).locator('.preset-name')).toHaveText(['Été']);
  await page.locator('.tab-btn').nth(2).click();
  await expect(cards(page).locator('.preset-name')).toHaveText(['Été']);
});

test('marks a saved preset as publicly unavailable during review and clears the mark after approval', async ({
  page,
}) => {
  const approved = { ...PRESETS[0] };
  const publicPresets = [approved];
  await stubPresetsApi(page, publicPresets);
  await openGallery(page);
  const savedCard = cards(page).filter({ hasText: approved.name });
  await savedCard.getByRole('button', { name: 'Save', exact: true }).click();

  publicPresets.pop(); // Public list omits the pending edit.
  await page.locator('.sort-btn').first().click();
  await expect(savedCard).toHaveCount(0);
  await page.locator('.tab-btn').nth(2).click();
  await expect(savedCard).toContainText('Unavailable publicly — your saved copy');
  await expect(savedCard).toContainText(approved.description);
  await openOptionsPanel(page);
  const showUnavailable = page.getByRole('switch', { name: 'Show unavailable presets' });
  await showUnavailable.click();
  await expect(savedCard).toHaveCount(0);
  await showUnavailable.click();
  await expect(savedCard).toBeVisible();

  publicPresets.push(approved);
  await page.locator('.tab-btn').first().click();
  await page.locator('.sort-btn').first().click();
  await expect(savedCard).toBeVisible();
  await page.locator('.tab-btn').nth(2).click();
  await expect(savedCard).toBeVisible();
  await expect(savedCard).not.toContainText('Unavailable publicly');
});

for (const entry of ['presets', 'glamour'] as const) {
  test(`opens a duplicate's detail after submitting from ${entry}`, async ({ page }) => {
    await seedStartupStorage(page);
    await page.addInitScript(() => {
      const exp = Math.floor(Date.now() / 1000) + 3600;
      const claims = btoa(JSON.stringify({ discord_id: '12345', username: 'Test Player', exp }));
      localStorage.setItem('xivdyetools_auth_token', `test.${claims}.signature`);
      localStorage.setItem('xivdyetools_auth_expires', String(exp));
    });
    const pending = entry === 'glamour';
    const duplicate: StubPreset = pending
      ? { ...PRESETS[0], name: 'A private palette in review', status: 'pending' }
      : PRESETS[0];
    await stubPresetsApi(page, pending ? [] : PRESETS);
    if (pending) {
      await page.route('**/health', (route) => route.fulfill({ status: 503 }));
      await page.route(`**/api/v1/presets/${duplicate.id}`, async (route) => {
        if (await route.request().headerValue('authorization')) {
          await route.fulfill({ json: duplicate });
        } else {
          await route.fulfill({ status: 404, json: { message: 'Not found' } });
        }
      });
    }
    await page.route('**/api/v1/presets', (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      return route.fulfill({ json: { success: true, duplicate, vote_added: !pending } });
    });
    await page.route('**/api/v1/presets/mine', (route) => route.fulfill({ json: { presets: [] } }));
    await page.route('**/api/v1/votes/*/check', (route) =>
      route.fulfill({ json: { has_voted: true, vote_count: duplicate.vote_count } })
    );
    await gotoTool(page, entry);

    if (entry === 'presets') {
      await openOptionsPanel(page);
      await page.getByRole('button', { name: '+ Submit Preset', exact: true }).click();
      await page.locator('.grid.grid-cols-6 button').nth(0).click();
      await page.locator('.grid.grid-cols-6 button').nth(1).click();
      await page.locator('.grid.grid-cols-6 button').nth(2).click();
    } else {
      await page.route('**/v1/chara/resolve', (route) => route.fulfill({ status: 503 }));
      await page.locator('input[type="file"][accept*=".chara"]').setInputFiles({
        name: 'palette.chara',
        mimeType: 'application/json',
        buffer: Buffer.from(
          JSON.stringify({
            TypeName: 'Anamnesis Character File',
            Nickname: 'Palette test',
            Race: 'Hyur',
            Tribe: 'Midlander',
            Gender: 'Feminine',
            HeadGear: { ModelBase: 361, ModelVariant: 5, DyeId: 2, DyeId2: 3 },
            Body: { ModelBase: 6016, ModelVariant: 1, DyeId: 4, DyeId2: 0 },
          })
        ),
      });
      await page.getByRole('button', { name: 'Make a palette', exact: true }).click();
      await page.getByRole('button', { name: 'Submit to Community', exact: true }).click();
    }

    await page.locator('#preset-name').fill('Duplicate preset test');
    await page
      .locator('#preset-description')
      .fill('A preset with an existing combination of dyes.');
    await page.locator('#submit-preset-btn').click();

    await expect(page).toHaveURL(new RegExp(`/presets/community-${duplicate.id}$`));
    const detail = page.locator('v4-preset-detail');
    await expect(detail).toContainText(duplicate.name);
    if (pending) await expect(detail.locator('.share-btn')).toHaveCount(0);
    await expect(page.locator('#submit-preset-btn')).toHaveCount(0);
    // The duplicate must be usable immediately, with no Options drawer over it.
    await expect(page.locator('.v4-drawer-overlay.visible')).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`/${entry}$`));
    await expect(detail).toHaveCount(0);
    if (entry === 'presets') await expect(cards(page).first()).toBeVisible();
    await page.goForward();
    await expect(detail).toContainText(duplicate.name);
  });
}

// ---------------------------------------------------------------------------

test.describe('Preset gallery against a live-shaped API', () => {
  test.beforeEach(async ({ page }) => {
    await stubPresetsApi(page);
  });

  test('renders a card for every preset the API returns', async ({ page }) => {
    await openGallery(page);
    await expect(cards(page).first()).toBeVisible({ timeout: 20000 });

    // Not an exact count: `hybrid-preset-service` merges the bundled curated
    // palettes in alongside the API list, so the gallery legitimately holds
    // more cards than the stub returns. What must hold is that each stubbed
    // preset made it through the fetch -> unify -> merge -> render path.
    for (const p of PRESETS.filter((x) => !x.is_curated)) {
      await expect(cards(page).filter({ hasText: p.name })).toHaveCount(1, { timeout: 15000 });
    }
  });

  for (const key of ['Enter', 'Space']) {
    test(`focused Save and Vote retain native ${key} actions without opening details`, async ({
      page,
    }) => {
      await openGallery(page);
      const card = cards(page).filter({ hasText: 'Midnight Ceruleum' }).first();
      await expect(card).toBeVisible();
      const save = card.getByRole('button', { name: 'Save', exact: true });
      await save.focus();
      await page.keyboard.press(key);
      await expect(card.getByRole('button', { name: 'Saved', exact: true })).toBeVisible();
      await expect(page.locator('v4-preset-detail')).toHaveCount(0);
      await expect(page).toHaveURL(/\/presets$/);

      await card.locator('.face-btn').first().focus();
      await page.keyboard.press(key);
      await expect(page.locator('#signin-discord')).toBeVisible();
      await expect(page.locator('v4-preset-detail')).toHaveCount(0);
      await expect(page).toHaveURL(/\/presets$/);
      await page.keyboard.press('Escape');
      await expect(page.locator('#signin-discord')).toHaveCount(0);
      await card.locator('article').focus();
      await page.keyboard.press(key);
      await expect(page.locator('v4-preset-detail')).toBeVisible();
    });
  }

  test('keeps a curated preset off the Community tab', async ({ page }) => {
    await openGallery(page);
    await expect(cards(page).first()).toBeVisible({ timeout: 20000 });

    // Community is the default tab and it is community-only by design — the
    // Official tab is where `is_curated` lands.
    await expect(cards(page).filter({ hasText: 'Curated Ironworks' })).toHaveCount(0);
  });

  test('prints the author on a community card', async ({ page }) => {
    await openGallery(page);
    await expect(cards(page).first()).toBeVisible({ timeout: 20000 });

    // `body.innerText` cannot see this: the tool renders inside the layout
    // shell's shadow root. Playwright locators pierce it; a DOM text read does
    // not, and would silently assert against the offline banner alone.
    const card = cards(page).filter({ hasText: 'Midnight Ceruleum' }).first();
    await expect(card).toContainText('Nyx');
  });

  test('reports the dye count the API sent', async ({ page }) => {
    await openGallery(page);
    await expect(cards(page).first()).toBeVisible({ timeout: 20000 });

    // The `.band-seg` colour strip is only drawn for a card that has a preview
    // shot, so the unconditional proof that `dyes[]` survived the
    // fetch -> unify -> merge -> render path is the dye-count line.
    // The count sits in `.byline` as "<author> · N dyes · <age>". Asserted as
    // the whole phrase rather than `toContainText('3')` — a bare digit matches
    // a vote count, a date or a tag anywhere on the card.
    const first = cards(page).filter({ hasText: 'Midnight Ceruleum' }).first();
    await expect(first).toBeVisible({ timeout: 15000 });
    await expect(first.locator('.byline')).toContainText('3 dyes');

    // ...and the four-dye preset says four, so the number is read off the
    // payload rather than being a fixed bit of card furniture.
    const second = cards(page).filter({ hasText: 'Sunbleached Linen' }).first();
    await expect(second.locator('.byline')).toContainText('4 dyes');
  });

  test('falls back to the bundled palettes when the API 500s', async ({ page }) => {
    // The earlier shape of this test asserted `toHaveCount(0)` plus
    // `document.body.innerText.length > 0` — both true at t=0 and the second
    // unconditionally true on any page, so it and the empty-gallery test below
    // could have their stubs swapped and still pass. What actually
    // distinguishes a 500 is that the community presets vanish while the
    // bundled curated ones stay: `hybrid-preset-service` catches the throw and
    // returns the local set, flagged as a failed community leg, so the gallery
    // says the feed is unavailable (BUG-029, 2026-10-04 deep-dive) rather than
    // showing an empty feed.
    await page.route('**/api/v1/presets**', (route) =>
      route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"boom"}' })
    );

    await openGallery(page);
    await page
      .getByRole('button', { name: /^Official\b/i })
      .first()
      .click();

    // Bundled curated palettes are local, so the Official tab still fills.
    await expect(cards(page).first()).toBeVisible({ timeout: 20000 });

    // ...and nothing the (failed) API would have supplied is on screen.
    for (const p of PRESETS) {
      await expect(cards(page).filter({ hasText: p.name })).toHaveCount(0);
    }
    // The Community tab says why it is empty rather than showing no feed.
    // (Scoped to the tab row: the tool bar has a "Community Presets" button.)
    await page.locator('.tab-btn').filter({ hasText: 'Community' }).click();
    await expect(page.getByText('Community feed unavailable').first()).toBeVisible();
  });

  test('goes properly offline when the health check fails', async ({ page }) => {
    // `isAPIAvailable()` gates every community fetch on /health. The beforeEach
    // stub answers it 200; a failing *presets* call is the test above. A failing
    // health check is the other way into the offline path, where the community
    // request is never made at all.
    await page.route('**/health', (route) => route.fulfill({ status: 503, body: '' }));
    await page.route('**/api/v1/presets**', (route) => route.abort('failed'));

    await openGallery(page);
    await page.waitForTimeout(3000);

    // No community card can be present, and the shell survives.
    for (const p of PRESETS.filter((x) => !x.is_curated)) {
      await expect(cards(page).filter({ hasText: p.name })).toHaveCount(0);
    }
    await expect(page.locator('#main-content')).toBeAttached();
  });

  test('serves an empty gallery without erroring', async ({ page }) => {
    await page.route('**/api/v1/presets**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ presets: [], total: 0, page: 1, limit: 50, has_more: false }),
      })
    );

    await openGallery(page);
    await page.waitForTimeout(2500);

    // A 200 with no presets is not the same as a failure: the tool must render
    // its gallery chrome (the tab row) rather than an error state.
    await expect(page.getByRole('button', { name: /^Community\b/i }).first()).toBeVisible({
      timeout: 15000,
    });
    for (const p of PRESETS) {
      await expect(cards(page).filter({ hasText: p.name })).toHaveCount(0);
    }
  });
});

test.describe('Preset detail', () => {
  test.beforeEach(async ({ page }) => {
    await stubPresetsApi(page);
  });

  test('opens the detail view for the tapped preset', async ({ page }) => {
    await openGallery(page);
    await expect(cards(page).first()).toBeVisible({ timeout: 20000 });

    await cards(page).filter({ hasText: 'Midnight Ceruleum' }).first().click();

    // The detail element mounts, and it is showing the preset that was tapped.
    await expect(page.locator('v4-preset-detail')).toHaveCount(1, { timeout: 10000 });
    await expect(page.locator('v4-preset-detail')).toContainText('Midnight Ceruleum');
  });

  test('carries the description and author through to the detail', async ({ page }) => {
    await openGallery(page);
    await expect(cards(page).first()).toBeVisible({ timeout: 20000 });

    await cards(page).filter({ hasText: 'Midnight Ceruleum' }).first().click();
    const detail = page.locator('v4-preset-detail');
    await expect(detail).toHaveCount(1, { timeout: 10000 });

    await expect(detail).toContainText(/Deep blues for a stormy glamour/i);
    await expect(detail).toContainText('Nyx');
  });

  test('reaches a curated preset through the Official tab, with no author', async ({ page }) => {
    await openGallery(page);
    await expect(cards(page).first()).toBeVisible({ timeout: 20000 });

    // The tab's accessible name is its label plus its count ("Official 1"),
    // so an anchored /^Official$/ never matches.
    await page
      .getByRole('button', { name: /^Official\b/i })
      .first()
      .click();

    const curated = cards(page).filter({ hasText: 'Curated Ironworks' }).first();
    await expect(curated).toBeVisible({ timeout: 15000 });
    await curated.click();

    const detail = page.locator('v4-preset-detail');
    await expect(detail).toHaveCount(1, { timeout: 10000 });
    await expect(detail).toContainText('Curated Ironworks');
    // `author_name` is null on a curated preset — the card must not render the
    // string "null" where a name would go.
    await expect(detail).not.toContainText('null');
  });
});
