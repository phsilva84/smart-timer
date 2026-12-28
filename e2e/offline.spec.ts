import { expect, test } from '@playwright/test';

test('depois da primeira visita, abre e roda sem internet', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Iniciar treino' }).click();
  await expect(page.locator('#stage')).toHaveAttribute('data-state', 'running');
  expect(await page.evaluate(() => document.fonts.check('700 40px "Barlow Condensed"'))).toBe(true);
});
