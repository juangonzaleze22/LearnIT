import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

import { dismissOnboarding } from './onboarding';

const API_URL = 'http://127.0.0.1:3000/api';

function uniqueEmail(projectName: string, suffix: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${suffix}.${projectName}.${Date.now()}.${random}@learnit.test`;
}

async function registerNativeUser(request: APIRequestContext, email: string) {
  const response = await request.post(`${API_URL}/auth/register`, {
    headers: {
      'X-Client-Platform': 'native',
      'X-Device-Id': 'playwright-android',
    },
    data: {
      displayName: 'Native Tester',
      email,
      password: 'correct-horse-battery',
    },
  });

  expect(response.status()).toBe(201);
  return response.json() as Promise<{
    accessToken: string;
    refreshToken: string;
  }>;
}

async function fillLogin(page: Page, email: string, password: string) {
  await page.getByLabel('Correo', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
}

test.describe('Authentication and profile', () => {
  test('registers, restores the session, updates the profile, logs out and logs in', async ({
    page,
    context,
  }, testInfo) => {
    const email = uniqueEmail(testInfo.project.name, 'account');
    const password = 'correct-horse-battery';
    const initialName = 'Alex Rivera';
    const updatedName = 'Alex Actualizado';

    await page.goto('/register');
    await page.getByLabel('¿Cómo te llamas?').fill(initialName);
    await page.getByLabel('Correo', { exact: true }).fill(email);
    await page.getByLabel('Contraseña', { exact: true }).fill(password);
    await page.getByLabel('Repite la contraseña').fill(password);
    await page.getByRole('button', { name: 'Crear mi cuenta' }).click();

    await expect(page).toHaveURL(/\/app$/);
    await dismissOnboarding(page);
    await expect(page.getByRole('heading', { name: `Hola, ${initialName}.` })).toBeVisible();

    const cookies = await context.cookies();
    const refreshCookie = cookies.find((cookie) => cookie.name === 'learnit_refresh');
    expect(refreshCookie).toMatchObject({
      httpOnly: true,
      sameSite: 'Lax',
      path: '/api/auth',
    });

    await page.reload();
    await expect(page.getByRole('heading', { name: `Hola, ${initialName}.` })).toBeVisible();

    await page.getByRole('banner').getByRole('link', { name: 'Abrir perfil' }).click();
    await expect(page).toHaveURL(/\/app\/profile$/);
    await page.getByLabel('Nombre').fill(updatedName);
    await page.getByLabel('Acento de inglés').selectOption('en-GB');
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page.getByText('Perfil actualizado')).toBeVisible();

    await page.reload();
    await expect(page.getByLabel('Nombre')).toHaveValue(updatedName);
    await expect(page.getByLabel('Acento de inglés')).toHaveValue('en-GB');

    await page.getByRole('link', { name: /Volver a tu espacio/ }).click();
    await expect(page.getByRole('heading', { name: `Hola, ${updatedName}.` })).toBeVisible();

    await page.getByLabel('Cerrar sesión').click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/app');
    await expect(page).toHaveURL(/\/login$/);

    await fillLogin(page, email, password);
    await page.getByRole('button', { name: 'Entrar a LearnIt' }).click();
    await expect(page).toHaveURL(/\/app$/);
    await expect(page.getByRole('heading', { name: `Hola, ${updatedName}.` })).toBeVisible();
  });

  test('validates registration fields before sending the form', async ({ page }) => {
    await page.goto('/register');
    await page.getByRole('button', { name: 'Crear mi cuenta' }).click();

    await expect(page.getByText('Tu nombre debe tener al menos 2 caracteres.')).toBeVisible();
    await expect(page.getByText('Escribe un correo válido.')).toBeVisible();
    await expect(page.getByText('Usa al menos 8 caracteres.')).toBeVisible();
  });

  test('rejects reuse of a rotated native refresh token and revokes its family', async ({
    request,
  }, testInfo) => {
    const email = uniqueEmail(testInfo.project.name, 'rotation');
    const firstSession = await registerNativeUser(request, email);

    expect(firstSession.refreshToken).toBeTruthy();

    const firstRotation = await request.post(`${API_URL}/auth/refresh`, {
      headers: { 'X-Client-Platform': 'native' },
      data: { refreshToken: firstSession.refreshToken },
    });
    expect(firstRotation.status()).toBe(200);

    const rotated = (await firstRotation.json()) as { refreshToken: string };
    expect(rotated.refreshToken).not.toBe(firstSession.refreshToken);

    const reuse = await request.post(`${API_URL}/auth/refresh`, {
      headers: { 'X-Client-Platform': 'native' },
      data: { refreshToken: firstSession.refreshToken },
    });
    expect(reuse.status()).toBe(401);

    const revokedFamily = await request.post(`${API_URL}/auth/refresh`, {
      headers: { 'X-Client-Platform': 'native' },
      data: { refreshToken: rotated.refreshToken },
    });
    expect(revokedFamily.status()).toBe(401);
  });

  test('uses an HttpOnly refresh cookie on web and revokes it on logout', async ({
    request,
  }, testInfo) => {
    const email = uniqueEmail(testInfo.project.name, 'cookie');

    const registration = await request.post(`${API_URL}/auth/register`, {
      data: {
        displayName: 'Cookie Tester',
        email,
        password: 'correct-horse-battery',
      },
    });
    expect(registration.status()).toBe(201);

    const registrationBody = (await registration.json()) as Record<string, unknown>;
    expect(registrationBody.refreshToken).toBeUndefined();
    expect(registration.headers()['set-cookie']).toContain('learnit_refresh=');
    expect(registration.headers()['set-cookie']).toContain('HttpOnly');

    const storage = await request.storageState();
    const refreshCookie = storage.cookies.find((cookie) => cookie.name === 'learnit_refresh');
    expect(refreshCookie?.httpOnly).toBe(true);

    const refresh = await request.post(`${API_URL}/auth/refresh`);
    expect(refresh.status()).toBe(200);

    const logout = await request.post(`${API_URL}/auth/logout`);
    expect(logout.status()).toBe(204);

    const refreshAfterLogout = await request.post(`${API_URL}/auth/refresh`);
    expect(refreshAfterLogout.status()).toBe(401);
  });
});
