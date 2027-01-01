import type { AdminRole } from '@/lib/api-types';
import { expect, expectLoaded, test } from './test';

/** Le menu de chaque rôle, avec le titre de l'écran que chaque lien ouvre. */
const MENUS: Record<AdminRole, [link: string, title: string][]> = {
  operations: [
    ['Santé du service', 'Santé du service'],
    ['Métriques IA', 'Intelligence artificielle : coûts et rapidité'],
  ],
  privacy: [
    ['Confidentialité', 'Confidentialité'],
    ['Usage et fidélité', "Usage de l'application"],
  ],
  access_manager: [
    ['Administrateurs', 'Liste des administrateurs'],
    ["Journal d'audit", 'Historique des actions'],
    ['Confidentialité', 'Confidentialité'],
    ['Santé du service', 'Santé du service'],
    ['Métriques IA', 'Intelligence artificielle : coûts et rapidité'],
    ['Usage et fidélité', "Usage de l'application"],
  ],
};

for (const [role, screens] of Object.entries(MENUS)) {
  test(`le menu de « ${role} » ouvre tous ses écrans, et aucun autre`, async ({
    page,
    logIn,
  }) => {
    await logIn(role as AdminRole);
    const menu = page.getByRole('navigation', { name: 'Écrans' });
    await expect(menu.getByRole('link')).toHaveText(
      screens.map(([link]) => link),
    );
    for (const [link, title] of screens) {
      await menu.getByRole('link', { name: link }).click();
      await expect(
        page.getByRole('heading', { level: 1, name: title }),
      ).toBeVisible();
      await expect(menu.getByRole('link', { name: link })).toHaveAttribute(
        'aria-current',
        'page',
      );
      await expectLoaded(page);
    }
  });
}

test('sur téléphone, choisir un écran referme le menu', async ({
  page,
  logIn,
}) => {
  await logIn();
  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.getByRole('navigation', { name: 'Écrans' });
  await expect(menu).toBeHidden();
  await page.getByRole('button', { name: 'Menu' }).click();
  await menu.getByRole('link', { name: 'Métriques IA' }).click();
  await expect(menu).toBeHidden();
  await expect(
    page.getByRole('heading', { name: 'Intelligence artificielle' }),
  ).toBeVisible();
});
