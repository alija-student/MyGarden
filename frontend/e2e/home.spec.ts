import { expect, test } from '@playwright/test';

test('homepage works without the API and opens the garden overview', async ({ page }) => {
  const apiRequests: string[] = [];
  await page.route('**/api/**', async (route) => {
    apiRequests.push(route.request().url());
    await route.fulfill({ json: [] });
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Dein Garten/);
  await expect(page).toHaveTitle(/MyGarden/);
  await expect(page.getByRole('link', { name: 'Startseite', exact: true })).toHaveAttribute('aria-current', 'page');
  expect(apiRequests).toEqual([]);

  await page.getByRole('link', { name: 'So funktioniert’s' }).click();
  await expect(page).toHaveURL(/#so-gehts$/);
  await expect(page.getByRole('heading', { name: /Dein grünes Projekt/ })).toBeInViewport();

  await page.getByText('Muss ich etwas installieren?', { exact: true }).click();
  await expect(page.getByText('Nein. Du nutzt MyGarden direkt')).toBeVisible();

  await page.getByRole('link', { name: 'Meinen Garten planen', exact: true }).click();
  await expect(page).toHaveURL(/\/gardens$/);
  await expect(page.getByRole('heading', { name: 'My gardens' })).toBeVisible();
  await expect.poll(() => apiRequests.length).toBe(1);

  await page.getByRole('link', { name: 'Startseite', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Dein Garten/);
});

test('homepage stays within a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Meinen Garten planen', exact: true })).toBeVisible();
  await expect(page.getByAltText(/Beispielplan im MyGarden-Gartenplaner/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
