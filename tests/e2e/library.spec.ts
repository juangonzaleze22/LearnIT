import { expect, test, type Page } from '@playwright/test';

function uniqueEmail(projectName: string, suffix: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${suffix}.${projectName}.${Date.now()}.${random}@learnit.test`;
}

async function registerUser(page: Page, email: string, name = 'Library Learner') {
  await page.goto('/register');
  await page.getByLabel(/Cómo te llamas/).fill(name);
  await page.getByLabel('Correo', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('correct-horse-battery');
  await page.getByLabel('Repite la contraseña').fill('correct-horse-battery');
  await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
  await expect(page.getByRole('heading', { name: `Hola, ${name}.` })).toBeVisible();
  await expect(page).toHaveURL(/\/app$/);
}

async function continueFeedback(page: Page) {
  await page.getByRole('dialog').waitFor();
  await page.getByRole('button', { name: 'Continuar' }).click();
}

test.describe('Library study material', () => {
  test('estudia un tema, completa el cuestionario y guarda el progreso', async ({
    page,
  }, testInfo) => {
    const email = uniqueEmail(testInfo.project.name, 'library');
    await registerUser(page, email);

    await page.goto('/app/library');
    await expect(
      page.getByRole('heading', { name: /Tu guía de inglés, tema por tema/i }),
    ).toBeVisible();

    await page.getByRole('link', { name: /Verbo to be: am, is, are/i }).click();
    await expect(page).toHaveURL(/\/app\/library\/a1-verb-to-be$/);
    await expect(
      page.getByRole('heading', { name: 'Verbo to be: am, is, are' }),
    ).toBeVisible();
    await expect(page.getByText('/aɪ æm ə ˈstuːdənt/')).toBeVisible();
    await expect(page.getByText('Soy estudiante.')).toBeVisible();

    await page.getByRole('button', { name: 'Empezar cuestionario' }).click();
    await expect(page.getByText(/^Pregunta 1 de 6$/)).toBeVisible();

    await page.getByRole('button', { name: 'am', exact: true }).click();
    await continueFeedback(page);

    await expect(page.getByText(/^Pregunta 2 de 6$/)).toBeVisible();
    await page.getByRole('button', { name: 'is', exact: true }).click();
    await continueFeedback(page);

    await expect(page.getByText(/^Pregunta 3 de 6$/)).toBeVisible();
    await page.getByRole('button', { name: 'are', exact: true }).click();
    await continueFeedback(page);

    await expect(page.getByText(/^Pregunta 4 de 6$/)).toBeVisible();
    for (const word of ['She', 'is', 'my', 'teacher']) {
      await page.getByRole('button', { name: word, exact: true }).click();
    }
    await page.getByRole('button', { name: 'Comprobar' }).click();
    await continueFeedback(page);

    await expect(page.getByText(/^Pregunta 5 de 6$/)).toBeVisible();
    for (const id of ['p1', 'p2', 'p3', 'p4']) {
      await page.getByTestId(`match-left-${id}`).click();
      await page.getByTestId(`match-right-${id}`).click();
    }
    await page.getByRole('button', { name: 'Comprobar' }).click();
    await continueFeedback(page);

    await expect(page.getByText(/^Pregunta 6 de 6$/)).toBeVisible();
    await page.mouse.move(0, 0);
    await page
      .getByRole('button', { name: 'They are from Venezuela.', exact: true })
      .click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Ver resultados' }).click();

    await expect(page.getByText('100%')).toBeVisible();
    await expect(page.getByText(/¡Tema dominado!/i)).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Volver a la biblioteca' }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Volver al tema' }).last().click();
    await expect(page.getByText(/Dominado · 100%/)).toBeVisible();

    await page.getByRole('button', { name: 'Práctica con IA' }).click();
    await expect(page.getByText(/^Pregunta 1 de \d+$/)).toBeVisible();
    await expect(page.getByText('Práctica extra').first()).toBeVisible();
  });

  test('filtra por nivel y categoría, y consulta al tutor del tema', async ({
    page,
  }, testInfo) => {
    const email = uniqueEmail(testInfo.project.name, 'library-c1');
    await registerUser(page, email, 'Advanced Learner');

    await page.goto('/app/library');
    await page.getByRole('button', { name: /C1 · Avanzado/ }).click();
    await expect(
      page.getByRole('link', { name: /Condicionales mixtos/i }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Verbos frasales', exact: true }).click();
    await expect(
      page.getByRole('link', { name: /Phrasal verbs avanzados/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: /Condicionales mixtos/i }),
    ).toHaveCount(0);

    await page.getByRole('link', { name: /Phrasal verbs avanzados/i }).click();
    await expect(
      page.getByRole('heading', {
        name: 'Phrasal verbs avanzados: opiniones y negocios',
      }),
    ).toBeVisible();
    await expect(
      page.getByText('/ʃi keɪm ʌp wɪð ə ˈbrɪljənt səˈluːʃn/'),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Explícame desde cero' }).click();
    await expect(page.getByLabel('Tu pregunta sobre el tema')).toHaveValue(
      /Phrasal verbs avanzados/,
    );
    await page.getByRole('button', { name: 'Preguntar al tutor' }).click();
    await expect(page.getByText(/En el tema «Phrasal verbs avanzados/)).toBeVisible();
  });

  test('muestra las nuevas categorías de vocabulario, pronunciación, verbos y listening', async ({
    page,
  }, testInfo) => {
    const email = uniqueEmail(testInfo.project.name, 'library-categories');
    await registerUser(page, email, 'Category Learner');

    await page.goto('/app/library');

    await page.getByRole('button', { name: 'Vocabulario', exact: true }).click();
    await expect(page.getByRole('link', { name: /False friends/i })).toBeVisible();

    await page.getByRole('button', { name: 'Verbos', exact: true }).click();
    await expect(
      page.getByRole('link', { name: /Verbos irregulares esenciales/i }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Listening', exact: true }).click();
    await expect(
      page.getByRole('link', { name: /Listening: cómo suenan las frases/i }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Pronunciación', exact: true }).click();
    await page.getByRole('link', { name: /Sonidos difíciles del inglés/i }).click();
    await expect(
      page.getByRole('heading', { name: 'Sonidos difíciles del inglés' }),
    ).toBeVisible();
    await expect(page.getByText('/θɪŋk bɪˈfɔːr ju spiːk/')).toBeVisible();
  });

  test('usa Gemini TTS en listening y en la tarjeta de Repaso del error', async ({
    page,
  }, testInfo) => {
    const email = uniqueEmail(testInfo.project.name, 'library-listening');
    await registerUser(page, email, 'Listening Learner');

    await page.goto('/app/library/b1-listening-connected-speech');
    await expect(
      page.getByRole('heading', { name: 'Listening: cómo suenan las frases' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Empezar cuestionario' }).click();

    await page.getByRole('button', { name: 'going to', exact: true }).click();
    await continueFeedback(page);
    await page.getByRole('button', { name: 'want to', exact: true }).click();
    await continueFeedback(page);
    await page.getByRole('button', { name: 'Didja see it?', exact: true }).click();
    await continueFeedback(page);
    await page.getByRole('button', { name: 'an + apple', exact: true }).click();
    await continueFeedback(page);

    await expect(page.getByText(/^Pregunta 5 de 6$/)).toBeVisible();
    const quizTts = page.waitForResponse((response) =>
      response.url().includes('/voice/synthesize'),
    );
    await page.getByRole('button', { name: 'Escuchar el audio' }).click();
    await quizTts;
    await page.getByRole('button', { name: 'Do you want to stay?', exact: true }).click();
    await continueFeedback(page);

    await expect(page.getByText(/^Pregunta 6 de 6$/)).toBeVisible();
    for (const word of ['I', 'have', 'to', 'go', 'now']) {
      await page.getByRole('button', { name: word, exact: true }).click();
    }
    await page.getByRole('button', { name: 'Comprobar' }).click();
    await page.getByRole('dialog').waitFor();
    await page.getByRole('button', { name: 'Ver resultados' }).click();
    await expect(page.getByText('83%')).toBeVisible();

    await page.goto('/app/review');
    const reviewAudio = page.getByTestId('review-audio');
    await expect(reviewAudio).toBeVisible();
    const reviewTts = page.waitForResponse((response) =>
      response.url().includes('/voice/synthesize'),
    );
    await reviewAudio.click();
    await reviewTts;
    await expect(page.getByText('¿Qué frase escuchaste?')).toBeVisible();
  });

  test('busca temas, marca en curso y gestiona favoritos', async ({
    page,
  }, testInfo) => {
    const email = uniqueEmail(testInfo.project.name, 'library-ux');
    await registerUser(page, email, 'UX Learner');

    await page.goto('/app/library');
    const search = page.getByLabel('Buscar temas');
    await search.fill('pronunciacion');
    await expect(
      page.getByRole('link', { name: /Sonidos difíciles del inglés/i }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /Verbo to be/i })).toHaveCount(0);

    await page.getByRole('button', { name: 'Limpiar búsqueda' }).click();
    await page
      .getByRole('button', { name: /Agregar a favoritos: Verbo to be/i })
      .click();
    await expect(
      page.getByRole('button', { name: /Quitar de favoritos: Verbo to be/i }),
    ).toBeVisible();

    await page.getByRole('button', { name: /Favoritos/ }).click();
    await expect(
      page.getByRole('link', { name: /Verbo to be: am, is, are/i }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /Presente simple/i })).toHaveCount(0);

    await page.getByRole('button', { name: /Favoritos/ }).click();
    await page.getByRole('link', { name: /Verbo to be: am, is, are/i }).click();
    await expect(page.getByText('En curso').first()).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'En favoritos' }),
    ).toBeVisible();

    await page.getByRole('link', { name: 'Volver a la biblioteca' }).click();
    await expect(page.getByText('Continúa donde ibas')).toBeVisible();
    await expect(
      page.getByRole('link', { name: /Seguir estudiando/i }),
    ).toBeVisible();
  });
});
