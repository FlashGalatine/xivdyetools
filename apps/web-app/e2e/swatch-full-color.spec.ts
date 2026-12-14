/**
 * The Swatch Matcher's full color mode, which exists on beta builds only
 * (FULL_COLOR_MODE = APP_ENV === 'beta'): a Palette / Full color switch on the
 * Skin, Eye, Hair and Highlights chips, an HSB picker in the app's theme, the
 * creator's skin range, and share links that reopen the picked color.
 *
 * It needs a BETA dev server. Run it with VITE_APP_ENV=beta set for the
 * Playwright process: playwright.config.ts then starts `vite` on port 5179 with
 * the flag inherited, so a production-flag dev server already on 5173 is never
 * reused for it.
 *
 *   VITE_APP_ENV=beta pnpm --filter xivdyetools-web-app exec playwright test \
 *     e2e/swatch-full-color.spec.ts --project=chromium --reporter=list
 *
 * On any other server (the default run, and CI) every test skips itself: a
 * production build has no full color mode to test.
 */
import type { Locator, Page } from '@playwright/test';
import { test, expect } from './fixtures/coverage';
import { gotoTool, openOptionsPanel, revealHeaderActions, seedStartupStorage } from './fixtures/navigation';

const chip = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const fullColor = (page: Page) => page.getByRole('radio', { name: 'Full color', exact: true });
const picker = (page: Page, category: string) =>
  page.locator(`[data-fc-picker="${category}"] [data-full-color-picker]`);
const part = (page: Page, category: string, fc: string) =>
  page.locator(`[data-fc-picker="${category}"] [data-fc="${fc}"]`);
const resultCards = (page: Page) => page.locator('v4-result-card');
/** The selection card's sentence: "#RRGGBB · H h S s B b · RGB r, g, b". */
const selectionSentence = (page: Page) => page.getByText(/· H \d+ S \d+ B \d+ ·/);
const rangeNote = (page: Page) => page.locator('[data-fc-note]');
const clanAndGender = (page: Page) =>
  page.locator('.config-group').filter({ hasText: 'CLAN & GENDER' }).locator('select');

/** Every link the app copies, kept in the page instead of the real clipboard. */
async function captureClipboard(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const copied: string[] = [];
    (window as unknown as { __copied: string[] }).__copied = copied;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          copied.push(text);
        },
        readText: async () => copied.at(-1) ?? '',
      },
    });
  });
}

/** The focused element, through every open shadow root. */
function deepFocus(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    let active: Element | null = document.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    return active?.getAttribute('data-fc') ?? null;
  });
}

async function typeHex(page: Page, category: string, hex: string): Promise<void> {
  const field = part(page, category, 'hex');
  await field.fill(hex);
  await field.press('Enter');
  await expect(part(page, category, 'current')).toHaveAttribute('data-hex', `#${hex}`);
}

async function openFullColor(page: Page, chipName: string | null): Promise<void> {
  if (chipName) await chip(page, chipName).click();
  await fullColor(page).click();
  await expect(fullColor(page)).toHaveAttribute('aria-checked', 'true');
}

async function outlined(target: Locator): Promise<boolean> {
  return target.evaluate((el) => getComputedStyle(el).outlineStyle === 'solid');
}

test.beforeEach(async ({ page }) => {
  await seedStartupStorage(page);
  await captureClipboard(page);
  await gotoTool(page, 'swatch');
  test.skip(
    !(await page.title()).includes('[BETA]'),
    'Full color mode is beta only: run this spec with VITE_APP_ENV=beta (see the header).'
  );
  await expect(page.locator('button[data-index]').first()).toBeVisible();
});

