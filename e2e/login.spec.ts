import { ME } from './data';
import { expect, PASSWORD, passwordField, test } from './test';

test('sans session, une page du panel mène à la connexion', async ({
  page,
}) => {
  await page.goto('/administrateurs');
  await expect(page).toHaveURL('/connexion');
  await expect(
    page.getByRole('button', { name: 'Se connecter' }),
  ).toBeVisible();
});

test('un mot de passe refusé garde l’adresse, pas le mot de passe', async ({
  page,
  api,
}) => {
  api.reply('POST /v1/admin/auth/login/password', {}, 401);
  await page.goto('/connexion');
  const email = page.getByRole('textbox', { name: 'Adresse e-mail' });
  const password = passwordField(page, 'Mot de passe');
  await email.fill(ME.email);
  await password.fill(PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();

  await expect(page.getByText('Connexion refusée')).toBeVisible();
  await expect(email).toHaveValue(ME.email);
  await expect(password).toHaveValue('');
});

test('le mot de passe puis la passkey ouvrent le premier écran', async ({
  page,
  logIn,
  api,
}) => {
  await logIn('access_manager');
  await expect(page).toHaveURL('/administrateurs');
  await expect(page.getByRole('cell', { name: 'Awa' }).first()).toBeVisible();
  expect(api.writes.map(({ route }) => route)).toEqual([
    'POST /v1/admin/auth/login/password',
    'POST /v1/admin/auth/login/webauthn',
  ]);
});

test('une fois déconnecté, « Précédent » ne remontre rien', async ({
  page,
  logIn,
}) => {
  await logIn();
  await page.getByRole('link', { name: "Journal d'audit" }).click();
  await expect(
    page.getByRole('heading', { name: 'Historique des actions' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Se déconnecter' })
    .click();
  await expect(page).toHaveURL('/connexion');
  await page.goBack();
  await expect(page).toHaveURL('/connexion');
  // Même caché : Next.js garde dans la page les écrans quittés.
  await expect(page.getByText(ME.name, { exact: true })).toHaveCount(0);
});

test('recharger la page ferme la session', async ({ page, logIn }) => {
  await logIn();
  await page.reload();
  await expect(page).toHaveURL('/connexion');
});
