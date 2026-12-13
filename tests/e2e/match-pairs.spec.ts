import { expect, test, type Page } from '@playwright/test';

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

interface LessonResponse {
  id: string;
  activities: Array<{
    id: string;
    code: string;
  }>;
}

const lessonAnswers: Record<string, Array<{ code: string; answer: Record<string, unknown> }>> = {
  'a1-l1-hello': [
    { code: 'a1-l1-a1', answer: { optionId: 'a' } },
    { code: 'a1-l1-a2', answer: { optionId: 'a' } },
    { code: 'a1-l1-a3', answer: { optionId: 'c' } },
    { code: 'a1-l1-a4', answer: { optionId: 'b' } },
    { code: 'a1-l1-a5', answer: { words: ['w1', 'w2', 'w3'] } },
  ],
  'a1-l2-where-from': [
    { code: 'a1-l2-a1', answer: { optionId: 'a' } },
    { code: 'a1-l2-a2', answer: { optionId: 'a' } },
    { code: 'a1-l2-a3', answer: { optionId: 'b' } },
    { code: 'a1-l2-a4', answer: { optionId: 'c' } },
    { code: 'a1-l2-a5', answer: { words: ['w1', 'w2', 'w3', 'w4'] } },
  ],
  'a1-l3-small-talk': [
    { code: 'a1-l3-a1', answer: { optionId: 'a' } },
    { code: 'a1-l3-a2', answer: { optionId: 'a' } },
    { code: 'a1-l3-a3', answer: { optionId: 'd' } },
    { code: 'a1-l3-a4', answer: { optionId: 'b' } },
    { code: 'a1-l3-a5', answer: { words: ['w1', 'w2', 'w3', 'w4'] } },
  ],
};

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

async function getLesson(
  page: Page,
  token: string,
  lessonId: string,
): Promise<LessonResponse> {
  const response = await page.request.get(`/api/curriculum/lessons/${lessonId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(response.ok()).toBeTruthy();
  return (await response.json()) as LessonResponse;
}

async function completeLessonByApi(
  page: Page,
  token: string,
  slug: string,
  lesson: PathLesson,
) {
  const detail = await getLesson(page, token, lesson.id);
  const spec = lessonAnswers[slug];
  const activityByCode = new Map(
    detail.activities.map((activity) => [activity.code, activity.id]),
  );
  const answers = spec.map(({ code, answer }) => {
    const activityId = activityByCode.get(code);

    if (!activityId) {
      throw new Error(`No encontramos la actividad ${code} en ${slug}`);
    }

    return { activityId, ...answer };
  });

  const response = await page.request.post(
    `/api/curriculum/lessons/${lesson.id}/complete`,
    {
      headers: { Authorization: `Bearer ${token}` },
      data: { answers, firstAnswers: answers },
    },
  );

  expect(response.ok()).toBeTruthy();
  const result = (await response.json()) as { passed: boolean };
  expect(result.passed).toBe(true);
}

test.describe('Match pairs journey', () => {
  test('juega el nuevo juego de palabra y significado', async ({ page }, testInfo) => {
    await registerUser(page, uniqueEmail(testInfo.project.name));
    const token = await getAccessToken(page);

    for (const slug of Object.keys(lessonAnswers)) {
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

    await page.goto(`/app/lessons/${homeLesson.id}`);
    await expect(page.getByText(/^Pregunta 1 de 7$/)).toBeVisible();

    await page.getByRole('button', { name: 'casa', exact: true }).click();
    await page.getByRole('button', { name: 'Continuar' }).click();

    await page
      .getByRole('button', { name: 'This is my house.', exact: true })
      .click();
    await page.getByRole('button', { name: 'Continuar' }).click();

    await expect(
      page.getByText('Toca una palabra en inglés y luego su significado en español.'),
    ).toBeVisible();

    for (let index = 1; index <= 5; index += 1) {
      await page.getByTestId(`match-left-p${index}`).click();
      await page.getByTestId(`match-right-p${index}`).click();
    }

    await page.getByRole('button', { name: 'Comprobar' }).click();
    await expect(page.getByText('¡Bien!')).toBeVisible();
  });
});