test.describe('Swatch Matcher full color mode (beta)', () => {
  test('Skin: switch to Full color, type a hex, see matches and the range note', async ({
    page,
  }) => {
    await chip(page, 'Skin').click();
    const options = page.locator('.v4-options-toggle');
    const wasCollapsed = (await options.getAttribute('aria-expanded')) === 'false';
    await openOptionsPanel(page);
    const [clan, gender] = [clanAndGender(page).first(), clanAndGender(page).last()];
    await clan.selectOption('Midlander');
    await gender.selectOption('Male');
    if (wasCollapsed) {
      await page.locator('v4-config-sidebar .v4-sidebar-collapse').click();
      await expect(options).toHaveAttribute('aria-expanded', 'false');
    }
    await openFullColor(page, null);

    // The grid gives way to the picker, and its PREVIOUS color is already a selection.
    await expect(page.locator('button[data-index]').first()).toBeHidden();
    await expect(picker(page, 'skinColors')).toBeVisible();
    await expect(resultCards(page).first()).toBeVisible();

    // S 72 is past the Hyur S-Max of 57: shown, never refused.
    await typeHex(page, 'skinColors', '393DCC');
    await expect(part(page, 'skinColors', 'hex')).toHaveValue('393DCC');
    await expect(selectionSentence(page)).toContainText('#393DCC');
    await expect(resultCards(page).first()).toBeVisible();
    await expect(rangeNote(page)).toBeVisible();
    await expect(rangeNote(page)).toContainText("Outside the creator's range for Midlander");
    await expect(part(page, 'skinColors', 'limit-box')).toBeAttached();
  });

  test('Hair shows two pickers and the last touched one is selected', async ({ page }) => {
    await openFullColor(page, 'Hair');

    await expect(page.locator('[data-fc-picker]')).toHaveCount(2);
    const hair = picker(page, 'hairColors');
    const highlights = picker(page, 'highlightColors');
    await expect(hair).toBeVisible();
    await expect(highlights).toBeVisible();
    await expect.poll(() => outlined(hair)).toBe(true);
    await expect.poll(() => outlined(highlights)).toBe(false);

    await typeHex(page, 'highlightColors', 'A0C0E0');
    await expect.poll(() => outlined(highlights)).toBe(true);
    await expect.poll(() => outlined(hair)).toBe(false);
    await expect(selectionSentence(page)).toContainText('#A0C0E0');

    // Touching Hair again moves the selection back to it, with its own color.
    await part(page, 'hairColors', 'square').focus();
    await expect.poll(() => outlined(hair)).toBe(true);
    await expect.poll(() => outlined(highlights)).toBe(false);
    const hairHex = await part(page, 'hairColors', 'current').getAttribute('data-hex');
    await expect(selectionSentence(page)).toContainText(hairHex!);
  });

  test('keyboard only: tab to the square, arrows change S and B, results update', async ({
    page,
  }) => {
    await fullColor(page).focus();
    await page.keyboard.press('ArrowRight'); // the radio group moves the choice with the arrows
    await expect(fullColor(page)).toHaveAttribute('aria-checked', 'true');
    await expect(picker(page, 'eyeColors')).toBeVisible();
    await expect(resultCards(page).first()).toBeVisible();

    for (let presses = 0; presses < 40 && (await deepFocus(page)) !== 'square'; presses++) {
      await page.keyboard.press('Tab');
    }
    expect(await deepFocus(page)).toBe('square');

    const s0 = Number(await part(page, 'eyeColors', 's').inputValue());
    const b0 = Number(await part(page, 'eyeColors', 'b').inputValue());
    const firstCard = await resultCards(page).first().elementHandle();
    const sKey = s0 <= 50 ? 'ArrowRight' : 'ArrowLeft';
    const bKey = b0 <= 50 ? 'ArrowUp' : 'ArrowDown';
    for (let i = 0; i < 3; i++) await page.keyboard.press(sKey);
    for (let i = 0; i < 2; i++) await page.keyboard.press(bKey);

    const s1 = s0 + (sKey === 'ArrowRight' ? 3 : -3);
    const b1 = b0 + (bKey === 'ArrowUp' ? 2 : -2);
    await expect(part(page, 'eyeColors', 's')).toHaveValue(String(s1));
    await expect(part(page, 'eyeColors', 'b')).toHaveValue(String(b1));
    await expect(part(page, 'eyeColors', 'square')).toHaveAttribute(
      'aria-valuetext',
      `Saturation ${s1}, Brightness ${b1}`
    );
    // The match ran again for the committed color: new cards, and the card names it.
    await expect(selectionSentence(page)).toContainText(`S ${s1} B ${b1}`);
    await expect.poll(() => firstCard!.evaluate((el) => el.isConnected)).toBe(false);
    await expect(resultCards(page).first()).toBeVisible();
  });

  test('Share link reopens the picked color', async ({ page }) => {
    await openFullColor(page, null);
    await typeHex(page, 'eyeColors', 'C08060');

    await page.locator('v4-share-button').filter({ visible: true }).locator('button').click();
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __copied: string[] }).__copied.length))
      .toBeGreaterThan(0);
    const copied = await page.evaluate(
      () => (window as unknown as { __copied: string[] }).__copied.at(-1)!
    );
    const link = new URL(copied);
    expect(link.origin).toBe('https://beta.xivdyetools.app');
    expect(link.searchParams.get('slot')).toBe('eyeColors');
    expect(link.searchParams.get('hex')).toBe('C08060');
    expect(link.searchParams.has('i')).toBe(false);

    await page.goto(`${link.pathname}${link.search}`);
    await expect(fullColor(page)).toHaveAttribute('aria-checked', 'true');
    await expect(part(page, 'eyeColors', 'current')).toHaveAttribute('data-hex', '#C08060');
    await expect(part(page, 'eyeColors', 'hex')).toHaveValue('C08060');
    await expect(selectionSentence(page)).toContainText('#C08060');
    await expect(resultCards(page).first()).toBeVisible();
  });

  test('light and dark themes: no hardcoded panel colors', async ({ page }) => {
    await openFullColor(page, null);
    const root = picker(page, 'eyeColors');
    await expect(root).toBeVisible();

    /** The picker root's colors beside what the theme's variables resolve to in the same place. */
    const colors = () =>
      root.evaluate((el) => {
        const probe = document.createElement('div');
        probe.style.cssText =
          'background: var(--theme-card-background); color: var(--theme-text); border: 1px solid var(--theme-border);';
        el.parentElement!.appendChild(probe);
        const want = getComputedStyle(probe);
        const got = getComputedStyle(el);
        const result = {
          background: [got.backgroundColor, want.backgroundColor],
          text: [got.color, want.color],
          border: [got.borderTopColor, want.borderTopColor],
        };
        probe.remove();
        return result;
      });

    const seen: string[] = [];
    for (const theme of ['standard-light', 'standard-dark']) {
      await revealHeaderActions(page);
      await page.locator('button.v4-header-nav-btn[aria-label*="theme" i]').first().click();
      await page.locator(`button[data-theme="${theme}"]`).click();
      await expect(page.locator('html')).toHaveClass(new RegExp(`theme-${theme}`));
      await page.keyboard.press('Escape');
      await expect(page.locator('.m16-backdrop')).toHaveCount(0);

      const { background, text, border } = await colors();
      expect(background[0]).toBe(background[1]);
      expect(text[0]).toBe(text[1]);
      expect(border[0]).toBe(border[1]);
      seen.push(background[0]);
    }
    // The two themes really differ, so matching both is not a coincidence.
    expect(seen[0]).not.toBe(seen[1]);
  });
});
