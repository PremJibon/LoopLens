import { expect, test } from '@playwright/test';

const TARGET_VIEWPORTS = [320, 375, 430, 768, 1024, 1440, 1920];

test.describe('LoopLens E2E User Journeys & Responsive Verification', () => {
  test('Journeys 1-9: load sample, inspect timeline/tool call, review failure & loop, replay, export, and reject invalid import safely', async ({
    page,
  }) => {
    // 1. Open LoopLens
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'AI Agent Run Forensics' })).toBeVisible();

    // 2. Load sample trace ("infinite-tool-loop")
    await page.getByRole('button', { name: /Load infinite-tool-loop/i }).click();
    await expect(page.getByText(/Recorded Events/i)).toBeVisible();

    // 3. Inspect timeline & 4. Select a tool call
    const timeline = page.getByRole('listbox', { name: /Execution timeline/i });
    await expect(timeline).toBeVisible();
    const options = timeline.getByRole('option');
    expect(await options.count()).toBeGreaterThan(3);

    await options.nth(3).click();
    await expect(page.getByRole('heading', { name: 'Input', exact: true })).toBeVisible();

    // 5. Review failed operation & 6. Identify repeated pattern (Diagnostics tab)
    await page.getByRole('tab', { name: /Loop & Failure Diagnostics/i }).click();
    await expect(page.getByText(/Confirmed Loop/i).first()).toBeVisible();

    // Jump back to timeline via evidence pill or tab
    await page.getByRole('tab', { name: /Timeline & Inspector/i }).click();

    // 7. Replay recorded events
    const nextBtn = page.getByRole('button', { name: 'Next step' });
    await expect(nextBtn).toBeVisible();
    await nextBtn.click();
    await expect(page.getByText(/Step 5 of/i)).toBeVisible();
    await page.getByRole('button', { name: 'Reset replay' }).click();
    await expect(page.getByText(/Step 1 of/i)).toBeVisible();

    // Switch to Metrics tab
    await page.getByRole('tab', { name: /Metrics/i }).click();
    await expect(page.getByText(/Event Distribution/i)).toBeVisible();

    // 8. Export diagnostic report
    await page.getByRole('button', { name: /Export Report/i }).click();
    const exportDialog = page.getByRole('dialog', { name: /Export Diagnostic Report/i });
    await expect(exportDialog).toBeVisible();
    await expect(exportDialog.getByText(/## 1\. Trace Summary/i)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(exportDialog).toBeHidden();

    // 9. Import invalid data and confirm safe error handling preserves active trace
    await page.getByRole('button', { name: /Import Trace/i }).click();
    const importDialog = page.getByRole('dialog', { name: /Import Agent Execution Trace/i });
    await expect(importDialog).toBeVisible();
    await importDialog.getByRole('textbox').fill('{ invalid json !!!');
    await importDialog.getByRole('button', { name: /^Import Trace$/i }).click();
    await expect(importDialog.getByRole('alert')).toBeVisible();
    await page.keyboard.press('Escape');

    // Active trace must still be intact
    await expect(page.getByText(/Recorded Events/i)).toBeVisible();
  });

  test('Responsive layout: zero horizontal overflow across 320px-1920px', async ({ page }) => {
    await page.goto('/');
    for (const width of TARGET_VIEWPORTS) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Unexpected horizontal overflow on landing at ${width}px`).toBe(false);
    }

    // Load a trace and check populated workspace at mobile (320px), tablet (768px), desktop (1440px)
    await page.getByRole('button', { name: /Load infinite-tool-loop/i }).click();
    for (const width of [320, 375, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Unexpected horizontal overflow on workspace at ${width}px`).toBe(false);
    }
  });

  test('SEO metadata routes respond cleanly', async ({ request }) => {
    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    const manifest = await request.get('/manifest.webmanifest');
    expect(manifest.status()).toBe(200);
  });
});
