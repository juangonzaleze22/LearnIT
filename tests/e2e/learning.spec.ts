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
  await expect(page.getByText(/^Pregunta 1 de 6$/)).toBeVisible();
}

async function chooseOption(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
}

async function continueFeedback(page: Page) {
  await page.getByRole('button', { name: 'Continuar' }).click();
}

async function answerFirstLesson(
  page: Page,
  options: { wrongGreeting?: boolean } = {},
) {
  await chooseOption(page, 'am');
  await continueFeedback(page);

  await chooseOption(
    page,
    options.wrongGreeting ? 'Good night.' : 'Good afternoon.',
  );
  await continueFeedback(page);

  await chooseOption(page, 'sol');
  await continueFeedback(page);

  await chooseOption(page, 'Good morning.');
  await continueFeedback(page);

  await page.getByRole('button', { name: 'I', exact: true }).click();
  await page.getByRole('button', { name: 'am', exact: true }).click();
  await page.getByRole('button', { name: 'Ana', exact: true }).click();
  await page.getByRole('button', { name: 'Comprobar' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await continueFeedback(page);

  await page.getByRole('button', { name: 'No puedo hablar ahora' }).click();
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
    const level = (
      await page.getByText(/^(A1|A2|B1|B2|C1)$/).first().textContent()
    )?.trim();
    const startLessonByLevel: Record<string, RegExp> = {
      A1: /Hello, I'm/,
      A2: /My daily routine/,
      B1: /The story behind it/,
      B2: /Finding the right register/,
      C1: /Conceding and rebutting/,
    };
    await page.getByRole('link', { name: 'Ver mi ruta' }).click();
    await expect(page).toHaveURL(/\/app\/learn$/);
    await expect(
      page.getByRole('heading', { name: /Tu camino\.|La ruta\./ }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: startLessonByLevel[level ?? 'A1'] }),
    ).toBeVisible();
  });

  test('keeps the first-pass score, retries mistakes and creates a review card', async ({
    page,
  }, testInfo) => {
    const email = uniqueEmail(testInfo.project.name, 'learning');
    await registerUser(page, email);
    await openFirstLesson(page);

    await answerFirstLesson(page, { wrongGreeting: true });
    await expect(page.getByText('Repaso rápido')).toBeVisible();
    await page.getByRole('button', { name: 'Repasar ahora' }).click();

    await expect(page.getByText(/^Repaso 1 de 1$/)).toBeVisible();
    await chooseOption(page, 'Good afternoon.');
    await page.getByRole('button', { name: 'Ver resumen' }).click();

    await expect(page.getByText('Lección completada')).toBeVisible();
    await expect(page.getByText('80%')).toBeVisible();
    await page.getByRole('link', { name: 'Ver la ruta' }).click();
    await expect(page.getByRole('link', { name: /Where are you from\?/ })).toBeVisible();

    await page.goto('/app/review');
    await expect(page.getByRole('heading', { name: 'Una más.' })).toBeVisible();
    await expect(page.getByText('1 pendientes')).toBeVisible();
    await page.getByTestId('review-option').first().click();
    await page.getByRole('button', { name: 'Comprobar' }).click();
    await expect(page.getByText(/^(Bien recuperado|Volverá pronto)$/)).toBeVisible();
    await page.getByRole('button', { name: /Siguiente repaso|Terminar repaso/ }).click();
  });
});
