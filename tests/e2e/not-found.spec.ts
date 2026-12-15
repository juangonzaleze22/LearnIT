import { expect, test, type Page } from '@playwright/test';

import { dismissOnboarding } from './onboarding';

function uniqueEmail(projectName: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `notfound.${projectName}.${Date.now()}.${random}@learnit.test`;
}

async function registerUser(page: Page, email: string) {
  await page.goto('/register');
  await page.getByLabel(/Cómo te llamas/).fill('Lost Learner');
  await page.getByLabel('Correo', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('correct-horse-battery');
  await page.getByLabel('Repite la contraseña').fill('correct-horse-battery');
  await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
  await expect(page).toHaveURL(/\/app$/);
  await dismissOnboarding(page);
  await expect(page.getByRole('heading', { name: 'Hola, Lost Learner.' })).toBeVisible();
}

test.describe('Página 404', () => {
  test('muestra el 404 público con acciones de navegación', async ({ page }) => {
    await page.goto('/pagina-que-no-existe');

    await expect(page.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Volver al inicio', exact: true })).toHaveAttribute(
      'href',
      '/',
    );
    await expect(page.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute(
      'href',
      '/login',
    );
  });

  test('muestra el 404 dentro del shell para rutas /app desconocidas', async ({
    page,
  }, testInfo) => {
    await registerUser(page, uniqueEmail(testInfo.project.name));

    await page.goto('/app/ruta-que-no-existe');

    await expect(page.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Volver al inicio', exact: true })).toHaveAttribute(
      'href',
      '/app',
    );
    await expect(page.getByRole('link', { name: 'Ir a mi ruta' })).toHaveAttribute(
      'href',
      '/app/learn',
    );

    await page.getByRole('link', { name: 'Ir a mi ruta' }).click();
    await expect(page).toHaveURL(/\/app\/learn$/);
  });
});
