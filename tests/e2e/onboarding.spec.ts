import { expect, test, type Page } from '@playwright/test';

function uniqueEmail(projectName: string, suffix: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${suffix}.${projectName}.${Date.now()}.${random}@learnit.test`;
}

async function registerUser(page: Page, email: string, name = 'Onboarding Tester') {
  await page.goto('/register');
  await page.getByLabel('¿Cómo te llamas?').fill(name);
  await page.getByLabel('Correo', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('correct-horse-battery');
  await page.getByLabel('Repite la contraseña').fill('correct-horse-battery');
  await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
  await expect(page).toHaveURL(/\/app$/);
}

test.describe('Onboarding de bienvenida', () => {
  test('recorre los tres pasos y lleva al diagnóstico si falta el nivel', async ({
    page,
  }, testInfo) => {
    const name = 'Onboarding Tester';
    await registerUser(page, uniqueEmail(testInfo.project.name, 'onboarding-flow'), name);

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(`Hola, ${name}`)).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Bienvenido a LearnIt' })).toBeVisible();

    await dialog.getByRole('button', { name: 'Siguiente' }).click();
    await expect(dialog.getByRole('heading', { name: 'Habla desde el primer día' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Atrás' })).toBeVisible();

    await dialog.getByRole('button', { name: 'Siguiente' }).click();
    await expect(dialog.getByRole('heading', { name: 'Un paso a la vez' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Saltar' })).toHaveCount(0);

    await dialog.getByRole('button', { name: 'Descubrir mi nivel' }).click();

    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/app\/placement$/);

    await page.goto('/app');
    await expect(page.getByRole('heading', { name: `Hola, ${name}.` })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('saltar la introducción la marca como vista para ese usuario', async ({
    page,
  }, testInfo) => {
    const name = 'Skip Tester';
    await registerUser(page, uniqueEmail(testInfo.project.name, 'onboarding-skip'), name);

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Saltar' }).click();
    await expect(dialog).toBeHidden();

    await page.reload();
    await expect(page.getByRole('heading', { name: `Hola, ${name}.` })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});
