import { expect, test } from '@playwright/test';

test.describe('Phase 0 foundation', () => {
  test('loads the product shell and reports a healthy platform', async ({ page, request }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    const healthResponse = await request.get('http://127.0.0.1:3000/api/health');
    expect(healthResponse.status()).toBe(200);

    const health = await healthResponse.json();
    expect(health).toMatchObject({
      status: 'ok',
      service: 'learnit-api',
      checks: {
        database: {
          status: 'up',
        },
      },
    });

    await page.goto('/');

    await expect(
      page.getByRole('heading', { name: /Habla inglés como si lo vivieras/i }),
    ).toBeVisible();
    await expect(page.getByText('Todo conectado')).toBeVisible();
    await expect(page.getByText('Ionic React + Vite')).toBeVisible();
    await expect(page.getByText('PostgreSQL + Prisma')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'La base ya está en pie.' })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('keeps the mobile layout inside the viewport and allows full-page scrolling', async ({
    page,
  }) => {
    await page.goto('/');

    const layout = await page.evaluate(() => ({
      viewportWidth: document.documentElement.clientWidth,
      viewportHeight: window.innerHeight,
      pageWidth: document.documentElement.scrollWidth,
      pageHeight: document.documentElement.scrollHeight,
      title: document.title,
    }));

    expect(layout.title).toContain('LearnIt');
    expect(layout.pageWidth).toBeLessThanOrEqual(layout.viewportWidth + 1);
    expect(layout.pageHeight).toBeGreaterThan(layout.viewportHeight);

    await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
    await expect(page.getByText('v0.2.0 · Fase 2')).toBeVisible();
  });
});
