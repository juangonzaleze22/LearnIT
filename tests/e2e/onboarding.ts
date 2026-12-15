import { expect, type Page } from '@playwright/test';

export async function dismissOnboarding(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Bienvenido a LearnIt' });

  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Saltar' }).click();
  await expect(dialog).toBeHidden();
}
