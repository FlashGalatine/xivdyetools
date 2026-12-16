import { test, expect } from './fixtures/coverage';
import { gotoTool, seedStartupStorage } from './fixtures/navigation';

test.use({ hasTouch: true, isMobile: true });

test.beforeEach(async ({ page }) => {
  await seedStartupStorage(page);
});

for (const width of [568, 667, 844, 915]) {
  test(`short landscape phone keeps the tool full width and swatches alongside search at ${width}px`, async ({
    page,
  }) => {
    const height = width === 568 ? 320 : 390;
    await page.setViewportSize({ width, height });
    await gotoTool(page, 'mixer');
    await expect(page.locator('.tool-menu-btn')).toBeVisible();
    await expect(page.locator('.v4-layout-content-scroll')).toHaveCSS('width', width + 'px');
    await page.locator('.v4-palette-toggle').tap();
    const drawer = page.locator('dye-palette-drawer');
    const search = drawer.locator('.search-input');
    const first = drawer.locator('.category-section .swatch').first();
    await expect(first).toBeInViewport({ ratio: 1 });
    const box = await search.boundingBox();
    expect((await first.boundingBox())!.x).toBeGreaterThan(box!.x + box!.width);
    const content = drawer.locator('.drawer-content');
    expect(await content.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await drawer.locator('.category-section .swatch').last().scrollIntoViewIfNeeded();
    await expect(search).toBeInViewport({ ratio: 1 });
    await search.fill('Jet Black');
    await expect(first).toBeInViewport({ ratio: 1 });
    await first.locator('.swatch-pick').tap();
    await expect(drawer).toHaveAttribute('is-open');
    await expect(first).toHaveClass(/in-use/);
    await drawer.locator('.close-btn').tap();
    await page.locator('.v4-options-toggle').tap();
    await expect(page.locator('v4-config-sidebar .v4-sidebar-collapse')).toBeInViewport({
      ratio: 1,
    });
  });
}

test('rotating a phone preserves a targeted pick and closes the picker after selection', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await gotoTool(page, 'mixer');
  await page.locator('.mixer-dye-slot[data-palette-slot="1"]').tap();
  const drawer = page.locator('dye-palette-drawer');
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(drawer.locator('.slot-chip').nth(1)).toHaveClass(/is-target/);
  await drawer.locator('.category-section .swatch-pick').first().tap();
  await expect(drawer).not.toHaveAttribute('is-open');
  await expect(page.locator('.mixer-dye-slot[data-palette-slot="1"] .mixer-slot-label')).toHaveText(
    /Snow White/
  );
  await expect(
    page.locator('.mixer-dye-slot[data-palette-slot="0"] .mixer-slot-label')
  ).toHaveCount(0);
});
