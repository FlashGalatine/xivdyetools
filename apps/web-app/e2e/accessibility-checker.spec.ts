import { test, expect, Page } from './fixtures/coverage';
import {
  waitForAppReady,
  gotoTool,
  seedStartupStorage,
  dismissBlockingOverlays,
  closePaletteDrawer,
  openOptionsPanel,
  openPaletteDrawer,
  revealHeaderActions,
} from './fixtures/navigation';

/**
 * E2E Tests for Accessibility Checker Tool (Vision)
 *
 * Tests the accessibility/colorblindness simulation functionality including:
 * - Tool navigation and loading
 * - Vision type toggles (deuteranopia, protanopia, tritanopia, achromatopsia)
 * - Simulation display options (labels, hex values, high contrast)
 * - Dye selection from the color palette
 * - Analysis results display
 */

/**
 * Helper function to navigate to the Accessibility Checker (Vision) tool
 * Uses text-based selector to find the tool button since v4 uses shadow DOM
 */
async function navigateToAccessibilityTool(page: Page): Promise<void> {
  // Wait for the app to be fully loaded
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(
    () => {
      const app = document.getElementById('app');
      return app && app.children.length > 0;
    },
    { timeout: 15000 }
  );

  await waitForAppReady(page);
  await dismissBlockingOverlays(page);
  await page.waitForTimeout(300);

  // Navigate by stable v4 tool id
  await gotoTool(page, 'accessibility');
  await dismissBlockingOverlays(page);
  await page.waitForTimeout(800);
}

test.describe('Accessibility Checker Tool', () => {
  test.beforeEach(async ({ page }) => {
    await seedStartupStorage(page);

    await page.goto('/');
    await navigateToAccessibilityTool(page);
    // The vision types live in the Options column: docked and open on a
    // desktop, closed behind the Options button at 768px and under.
    await openOptionsPanel(page);
  });

  test.describe('Tool Loading', () => {
    test('should navigate to Accessibility Checker tool', async ({ page }) => {
      // Verify the tool loaded by checking for Vision Types section in sidebar
      const visionTypesHeading = page.getByText('Vision Types').first();
      await expect(visionTypesHeading).toBeVisible();
    });

    test('should display colorblindness type toggles', async ({ page }) => {
      // Check for the vision type switches
      const deuteranopiaSwitch = page.getByRole('switch', { name: /deuteranopia/i });
      await expect(deuteranopiaSwitch).toBeVisible();
    });


    // NOTE: the "Simulation Display" options (show labels / hex values /
    // high contrast) were removed in c0806b3 — the toggles persisted and
    // re-rendered but no 6A renderer ever read them. Their tests went with
    // the feature rather than being kept alive against deleted UI.

  test.describe('Vision Type Toggles', () => {
    test('should have all four colorblindness type switches', async ({ page }) => {
      // Check for each vision type switch
      const deuteranopia = page.getByRole('switch', { name: /deuteranopia/i });
      const protanopia = page.getByRole('switch', { name: /protanopia/i });
      const tritanopia = page.getByRole('switch', { name: /tritanopia/i });
      const achromatopsia = page.getByRole('switch', { name: /achromatopsia/i });

      await expect(deuteranopia).toBeVisible();
      await expect(protanopia).toBeVisible();
      await expect(tritanopia).toBeVisible();
      await expect(achromatopsia).toBeVisible();
    });

    test('should toggle deuteranopia switch', async ({ page }) => {
      const deuteranopiaSwitch = page.getByRole('switch', { name: /deuteranopia/i });

      // Get initial state
      const wasChecked = await deuteranopiaSwitch.isChecked();

      // Toggle the switch
      await deuteranopiaSwitch.click();
      await page.waitForTimeout(300);

      // Verify it changed state
      const isNowChecked = await deuteranopiaSwitch.isChecked();
      expect(isNowChecked).toBe(!wasChecked);
    });

    test('should toggle protanopia switch', async ({ page }) => {
      const protanopiaSwitch = page.getByRole('switch', { name: /protanopia/i });

      // Get initial state
      const wasChecked = await protanopiaSwitch.isChecked();

      // Toggle the switch
      await protanopiaSwitch.click();
      await page.waitForTimeout(300);

      // Verify it changed state
      const isNowChecked = await protanopiaSwitch.isChecked();
      expect(isNowChecked).toBe(!wasChecked);
    });

    test('should toggle tritanopia switch', async ({ page }) => {
      const tritanopiaSwitch = page.getByRole('switch', { name: /tritanopia/i });

      // Get initial state
      const wasChecked = await tritanopiaSwitch.isChecked();

      // Toggle the switch
      await tritanopiaSwitch.click();
      await page.waitForTimeout(300);

      // Verify it changed state
      const isNowChecked = await tritanopiaSwitch.isChecked();
      expect(isNowChecked).toBe(!wasChecked);
    });

    test('should toggle achromatopsia switch', async ({ page }) => {
      const achromatopsiaSwitch = page.getByRole('switch', { name: /achromatopsia/i });

      // Get initial state
      const wasChecked = await achromatopsiaSwitch.isChecked();

      // Toggle the switch
      await achromatopsiaSwitch.click();
      await page.waitForTimeout(300);

      // Verify it changed state
      const isNowChecked = await achromatopsiaSwitch.isChecked();
      expect(isNowChecked).toBe(!wasChecked);
    });

    test('should persist vision type selection in localStorage', async ({ page }) => {
      const tritanopiaSwitch = page.getByRole('switch', { name: /tritanopia/i });

      // Toggle the switch
      await tritanopiaSwitch.click();
      await page.waitForTimeout(500);

      // Check localStorage was updated (key is v3_accessibility_vision_types)
      const storedVisionTypes = await page.evaluate(() => {
        return localStorage.getItem('v3_accessibility_vision_types');
      });

      expect(storedVisionTypes).not.toBeNull();
    });
  });

  });
});

