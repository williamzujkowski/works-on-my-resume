/**
 * mobile-menu-hint.spec.ts — one-time mobile first-run coachmark (#256).
 *
 * On mobile every primary action (export, themes, settings) folds behind the
 * hamburger; only the ThemePicker stays inline. A bare hamburger doesn't signal
 * that export/PDF — the core verb of a resume builder — is inside it. This spec
 * locks in the coachmark's contract:
 *
 *   1. Mobile + first run + resume loaded → the hint is visible with the
 *      export/themes/settings copy.
 *   2. Opening the hamburger self-dismisses the hint AND persists
 *      `womr:menu-hint-seen`.
 *   3. After a reload with the flag set, the hint is NOT rendered.
 *   4. The explicit dismiss control hides it and persists the flag.
 *   5. On desktop the hint is NEVER rendered (no hamburger there).
 *
 * The companion mobile-toolbar.spec.ts continues to assert the closed toolbar
 * stays under the 100px above-the-fold budget — the coachmark is an absolute
 * overlay (out of flow) so it does not regress that height invariant.
 */
import { test, expect } from '@playwright/test';
import { clearAppStorage, loadSampleResume, waitForThemesReady } from './helpers';

const MENU_HINT_SEEN_KEY = 'womr:menu-hint-seen';

test.beforeEach(async ({ page }) => {
  await clearAppStorage(page);
  await page.goto('');
});

test.describe('mobile (iPhone 13)', () => {
  test.skip(({ isMobile }) => isMobile !== true, 'coachmark is a mobile-only surface');

  test('first run: the hint is visible with export/themes/settings copy', async ({ page }) => {
    await loadSampleResume(page);
    await waitForThemesReady(page);

    const hint = page.getByRole('status').filter({ hasText: /tap for export/i });
    await expect(hint).toBeVisible();
    await expect(hint).toContainText(/export/i);
    await expect(hint).toContainText(/themes/i);
    await expect(hint).toContainText(/settings/i);
  });

  test('opening the hamburger hides the hint and persists the seen-flag', async ({ page }) => {
    await loadSampleResume(page);
    await waitForThemesReady(page);

    const hint = page.getByRole('status').filter({ hasText: /tap for export/i });
    await expect(hint).toBeVisible();

    await page.getByRole('button', { name: /more toolbar actions/i }).click();

    // The hint is gone the moment the menu opens…
    await expect(hint).toHaveCount(0);
    // …and the dismissal is persisted so it never returns.
    const stored = await page.evaluate((k) => window.localStorage.getItem(k), MENU_HINT_SEEN_KEY);
    expect(stored).toBe('1');
  });

  test('with the seen-flag already set, the hint is NOT rendered', async ({ page }) => {
    /* Simulate a return visit: the flag is persisted from a prior session.
       The suite's `clearAppStorage` runs as an init-script that wipes storage
       on every navigation, so we seed the flag with a LATER init-script (init
       scripts run in registration order) that re-sets it after the wipe, then
       load the page fresh. */
    await page.addInitScript((k) => {
      try {
        window.localStorage.setItem(k, '1');
      } catch {
        /* storage blocked — nothing to seed */
      }
    }, MENU_HINT_SEEN_KEY);
    await page.goto('');

    await loadSampleResume(page);
    await waitForThemesReady(page);

    // The hamburger is present (resume is loaded) but the hint is not.
    await expect(page.getByRole('button', { name: /more toolbar actions/i })).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: /tap for export/i })).toHaveCount(0);
  });

  test('the explicit dismiss control hides the hint and persists the flag', async ({ page }) => {
    await loadSampleResume(page);
    await waitForThemesReady(page);

    const hint = page.getByRole('status').filter({ hasText: /tap for export/i });
    await expect(hint).toBeVisible();

    await hint.getByRole('button', { name: /dismiss menu hint/i }).click();

    await expect(hint).toHaveCount(0);
    const stored = await page.evaluate((k) => window.localStorage.getItem(k), MENU_HINT_SEEN_KEY);
    expect(stored).toBe('1');
  });
});

test.describe('desktop (1280×800)', () => {
  test.skip(({ isMobile }) => isMobile === true, 'desktop has no hamburger, so no coachmark');

  test('the coachmark is never rendered on desktop', async ({ page }) => {
    await loadSampleResume(page);
    await waitForThemesReady(page);

    await expect(page.getByRole('button', { name: /more toolbar actions/i })).toHaveCount(0);
    await expect(page.locator('.menu-hint')).toHaveCount(0);
    await expect(page.getByRole('status').filter({ hasText: /tap for export/i })).toHaveCount(0);
  });
});
