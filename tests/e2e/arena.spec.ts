import { expect, test, type Page } from '@playwright/test';

import { dismissOnboarding } from './onboarding';

function uniqueEmail(projectName: string, suffix: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${suffix}.${projectName}.${Date.now()}.${random}@learnit.test`;
}

async function register(page: Page, name: string, email: string) {
  await page.goto('/register');
  await page.getByLabel(/Cómo te llamas/).fill(name);
  await page.getByLabel('Correo', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('correct-horse-battery');
  await page.getByLabel('Repite la contraseña').fill('correct-horse-battery');
  await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
  await expect(page).toHaveURL(/\/app$/);
  await dismissOnboarding(page);
  await expect(page.getByRole('heading', { name: `Hola, ${name}.` })).toBeVisible();
}

async function createRoom(page: Page, level: string): Promise<string> {
  await page.goto('/app/arena');
  await expect(page.getByRole('heading', { name: 'Compite en inglés.' })).toBeVisible();
  await page.getByRole('button', { name: level, exact: true }).click();
  await page.getByRole('button', { name: /Crear sala y compartir/i }).click();
  await expect(page).toHaveURL(/\/app\/arena\/room\/[A-Z0-9]{6}$/);
  const code = page.url().split('/').pop() ?? '';
  await expect(page.getByText(code, { exact: true })).toBeVisible();
  return code;
}

async function joinRoom(page: Page, code: string) {
  await page.goto(`/app/arena/room/${code}`);
  await expect(page.getByText(code, { exact: true })).toBeVisible();
}

async function markReady(page: Page) {
  const button = page.getByTestId('arena-ready');
  await expect(button).toBeVisible();
  await button.click();
}

async function answerRound(page: Page) {
  await page.mouse.move(0, 0);
  await expect(page.getByTestId('arena-round-stage')).toBeVisible({ timeout: 20_000 });

  const trueButton = page.getByTestId('arena-true');
  if (await trueButton.isVisible()) {
    await trueButton.click();
    return;
  }

  const wordChips = page.locator('[data-testid^="arena-word-"]');
  if ((await wordChips.count()) >= 2) {
    await wordChips.nth(0).click();
    await page.locator('[data-testid^="arena-word-"]').nth(0).click();
    await page.getByTestId('arena-word-submit').click();
    return;
  }

  const option = page.locator('[data-testid^="arena-option-"]').first();
  await expect(option).toBeVisible();
  await option.click();
}

async function playMatch(host: Page, guest: Page) {
  for (let round = 1; round <= 10; round += 1) {
    await answerRound(host);
    await answerRound(guest);
    const answeredAt = Date.now();

    await expect(host.getByTestId('arena-results')).toBeVisible({ timeout: 8_000 });
    await expect(guest.getByTestId('arena-results')).toBeVisible({ timeout: 8_000 });
    expect(
      Date.now() - answeredAt,
      `round ${round} should close as soon as both players answer`,
    ).toBeLessThan(8_000);
  }

  await expect(host.getByRole('button', { name: 'Revancha' })).toBeVisible({
    timeout: 15_000,
  });
  await expect(guest.getByRole('heading', { name: /Ganaste la partida|Terminaste/ })).toBeVisible({
    timeout: 15_000,
  });
}

test.describe('Arena multiplayer', () => {
  test('two players create a room, play 10 rounds and earn league points', async ({
    browser,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-chromium',
      'The full two-player arena run uses the desktop project.',
    );
    test.setTimeout(240_000);

    const hostContext = await browser.newContext();
    const guestContext = await browser.newContext();
    const host = await hostContext.newPage();
    const guest = await guestContext.newPage();
    const hostName = 'Arena Host';
    const guestName = 'Arena Guest';

    try {
      await register(host, hostName, uniqueEmail(testInfo.project.name, 'arena-host'));
      await register(guest, guestName, uniqueEmail(testInfo.project.name, 'arena-guest'));

      const code = await createRoom(host, 'A1');
      await joinRoom(guest, code);

      await expect(guest.getByText(hostName)).toBeVisible();
      await markReady(host);
      await markReady(guest);

      await playMatch(host, guest);

      await host.getByRole('link', { name: 'Ver ranking' }).click();
      await expect(host.getByRole('heading', { name: 'Ranking' })).toBeVisible();
      await expect(host.getByText(hostName, { exact: false }).first()).toBeVisible();
      await expect(host.getByText(/\+[1-9]\d* liga/).first()).toBeVisible();
    } finally {
      await hostContext.close();
      await guestContext.close();
    }
  });

  test('mobile players can create a room and share the code', async ({ page }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'mobile-chromium',
      'Mobile lobby check only runs on the mobile project.',
    );

    await register(page, 'Arena Mobile', uniqueEmail(testInfo.project.name, 'arena-mobile'));
    const code = await createRoom(page, 'A2');

    await expect(page.getByText('La partida empieza sola')).toBeVisible();
    await expect(page.getByRole('button', { name: /Copiar link/ })).toBeVisible();
    await expect(page.getByText(code, { exact: true })).toBeVisible();
  });
});
