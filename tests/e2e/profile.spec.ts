import { expect, test, type Page } from '@playwright/test';

import { dismissOnboarding } from './onboarding';

const PASSWORD = 'correct-horse-battery';

function uniqueEmail(projectName: string, suffix: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${suffix}.${projectName}.${Date.now()}.${random}@learnit.test`;
}

async function register(
  page: Page,
  displayName: string,
  email: string,
  password: string,
): Promise<void> {
  await page.goto('/register');
  await page.getByLabel('¿Cómo te llamas?').fill(displayName);
  await page.getByLabel('Correo', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByLabel('Repite la contraseña').fill(password);
  await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
  await expect(page).toHaveURL(/\/app$/);
  await dismissOnboarding(page);
}

async function openProfile(page: Page): Promise<void> {
  await page.getByRole('banner').getByRole('link', { name: 'Abrir perfil' }).click();
  await expect(page).toHaveURL(/\/app\/profile$/);
}

async function fillLogin(page: Page, email: string, password: string): Promise<void> {
  await page.getByLabel('Correo', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
}

test.describe('Profile settings', () => {
  test('changes the password and keeps the current session', async ({ page }, testInfo) => {
    const email = uniqueEmail(testInfo.project.name, 'password');
    const newPassword = 'brand-new-battery-42';

    await register(page, 'Password Tester', email, PASSWORD);
    await openProfile(page);

    await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
    await page.getByLabel('Contraseña actual', { exact: true }).fill('not-the-password');
    await page.getByLabel('Nueva contraseña', { exact: true }).fill(newPassword);
    await page.getByLabel('Repite la nueva contraseña', { exact: true }).fill(newPassword);
    await page.getByRole('button', { name: 'Guardar contraseña' }).click();
    await expect(page.getByText('La contraseña actual no es correcta.')).toBeVisible();

    await page.getByLabel('Contraseña actual', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Guardar contraseña' }).click();
    await expect(page.getByText('Contraseña actualizada')).toBeVisible();

    await page.getByRole('link', { name: /Volver a tu espacio/ }).click();
    await expect(page).toHaveURL(/\/app$/);

    await page.getByLabel('Cerrar sesión').click();
    await expect(page).toHaveURL(/\/login$/);

    await fillLogin(page, email, PASSWORD);
    await page.getByRole('button', { name: 'Entrar a LearnIt' }).click();
    await expect(page.getByText('Correo o contraseña incorrectos.')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel('Contraseña', { exact: true }).fill(newPassword);
    await page.getByRole('button', { name: 'Entrar a LearnIt' }).click();
    await expect(page).toHaveURL(/\/app$/);
  });

  test('changes the email and uses it on the next login', async ({ page }, testInfo) => {
    const email = uniqueEmail(testInfo.project.name, 'old-email');
    const newEmail = uniqueEmail(testInfo.project.name, 'new-email');

    await register(page, 'Email Tester', email, PASSWORD);
    await openProfile(page);

    await page.getByRole('button', { name: 'Cambiar correo' }).click();
    await page.getByLabel('Nuevo correo', { exact: true }).fill(newEmail);
    await page.getByLabel('Contraseña actual', { exact: true }).fill('not-the-password');
    await page.getByRole('button', { name: 'Guardar correo' }).click();
    await expect(page.getByText('La contraseña actual no es correcta.')).toBeVisible();

    await page.getByLabel('Contraseña actual', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Guardar correo' }).click();
    await expect(page.getByText('Correo actualizado')).toBeVisible();

    await page.reload();
    await expect(page.getByLabel('Correo', { exact: true })).toHaveValue(newEmail);

    await page.getByLabel('Cerrar sesión').click();
    await expect(page).toHaveURL(/\/login$/);

    await fillLogin(page, newEmail, PASSWORD);
    await page.getByRole('button', { name: 'Entrar a LearnIt' }).click();
    await expect(page).toHaveURL(/\/app$/);
  });

  test('deletes the account with the password confirmation', async ({ page }, testInfo) => {
    const email = uniqueEmail(testInfo.project.name, 'delete');

    await register(page, 'Delete Tester', email, PASSWORD);
    await openProfile(page);

    await page.getByRole('button', { name: 'Eliminar cuenta' }).click();
    await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
    await page.getByLabel('Entiendo que esta acción es permanente.').check();
    await page.getByRole('button', { name: 'Eliminar mi cuenta' }).click();

    await expect(page).toHaveURL(/\/login$/);

    await fillLogin(page, email, PASSWORD);
    await page.getByRole('button', { name: 'Entrar a LearnIt' }).click();
    await expect(page.getByText('Correo o contraseña incorrectos.')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('persists the theme and the native language', async ({ page }, testInfo) => {
    const email = uniqueEmail(testInfo.project.name, 'prefs');

    await register(page, 'Prefs Tester', email, PASSWORD);
    await openProfile(page);

    await page.getByRole('button', { name: 'Oscuro' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    await page.getByLabel('Idioma nativo').selectOption('es-ES');
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page.getByText('Perfil actualizado')).toBeVisible();

    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(page.getByLabel('Idioma nativo')).toHaveValue('es-ES');
  });
});
