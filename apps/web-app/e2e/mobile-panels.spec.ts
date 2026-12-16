import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures/coverage';
import {
  activeToolControl,
  gotoTool,
  seedStartupStorage,
  switchToolViaMenu,
} from './fixtures/navigation';

const portrait = { width: 390, height: 844 };
// Cross into the docked layout even on touch devices. Shorter landscape
// phones stay in overlay mode and are covered in mobile-layout.spec.ts.
const landscape = { width: 844, height: 540 };
const compactLandscape = { width: 667, height: 375 };
const palette = (page: Page) => page.locator('dye-palette-drawer');
const mixerSlot = (page: Page, index: number) =>
  page.locator(`.mixer-dye-slot[data-palette-slot="${index}"]`);
const panels = [
  { name: 'palette', toggle: '.v4-palette-toggle', drawer: 'dye-palette-drawer .drawer' },
  { name: 'options', toggle: '.v4-options-toggle', drawer: 'v4-config-sidebar .v4-config-sidebar' },
] as const;

async function expectDrawerFits(page: Page, drawer: Locator, viewportHeight: number) {
  const header = page.locator('.v4-app-header');
  await expect(drawer).toBeVisible();
  await expect
    .poll(async () => {
      const [headerBox, drawerBox] = await Promise.all([
        header.boundingBox(),
        drawer.boundingBox(),
      ]);
      if (!headerBox || !drawerBox) return null;
      return {
        overlapsHeader: drawerBox.y < headerBox.y + headerBox.height - 1,
        extendsBelowViewport: drawerBox.y + drawerBox.height > viewportHeight + 1,
      };
    })
    .toEqual({ overlapsHeader: false, extendsBelowViewport: false });
}

