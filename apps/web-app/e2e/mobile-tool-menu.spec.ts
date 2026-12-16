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

test('phone navigation gives all ten tools their full names at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await gotoTool(page, 'accessibility');
  const toggle = toolSwitcher(page);
  const label = toggle.locator('.label');
  await expect(label).toHaveText('Accessibility Checker');
  expect(
    await label.evaluate(
      (el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight
    )
  ).toBe(true);
  await toggle.tap();
  const items = page.getByRole('menuitem');
  await expect(items).toHaveCount(10);
  await expect(items.and(page.locator('[aria-current="page"]'))).toHaveAttribute(
    'data-tool',
    'accessibility'
  );
  expect(
    await items
      .locator('.name')
      .evaluateAll((labels) =>
        labels.every((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)
      )
  ).toBe(true);
  await page.keyboard.press('End');
  await expect(items.last()).toBeFocused();
  await page.keyboard.press('Home');
  await expect(items.first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(items.nth(1)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
});

test('More actions replaces an open drawer and launches the theme picker', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await gotoTool(page, 'mixer');
  const more = page
    .getByRole('button', { name: 'More actions', exact: true })
    .and(page.locator('v4-app-header button'));
  const theme = page.getByRole('button', { name: 'Theme', exact: true });
  await expect(theme).toBeHidden();
  await page.locator('.v4-palette-toggle').tap();
  await more.tap();
  await expect(page.locator('dye-palette-drawer[is-open]')).toHaveCount(0);
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.v4-header-nav-btn:visible')).toHaveCount(5);
  await theme.tap();
  await expect(page.locator('.m16-backdrop')).toBeVisible();
  // Closing before the dialog takes focus would leave the trigger focused
  // and pass even if the modal could not restore it.
  await expect(page.locator('.modal-dialog :focus')).toHaveCount(1);
  await expect(more).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Escape');
  await expect(page.locator('.m16-backdrop')).toBeHidden();
  await expect(more).toBeFocused();
});

test('header menus replace each other and reset across the desktop breakpoint', async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 280 });
  await gotoTool(page, 'comparison');
  const toggle = toolSwitcher(page);
  const more = page.locator('.header-actions-toggle');
  const actions = page.locator('.v4-header-nav-btn:visible');
  await toggle.tap();
  await more.tap();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await actions.last().scrollIntoViewIfNeeded();
  await expect(actions.last()).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();
  await more.tap();
  await toggle.tap();
  await expect(actions).toHaveCount(0);
  await page.locator('.tool-menu-backdrop').tap({ position: { x: 2, y: 8 } });
  await expect(page.getByRole('menu')).toHaveCount(0);
  await more.tap();
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(more).toBeHidden();
  await expect(actions).toHaveCount(5);
  await expect(page.locator('.tool-menu-backdrop')).toHaveCount(0);
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(actions).toHaveCount(0);
  await expect(more).toHaveAttribute('aria-expanded', 'false');
});
