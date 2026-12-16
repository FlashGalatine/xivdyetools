import type { Page } from '@playwright/test';
import { test, expect } from './fixtures/coverage';
import { gotoTool, seedStartupStorage, switchToolViaMenu } from './fixtures/navigation';

const drawer = (page: Page) => page.locator('dye-palette-drawer');
const open = (page: Page) => page.locator('.v4-palette-toggle').tap();
const slot = (page: Page, index: number) =>
  page.locator(`.mixer-dye-slot[data-palette-slot="${index}"]`);

test.use({ viewport: { width: 320, height: 568 }, hasTouch: true });

test.beforeEach(async ({ page }) => {
  await seedStartupStorage(page);
  await gotoTool(page, 'mixer');
});

test('a full row fits on opening and slot and search remain reachable while scrolling', async ({
  page,
}) => {
  await slot(page, 1).tap();
  const palette = drawer(page);
  await expect(palette.locator('.custom-color-content')).toBeHidden();
  await expect(palette.locator('.favorites-content')).toBeHidden();
  await expect(palette.locator('.filter-bar').first()).toBeHidden();
  const first = palette.locator('.category-section .swatch').first();
  await expect(first).toBeInViewport({ ratio: 1 });
  const star = first.locator('.swatch-favorite-btn');
  expect((await star.boundingBox())!.width).toBeGreaterThanOrEqual(24);
  await star.tap();
  await expect(star).toHaveClass(/is-favorite/);
  await expect(palette.locator('.slot-chip.is-target')).toHaveAttribute('aria-label', /Slot 2/);
  await expect(palette.locator('.swatch.in-use')).toHaveCount(0);
  await palette.locator('.category-section .swatch').last().scrollIntoViewIfNeeded();
  await expect(palette.locator('.slot-chip.is-target')).toBeInViewport({ ratio: 1 });
  await expect(palette.locator('.search-input')).toBeInViewport({ ratio: 1 });
  await palette.locator('.search-input').fill('Jet Black');
  await expect(palette.locator('.category-section .swatch')).toHaveCount(1);
  await expect(palette.locator('.category-section .swatch')).toBeInViewport({ ratio: 1 });
});

test('both filter groups and custom colors remain usable after collapsing', async ({ page }) => {
  await slot(page, 1).tap();
  const palette = drawer(page);
  const filters = palette.locator('.mobile-filters-toggle');
  await filters.tap();
  await palette.locator('.filter-chip').filter({ hasText: 'Metallic' }).tap();
  await expect(palette.locator('.category-section .swatch')).toHaveCount(16);
  await palette.locator('.spectrum-bar .filter-chip').first().tap();
  await expect(palette.locator('.spectrum-bar .filter-chip').first()).toHaveAttribute(
    'aria-pressed',
    'false'
  );
  await filters.tap();
  await expect(filters).toHaveAttribute('aria-expanded', 'false');
  await palette.locator('.custom-color-section .section-header').tap();
  await palette.locator('.custom-hex-input').fill('#234567');
  await palette.locator('.custom-apply-btn').tap();
  await expect(palette).not.toHaveAttribute('is-open');
  await open(page);
  await expect(palette.locator('.slot-chip').nth(1)).not.toHaveAttribute('aria-label', /empty/);
  await expect(palette.locator('.recent-toggle')).toBeDisabled();
});

test('recent picks follow tools, respect filters and expire on reload', async ({ page }) => {
  await slot(page, 1).tap();
  await drawer(page).locator('.category-section .swatch-pick').first().tap();
  await expect(drawer(page)).not.toHaveAttribute('is-open');
  await switchToolViaMenu(page, 'comparison');
  await open(page);
  const recent = drawer(page).locator('.recent-toggle');
  await recent.tap();
  const picks = drawer(page).locator('.recent-grid .swatch-pick');
  await expect(picks).toHaveCount(1);
  await expect(picks).toHaveAttribute('aria-label', 'Snow White');
  await drawer(page).locator('.search-input').fill('Jet Black');
  await expect(picks).toHaveCount(0);
  await drawer(page).locator('.search-input').clear();
  await picks.tap();
  await expect(picks).toHaveAttribute('aria-pressed', 'true');
  await expect(picks).toHaveCount(1);
  await page.reload();
  await expect(drawer(page)).toHaveAttribute('is-open');
  await expect(recent).toBeVisible();
  await expect(recent).toBeDisabled();
});

test('Recent keeps five unique accepted picks, newest first', async ({ page }) => {
  await switchToolViaMenu(page, 'comparison');
  await open(page);
  const palette = drawer(page);
  const dyes = palette.locator('.category-section .swatch-pick');
  const names = await dyes.evaluateAll((items) =>
    items.slice(0, 6).map((item) => item.getAttribute('aria-label')!)
  );
  for (let i = 0; i < 4; i++) await dyes.nth(i).tap();
  const recent = palette.locator('.recent-toggle');
  await expect(recent).toHaveText('Recent (4)');
  await dyes.nth(4).tap(); // Full Comparison rejects a fifth dye.
  await expect(recent).toHaveText('Recent (4)');
  for (let i = 0; i < 2; i++) {
    await dyes.nth(i).tap(); // Removal must not refresh this dye.
    await dyes.nth(i + 4).tap();
  }
  await recent.tap();
  const picks = palette.locator('.recent-grid .swatch-pick');
  await expect(picks).toHaveCount(5);
  for (const [i, name] of names.slice(1).reverse().entries()) {
    await expect(picks.nth(i)).toHaveAttribute('aria-label', new RegExp('^' + name + '(,|$)'));
  }
});

test('desktop retains the expanded palette when a phone rotates', async ({ page }) => {
  await open(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(drawer(page).locator('.custom-color-content')).toBeVisible();
  await expect(drawer(page).locator('.favorites-content')).toBeVisible();
  await expect(drawer(page).locator('.filter-bar').first()).toBeVisible();
  await expect(drawer(page).locator('.recent-toggle')).toHaveCount(0);
});