/**
 * E2E Tests for Accessibility Checker - Color Palette Integration
 *
 * Tests selecting dyes from the color palette drawer
 */
test.describe('Accessibility Checker - Color Palette', () => {
  test.beforeEach(async ({ page }) => {
    await seedStartupStorage(page);

    await page.goto('/');
    await navigateToAccessibilityTool(page);
  });

  test.describe('docked on a desktop', () => {
    // A statement about the desktop layout only: at 768px and under the
    // palette starts closed on purpose (it would cover the tool), so this is
    // pinned to a desktop viewport and runs the same in every project.
    test.use({ viewport: { width: 1280, height: 720 }, isMobile: false, hasTouch: false });

    test('should have color palette drawer visible', async ({ page }) => {
      // No helper here: the palette is open on load, with nothing tapped.
      const colorPalette = page.getByText('Color Palette').first();
      await expect(colorPalette).toBeVisible();
    });
  });

  test('should display dye categories in palette', async ({ page }) => {
    await openPaletteDrawer(page);

    // Look for dye categories (Neutral, Reds, Browns, etc.)
    const neutralCategory = page.getByText('Neutral').first();
    await expect(neutralCategory).toBeVisible();
  });

  test('should select a dye from palette', async ({ page }) => {
    await openPaletteDrawer(page);

    // Click on a specific dye
    const snowWhiteDye = page.locator('[aria-label*="Snow White"]').first();
    await expect(snowWhiteDye).toBeVisible();
    await snowWhiteDye.click();

    // The pick reaches the tool: it is stored as the tool's selection.
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('v3_accessibility_selected_dyes')))
      .toMatch(/\d/);
  });
});

/**
 * E2E Tests for Accessibility Checker - Mobile Drawer Interactions
 *
 * Tests the mobile drawer checkbox interactions that were not covered by unit tests.
 * These tests set a mobile viewport to trigger the drawer UI.
 */
