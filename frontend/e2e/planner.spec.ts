import { expect, test } from '@playwright/test';

test('saves a placed plant and shows it again after a reload', async ({ page, request }) => {
  const created = await request.post('/api/gardens', {
    data: { name: `Planer ${Date.now()}`, widthCm: 800, lengthCm: 600 },
  });
  const garden = await created.json();
  await page.goto(`/planner/${garden.id}`);
  await expect(page.getByText('Alles gespeichert')).toBeVisible();

  await page.locator('button.plant-card').first().click();
  await page.locator('.canvas-content canvas').last().click({ position: { x: 150, y: 150 } });
  await expect(page.getByText('Nicht gespeicherte Änderungen')).toBeVisible();

  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('Alles gespeichert')).toBeVisible();

  await page.reload();
  await expect(page.locator('.workspace-footer')).toContainText('1 platzierte Objekte');
});
