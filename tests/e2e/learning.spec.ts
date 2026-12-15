import { expect, test, type Page } from '@playwright/test';

import {
  correctOptionText,
  wordBankTexts,
  wrongOptionText,
  type ApiLessonActivity,
  type ApiLessonDetail,
} from './lesson-bank';
import { dismissOnboarding } from './onboarding';

interface PathLesson {
  id: string;
  slug: string;
  title: string;
  status: string;
}

interface CurriculumPathResponse {
  sections: Array<{
    units: Array<{
      lessons: PathLesson[];
    }>;
  }>;
}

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
  await expect(page).toHaveURL(/\/app$/);
  await dismissOnboarding(page);
  await expect(page.getByRole('heading', { name: `Hola, ${name}.` })).toBeVisible();
}

async function getAccessToken(page: Page): Promise<string> {
  const response = await page.request.post('/api/auth/refresh', { data: {} });
  expect(response.ok()).toBeTruthy();
  const payload = (await response.json()) as { accessToken: string };
  return payload.accessToken;
}

function findLesson(path: CurriculumPathResponse, slug: string): PathLesson {
  for (const section of path.sections) {
    for (const unit of section.units) {
      const lesson = unit.lessons.find((item) => item.slug === slug);

      if (lesson) {
        return lesson;
      }
    }
  }

  throw new Error(`No encontramos la lección ${slug}`);
}

async function getLesson(page: Page, token: string, lessonId: string): Promise<ApiLessonDetail> {
  const response = await page.request.get(`/api/curriculum/lessons/${lessonId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(response.ok()).toBeTruthy();
  return (await response.json()) as ApiLessonDetail;
}

async function openFirstLesson(page: Page) {
  await page.goto('/app/learn');
  await expect(page.getByRole('heading', { name: /Tu camino\.|La ruta\./ })).toBeVisible();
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

function isChoiceActivity(activity: ApiLessonActivity) {
  return (
    activity.format === 'MULTIPLE_CHOICE' ||
    activity.format === 'IMAGE_SELECT' ||
    activity.format === 'LISTEN_SELECT'
  );
}

async function answerActivity(
  page: Page,
  slug: string,
  activity: ApiLessonActivity,
  mode: 'correct' | 'wrong',
) {
  if (activity.format === 'PRONUNCIATION') {
    await page.getByRole('button', { name: 'No puedo hablar ahora' }).click();
    return;
  }

  if (activity.format === 'WORD_BANK') {
    for (const text of wordBankTexts(slug, activity)) {
      await page.getByRole('button', { name: text, exact: true }).click();
    }

    await page.getByRole('button', { name: 'Comprobar' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await continueFeedback(page);
    return;
  }

  if (activity.format === 'MATCH_PAIRS') {
    for (const pair of activity.content.pairs ?? []) {
      await page.getByTestId(`match-left-${pair.id}`).click();
      await page.getByTestId(`match-right-${pair.id}`).click();
    }

    await page.getByRole('button', { name: 'Comprobar' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await continueFeedback(page);
    return;
  }

  if (isChoiceActivity(activity)) {
    const text =
      mode === 'wrong' ? wrongOptionText(slug, activity) : correctOptionText(slug, activity);

    await chooseOption(page, text);
    await continueFeedback(page);
  }
}

async function answerFirstLesson(
  page: Page,
  slug: string,
  detail: ApiLessonDetail,
  options: { wrongIndex?: number } = {},
) {
  const activities = detail.activities;

  for (const [index, activity] of activities.entries()) {
    await answerActivity(page, slug, activity, index === options.wrongIndex ? 'wrong' : 'correct');
  }
}

test.describe('Adaptive learning journey', () => {
  test('completes the adaptive diagnostic and starts at the estimated level', async ({
    page,
  }, testInfo) => {
    const email = uniqueEmail(testInfo.project.name, 'placement');
    await registerUser(page, email);

    await page.getByRole('link', { name: 'Hacer diagnóstico' }).click();
    await expect(page).toHaveURL(/\/app\/placement$/);
    await expect(page.getByRole('heading', { name: 'Descubre desde dónde hablar.' })).toBeVisible();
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
      await page
        .getByText(/^(A1|A2|B1|B2|C1)$/)
        .first()
        .textContent()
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
    await expect(page.getByRole('heading', { name: /Tu camino\.|La ruta\./ })).toBeVisible();
    await expect(page.getByRole('link', { name: startLessonByLevel[level ?? 'A1'] })).toBeVisible();
  });

  test('keeps the first-pass score, retries mistakes and creates a review card', async ({
    page,
  }, testInfo) => {
    const email = uniqueEmail(testInfo.project.name, 'learning');
    await registerUser(page, email);

    const slug = 'a1-l1-hello';
    const token = await getAccessToken(page);
    const pathResponse = await page.request.get('/api/curriculum/path', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(pathResponse.ok()).toBeTruthy();
    const path = (await pathResponse.json()) as CurriculumPathResponse;
    const lesson = findLesson(path, slug);
    const detail = await getLesson(page, token, lesson.id);
    const wrongIndex = 1;
    const missedActivity = detail.activities[wrongIndex];
    expect(isChoiceActivity(missedActivity)).toBe(true);

    await openFirstLesson(page);
    await answerFirstLesson(page, slug, detail, { wrongIndex });

    await expect(page.getByText('Repaso rápido')).toBeVisible();
    await page.getByRole('button', { name: 'Repasar ahora' }).click();

    await expect(page.getByText(/^Repaso 1 de 1$/)).toBeVisible();
    await chooseOption(page, correctOptionText(slug, missedActivity));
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
