import { accountsPage } from './data';
import { expect, test } from './test';

const SUSPEND = 'PATCH /v1/admin/accounts/awa/status';

test('une action sensible redemande la passkey après 5 minutes', async ({
  page,
  logIn,
  api,
}) => {
  await logIn();
  await page.clock.setFixedTime(Date.now() + 5 * 60_000);
  const sent = () => api.writes.filter(({ route }) => route === SUSPEND);
  const confirmation = page.getByRole('dialog', {
    name: 'Suspendre ce compte ?',
  });
  const identity = page.getByRole('dialog', {
    name: 'Confirmez votre identité',
  });

  await page.getByRole('button', { name: 'Suspendre : Awa' }).click();
  await confirmation.getByRole('button', { name: 'Suspendre' }).click();

  // Renoncer n'envoie rien, et laisse l'action à portée de clic.
  await identity.getByRole('button', { name: 'Annuler' }).click();
  await expect(confirmation).toContainText('Action annulée');
  expect(sent()).toEqual([]);

  api.reply(SUSPEND, { status: 'updated' });
  api.reply('GET /v1/admin/accounts', accountsPage({ status: 'suspended' }));
  await confirmation.getByRole('button', { name: 'Suspendre' }).click();
  await identity.getByRole('button', { name: 'Utiliser ma passkey' }).click();

  await expect(page.getByRole('status')).toHaveText(
    'Le compte « Awa » est suspendu.',
  );
  await expect(
    page.getByRole('button', { name: 'Réactiver : Awa' }),
  ).toBeVisible();
  expect(sent()).toEqual([{ route: SUSPEND, body: { status: 'suspended' } }]);
});
