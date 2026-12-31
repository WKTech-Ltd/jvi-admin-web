import { expect, test } from '@playwright/test';

test('sans session, une page du panel mène à la connexion', async ({
  page,
}) => {
  await page.goto('/administrateurs');
  await expect(page).toHaveURL('/connexion');
  await expect(
    page.getByRole('button', { name: 'Se connecter' }),
  ).toBeVisible();
});