test.describe('Mobile drawers (#422)', () => {
  test.use({ viewport: portrait });

  test.beforeEach(async ({ page }) => {
    await seedStartupStorage(page);
  });

  test('Mixer keeps slot 2 targeted when the viewport rotates to landscape', async ({ page }) => {
    await gotoTool(page, 'mixer');

    const target = palette(page).locator('.slot-chip').nth(1);
    await mixerSlot(page, 1).click();
    await expect(palette(page)).toHaveAttribute('is-open');
    await expect(target).toHaveClass(/is-target/);

    await page.setViewportSize(landscape);
    await expect(palette(page)).toHaveAttribute('is-open');
    await expect(target).toHaveClass(/is-target/);
    await palette(page).locator('.category-section .swatch-pick').first().click();

    await expect(palette(page)).toHaveAttribute('is-open');
    await expect(target).not.toHaveClass(/is-target/);
    await expect(mixerSlot(page, 1).locator('.mixer-slot-label')).toHaveText(/\S/);
    await expect(mixerSlot(page, 0).locator('.mixer-slot-label')).toHaveCount(0);
  });

  test('hides the other floating button and restores opener focus on Escape', async ({ page }) => {
    await gotoTool(page, 'mixer');

    for (const [index, panel] of panels.entries()) {
      const opener = page.locator(panel.toggle);
      const other = page.locator(panels[1 - index].toggle);
      const drawer = page.locator(panel.drawer);
      await expect(other).toBeVisible();
      await opener.click();
      await expect(drawer).toBeVisible();
      await expect(other).toBeHidden();

      await page.keyboard.press('Escape');
      await expect(drawer).toBeHidden();
      await expect(opener).toBeFocused();
      await expect(other).toBeVisible();
    }
  });

  test('Back after browsing keeps a consumed Harmony share color out of the URL', async ({
    page,
  }) => {
    await page.goto('/harmony?hex=224466');
    await page.locator('.v4-palette-toggle').click();
    await palette(page).locator('.category-section .swatch-pick').first().click();
    await expect(page).toHaveURL(/\/harmony$/);
    await page.goBack();
    await expect(palette(page)).not.toHaveAttribute('is-open');
    await expect(page).toHaveURL(/\/harmony$/);
    await page.locator('.v4-palette-toggle').click();
    await expect(palette(page).locator('.category-section .swatch.in-use')).toHaveAttribute(
      'title',
      'Snow White'
    );
  });

  test('reload and traversal keep a consumed Harmony share out of the URL', async ({ page }) => {
    await page.goto('/harmony?hex=224466');
    await page.locator('.v4-palette-toggle').click();
    await palette(page).locator('.category-section .swatch-pick').first().click();
    await expect(page).toHaveURL(/\/harmony$/);
    await page.reload();
    await expect(palette(page)).toHaveAttribute('is-open');
    await page.goBack();
    await expect(palette(page)).not.toHaveAttribute('is-open');
    await expect(page).toHaveURL(/\/harmony$/);
    await page.goForward();
    await expect(palette(page)).toHaveAttribute('is-open');
    await page.goBack();
    await expect(palette(page)).not.toHaveAttribute('is-open');
    await expect(page).toHaveURL(/\/harmony$/);
  });

  test('reload discards a mismatched panel marker but preserves route state', async ({ page }) => {
    await gotoTool(page, 'mixer');
    await page.evaluate(() => {
      history.replaceState(
        { toolId: 'comparison', mobilePanel: 'palette', mobilePanelBase: location.href, extra: 7 },
        ''
      );
    });
    await page.reload();
    await expect(mixerSlot(page, 1)).toBeVisible();
    await expect(page).toHaveURL(/\/mixer$/);
    await expect(palette(page)).not.toHaveAttribute('is-open');
    expect(await page.evaluate(() => history.state)).toEqual({ toolId: 'comparison', extra: 7 });
  });

  test('opening the tool menu dismisses the picker without leaving a Back step', async ({
    page,
  }) => {
    await gotoTool(page, 'mixer');
    await mixerSlot(page, 1).click();
    await expect(palette(page)).toHaveAttribute('is-open');
    await page.locator('.tool-menu-btn').click();
    await expect(palette(page)).not.toHaveAttribute('is-open');
    await page.locator('.tool-menu-item[data-tool="comparison"]').click();
    await expect(page).toHaveURL(/\/comparison$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/mixer$/);
    await expect(palette(page)).not.toHaveAttribute('is-open');
  });

  for (const panel of panels) {
    test(`reload restores the ${panel.name} without adding a Back step`, async ({ page }) => {
      await gotoTool(page, 'comparison');
      await switchToolViaMenu(page, 'mixer');
      const drawer = page.locator(panel.drawer);
      if (panel.name === 'palette') await mixerSlot(page, 1).click();
      else await page.locator(panel.toggle).click();
      await expect(drawer).toBeVisible();

      await page.reload();
      await expect(mixerSlot(page, 1)).toBeVisible();
      await expect(drawer).toBeVisible();
      await expect(palette(page).locator('.slot-chip.is-target')).toHaveCount(0);

      await page.goBack();
      await expect(drawer).toBeHidden();
      await expect(page).toHaveURL(/\/mixer$/);
      await page.goForward();
      await expect(drawer).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(drawer).toBeHidden();
      await expect(page.locator(panel.toggle)).toBeFocused();
      await page.goBack();
      await expect(page).toHaveURL(/\/comparison$/);
      await expect(activeToolControl(page)).toHaveText(/comparison/i);
    });

    test(`Back dismisses the ${panel.name} before leaving the Mixer`, async ({ page }) => {
      await gotoTool(page, 'comparison');
      await switchToolViaMenu(page, 'mixer');
      await expect(page).toHaveURL(/\/mixer$/);

      const drawer = page.locator(panel.drawer);
      await page.locator(panel.toggle).click();
      await expect(drawer).toBeVisible();

      await page.goBack();
      await expect(drawer).toBeHidden();
      await expect(page).toHaveURL(/\/mixer$/);
      await expect(mixerSlot(page, 1)).toBeVisible();

      await page.goForward();
      await expect(drawer).toBeVisible();
      await page.goBack();
      await expect(drawer).toBeHidden();

      await page.goBack();
      await expect(page).toHaveURL(/\/comparison$/);
      await expect(activeToolControl(page)).toHaveText(/comparison/i);
    });
  }

  for (const viewport of [portrait, compactLandscape]) {
    test(`drawers fit and the last swatch is reachable at ${viewport.width}×${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await gotoTool(page, 'mixer');

      await page.locator('.v4-options-toggle').click();
      await expectDrawerFits(
        page,
        page.locator('v4-config-sidebar .v4-config-sidebar'),
        viewport.height
      );
      await page.locator('v4-config-sidebar .v4-sidebar-collapse').click();

      await page.locator('.v4-palette-toggle').click();
      await expectDrawerFits(page, palette(page).locator('.drawer'), viewport.height);

      const content = palette(page).locator('.drawer-content');
      const lastSwatch = content.locator('.category-section .swatch').last();
      await expect(lastSwatch).toBeAttached();
      // The left column has its own scroll area on short landscape screens.
      const width = (await content.boundingBox())!.width;
      await content.hover({ position: { x: width - 24, y: 20 } });
      await page.mouse.wheel(0, await content.evaluate((element) => element.scrollHeight));
      await expect.poll(() => content.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
      await expect(lastSwatch).toBeInViewport({ ratio: 1 });
    });
  }
});
