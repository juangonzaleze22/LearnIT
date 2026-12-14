import { expect, test } from '@playwright/test';

test.describe('Landing marketing', () => {
  test('navega por las secciones y lleva al registro', async ({ page }, testInfo) => {
    await page.goto('/');

    await expect(
      page.getByRole('heading', { name: /Habla inglés como si lo vivieras/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Tu inglés también va contigo.' }),
    ).toBeVisible();
    await expect(page.getByText('Android · Muy pronto')).toBeVisible();

    if (testInfo.project.name === 'desktop-chromium') {
      await page.getByRole('link', { name: 'Arena', exact: true }).first().click();
      await expect(page.locator('#arena')).toBeInViewport();
    }

    await page.getByRole('link', { name: 'Empezar' }).click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(
      page.getByRole('heading', { name: /Crea tu espacio para hablar/i }),
    ).toBeVisible();
  });
});
