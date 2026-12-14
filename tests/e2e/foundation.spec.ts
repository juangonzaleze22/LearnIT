import { expect, test } from '@playwright/test';

test.describe('LearnIt landing', () => {
  test('loads the product landing and reports a healthy platform', async ({ page, request }) => {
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
    await expect(
      page.getByRole('heading', { name: /Aprende compitiendo. Sube en la liga./i }),
    ).toBeVisible();
    await expect(page.getByText(/Android · Próximamente/i).first()).toBeVisible();
    await expect(page.locator('video[aria-label*="Llamada de práctica real"]')).toBeVisible();
    await expect(page.getByText('Ionic React')).toHaveCount(0);
    await expect(page.getByText('La base ya está en pie.')).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test('keeps the mobile layout inside the viewport and shows the new footer', async ({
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

    const footer = page.getByRole('contentinfo');
    await footer.scrollIntoViewIfNeeded();
    await expect(footer.getByText('Todos los derechos reservados.')).toBeVisible();
    await expect(page.getByText('v0.2.0 · Fase 2')).toHaveCount(0);
  });
});
