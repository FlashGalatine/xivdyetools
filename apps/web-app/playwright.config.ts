import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright E2E Test Configuration
 * @see https://playwright.dev/docs/test-configuration
 *
 * Coverage collection is enabled via the 'chromium-coverage' project.
 * Run with: npx playwright test --project=chromium-coverage
 *
 * Projects:
 * - chromium: Standard E2E tests (fast)
 * - chromium-coverage: E2E tests with V8 coverage collection
 * - mobile-chrome: Mobile viewport tests
 *
 * E2E_SERVER=preview runs the suite against the PRODUCTION build served by
 * `vite preview` (run `npm run build` first) instead of the dev server. Build
 * plugins that are `apply: 'build'` (the Lit template whitespace minifier,
 * async CSS) and the minifier itself are only exercised this way. It uses its
 * own port so a dev server already on 5173 is never mistaken for it.
 *
 * VITE_APP_ENV=beta runs the suite against a BETA dev server (the variable
 * reaches `vite` through the inherited environment), on its own port 5179 for
 * the same reason: a production-flag dev server on 5173 must never be reused
 * for it. Beta-only specs (e2e/swatch-full-color.spec.ts) need it and skip
 * themselves on any other server; the default run, and CI, stay production.
 */
const usePreview = process.env.E2E_SERVER === 'preview';
const useBetaDev = !usePreview && process.env.VITE_APP_ENV === 'beta';
const devPort = useBetaDev ? 5179 : 5173;
const baseURL = usePreview ? 'http://localhost:4173' : `http://localhost:${devPort}`;

export default defineConfig({
  // Test directory
  testDir: './e2e',

  // Global teardown for coverage merging
  globalTeardown: './e2e/global-teardown.ts',

  // Run tests in parallel
  fullyParallel: true,

  // Fail the build on CI if you accidentally left test.only in the source code
  forbidOnly: !!process.env.CI,

  // Retry on CI only
  retries: process.env.CI ? 2 : 0,

  // Opt out of parallel tests on CI
  workers: process.env.CI ? 1 : undefined,

  // Reporter to use
  reporter: [['html', { outputFolder: 'playwright-report' }], ['list']],

  // Shared settings for all projects
  use: {
    // Base URL for navigation
    baseURL,

    // Collect trace when retrying the failed test
    trace: 'on-first-retry',

    // Screenshot on failure
    screenshot: 'only-on-failure',
  },

  // Configure projects for major browsers
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    // Coverage-enabled project (Chromium only - uses CDP for V8 coverage)
    {
      name: 'chromium-coverage',
      use: {
        ...devices['Desktop Chrome'],
        // Coverage is collected via fixtures in e2e/fixtures/coverage.ts
      },
    },
    // Mobile viewport project for testing responsive behavior
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
    },
    // Uncomment to test on more browsers
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },
    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },
  ],

  // Run your local dev server before starting the tests
  webServer: {
    command: usePreview
      ? 'npm run preview -- --port 4173 --strictPort'
      : useBetaDev
        ? `npm run dev -- --port ${devPort} --strictPort`
        : 'npm run dev',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
});
