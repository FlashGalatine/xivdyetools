import { test, expect } from './fixtures/coverage';
import { gotoTool, seedStartupStorage, toolSwitcher } from './fixtures/navigation';

test.use({ isMobile: true, hasTouch: true });

test.beforeEach(async ({ page }) => {
  await seedStartupStorage(page);
});

for (const viewport of [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 412, height: 915 },
  { width: 568, height: 280 },
]) {
  test(`the mobile tool menu fits and switches tools at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await gotoTool(page, 'comparison');

    const switcher = toolSwitcher(page);
    await expect(switcher).toBeInViewport({ ratio: 1 });
    await expect(switcher.locator('.label')).toBeInViewport({ ratio: 1 });
    await expect(switcher.locator('.caret')).toBeInViewport({ ratio: 1 });
    await switcher.tap();

    const menu = page.getByRole('menu');
    await expect(menu).toBeVisible();
    const bounds = await menu.evaluate((el) => {
      const { left, right, top, bottom } = el.getBoundingClientRect();
      return { left, right, top, bottom };
    });
    expect(bounds.left).toBeGreaterThanOrEqual(0);
    expect(bounds.right).toBeLessThanOrEqual(viewport.width);
    expect(bounds.top).toBeGreaterThanOrEqual(0);
    expect(bounds.bottom).toBeLessThanOrEqual(viewport.height);

    const tool = menu.locator('[data-tool="glamour"]');
    if (viewport.width > viewport.height) {
      await expect(menu).toHaveCSS('overflow-y', 'auto');
      await expect(tool).not.toBeInViewport({ ratio: 1 });
    }
    await tool.tap();
    await expect(page).toHaveURL(/\/glamour$/);
    await expect(menu).toHaveCount(0);
  });
}
