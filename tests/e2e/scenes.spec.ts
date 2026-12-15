import { expect, test, type Page } from '@playwright/test';

import { dismissOnboarding } from './onboarding';

function uniqueEmail(projectName: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `scene.${projectName}.${Date.now()}.${random}@learnit.test`;
}

async function registerUser(page: Page, email: string) {
  await page.goto('/register');
  await page.getByLabel('¿Cómo te llamas?').fill('Scene Learner');
  await page.getByLabel('Correo', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('correct-horse-battery');
  await page.getByLabel('Repite la contraseña').fill('correct-horse-battery');
  await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
  await expect(page).toHaveURL(/\/app$/);
  await dismissOnboarding(page);
  await expect(page.getByRole('heading', { name: 'Hola, Scene Learner.' })).toBeVisible();
}

test.describe('Scene conversation practice', () => {
  test('watches a scene, talks to the coach and receives synced feedback', async ({
    page,
  }, testInfo) => {
    await registerUser(page, uniqueEmail(testInfo.project.name));

    await page.goto('/app/scenes');
    await expect(page.getByRole('heading', { name: /Mira una escena/ })).toBeVisible();
    await page.getByRole('link', { name: /The Interview/ }).click();
    await expect(page.getByRole('heading', { name: 'The Interview' })).toBeVisible();
    await expect(page.getByText(/^Anna quiere entrar en Tip Top Trading/)).toBeVisible();

    await page.getByRole('link', { name: 'Entrar a la llamada' }).click();
    await expect(page).toHaveURL(/\/call$/);
    await expect(page.getByRole('heading', { name: 'Maya' })).toBeVisible();
    await page.getByRole('button', { name: 'Contestar llamada' }).click();

    await expect(page.getByLabel(/that interview got tense/i)).toBeVisible();
    await page.getByRole('button', { name: 'Interrumpir' }).click();
    await page.getByRole('button', { name: 'Hablar' }).click();
    await page.waitForTimeout(700);
    await page.getByRole('button', { name: 'Enviar respuesta' }).click();

    await expect(page.getByLabel(/That makes sense/i)).toBeVisible();
    await expect(page.getByText('Feedback de este turno')).toBeVisible();
    await expect(page.getByText('Una versión más natural')).toBeVisible();

    await page.getByRole('button', { name: 'makes', exact: true }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Guardar palabra' }).click();
    await expect(page.getByRole('button', { name: 'Guardada' })).toBeVisible();
    await page.getByRole('button', { name: 'Cerrar' }).click();

    await page.getByRole('button', { name: 'Finalizar' }).click();
    await expect(page.getByText('Llamada terminada')).toBeVisible();
    await expect(page.getByText(/turno de conversación|turnos de conversación/)).toBeVisible();
  });
});
