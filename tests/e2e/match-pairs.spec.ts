import { expect, test, type Page } from '@playwright/test';

import {
  apiAnswerFor,
  correctOptionText,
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

function uniqueEmail(projectName: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `match.${projectName}.${Date.now()}.${random}@learnit.test`;
}

async function registerUser(page: Page, email: string) {
  await page.goto('/register');
  await page.getByLabel('¿Cómo te llamas?').fill('Match Learner');
  await page.getByLabel('Correo', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('correct-horse-battery');
  await page.getByLabel('Repite la contraseña').fill('correct-horse-battery');
  await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
  await expect(page).toHaveURL(/\/app$/);
  await dismissOnboarding(page);
  await expect(page.getByRole('heading', { name: 'Hola, Match Learner.' })).toBeVisible();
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

async function completeLessonByApi(page: Page, token: string, slug: string, lesson: PathLesson) {
  const detail = await getLesson(page, token, lesson.id);
  const answers = detail.activities.flatMap((activity) => {
    const answer = apiAnswerFor(slug, activity);
    return answer ? [{ activityId: activity.id, ...answer }] : [];
  });

  const response = await page.request.post(`/api/curriculum/lessons/${lesson.id}/complete`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { answers, firstAnswers: answers },
  });

  expect(response.ok()).toBeTruthy();
  const result = (await response.json()) as { passed: boolean };
  expect(result.passed).toBe(true);
}

function activityByFormat(detail: ApiLessonDetail, format: string): ApiLessonActivity {
  const activity = detail.activities.find((item) => item.format === format);

  if (!activity) {
    throw new Error(`No encontramos una actividad ${format} en ${detail.slug}`);
  }

  return activity;
}

test.describe('Match pairs journey', () => {
  test('juega el nuevo juego de palabra y significado', async ({ page }, testInfo) => {
    await registerUser(page, uniqueEmail(testInfo.project.name));
    const token = await getAccessToken(page);

    for (const slug of ['a1-l1-hello', 'a1-l2-where-from', 'a1-l3-small-talk']) {
      const pathResponse = await page.request.get('/api/curriculum/path', {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(pathResponse.ok()).toBeTruthy();
      const path = (await pathResponse.json()) as CurriculumPathResponse;
      const lesson = findLesson(path, slug);
      await completeLessonByApi(page, token, slug, lesson);
    }

    const pathResponse = await page.request.get('/api/curriculum/path', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const path = (await pathResponse.json()) as CurriculumPathResponse;
    const homeLesson = findLesson(path, 'a1-home-l1-my-home');
    expect(homeLesson.status).toBe('UNLOCKED');

    const detail = await getLesson(page, token, homeLesson.id);
    const imageActivity = activityByFormat(detail, 'IMAGE_SELECT');
    const listenActivity = activityByFormat(detail, 'LISTEN_SELECT');
    const pairsActivity = activityByFormat(detail, 'MATCH_PAIRS');

    await page.goto(`/app/lessons/${homeLesson.id}`);
    await expect(page.getByText(/^Pregunta 1 de 7$/)).toBeVisible();

    await page
      .getByRole('button', {
        name: correctOptionText('a1-home-l1-my-home', imageActivity),
        exact: true,
      })
      .click();
    await page.getByRole('button', { name: 'Continuar' }).click();

    await page
      .getByRole('button', {
        name: correctOptionText('a1-home-l1-my-home', listenActivity),
        exact: true,
      })
      .click();
    await page.getByRole('button', { name: 'Continuar' }).click();

    await expect(
      page.getByText('Toca una palabra en inglés y luego su significado en español.'),
    ).toBeVisible();

    for (const pair of pairsActivity.content.pairs ?? []) {
      await page.getByTestId(`match-left-${pair.id}`).click();
      await page.getByTestId(`match-right-${pair.id}`).click();
    }

    await page.getByRole('button', { name: 'Comprobar' }).click();
    await expect(page.getByText('¡Bien!')).toBeVisible();
  });
});
