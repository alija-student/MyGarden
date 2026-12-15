import { expect, test } from '@playwright/test';

// Needs the full stack: the catalogue comes from the API (filled from backend/tables/csv).

test('places a plant and a planter, lists them, adds up the cost and keeps them after saving', async ({
  page,
  request,
}) => {
  const created = await request.post('/api/gardens', {
    data: { name: `Planer ${Date.now()}`, widthCm: 800, lengthCm: 600 },
  });
  const garden = await created.json();
  await page.goto(`/gardens/${garden.id}`);
  await expect(page.getByRole('heading', { name: garden.name })).toBeVisible();

  const search = page.getByLabel('Katalog durchsuchen');
  await search.fill('Fächer-Ahorn');
  await page.getByRole('button', { name: 'Fächer-Ahorn platzieren' }).click();

  await page.getByRole('button', { name: 'Objekte', exact: true }).click();
  await search.fill('Pflanzkübel');
  await page.getByRole('button', { name: 'Pflanzkübel Faserzement platzieren' }).click();
  await page.getByRole('button', { name: '45 Grad nach rechts drehen' }).click();
  await expect(page.getByLabel('Ausgewähltes Objekt')).toContainText('45°');

  await page.getByRole('tab', { name: /Platzierte Objekte/ }).click();
  const placed = page.getByRole('tabpanel', { name: 'Platzierte Objekte' });
  await expect(placed.getByRole('heading')).toHaveText(['Laubgehölz 1', 'Pflanzgefäß 1']);

  await page.getByRole('button', { name: 'Kosten berechnen' }).click();
  await expect(page.getByRole('tabpanel', { name: 'Kosten' })).toContainText('Gesamt');
  await expect(page.getByRole('tabpanel', { name: 'Kosten' })).toContainText('158,90'); // 39,90 + 119,00

  await page.getByRole('button', { name: 'Rückgängig' }).click(); // undo the rotation
  await page.getByRole('button', { name: /Speichern/ }).click();
  await page.reload();
  await expect(page.getByText('8 m × 6 m · 2 Objekte')).toBeVisible();
});
