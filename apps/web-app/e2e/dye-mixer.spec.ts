import type { Page } from '@playwright/test';
import { test, expect } from './fixtures/coverage';
import { gotoTool, seedStartupStorage } from './fixtures/navigation';

const emptyPrompt = 'Select two dyes to blend and find matching colors';
const price = 321;

/** Exercise the visible controls while keeping market and clipboard I/O local. */
async function openMixer(page: Page, baseURL: string): Promise<void> {
  const localOrigin = new URL(baseURL).origin;
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    const itemIds = url.pathname.match(/\/aggregated\/[^/]+\/([\d,]+)$/)?.[1];
    if (itemIds) {
      const ids = itemIds.split(',').map(Number);
      return route.fulfill({
        headers: { 'access-control-allow-origin': '*' },
        json: {
          results: ids.map((itemId) => ({ itemId, nq: { minListing: { dc: { price } } } })),
          failedItems: [],
        },
      });
    }
    if (url.origin === localOrigin) return route.continue();
    return route.fulfill({ json: {} });
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', {
      value: async (text: string) => {
        document.documentElement.dataset.mixerCopiedLink = text;
      },
    });
  });
  await seedStartupStorage(page);
  await gotoTool(page, 'mixer');
}

for (const { surface, viewport, overlay } of [
  { surface: 'desktop', viewport: { width: 1280, height: 800 }, overlay: false },
  { surface: 'phone', viewport: { width: 390, height: 844 }, overlay: true },
]) {
  test(`mixes two dyes, changes results and prices, and copies Share on ${surface}`, async ({
    page,
    baseURL,
  }) => {
    await page.setViewportSize(viewport);
    await openMixer(page, baseURL!);
    const palette = page.locator('dye-palette-drawer');
    const results = page.locator('v4-result-card');
    const share = page.locator('v4-share-button').getByRole('button', { includeHidden: true });
    const slot = (index: number) => page.locator(`button[data-palette-slot="${index}"]`);
    const prompt = page.getByText(emptyPrompt, { exact: true });

    await expect(prompt).toHaveCount(1);
    await expect(prompt).toBeVisible();
    await expect(results).toHaveCount(0);
    await expect(share).toBeDisabled();

    for (const [index, name] of [
      [0, 'Dye 1'],
      [1, 'Dye 2'],
    ] as const) {
      await slot(index).click();
      await expect(palette).toHaveAttribute('is-open');
      await expect(palette.locator('.drawer-target-line')).toContainText(new RegExp(name, 'i'));
      await palette.locator('.swatch:not(.in-use) .swatch-pick').first().click();
      await expect(slot(index)).toHaveAttribute('aria-label', new RegExp(`^${name}: `));
      if (overlay) await expect(palette).not.toHaveAttribute('is-open');
      else await expect(palette).toHaveAttribute('is-open');

      if (index === 0) {
        await expect(results).toHaveCount(0);
        await expect(share).toBeDisabled();
      }
    }
    await expect(results).toHaveCount(4);
    await expect(share).toBeVisible();
    await expect(share).toBeEnabled();

    const options = page.locator('v4-config-sidebar');
    if (overlay) await page.locator('.v4-options-toggle').click();
    await options.getByRole('slider', { name: 'Max Results' }).press('Home');
    await expect(results).toHaveCount(3);
    await options.getByRole('switch', { name: 'Enable Market Board' }).click();
    if (overlay) await options.locator('.v4-sidebar-collapse').click();

    await expect(
      results
        .locator('.market .zval')
        .filter({ hasText: String(price) })
        .first()
    ).toBeVisible();

    await share.click();
    const root = page.locator('html');
    await expect(root).toHaveAttribute('data-mixer-copied-link', /\/mixer\/\?/);
    const copied = new URL((await root.getAttribute('data-mixer-copied-link'))!);
    expect(copied.searchParams.get('dyeA')).toMatch(/^\d+$/);
    expect(copied.searchParams.get('dyeB')).toMatch(/^\d+$/);
    expect(copied.searchParams.get('dyeA')).not.toBe(copied.searchParams.get('dyeB'));
  });
}
