import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures/coverage';
import { gotoTool, seedStartupStorage, switchToolViaMenu } from './fixtures/navigation';

const portrait = { width: 390, height: 844 };
const compactLandscape = { width: 667, height: 375 };
const mixerSlot2 = (page: Page) => page.locator('.mixer-dye-slot[data-palette-slot="1"]');
const palette = (page: Page) => page.locator('dye-palette-drawer');
const paletteHeading = (page: Page) => palette(page).locator('.drawer-header .drawer-heading');

async function swipe(
  page: Page,
  target: Locator,
  {
    dx = 0,
    dy = 0,
    cancelled = false,
    start = { x: 0.5, y: 0.5 },
  }: {
    dx?: number;
    dy?: number;
    cancelled?: boolean;
    start?: { x: number; y: number };
  }
) {
  // Wait for the incoming panel to settle before taking viewport coordinates.
  await target.tap({ trial: true });
  const box = await target.boundingBox();
  if (!box) throw new Error('Swipe target has no visible bounding box');
  const x = box.x + box.width * start.x;
  const y = box.y + box.height * start.y;
  const cdp = await page.context().newCDPSession(page);

  try {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y }],
    });
    for (const progress of [0.25, 0.5, 0.75, 1]) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x + dx * progress, y: y + dy * progress }],
      });
    }
    await cdp.send('Input.dispatchTouchEvent', {
      type: cancelled ? 'touchCancel' : 'touchEnd',
      touchPoints: [],
    });
  } finally {
    await cdp.detach();
  }
}

test.describe('Mobile drawer gestures (#422)', () => {
  test.use({ hasTouch: true, viewport: portrait });

  test.beforeEach(async ({ browserName, page }) => {
    test.skip(browserName !== 'chromium', 'Touch swipes use Chromium CDP');
    await seedStartupStorage(page);
  });

  for (const viewport of [{ width: 320, height: 568 }, portrait]) {
    test(`the bottom sheet leaves the tool visible and shows a row of dyes at ${viewport.width}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await gotoTool(page, 'mixer');
      await mixerSlot2(page).tap();
      const sheet = palette(page).locator('.drawer');
      await expect(sheet).toBeVisible();
      const box = (await sheet.boundingBox())!;
      expect(box.x).toBe(0);
      expect(box.width).toBe(viewport.width);
      expect(box.y).toBeGreaterThan(viewport.height * 0.15);
      expect(box.y + box.height).toBeCloseTo(viewport.height, 0);
      await expect(sheet.locator('.category-section .swatch').nth(4)).toBeInViewport({ ratio: 1 });
      await expect(sheet.locator('.close-btn')).toHaveCSS('height', '44px');
      await page.locator('.v4-drawer-overlay.visible').tap({ position: { x: 12, y: 10 } });
      await expect(mixerSlot2(page)).toBeFocused();
    });
  }

  test('swiping the bottom sheet down cancels the slot picker and restores focus', async ({
    page,
  }) => {
    await gotoTool(page, 'mixer');

    const slot = mixerSlot2(page);
    await slot.tap();
    await expect(palette(page)).toHaveAttribute('is-open');
    await expect(palette(page).locator('.slot-chip').nth(1)).toHaveClass(/is-target/);

    await swipe(page, paletteHeading(page), { dy: 110 });

    await expect(palette(page)).not.toHaveAttribute('is-open');
    await expect(slot).toBeFocused();
    await expect(page.locator('.mixer-slot-label')).toHaveCount(0);
  });

  test('short, upward, and cancelled swipes leave the bottom sheet open', async ({ page }) => {
    await gotoTool(page, 'mixer');
    await mixerSlot2(page).tap();
    await expect(palette(page)).toHaveAttribute('is-open');

    const gestures = [
      { name: 'short swipe', dy: 35 },
      { name: 'upward swipe', dy: -110 },
      { name: 'cancelled downward swipe', dy: 110, cancelled: true },
    ];
    for (const { name, ...gesture } of gestures) {
      await test.step(name, async () => {
        await swipe(page, paletteHeading(page), gesture);
        await expect(palette(page)).toHaveAttribute('is-open');
        await expect(palette(page).locator('.slot-chip').nth(1)).toHaveClass(/is-target/);
      });
    }
  });

  test('a swipe beginning on Random cannot dismiss or fill a slot', async ({ page }) => {
    await gotoTool(page, 'mixer');
    await mixerSlot2(page).tap();
    await swipe(page, palette(page).locator('.random-btn'), { dy: 105 });
    await expect(palette(page)).toHaveAttribute('is-open');
    await expect(palette(page).locator('.slot-chip').nth(1)).toHaveClass(/is-target/);
    await expect(page.locator('.mixer-slot-label')).toHaveCount(0);
  });

  test('reduced motion still allows dismissal and the next Back goes to the previous tool', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await gotoTool(page, 'comparison');
    await switchToolViaMenu(page, 'mixer');
    await mixerSlot2(page).tap();
    await swipe(page, paletteHeading(page), { dy: 108 });
    await expect(mixerSlot2(page)).toBeFocused();
    await page.goBack();
    await expect(page).toHaveURL(/\/comparison$/);
    await expect(palette(page)).not.toHaveAttribute('is-open');
  });

  test('a downward touch scroll moves the palette content and leaves the sheet open', async ({
    page,
  }) => {
    await gotoTool(page, 'mixer');
    await mixerSlot2(page).tap();
    await expect(palette(page)).toHaveAttribute('is-open');

    const content = palette(page).locator('.drawer-content');
    // Begin partway down so a downward swipe scrolls in the dismissal direction.
    const initialScroll = await content.evaluate((element) => {
      element.scrollTop = 320;
      return element.scrollTop;
    });
    expect(initialScroll).toBeGreaterThan(0);

    await swipe(page, content, { dy: 120, start: { x: 0.02, y: 0.4 } });

    await expect
      .poll(() => content.evaluate((element) => element.scrollTop))
      .toBeLessThan(initialScroll);
    await expect(palette(page)).toHaveAttribute('is-open');
    await expect(palette(page).locator('.slot-chip').nth(1)).toHaveClass(/is-target/);
  });

  test('swiping the landscape palette right dismisses it', async ({ page }) => {
    await page.setViewportSize(compactLandscape);
    await gotoTool(page, 'mixer');

    const opener = page.locator('.v4-palette-toggle');
    await opener.tap();
    await expect(palette(page)).toHaveAttribute('is-open');

    await swipe(page, paletteHeading(page), { dx: 110 });

    await expect(palette(page)).not.toHaveAttribute('is-open');
    await expect(opener).toBeFocused();
  });

  for (const viewport of [portrait, compactLandscape]) {
    test(`swiping Options left dismisses it at ${viewport.width}×${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await gotoTool(page, 'mixer');

      const opener = page.locator('.v4-options-toggle');
      const drawer = page.locator('v4-config-sidebar .v4-config-sidebar');
      await opener.tap();
      await expect(drawer).toBeVisible();

      await swipe(page, drawer.locator('.v4-sidebar-header'), { dx: -110 });

      await expect(drawer).toBeHidden();
      await expect(opener).toBeFocused();
    });
  }
});
