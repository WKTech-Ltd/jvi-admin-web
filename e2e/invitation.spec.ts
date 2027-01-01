import { ME, PASSKEY_CREATION } from './data';
import { expect, fillLogin, PASSWORD, passwordField, test } from './test';

const OPTIONS = 'POST /v1/admin/auth/enrollment/options';
const CODE = 'code-de-test';

test('un invité active son compte, puis se connecte avec sa passkey', async ({
  page,
  api,
}) => {
  // Code accepté, mais le compte n'a pas encore de mot de passe.
  api.reply(OPTIONS, { code: 'ADMIN_PASSWORD_REQUIRED' }, 403);
  await page.goto('/invitation');
  await page.getByRole('textbox', { name: 'Adresse e-mail' }).fill(ME.email);
  await page.getByRole('textbox', { name: 'Code' }).fill(CODE);
  await page.getByRole('button', { name: 'Valider' }).click();

  api.reply('POST /v1/admin/auth/invitation/password');
  api.reply(OPTIONS, PASSKEY_CREATION);
  await passwordField(page, 'Mot de passe').fill(PASSWORD);
  await passwordField(page, 'Confirmation du mot de passe').fill(PASSWORD);
  await page.getByRole('button', { name: 'Continuer' }).click();

  api.reply('POST /v1/admin/auth/enrollment/verify');
  await page.getByRole('button', { name: 'Créer ma passkey' }).click();
  await expect(
    page.getByRole('heading', { name: 'Votre compte est activé' }),
  ).toBeVisible();

  // La fausse API n'accepte plus que la passkey qui vient d'être créée.
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL('/connexion');
  await fillLogin(page);
  await expect(page).toHaveURL('/administrateurs');
});
