import type { Page } from '@playwright/test';
import { test, expect } from './fixtures/coverage';
import { gotoTool, seedStartupStorage } from './fixtures/navigation';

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
});

test('desktop retains the expanded palette when a phone rotates', async ({ page }) => {
  await open(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(drawer(page).locator('.custom-color-content')).toBeVisible();
  await expect(drawer(page).locator('.favorites-content')).toBeVisible();
  await expect(drawer(page).locator('.filter-bar').first()).toBeVisible();
});
