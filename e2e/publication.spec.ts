import { FIRST_POLICY } from './data';
import { expect, test } from './test';

const PATH = '/v1/admin/privacy/consent-policy';

test('publier une version demande de la relire, puis la montre en vigueur', async ({
  page,
  logIn,
  api,
}) => {
  const changes = { fr: 'Texte plus clair.', en: 'Clearer text.' };
  const next = { version: '1.1', publishedAt: '2026-12-31T10:00:00.000Z' };
  await logIn('privacy');
  await page.getByRole('link', { name: 'Publier une version' }).click();

  await page.getByRole('radio', { name: '1.1 : mineure' }).check();
  await page
    .getByRole('textbox', { name: 'Ce qui change, en français' })
    .fill(changes.fr);
  await page
    .getByRole('textbox', { name: 'Ce qui change, en anglais' })
    .fill(changes.en);
  await page
    .getByRole('checkbox', { name: "L'application affiche déjà" })
    .check();
  await page.getByRole('button', { name: 'Continuer' }).click();

  await expect(
    page.getByRole('heading', { name: 'Relisez avant de publier' }),
  ).toBeVisible();
  expect(api.writes.some(({ route }) => route === `POST ${PATH}`)).toBe(false);

  api.reply(`POST ${PATH}`, { ...next, changes });
  api.reply(`GET ${PATH}`, {
    versions: [{ ...next, changes, asksConsent: false }, FIRST_POLICY],
  });
  await page.getByRole('button', { name: 'Publier la version 1.1' }).click();
  await expect(
    page.getByRole('heading', { name: 'La version 1.1 est en vigueur' }),
  ).toBeVisible();
  expect(api.writes.at(-1)).toEqual({
    route: `POST ${PATH}`,
    body: { version: '1.1', changes },
  });

  await page.getByRole('link', { name: 'Voir les versions' }).click();
  await expect(page.getByRole('table', { name: 'En vigueur' })).toContainText(
    changes.fr,
  );
});