test.describe('Accessibility Checker - Mobile Drawer', () => {
  test.beforeEach(async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    await seedStartupStorage(page);

    await page.goto('/');
    await navigateToAccessibilityTool(page);
  });

  // Per-tool settings live in the Options panel, opened by the bottom-left
  // Options FAB on both breakpoints. The header gear opens Advanced Settings
  // (resets / backup / behaviour) and nothing else — it used to embed a copy
  // of this panel on mobile, which painted on top of the settings cards.
  test('should show the options FAB', async ({ page }) => {
    const fab = page.getByRole('button', { name: /^options$/i }).first();
    await expect(fab).toBeVisible();
  });

  test('the gear opens Advanced Settings without the tool config', async ({ page }) => {
    await revealHeaderActions(page);
    const gear = page.getByRole('button', { name: /advanced settings/i }).first();
    await gear.click();
    await page.waitForTimeout(600);

    await expect(page.getByText('Advanced Settings').first()).toBeVisible();
    // The regression: tool config must not ride along inside the panel. The
    // Options panel is always in the DOM on mobile now (parked off-screen),
    // so assert on visibility, not on presence.
    await expect(page.getByText('Vision Types').first()).not.toBeVisible();
  });

  test('should open settings when the options FAB is clicked', async ({ page }) => {
    const gear = page.getByRole('button', { name: /^options$/i }).first();
    await gear.click();
    await page.waitForTimeout(600);

    // The vision-type controls become reachable once the panel is open
    const visionTypesHeading = page.getByText('Vision Types').first();
    await expect(visionTypesHeading).toBeVisible();
  });

  test('should interact with drawer vision type switches on mobile', async ({ page }) => {
    // The palette drawer covers the settings gear on mobile; the shared
    // helper taps the overlay's outside corner rather than its centre, which
    // the drawer itself sits over.
    await closePaletteDrawer(page);

    // Open the tool Options panel through its bottom-left FAB
    const mobileToggle = page.getByRole('button', { name: /^options$/i }).first();
    await mobileToggle.click();

    // Wait for sidebar to open and content to load
    await page.waitForTimeout(1000);

    // Find a vision type switch
    const deuteranopiaSwitch = page.getByRole('switch', { name: /deuteranopia/i }).first();

    // Check if the switch is visible (sidebar successfully opened)
    const switchCount = await deuteranopiaSwitch.count();
    if (switchCount > 0) {
      const wasChecked = await deuteranopiaSwitch.isChecked();

      // Toggle the switch using force to handle any overlay issues
      await deuteranopiaSwitch.click({ force: true });
      await page.waitForTimeout(500);

      // Verify it changed state
      const isNowChecked = await deuteranopiaSwitch.isChecked();
      expect(isNowChecked).toBe(!wasChecked);
    } else {
      // If switches aren't found, verify sidebar content is visible
      const visionText = page.getByText('Vision Types');
      await expect(visionText.first()).toBeVisible({ timeout: 5000 });
    }
  });

  test('should sync drawer switches with desktop when resizing viewport', async ({ page }) => {
    // The palette drawer covers the settings gear on mobile; the shared
    // helper taps the overlay's outside corner rather than its centre, which
    // the drawer itself sits over.
    await closePaletteDrawer(page);

    // Open the tool Options panel through its bottom-left FAB
    const mobileToggle = page.getByRole('button', { name: /^options$/i }).first();
    await mobileToggle.click();

    // Wait for sidebar to open
    await page.waitForTimeout(1000);

    // Find a vision switch
    const protanopiaSwitch = page.getByRole('switch', { name: /protanopia/i }).first();

    const switchCount = await protanopiaSwitch.count();
    if (switchCount > 0) {
      const initialState = await protanopiaSwitch.isChecked();

      // Toggle the switch using force to handle any overlay issues
      await protanopiaSwitch.click({ force: true });
      await page.waitForTimeout(500);

      // Resize to desktop viewport
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.waitForTimeout(1000);

      // Check that the desktop switch has the same state
      const desktopSwitch = page.getByRole('switch', { name: /protanopia/i }).first();
      const desktopCount = await desktopSwitch.count();

      if (desktopCount > 0) {
        const desktopState = await desktopSwitch.isChecked();
        expect(desktopState).toBe(!initialState);
      }
    } else {
      // Verify the tool is still functional after viewport resize
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.waitForTimeout(1000);
      const visionText = page.getByText('Vision Types');
      await expect(visionText.first()).toBeVisible({ timeout: 5000 });
    }
  });
});
