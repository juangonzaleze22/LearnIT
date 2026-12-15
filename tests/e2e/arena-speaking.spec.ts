import { expect, test, type Page } from '@playwright/test';

import { dismissOnboarding } from './onboarding';

function uniqueEmail(projectName: string, suffix: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${suffix}.${projectName}.${Date.now()}.${random}@learnit.test`;
}

async function register(page: Page, name: string, email: string) {
  await page.goto('/register');
  await page.locator('#register-name').fill(name);
  await page.locator('#register-email').fill(email);
  await page.locator('#register-password').fill('correct-horse-battery');
  await page.locator('#register-password-confirm').fill('correct-horse-battery');
  await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
  await expect(page).toHaveURL(/\/app$/);
  await dismissOnboarding(page);
  await expect(page.getByRole('heading', { name: `Hola, ${name}.` })).toBeVisible();
}

async function checkMicrophone(page: Page) {
  await page.getByTestId('speaking-mic-check').click();
  await expect(page.getByText('Micrófono listo', { exact: true })).toBeVisible({
    timeout: 10_000,
  });
}

async function createSpeakingRoom(page: Page, level: string): Promise<string> {
  await page.goto('/app/arena');
  await expect(page.getByRole('heading', { name: 'Compite en inglés.' })).toBeVisible();
  await page.locator('#arena-mode').selectOption('SPEAK_REPEAT');
  await page.getByRole('button', { name: level, exact: true }).click();
  await page.getByRole('button', { name: /Crear sala y compartir/i }).click();
  await expect(page).toHaveURL(/\/app\/arena\/room\/[A-Z0-9]{6}$/);
  const code = page.url().split('/').pop() ?? '';
  await expect(page.getByTestId('speaking-ready')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(code, { exact: true })).toBeVisible();
  return code;
}

async function joinSpeakingRoom(page: Page, code: string) {
  await page.goto(`/app/arena/room/${code}`);
  await expect(page.getByTestId('speaking-ready')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(code, { exact: true })).toBeVisible();
}

async function recordAndSubmit(page: Page) {
  await page.mouse.move(0, 0);
  const record = page.getByTestId('speaking-record');
  await expect(record).toBeVisible({ timeout: 25_000 });
  await expect(record).toBeEnabled({ timeout: 20_000 });
  await record.click();
  await page.waitForTimeout(700);
  await record.click();
}

async function playSpeakingMatch(host: Page, guest: Page) {
  for (let round = 1; round <= 10; round += 1) {
    await recordAndSubmit(host);
    await recordAndSubmit(guest);

    await expect(host.getByTestId('speaking-results')).toBeVisible({
      timeout: 15_000,
    });
    await expect(guest.getByTestId('speaking-results')).toBeVisible({
      timeout: 15_000,
    });

    if (round === 1) {
      await expect(host.getByText('Palabra por palabra')).toBeVisible({
        timeout: 10_000,
      });
      await expect(host.getByText(/¡Bien dicho!/)).toBeVisible();
    }
  }

  await expect(host.getByRole('button', { name: 'Revancha' })).toBeVisible({
    timeout: 20_000,
  });
  await expect(
    guest.getByRole('heading', { name: /Ganaste la partida|Terminaste/ }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(host.getByTestId('speaking-summary')).toBeVisible();
}

test.describe('Arena Speaking multiplayer', () => {
  test('two players listen, repeat and get word feedback for 10 rounds', async ({
    browser,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-chromium',
      'The full two-player speaking run uses the desktop project.',
    );
    test.setTimeout(300_000);

    const hostContext = await browser.newContext();
    const guestContext = await browser.newContext();
    const host = await hostContext.newPage();
    const guest = await guestContext.newPage();
    const hostName = 'Speaking Host';
    const guestName = 'Speaking Guest';

    try {
      await register(
        host,
        hostName,
        uniqueEmail(testInfo.project.name, 'speaking-host'),
      );
      await register(
        guest,
        guestName,
        uniqueEmail(testInfo.project.name, 'speaking-guest'),
      );

      const code = await createSpeakingRoom(host, 'A1');
      await joinSpeakingRoom(guest, code);

      await checkMicrophone(host);
      await expect(guest.getByText(hostName)).toBeVisible();
      await host.getByTestId('speaking-ready').click();
      await guest.getByTestId('speaking-ready').click();

      await playSpeakingMatch(host, guest);

      await host.getByRole('link', { name: 'Ver ranking' }).click();
      await expect(host).toHaveURL(/\/app\/arena\/ranking\?mode=speaking$/);
      await expect(host.getByRole('heading', { name: 'Ranking' })).toBeVisible();
      await expect(host.locator('#ranking-mode')).toHaveValue('SPEAK_REPEAT');
      await expect(host.getByText(hostName, { exact: false }).first()).toBeVisible();
    } finally {
      await hostContext.close();
      await guestContext.close();
    }
  });

  test('mobile player can create a speaking room and check the microphone', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'mobile-chromium',
      'Mobile speaking lobby check only runs on the mobile project.',
    );

    await register(
      page,
      'Speaking Mobile',
      uniqueEmail(testInfo.project.name, 'speaking-mobile'),
    );
    const code = await createSpeakingRoom(page, 'A2');

    await expect(page.getByText('Máximo 4 jugadores por sala', { exact: false })).toBeVisible();
    await checkMicrophone(page);
    await expect(page.getByText(code, { exact: true })).toBeVisible();
  });
});
