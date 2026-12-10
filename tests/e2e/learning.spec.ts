import { expect, test, type Page } from '@playwright/test';

function uniqueEmail(projectName: string, suffix: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${suffix}.${projectName}.${Date.now()}.${random}@learnit.test`;
}

async function registerUser(page: Page, email: string, name = 'Learner Test') {
  await page.goto('/register');
  await page.getByLabel('¿Cómo te llamas?').fill(name);
  await page.getByLabel('Correo', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('correct-horse-battery');
  await page.getByLabel('Repite la contraseña').fill('correct-horse-battery');
  await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
  await expect(page.getByRole('heading', { name: `Hola, ${name}.` })).toBeVisible();
  await expect(page).toHaveURL(/\/app$/);
}

async function openFirstLesson(page: Page) {
  await page.goto('/app/learn');
  await expect(
    page.getByRole('heading', { name: /Tu camino\.|La ruta\./ }),
  ).toBeVisible();
  await page.getByRole('link', { name: /Hello, I'm/ }).click();
  await expect(page.getByText(/^Pregunta 1 de 2$/)).toBeVisible();
}

async function answerFirstLesson(page: Page, correct: boolean) {
  await page
    .getByRole('group', { name: 'Opciones para la pregunta 1' })
    .getByRole('button', { name: correct ? 'am' : 'is', exact: true })
    .click();
  await page.getByRole('button', { name: 'Siguiente pregunta' }).click();
  await page
    .getByRole('group', { name: 'Opciones para la pregunta 2' })
    .getByRole('button', {
      name: correct ? 'Good afternoon.' : 'Good night.',
      exact: true,
    })
    .click();
  await page.getByRole('button', { name: 'Comprobar lección' }).click();
}

test.describe('Adaptive learning journey', () => {
  test('completes the adaptive diagnostic and starts at the estimated level', async ({
    page,
  }, testInfo) => {
    const email = uniqueEmail(testInfo.project.name, 'placement');
    await registerUser(page, email);

    await page.getByRole('link', { name: 'Hacer diagnóstico' }).click();
    await expect(page).toHaveURL(/\/app\/placement$/);
    await expect(
      page.getByRole('heading', { name: 'Descubre desde dónde hablar.' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Comenzar diagnóstico' }).click();

    for (let question = 1; question <= 8; question += 1) {
      await expect(page.getByText(`Pregunta ${question} de 8`)).toBeVisible();
      await page.getByTestId('placement-option').first().click();
      await page.getByRole('button', { name: 'Comprobar' }).click();
      await expect(page.getByText(/^(Correcto|Casi)$/)).toBeVisible();

      await page
        .getByRole('button', {
          name: question === 8 ? 'Ver mi nivel' : 'Siguiente pregunta',
        })
        .click();
    }

    await expect(page.getByText('Tu nivel estimado')).toBeVisible();
    await expect(page.getByText(/^(A1|A2|B1|B2)$/).first()).toBeVisible();
    await page.getByRole('link', { name: 'Ver mi ruta' }).click();
    await expect(page).toHaveURL(/\/app\/learn$/);
    await expect(
      page.getByRole('heading', { name: /Tu camino\.|La ruta\./ }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /Hello, I'm/ })).toBeVisible();
  });

  test('fails, creates a review, retries successfully and unlocks the next lesson', async ({
    page,
  }, testInfo) => {
    const email = uniqueEmail(testInfo.project.name, 'learning');
    await registerUser(page, email);
    await openFirstLesson(page);

    await answerFirstLesson(page, false);
    await expect(page.getByText('Sigue practicando')).toBeVisible();
    await expect(page.getByText('Tus errores ya están en Repaso')).toBeVisible();

    await page.getByRole('button', { name: 'Repetir lección' }).click();
    await answerFirstLesson(page, true);
    await expect(page.getByText('Lección completada')).toBeVisible();

    await page.getByRole('link', { name: 'Ver la ruta' }).click();
    await expect(page.getByRole('link', { name: /Where are you from\?/ })).toBeVisible();

    await page.goto('/app/review');
    await expect(page.getByRole('heading', { name: 'Una más.' })).toBeVisible();
    await expect(page.getByText('2 pendientes')).toBeVisible();
    await page.getByTestId('review-option').first().click();
    await page.getByRole('button', { name: 'Comprobar' }).click();
    await expect(page.getByText(/^(Bien recuperado|Volverá pronto)$/)).toBeVisible();
    await page.getByRole('button', { name: /Siguiente repaso|Terminar repaso/ }).click();
  });
});
