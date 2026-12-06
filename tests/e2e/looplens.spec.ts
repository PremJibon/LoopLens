import { expect, test } from '@playwright/test';

const TARGET_VIEWPORTS = [320, 375, 430, 768, 1024, 1440, 1920];

test.describe('LoopLens Full QA Tester Suite', () => {
  test('Journeys 1-9: sample traces, inspector, loop/failure diagnostics, replay, metrics, export, and invalid import preservation', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'AI Agent Run Forensics' })).toBeVisible();

    // Verify "How to Use" header button opens the User Manual dialog
    await page.getByRole('button', { name: /How to Use/i }).click();
    const guideDialog = page.getByRole('dialog', { name: /LoopLens User Manual/i });
    await expect(guideDialog).toBeVisible();
    await expect(guideDialog.getByText(/Step-by-Step Guide/i)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(guideDialog).toBeHidden();

    // Load Sample 1: infinite-tool-loop
    await page.getByRole('button', { name: /Load infinite-tool-loop/i }).click();
    await expect(page.getByText(/Recorded Events/i)).toBeVisible();

    // Timeline & Tool Call Inspector
    const timeline = page.getByRole('listbox', { name: /Execution timeline/i });
    await expect(timeline).toBeVisible();
    const options = timeline.getByRole('option');
    expect(await options.count()).toBe(15);

    await options.nth(3).click();
    await expect(page.getByRole('heading', { name: 'Input', exact: true })).toBeVisible();

    // Diagnostics tab: Confirmed Loop + clickable evidence pill jump
    await page.getByRole('tab', { name: /Loop & Failure Diagnostics/i }).click();
    await expect(page.getByText(/Confirmed Loop/i).first()).toBeVisible();
    await page.getByRole('button', { name: 'Jump to event #3' }).first().click();

    // Evidence pill jumps back to Timeline & Inspector
    await expect(page.getByRole('listbox', { name: /Execution timeline/i })).toBeVisible();

    // Replay controls
    const nextBtn = page.getByRole('button', { name: 'Next step' });
    await nextBtn.click();
    await expect(page.getByText(/Step 5 of 15/i)).toBeVisible();
    await page.getByRole('button', { name: 'Reset replay' }).click();
    await expect(page.getByText(/Step 1 of 15/i)).toBeVisible();

    // Metrics tab
    await page.getByRole('tab', { name: /Metrics/i }).click();
    await expect(page.getByText(/Event Distribution/i)).toBeVisible();

    // Export dialog
    await page.getByRole('button', { name: /Export Report/i }).click();
    const exportDialog = page.getByRole('dialog', { name: /Export Diagnostic Report/i });
    await expect(exportDialog).toBeVisible();
    await expect(exportDialog.getByText(/## 1\. Trace Summary/i)).toBeVisible();
    await exportDialog.getByRole('tab', { name: /Normalized JSON/i }).click();
    await expect(exportDialog.getByText(/"sourceFormat": "generic-json"/i)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(exportDialog).toBeHidden();

    // Invalid import preserves active trace
    await page.getByRole('button', { name: /Import Trace/i }).click();
    const importDialog = page.getByRole('dialog', { name: /Import Agent Execution Trace/i });
    await expect(importDialog).toBeVisible();
    await importDialog.getByRole('textbox').fill('{ invalid json !!!');
    await importDialog.getByRole('button', { name: /^Import Trace$/i }).click();
    await expect(importDialog.getByRole('alert')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByText(/Recorded Events/i)).toBeVisible();
  });

  test('Sample 2 (retry-storm-recovery) & Sample 3 (healthy-multi-agent): zero false-positive confirmed loops', async ({
    page,
  }) => {
    await page.goto('/');

    // Sample 2: retry-storm-recovery -> Normal Retry, 0 Confirmed Loops
    await page.getByRole('button', { name: /Load retry-storm-recovery/i }).click();
    await page.getByRole('tab', { name: /Loop & Failure Diagnostics/i }).click();
    await expect(page.getByText(/Normal Retry/i).first()).toBeVisible();
    await expect(page.getByText(/Confirmed Loop/i)).toHaveCount(0);

    // Clear and load Sample 3: healthy-multi-agent -> clean run
    await page.getByRole('button', { name: /^Clear$/i }).click();
    await page.getByRole('button', { name: /Load healthy-multi-agent/i }).click();
    await page.getByRole('tab', { name: /Loop & Failure Diagnostics/i }).click();
    await expect(page.getByText(/Confirmed Loop/i)).toHaveCount(0);
  });

  test('File upload (.jsonl) + secret redaction in ExportDialog', async ({ page }) => {
    await page.goto('/');

    const jsonlPayload = [
      JSON.stringify({
        id: 'ev-1',
        type: 'tool_call',
        name: 'fetch_profile',
        status: 'success',
        input: { api_key: 'sk-live-secret-12345', userId: 'u_99' },
      }),
      JSON.stringify({
        id: 'ev-2',
        type: 'agent_end',
        name: 'finish',
        status: 'success',
      }),
    ].join('\n');

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'agent-run.jsonl',
      mimeType: 'application/jsonl',
      buffer: Buffer.from(jsonlPayload, 'utf-8'),
    });

    await expect(page.getByText(/generic-jsonl/i)).toBeVisible();
    await page.getByRole('button', { name: /Export Report/i }).click();
    const exportDialog = page.getByRole('dialog', { name: /Export Diagnostic Report/i });
    await exportDialog.getByRole('tab', { name: /Normalized JSON/i }).click();
    await expect(exportDialog.getByText(/\[REDACTED\]/)).toBeVisible();
    await expect(exportDialog.getByText(/sk-live-secret-12345/)).toHaveCount(0);
  });

  test('Mobile (375px) inspector dialog & zero horizontal overflow across 320px-1920px', async ({
    page,
  }) => {
    await page.goto('/');
    for (const width of TARGET_VIEWPORTS) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Unexpected horizontal overflow on landing at ${width}px`).toBe(false);
    }

    await page.getByRole('button', { name: /Load infinite-tool-loop/i }).click();
    for (const width of TARGET_VIEWPORTS) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Unexpected horizontal overflow on workspace at ${width}px`).toBe(false);
    }

    // At mobile 375px, clicking an event opens the Mobile Inspector Dialog
    await page.setViewportSize({ width: 375, height: 800 });
    await page.getByRole('listbox', { name: /Execution timeline/i }).getByRole('option').first().click();
    const mobileDialog = page.getByRole('dialog');
    await expect(mobileDialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(mobileDialog).toBeHidden();
  });

  test('Vercel readiness: SEO routes, OG/Twitter images, and security headers', async ({
    request,
  }) => {
    const home = await request.get('/');
    expect(home.status()).toBe(200);
    const headers = home.headers();
    expect(headers['x-powered-by']).toBeUndefined();
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['content-security-policy']).toContain("default-src 'self'");

    for (const route of [
      '/robots.txt',
      '/sitemap.xml',
      '/manifest.webmanifest',
      '/icon.svg',
      '/opengraph-image',
      '/twitter-image',
    ]) {
      const res = await request.get(route);
      expect(res.status(), `Route ${route} failed`).toBe(200);
    }
  });
});
